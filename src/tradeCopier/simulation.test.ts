import assert from 'node:assert/strict';
import test from 'node:test';
import { runLocalSimulation } from './simulation';
const profiles = [
  { id: 'SRC-1', name: 'Sample source', role: 'Source' as const, status: 'Ready' as const },
  { id: 'DST-1', name: 'Destination one', role: 'Destination' as const, status: 'Ready' as const },
  { id: 'DST-2', name: 'Destination two', role: 'Destination' as const, status: 'Paused' as const },
];
const base = { profiles, mapping: { 'DST-1': true, 'DST-2': true }, paused: false, requireReview: false, maxDestinations: 3 };
test('creates deterministic local preview outcomes', () => {
  const result = runLocalSimulation(base);
  assert.equal(result.sampleId, 'SAMPLE-EURUSD-001');
  assert.equal(result.destinations[0].decision, 'PREVIEW READY');
  assert.equal(result.destinations[1].decision, 'FILTERED');
  assert.equal(result.summary.previewReady, 1);
  assert.equal(result.summary.filtered, 1);
});
test('holds enabled destinations for review when required', () => {
  assert.equal(runLocalSimulation({ ...base, requireReview: true }).destinations[0].decision, 'NEEDS REVIEW');
});
test('marks every destination paused when simulation is paused', () => {
  assert.ok(runLocalSimulation({ ...base, paused: true }).destinations.every(row => row.decision === 'PAUSED'));
});
test('filters a destination when its local mapping is disabled', () => {
  assert.equal(runLocalSimulation({ ...base, mapping: { 'DST-1': false } }).destinations[0].decision, 'FILTERED');
});
test('blocks previews when source or destination topology is invalid', () => {
  const noSource = runLocalSimulation({ ...base, profiles: profiles.filter(profile => profile.role !== 'Source') });
  assert.equal(noSource.destinations[0].decision, 'CONFIGURATION BLOCKED');
  assert.equal(runLocalSimulation({ ...base, maxDestinations: 1 }).destinations[0].decision, 'CONFIGURATION BLOCKED');
});
