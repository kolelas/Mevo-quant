import test from 'node:test';
import assert from 'node:assert/strict';
import { InMemoryOrchestratorDatabase, OrchestratorStore, OrchestratorStoreError } from './orchestratorStore';
import type { MevoProjectRecord, ProjectEvent } from '../../src/orchestrator/types';

const project = (id: string, ownerId = 'user_owner_01'): MevoProjectRecord => ({
  id, ownerId, name: 'Gold Trend Strategy', projectType: 'strategy', description: 'Research strategy project',
  startTerminal: 'charts', currentTerminal: 'strategy-lab', autonomyMode: 'approval-required', onboardingState: 'new', workflowState: 'queued',
  currentVersionId: 'version_0001', revision: 1, createdAt: '2026-12-13T10:00:00.000Z', updatedAt: '2026-12-13T10:00:00.000Z',
});

const event = (id: string, idempotencyKey = 'project_001:version_001:job_001'): ProjectEvent => ({
  id, projectId: 'project_001', projectVersionId: 'version_0001', eventType: 'terminal.handoff.requested',
  payload: { targetTerminal: 'quant-lab', jobType: 'backtest' }, status: 'queued', idempotencyKey,
  attempt: 0, createdAt: '2026-12-13T10:01:00.000Z',
});

test('project reads and lists are isolated by owner', async () => {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase());
  await store.createProject(project('project_001'));
  await store.createProject(project('project_002', 'user_owner_02'));
  assert.equal(await store.getProject('project_001', 'user_owner_02'), null);
  assert.deepEqual((await store.listProjects('user_owner_01')).map((item) => item.id), ['project_001']);
});

test('duplicate event ID and idempotency key do not create duplicate events', async () => {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase());
  const first = await store.appendEvent(event('event_001'));
  const sameId = await store.appendEvent(event('event_001', 'different_key_002'));
  const sameKey = await store.appendEvent(event('event_002'));
  assert.equal(first.created, true);
  assert.equal(sameId.created, false);
  assert.equal(sameId.event.id, 'event_001');
  assert.equal(sameKey.created, false);
  assert.equal(sameKey.event.id, 'event_001');
});

test('project updates reject stale revisions and preserve the latest version', async () => {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase());
  await store.createProject(project('project_001'));
  const updated = await store.updateProject('project_001', 'user_owner_01', 1, { name: 'Updated Strategy' });
  assert.equal(updated.revision, 2);
  await assert.rejects(store.updateProject('project_001', 'user_owner_01', 1, { name: 'Stale Update' }),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'VERSION_CONFLICT');
  assert.equal((await store.getProject('project_001', 'user_owner_01'))?.name, 'Updated Strategy');
});

test('event claims are leased, attempts increment, and expired leases can be reclaimed', async () => {
  const database = new InMemoryOrchestratorDatabase();
  const store = new OrchestratorStore(database, () => new Date('2026-12-13T10:02:00.000Z'));
  await store.appendEvent(event('event_001'));
  const claimed = await store.claimEvent('event_001', 'worker_a', '2026-12-13T10:03:00.000Z');
  assert.equal(claimed?.status, 'processing');
  assert.equal(claimed?.attempt, 1);
  assert.equal(await store.claimEvent('event_001', 'worker_b', '2026-12-13T10:04:00.000Z'), null);
  const reclaimingStore = new OrchestratorStore(database, () => new Date('2026-12-13T10:04:00.000Z'));
  const reclaimed = await reclaimingStore.claimEvent('event_001', 'worker_b', '2026-12-13T10:05:00.000Z');
  assert.equal(reclaimed?.lockedBy, 'worker_b');
  assert.equal(reclaimed?.attempt, 2);
});

test('failed storage transactions do not leave partial project writes', async () => {
  const database = new InMemoryOrchestratorDatabase();
  const store = new OrchestratorStore(database);
  database.failNextTransaction(new Error('simulated transaction failure'));
  await assert.rejects(store.createProject(project('project_001')), /simulated transaction failure/);
  assert.equal(await store.getProject('project_001', 'user_owner_01'), null);
});
