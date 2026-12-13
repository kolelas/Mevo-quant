import test from 'node:test';
import assert from 'node:assert/strict';
import { commitDrawingHistory, redoDrawingHistory, undoDrawingHistory, type DrawingHistory } from './drawingHistory';

test('a new drawing edit records the current snapshot and clears redo history', () => {
  const initial: DrawingHistory<string[]> = { past: [], future: [['redo']] };
  assert.deepEqual(commitDrawingHistory(initial, ['before'], ['after']), { past: [['before']], future: [] });
});

test('undo and redo restore drawing snapshots in the correct order', () => {
  const initial: DrawingHistory<string[]> = { past: [['first']], future: [] };
  const undone = undoDrawingHistory(initial, ['second']);
  assert.deepEqual(undone, { history: { past: [], future: [['second']] }, value: ['first'] });
  assert.deepEqual(redoDrawingHistory(undone!.history, undone!.value), { history: { past: [['first']], future: [] }, value: ['second'] });
});

test('undo and redo are safe when their respective stacks are empty', () => {
  const empty: DrawingHistory<number> = { past: [], future: [] };
  assert.equal(undoDrawingHistory(empty, 1), null);
  assert.equal(redoDrawingHistory(empty, 1), null);
});

test('history retains at most forty undo snapshots', () => {
  let history: DrawingHistory<number> = { past: [], future: [] };
  for (let value = 0; value < 45; value++) history = commitDrawingHistory(history, value, value + 1);
  assert.equal(history.past.length, 40);
});
