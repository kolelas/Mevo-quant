import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProjectSetupPayload, validateProjectSetupDraft } from './projectSetup';

const validDraft = {
  name: 'Gold Trend Strategy',
  description: 'A strategy development and research project.',
  projectType: 'strategy' as const,
  autonomyMode: 'full-auto' as const,
  existingProject: false,
};

test('project setup accepts a complete draft and preserves the selected starting terminal', () => {
  const result = validateProjectSetupDraft(validDraft);
  assert.equal(result.valid, true);
  assert.deepEqual(buildProjectSetupPayload(validDraft, 'charts'), {
    ...validDraft,
    startTerminal: 'charts',
  });
});

test('project setup rejects missing project name and description', () => {
  const result = validateProjectSetupDraft({ ...validDraft, name: ' ', description: '' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Project name is required.'));
  assert.ok(result.errors.includes('Project description is required.'));
});

test('project setup requires an explicit autonomy mode and valid project type', () => {
  const result = validateProjectSetupDraft({ ...validDraft, autonomyMode: 'unrestricted', projectType: 'bot' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes('Choose Full AI Autonomy or Approval Mode.'));
  assert.ok(result.errors.includes('Choose a supported project type.'));
});

test('existing project setup preserves assessment-first intent and the customer autonomy choice', () => {
  const draft = { ...validDraft, existingProject: true, autonomyMode: 'approval-required' as const };
  const payload = buildProjectSetupPayload(draft, 'strategy-lab');
  assert.equal(payload.existingProject, true);
  assert.equal(payload.autonomyMode, 'approval-required');
  assert.equal(payload.startTerminal, 'strategy-lab');
});
