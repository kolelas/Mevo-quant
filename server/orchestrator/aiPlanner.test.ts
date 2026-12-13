import test from 'node:test';
import assert from 'node:assert/strict';
import { generateProjectPlan, ProjectPlannerError } from './aiPlanner';

const project = {
  id: 'p1', ownerId: 'u1', name: 'Research', projectType: 'strategy' as const,
  description: 'Historical research', startTerminal: 'charts' as const, currentTerminal: 'charts' as const,
  autonomyMode: 'full-auto' as const, onboardingState: 'new' as const, workflowState: 'queued' as const,
  currentVersionId: 'v1', revision: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
};

test('planner reports a stable configuration error when Gemini key is absent', async () => {
  const previous = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    await assert.rejects(
      () => generateProjectPlan(project, { prompt: 'Create a historical research plan.' }),
      (error: unknown) => error instanceof ProjectPlannerError && error.code === 'AI_KEY_MISSING',
    );
  } finally {
    if (previous !== undefined) process.env.GEMINI_API_KEY = previous;
  }
});

test('planner rejects underspecified prompts before calling Gemini', async () => {
  await assert.rejects(
    () => generateProjectPlan(project, { prompt: 'short' }),
    (error: unknown) => error instanceof ProjectPlannerError && error.code === 'INVALID_PLAN_PROMPT',
  );
});
