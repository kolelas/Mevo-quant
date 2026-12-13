import { createHash } from 'node:crypto';
import { validateProjectEvent, validateProjectRecord } from '../../src/orchestrator/contracts';
import type { EventStore, MevoProjectRecord, ProjectEvent, ProjectPatch, ProjectStore } from '../../src/orchestrator/types';

export type OrchestratorStoreErrorCode = 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'VERSION_CONFLICT' | 'INVALID_RECORD' | 'INVALID_EVENT' | 'INVALID_STATE' | 'STORAGE_ERROR';
export class OrchestratorStoreError extends Error {
  constructor(public readonly code: OrchestratorStoreErrorCode, message: string) { super(message); this.name = 'OrchestratorStoreError'; }
}
export type StoredDocument = Record<string, unknown>;
export interface OrchestratorTransaction {
  get(collection: string, id: string): Promise<StoredDocument | null>;
  create(collection: string, id: string, value: StoredDocument): void;
  set(collection: string, id: string, value: StoredDocument): void;
}
export interface OrchestratorDatabase {
  get(collection: string, id: string): Promise<StoredDocument | null>;
  queryByField(collection: string, field: string, value: unknown, limit?: number): Promise<StoredDocument[]>;
  runTransaction<T>(operation: (transaction: OrchestratorTransaction) => Promise<T>): Promise<T>;
}
const PROJECTS = 'mevoOrchestratorProjects';
const EVENTS = 'mevoOrchestratorEvents';
const EVENT_KEYS = 'mevoOrchestratorEventKeys';
const clone = <T>(value: T): T => structuredClone(value);
const keyId = (key: string) => createHash('sha256').update(key).digest('hex');

function projectFrom(value: StoredDocument): MevoProjectRecord {
  const result = validateProjectRecord(value);
  if (!result.valid || !result.value) throw new OrchestratorStoreError('STORAGE_ERROR', 'Stored project record failed validation.');
  return result.value;
}
function eventFrom(value: StoredDocument): ProjectEvent {
  const result = validateProjectEvent(value);
  if (!result.valid || !result.value) throw new OrchestratorStoreError('STORAGE_ERROR', 'Stored project event failed validation.');
  return result.value;
}

export class OrchestratorStore implements ProjectStore, EventStore {
  constructor(private readonly db: OrchestratorDatabase, private readonly now: () => Date = () => new Date()) {}

  async createProject(project: MevoProjectRecord): Promise<MevoProjectRecord> {
    if (!validateProjectRecord(project).valid) throw new OrchestratorStoreError('INVALID_RECORD', 'Project record is invalid.');
    return this.db.runTransaction(async (tx) => {
      if (await tx.get(PROJECTS, project.id)) throw new OrchestratorStoreError('CONFLICT', 'A project with this ID already exists.');
      tx.create(PROJECTS, project.id, project as unknown as StoredDocument);
      return clone(project);
    });
  }

  async getProject(projectId: string, ownerId: string): Promise<MevoProjectRecord | null> {
    const value = await this.db.get(PROJECTS, projectId);
    return !value || value.ownerId !== ownerId ? null : projectFrom(value);
  }

