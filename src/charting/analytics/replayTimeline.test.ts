import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceReplayIndex, getReplayWindow } from './replayTimeline';

test('replay window tracks the selected bar and caps its history length', () => {
  assert.deepEqual(getReplayWindow(59, 180, 120), { start: 0, end: 60 });
  assert.deepEqual(getReplayWindow(150, 180, 120), { start: 31, end: 151 });
  assert.deepEqual(getReplayWindow(999, 180, 120), { start: 60, end: 180 });
});

test('replay window handles empty datasets and negative positions', () => {
  assert.deepEqual(getReplayWindow(0, 0), { start: 0, end: 0 });
  assert.deepEqual(getReplayWindow(-50, 10), { start: 0, end: 1 });
});

test('replay stepping is bounded at both ends', () => {
  assert.equal(advanceReplayIndex(5, 180), 6);
  assert.equal(advanceReplayIndex(179, 180), 179);
  assert.equal(advanceReplayIndex(0, 180, -1), 0);
  assert.equal(advanceReplayIndex(10, 180, 4), 14);
});

test('invalid replay dimensions are rejected', () => {
  assert.throws(() => getReplayWindow(0, -1), /non-negative integer/);
  assert.throws(() => getReplayWindow(0, 10, 0), /positive integer/);
  assert.throws(() => advanceReplayIndex(0, 0), /at least one bar/);
});
