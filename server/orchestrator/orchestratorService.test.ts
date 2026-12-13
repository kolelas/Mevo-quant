import test from 'node:test';
import assert from 'node:assert/strict';
import { OrchestratorService } from './orchestratorService';
import { InMemoryOrchestratorDatabase, OrchestratorStore, OrchestratorStoreError } from './orchestratorStore';

function createService() {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase(), () => new Date('2026-12-13T11:00:00.000Z'));
  let nextId = 0;
  const service = new OrchestratorService(store, {
    now: () => new Date('2026-12-13T11:00:00.000Z'),
    createId: (prefix) => `${prefix}_${String(++nextId).padStart(4, '0')}`,
  });
  return { store, service };
}

const actor = { id: 'user_owner_01' };
const projectInput = (startTerminal: 'charts' | 'strategy-lab' | 'quant-lab', existingProject = false) => ({
  name: 'Gold Trend Strategy', projectType: 'strategy' as const, description: 'Research project',
  startTerminal, autonomyMode: 'approval-required' as const, existingProject,
});

test('a customer can create a canonical project from any connected starting terminal', async () => {
  const { service } = createService();
  for (const terminal of ['charts', 'strategy-lab', 'quant-lab'] as const) {
    const project = await service.createProject(projectInput(terminal), actor);
    assert.equal(project.startTerminal, terminal);
    assert.equal(project.ownerId, actor.id);
    assert.ok(project.currentVersionId);
  }
});

test('semi-finished projects require assessment before project actions', async () => {
  const { service, store } = createService();
  const project = await service.createProject(projectInput('strategy-lab', true), actor);
  assert.equal(project.onboardingState, 'assessment-required');
  await assert.rejects(
    service.requestProjectAction(project.id, { action: 'source-modification', expectedVersionId: project.currentVersionId, requestId: 'req_001' }, actor),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'INVALID_STATE',
  );
  const assessed = await service.assessExistingProject(project.id, { summary: 'Source inspected; parameter map incomplete.' }, actor);
  assert.equal(assessed.onboardingState, 'assessed');
  assert.equal((await store.listProjectEvents(project.id)).some((event) => event.eventType === 'project.assessment.completed'), true);
});

test('approval mode creates an approval request and pauses the project workflow', async () => {
  const { service, store } = createService();
  const project = await service.createProject(projectInput('charts'), actor);
  const result = await service.requestProjectAction(project.id, {
    action: 'source-modification', expectedVersionId: project.currentVersionId, requestId: 'req_002',
  }, actor);
  assert.equal(result.decision.decision, 'require-approval');
  assert.equal(result.event.eventType, 'approval.requested');
  assert.equal(result.project.workflowState, 'waiting-approval');
  assert.equal((await store.listProjectEvents(project.id)).length, 2);
});

test('full AI mode queues permitted work and stale project versions are rejected', async () => {
  const { service } = createService();
  const project = await service.createProject({ ...projectInput('quant-lab'), autonomyMode: 'full-auto' }, actor);
  const result = await service.requestProjectAction(project.id, {
    action: 'source-modification', expectedVersionId: project.currentVersionId, requestId: 'req_003',
  }, actor);
  assert.equal(result.decision.decision, 'allow');
  assert.equal(result.event.eventType, 'project.action.requested');
  await assert.rejects(
    service.recordTerminalEvent(project.id, {
      eventId: 'event_stale', projectVersionId: 'version_old', eventType: 'terminal.completed',
      idempotencyKey: 'stale_result_001', payload: { summary: 'stale result' },
    }, actor),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'VERSION_CONFLICT',
  );
});

test('project autonomy can be changed explicitly with optimistic revision checking', async () => {
  const { service } = createService();
  const project = await service.createProject(projectInput('charts'), actor);
  const updated = await service.updateAutonomy(project.id, 'full-auto', project.revision, actor);
  assert.equal(updated.autonomyMode, 'full-auto');
  await assert.rejects(
    service.updateAutonomy(project.id, 'approval-required', project.revision, actor),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'VERSION_CONFLICT',
  );
});

test('terminal handoff requests are bound to the current version and queued for the target terminal', async () => {
  const { service, store } = createService();
  const project = await service.createProject({ ...projectInput('charts'), autonomyMode: 'full-auto' }, actor);
  const handoff = await service.requestTerminalHandoff(project.id, {
    targetTerminal: 'quant-lab', jobType: 'backtest', expectedVersionId: project.currentVersionId,
    requestId: 'handoff_001', payload: { symbol: 'XAUUSD', timeframe: 'M15' },
  }, actor);
  assert.equal(handoff.event.eventType, 'terminal.handoff.requested');
  assert.equal(handoff.event.status, 'queued');
  assert.equal(handoff.event.payload.targetTerminal, 'quant-lab');
  assert.equal((await store.listQueuedEvents()).some((event) => event.id === handoff.event.id), true);
});


test('approval mode records one explicit plan decision and queues only the accepted workflow for later execution', async () => {
  const { service, store } = createService();
  const project = await service.createProject(projectInput('charts'), actor);
  const draft = {
    summary: 'A structured historical research plan.',
    assumptions: ['Historical data is available.'],
    milestones: [{
      id: 'milestone-1', title: 'Define scope', description: 'Define the test scope.',
      category: 'requirements' as const, terminal: 'strategy-lab' as const,
      deliverables: ['Scope document'], acceptanceCriteria: ['Scope is measurable'],
    }],
    risks: [], openQuestions: [], model: 'test-model',
  };
  const proposed = await service.recordProjectPlan(project.id, draft, actor);
  assert.equal(proposed.plan.status, 'ready-for-review');
  const decided = await service.decideProjectPlan(project.id, proposed.plan.id, 'accepted', actor);
  assert.equal(decided.event.eventType, 'approval.accepted');
  assert.equal(decided.project.workflowState, 'queued');
  await assert.rejects(
    service.decideProjectPlan(project.id, proposed.plan.id, 'rejected', actor),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'CONFLICT',
  );
  const timeline = await store.listProjectEvents(project.id);
  assert.equal(timeline.some((event) => event.eventType === 'approval.accepted' && event.payload.planId === proposed.plan.id), true);
});

test('plan decisions reject stale versions and do not run in full-auto mode', async () => {
  const { service } = createService();
  const project = await service.createProject({ ...projectInput('charts'), autonomyMode: 'full-auto' }, actor);
  const draft = {
    summary: 'A structured historical research plan.',
    assumptions: [], risks: [], openQuestions: [], model: 'test-model',
    milestones: [{
      id: 'milestone-1', title: 'Define scope', description: 'Define test scope.',
      category: 'requirements' as const, terminal: 'strategy-lab' as const,
      deliverables: ['Scope'], acceptanceCriteria: ['Scope defined'],
    }],
  };
  const proposed = await service.recordProjectPlan(project.id, draft, actor);
  await assert.rejects(
    service.decideProjectPlan(project.id, proposed.plan.id, 'accepted', actor),
    (error: unknown) => error instanceof OrchestratorStoreError && error.code === 'INVALID_STATE',
  );
});
