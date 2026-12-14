import assert from 'node:assert/strict';
import test from 'node:test';
import { validateWorkspace } from './workspace';

const profiles = [
  { id: 'SRC-1', name: 'Source', role: 'Source' as const, status: 'Ready' as const },
  { id: 'DST-1', name: 'Destination', role: 'Destination' as const, status: 'Ready' as const },
];
const valid = { profiles, mapping: { 'DST-1': true }, maxDestinations: 3, dailyLimit: 2 };

test('accepts a ready source and an enabled ready destination', () => {
  assert.deepEqual(validateWorkspace(valid), []);
});

test('requires an active source profile', () => {
  assert.ok(validateWorkspace({ ...valid, profiles: profiles.map(p => ({ ...p, status: 'Paused' as const })) }).some(x => x.includes('source')));
});

test('requires an enabled ready destination', () => {
  assert.ok(validateWorkspace({ ...valid, mapping: {} }).some(x => x.includes('destination')));
});

test('rejects destination count above configured cap', () => {
  const many = [...profiles, { id: 'DST-2', name: 'Destination 2', role: 'Destination' as const, status: 'Ready' as const }];
  assert.ok(validateWorkspace({ ...valid, profiles: many, maxDestinations: 1 }).some(x => x.includes('profile cap')));
});

test('rejects invalid, infinite and out-of-range thresholds', () => {
  for (const dailyLimit of [Number.NaN, Number.POSITIVE_INFINITY, 0, 5.1]) {
    assert.ok(validateWorkspace({ ...valid, dailyLimit }).some(x => x.includes('Daily limit')));
  }
});
