import test from 'node:test';
import assert from 'node:assert/strict';
import { EventProcessor } from './eventProcessor';
import { InMemoryOrchestratorDatabase, OrchestratorStore } from './orchestratorStore';
import type { ProjectEvent, TerminalAdapter } from '../../src/orchestrator/types';

const baseEvent: ProjectEvent = {
  id: 'event_handoff_01', projectId: 'project_001', projectVersionId: 'version_0001',
  eventType: 'terminal.handoff.requested',
  payload: { targetTerminal: 'quant-lab', jobType: 'backtest', configuration: { symbol: 'XAUUSD' } },
  status: 'queued', idempotencyKey: 'project_001:version_0001:backtest_01', attempt: 0,
  createdAt: '2026-12-13T10:00:00.000Z',
};

function createProcessor(submit: TerminalAdapter['submit']) {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase(), () => new Date('2026-12-13T11:00:00.000Z'));
  const adapter: TerminalAdapter = { terminalId: 'quant-lab', capabilities: ['backtest'], submit };
  let nextId = 0;
  const processor = new EventProcessor(store, [adapter], {
    now: () => new Date('2026-12-13T11:00:00.000Z'),
    createId: (prefix) => `${prefix}_${++nextId}`,
    leaseDurationMs: 30_000,
    maxAttempts: 3,
  });
  return { store, processor };
}

test('event processor submits one handoff and records the accepted terminal event', async () => {
  let submissions = 0;
  const { store, processor } = createProcessor(async () => {
    submissions += 1;
    return { terminalJobId: 'quant_job_001', status: 'accepted' };
  });
  await store.appendEvent(baseEvent);
  const result = await processor.processNext('worker_01');
  assert.equal(result?.status, 'completed');
  assert.equal(submissions, 1);
  assert.equal((await store.getEvent(baseEvent.id, baseEvent.projectId))?.status, 'completed');
  assert.equal((await store.listProjectEvents(baseEvent.projectId)).some((event) => event.eventType === 'terminal.handoff.accepted'), true);
  assert.equal(await processor.processNext('worker_01'), null);
});

test('transient terminal failures requeue the event and retry with the same idempotency key', async () => {
  let submissions = 0;
  let receivedKey = '';
  const { store, processor } = createProcessor(async (request) => {
    submissions += 1;
    receivedKey = request.idempotencyKey;
    if (submissions === 1) throw new Error('temporary Quant Lab outage');
    return { terminalJobId: 'quant_job_002', status: 'accepted' };
  });
  await store.appendEvent(baseEvent);
  const failed = await processor.processNext('worker_01');
  assert.equal(failed?.status, 'retrying');
  assert.equal((await store.getEvent(baseEvent.id, baseEvent.projectId))?.status, 'queued');
  const retried = await processor.processNext('worker_01');
  assert.equal(retried?.status, 'completed');
  assert.equal(submissions, 2);
  assert.equal(receivedKey, baseEvent.idempotencyKey);
});

test('unknown terminal adapters fail the handoff without pretending it ran', async () => {
  const { store, processor } = createProcessor(async () => ({ terminalJobId: 'unused', status: 'accepted' }));
  await store.appendEvent({ ...baseEvent, payload: { targetTerminal: 'strategy-lab', jobType: 'compile' } });
  const result = await processor.processNext('worker_01');
  assert.equal(result?.status, 'failed');
  assert.equal((await store.getEvent(baseEvent.id, baseEvent.projectId))?.status, 'failed');
});
