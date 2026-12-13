import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isAllowedWorkflowTransition,
  validateProjectEvent,
  validateProjectRecord,
} from './contracts';

const validProject = {
  id: 'project_12345678',
  ownerId: 'user_12345678',
  name: 'Gold Trend Strategy',
  projectType: 'strategy',
  description: 'A multi-timeframe strategy research project.',
  startTerminal: 'charts',
  currentTerminal: 'strategy-lab',
  autonomyMode: 'approval-required',
  onboardingState: 'new',
  workflowState: 'queued',
  currentVersionId: 'version_0001',
  revision: 1,
  createdAt: '2026-12-13T10:00:00.000Z',
  updatedAt: '2026-12-13T10:00:00.000Z',
};

test('project record validator accepts a complete canonical project record', () => {
  const result = validateProjectRecord(validProject);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  assert.deepEqual(result.errors, []);
});

test('project record validator requires owner, identity and current version', () => {
  const { ownerId: _ownerId, id: _id, currentVersionId: _versionId, ...incomplete } = validProject;
  const result = validateProjectRecord(incomplete);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.path === 'id'));
  assert.ok(result.errors.some((error) => error.path === 'ownerId'));
  assert.ok(result.errors.some((error) => error.path === 'currentVersionId'));
});

test('project record validator rejects unknown autonomy and onboarding states', () => {
  const result = validateProjectRecord({
    ...validProject,
    autonomyMode: 'unrestricted',
    onboardingState: 'ready-to-modify',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.path === 'autonomyMode'));
  assert.ok(result.errors.some((error) => error.path === 'onboardingState'));
});

test('event validator accepts a version-bound idempotent project event', () => {
  const result = validateProjectEvent({
    id: 'event_12345678',
    projectId: validProject.id,
    projectVersionId: 'version_0001',
    eventType: 'terminal.handoff.requested',
    payload: { targetTerminal: 'quant-lab', jobType: 'backtest' },
    status: 'queued',
    idempotencyKey: 'project_12345678:version_0001:research_001',
    attempt: 0,
    createdAt: '2026-12-13T10:01:00.000Z',
  });
  assert.equal(result.valid, true, JSON.stringify(result.errors));
});

test('event validator rejects missing version identity and idempotency key', () => {
  const result = validateProjectEvent({
    id: 'event_12345678',
    projectId: validProject.id,
    eventType: 'terminal.handoff.requested',
    payload: {},
    status: 'queued',
    attempt: 0,
    createdAt: '2026-12-13T10:01:00.000Z',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.path === 'projectVersionId'));
  assert.ok(result.errors.some((error) => error.path === 'idempotencyKey'));
});

test('workflow state transitions allow approval waits and safe retries only', () => {
  assert.equal(isAllowedWorkflowTransition('queued', 'running'), true);
  assert.equal(isAllowedWorkflowTransition('running', 'waiting-approval'), true);
  assert.equal(isAllowedWorkflowTransition('waiting-approval', 'queued'), true);
  assert.equal(isAllowedWorkflowTransition('failed', 'queued'), true);
  assert.equal(isAllowedWorkflowTransition('completed', 'running'), false);
  assert.equal(isAllowedWorkflowTransition('cancelled', 'queued'), false);
  assert.equal(isAllowedWorkflowTransition('queued', 'completed'), false);
});
