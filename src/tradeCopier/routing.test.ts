import assert from 'node:assert/strict';
import test from 'node:test';
import { removeDestinationMapping, updateDestinationMapping } from './routing';

test('destination mapping changes only the selected destination', () => {
  const initial = { A: true, B: false, C: true };
  assert.deepEqual(updateDestinationMapping(initial, 'B', true), { A: true, B: true, C: true });
  assert.deepEqual(initial, { A: true, B: false, C: true });
});

test('destination mapping can be disabled independently', () => {
  assert.deepEqual(updateDestinationMapping({ A: true, B: true }, 'A', false), { A: false, B: true });
});

test('removing a destination removes only its mapping', () => {
  assert.deepEqual(removeDestinationMapping({ A: true, B: false }, 'A'), { B: false });
});

test('blank destination identifiers are ignored', () => {
  const current = { A: true };
  assert.equal(updateDestinationMapping(current, ' ', false), current);
});