  async listProjects(ownerId: string): Promise<MevoProjectRecord[]> {
    const records = await this.db.queryByField(PROJECTS, 'ownerId', ownerId, 250);
    return records.filter((record) => record.ownerId === ownerId).map(projectFrom)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async updateProject(projectId: string, ownerId: string, expectedRevision: number, patch: ProjectPatch): Promise<MevoProjectRecord> {
    return this.db.runTransaction(async (tx) => {
      const stored = await tx.get(PROJECTS, projectId);
      if (!stored) throw new OrchestratorStoreError('NOT_FOUND', 'Project was not found.');
      if (stored.ownerId !== ownerId) throw new OrchestratorStoreError('FORBIDDEN', 'Project access is not permitted.');
      const current = projectFrom(stored);
      if (current.revision !== expectedRevision) throw new OrchestratorStoreError('VERSION_CONFLICT', 'Project changed since it was loaded. Refresh before applying changes.');
      const updated: MevoProjectRecord = { ...current, ...patch, revision: current.revision + 1, updatedAt: this.now().toISOString() };
      if (!validateProjectRecord(updated).valid) throw new OrchestratorStoreError('INVALID_RECORD', 'Project update is invalid.');
      tx.set(PROJECTS, projectId, updated as unknown as StoredDocument);
      return clone(updated);
    });
  }

  async appendEvent(event: ProjectEvent): Promise<{ event: ProjectEvent; created: boolean }> {
    if (!validateProjectEvent(event).valid) throw new OrchestratorStoreError('INVALID_EVENT', 'Project event is invalid.');
    return this.db.runTransaction(async (tx) => {
      const [byId, byKey] = await Promise.all([tx.get(EVENTS, event.id), tx.get(EVENT_KEYS, keyId(event.idempotencyKey))]);
      if (byId) return { event: eventFrom(byId), created: false };
      if (byKey) {
        const prior = byKey.eventId ? await tx.get(EVENTS, String(byKey.eventId)) : null;
        if (!prior || prior.projectId !== event.projectId) throw new OrchestratorStoreError('CONFLICT', 'Event idempotency key is already reserved by another project or missing event.');
        return { event: eventFrom(prior), created: false };
      }
      tx.create(EVENTS, event.id, event as unknown as StoredDocument);
      tx.create(EVENT_KEYS, keyId(event.idempotencyKey), { eventId: event.id, projectId: event.projectId });
      return { event: clone(event), created: true };
    });
  }

  async getEvent(eventId: string, projectId: string): Promise<ProjectEvent | null> {
    const value = await this.db.get(EVENTS, eventId);
    return !value || value.projectId !== projectId ? null : eventFrom(value);
  }

  async listProjectEvents(projectId: string, limit = 100): Promise<ProjectEvent[]> {
    const records = await this.db.queryByField(EVENTS, 'projectId', projectId, Math.min(Math.max(limit, 1), 500));
    return records.filter((record) => record.projectId === projectId).map(eventFrom)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listQueuedEvents(limit = 25): Promise<ProjectEvent[]> {
    const records = await this.db.queryByField(EVENTS, 'status', 'queued', Math.min(Math.max(limit, 1), 250));
    return records.filter((record) => record.status === 'queued').map(eventFrom)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async claimEvent(eventId: string, workerId: string, leaseUntil: string): Promise<ProjectEvent | null> {
    if (!workerId.trim() || !Number.isFinite(Date.parse(leaseUntil)) || Date.parse(leaseUntil) <= this.now().getTime()) {
      throw new OrchestratorStoreError('INVALID_EVENT', 'A worker ID and future lease expiry are required.');
    }
    return this.db.runTransaction(async (tx) => {
      const stored = await tx.get(EVENTS, eventId);
      if (!stored) return null;
      const current = eventFrom(stored);
      const expired = current.status === 'processing' && (!current.leaseUntil || Date.parse(current.leaseUntil) <= this.now().getTime());
      if (current.status !== 'queued' && !expired) return null;
      const claimed: ProjectEvent = { ...current, status: 'processing', attempt: current.attempt + 1, lockedBy: workerId, leaseUntil, lastError: undefined };
      tx.set(EVENTS, eventId, claimed as unknown as StoredDocument);
      return clone(claimed);
    });
  }

  async completeEvent(eventId: string, processedAt: string): Promise<ProjectEvent> {
    if (!Number.isFinite(Date.parse(processedAt))) throw new OrchestratorStoreError('INVALID_EVENT', 'A valid processed timestamp is required.');
    return this.db.runTransaction(async (tx) => {
      const stored = await tx.get(EVENTS, eventId);
      if (!stored) throw new OrchestratorStoreError('NOT_FOUND', 'Project event was not found.');
      const current = eventFrom(stored);
      if (current.status !== 'processing') throw new OrchestratorStoreError('INVALID_STATE', 'Only a processing event can be completed.');
      const { lockedBy: _worker, leaseUntil: _lease, ...rest } = current;
      const completed: ProjectEvent = { ...rest, status: 'completed', processedAt };
      tx.set(EVENTS, eventId, completed as unknown as StoredDocument);
      return clone(completed);
    });
  }

  async failEvent(eventId: string, message: string, retryable: boolean): Promise<ProjectEvent> {
    return this.db.runTransaction(async (tx) => {
      const stored = await tx.get(EVENTS, eventId);
      if (!stored) throw new OrchestratorStoreError('NOT_FOUND', 'Project event was not found.');
      const current = eventFrom(stored);
      if (current.status !== 'processing') throw new OrchestratorStoreError('INVALID_STATE', 'Only a processing event can fail.');
      const { lockedBy: _worker, leaseUntil: _lease, ...rest } = current;
      const failed: ProjectEvent = { ...rest, status: retryable ? 'queued' : 'failed', lastError: message.slice(0, 2000) };
      tx.set(EVENTS, eventId, failed as unknown as StoredDocument);
      return clone(failed);
    });
  }
}

export class InMemoryOrchestratorDatabase implements OrchestratorDatabase {
  private collections = new Map<string, Map<string, StoredDocument>>();
  private tail: Promise<void> = Promise.resolve();
  private failure: Error | null = null;
  failNextTransaction(error = new Error('simulated transaction failure')): void { this.failure = error; }

  async get(collection: string, id: string): Promise<StoredDocument | null> {
    const value = this.collections.get(collection)?.get(id);
    return value ? clone(value) : null;
  }
  async queryByField(collection: string, field: string, value: unknown, limit = 500): Promise<StoredDocument[]> {
    return clone([...(this.collections.get(collection)?.values() || [])].filter((item) => item[field] === value).slice(0, limit));
  }
  async runTransaction<T>(operation: (tx: OrchestratorTransaction) => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release = () => {};
    this.tail = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    const draft = new Map<string, Map<string, StoredDocument>>();
    for (const [name, docs] of this.collections) draft.set(name, new Map([...docs].map(([id, value]) => [id, clone(value)])));
    const tx: OrchestratorTransaction = {
      get: async (collection, id) => {
        const value = draft.get(collection)?.get(id);
        return value ? clone(value) : null;
      },
      create: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        if (docs.has(id)) throw new OrchestratorStoreError('CONFLICT', 'Document already exists.');
        docs.set(id, clone(value)); draft.set(collection, docs);
      },
      set: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        docs.set(id, clone(value)); draft.set(collection, docs);
      },
    };
    try {
      const result = await operation(tx);
      if (this.failure) { const failure = this.failure; this.failure = null; throw failure; }
      this.collections = draft;
      return result;
    } finally { release(); }
  }
}
