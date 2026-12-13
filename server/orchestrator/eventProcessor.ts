import { randomUUID } from 'node:crypto';
import type { ProjectEvent, TerminalAdapter, TerminalId } from '../../src/orchestrator/types';
import { OrchestratorStore, OrchestratorStoreError } from './orchestratorStore';

export interface EventProcessorOptions {
  now?: () => Date;
  createId?: (prefix: string) => string;
  leaseDurationMs?: number;
  maxAttempts?: number;
}
export interface EventProcessResult {
  eventId: string;
  status: 'completed' | 'retrying' | 'failed';
  message?: string;
}

export class EventProcessor {
  private readonly now: () => Date;
  private readonly createId: (prefix: string) => string;
  private readonly leaseDurationMs: number;
  private readonly maxAttempts: number;
  private readonly adapters: Map<TerminalId, TerminalAdapter>;

  constructor(private readonly store: OrchestratorStore, adapters: TerminalAdapter[], options: EventProcessorOptions = {}) {
    this.now = options.now || (() => new Date());
    this.createId = options.createId || ((prefix) => `${prefix}_${randomUUID()}`);
    this.leaseDurationMs = options.leaseDurationMs ?? 60_000;
    this.maxAttempts = options.maxAttempts ?? 3;
    this.adapters = new Map(adapters.map((adapter) => [adapter.terminalId, adapter]));
  }

  async processNext(workerId: string): Promise<EventProcessResult | null> {
    const queued = await this.store.listQueuedEvents(25);
    for (const candidate of queued) {
      const now = this.now();
      const claimed = await this.store.claimEvent(
        candidate.id,
        workerId,
        new Date(now.getTime() + this.leaseDurationMs).toISOString(),
      );
      if (!claimed) continue;
      return this.processClaimedEvent(claimed);
    }
    return null;
  }

  private async processClaimedEvent(event: ProjectEvent): Promise<EventProcessResult> {
    try {
      if (event.eventType !== 'terminal.handoff.requested') {
        throw new OrchestratorStoreError('INVALID_STATE', `No event handler is registered for ${event.eventType}.`);
      }
      const target = event.payload.targetTerminal;
      const jobType = event.payload.jobType;
      if (typeof target !== 'string' || typeof jobType !== 'string') {
        throw new OrchestratorStoreError('INVALID_EVENT', 'Terminal handoff requires targetTerminal and jobType.');
      }
      const adapter = this.adapters.get(target as TerminalId);
      if (!adapter) throw new OrchestratorStoreError('INVALID_EVENT', `No adapter is registered for terminal ${target}.`);
      const receipt = await adapter.submit({
        jobId: event.id,
        projectId: event.projectId,
        projectVersionId: event.projectVersionId,
        jobType,
        payload: event.payload,
        idempotencyKey: event.idempotencyKey,
      });
      if (receipt.status === 'rejected') {
        const failed = await this.store.failEvent(event.id, receipt.message || 'Terminal rejected the handoff.', false);
        return { eventId: event.id, status: 'failed', message: failed.lastError };
      }
      const acceptedAt = this.now().toISOString();
      await this.store.appendEvent({
        id: this.createId('event'),
        projectId: event.projectId,
        projectVersionId: event.projectVersionId,
        eventType: 'terminal.handoff.accepted',
        payload: { sourceEventId: event.id, targetTerminal: target, terminalJobId: receipt.terminalJobId, message: receipt.message },
        status: 'completed',
        idempotencyKey: `${event.idempotencyKey}:accepted`,
        attempt: 0,
        createdAt: acceptedAt,
        processedAt: acceptedAt,
      });
      await this.store.completeEvent(event.id, acceptedAt);
      return { eventId: event.id, status: 'completed' };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown event processing error.';
      const retryable = event.attempt < this.maxAttempts && !(error instanceof OrchestratorStoreError);
      const failed = await this.store.failEvent(event.id, message, retryable);
      return { eventId: event.id, status: retryable ? 'retrying' : 'failed', message: failed.lastError };
    }
  }
}
