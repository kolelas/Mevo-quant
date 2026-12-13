import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateProjectAction } from './autonomyPolicy';

const evaluate = (
  mode: string | undefined,
  action: Parameters<typeof evaluateProjectAction>[0]['action'],
  onboardingState: Parameters<typeof evaluateProjectAction>[0]['onboardingState'] = 'assessed',
) => evaluateProjectAction({ mode, action, onboardingState });

test('Full AI mode allows routine work, source changes and version creation', () => {
  assert.equal(evaluate('full-auto', 'routine-processing').decision, 'allow');
  assert.equal(evaluate('full-auto', 'source-modification').decision, 'allow');
  assert.equal(evaluate('full-auto', 'version-acceptance').decision, 'allow');
  assert.equal(evaluate('full-auto', 'terminal-delegation').decision, 'allow');
});

test('Approval mode allows routine work but pauses for material project changes', () => {
  assert.equal(evaluate('approval-required', 'routine-processing').decision, 'allow');
  assert.equal(evaluate('approval-required', 'terminal-delegation').decision, 'allow');
  assert.equal(evaluate('approval-required', 'source-modification').decision, 'require-approval');
  assert.equal(evaluate('approval-required', 'version-acceptance').decision, 'require-approval');
});

test('an existing project awaiting assessment cannot be modified in either autonomy mode', () => {
  assert.equal(evaluate('full-auto', 'source-modification', 'assessment-required').decision, 'deny');
  assert.equal(evaluate('approval-required', 'source-modification', 'assessment-required').decision, 'deny');
  assert.equal(evaluate('full-auto', 'existing-project-assessment', 'assessment-required').decision, 'allow');
});

test('destructive replacement and live brokerage execution are always denied', () => {
  assert.equal(evaluate('full-auto', 'destructive-replacement').decision, 'deny');
  assert.equal(evaluate('approval-required', 'destructive-replacement').decision, 'deny');
  assert.equal(evaluate('full-auto', 'live-brokerage-execution').decision, 'deny');
});

test('missing or unknown autonomy mode fails closed to approval-required behavior', () => {
  assert.equal(evaluate(undefined, 'source-modification').decision, 'require-approval');
  assert.equal(evaluate('unrestricted', 'source-modification').decision, 'require-approval');
  assert.equal(evaluate(undefined, 'routine-processing').decision, 'allow');
});
