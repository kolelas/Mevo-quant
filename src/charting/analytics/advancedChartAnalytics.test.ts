import assert from 'node:assert/strict';
import test from 'node:test';
import { buildVolumeAtPriceProfile, createHeikinAshiBars } from './advancedChartAnalytics';

const bars = [
  { time: 1, open: 10, high: 13, low: 9, close: 12, volume: 100 },
  { time: 2, open: 12, high: 14, low: 11, close: 13, volume: 200 },
  { time: 3, open: 13, high: 15, low: 12, close: 14, volume: 300 },
];

test('Heikin-Ashi transform preserves source metadata and does not mutate input', () => {
  const original = structuredClone(bars);
  const transformed = createHeikinAshiBars(bars);
  assert.deepEqual(bars, original);
  assert.equal(transformed.length, bars.length);
  assert.equal(transformed[0].close, 11);
  assert.equal(transformed[0].open, 11);
  assert.equal(transformed[1].open, 11);
  assert.equal(transformed[1].high, 14);
  assert.equal(transformed[1].low, 11);
  assert.equal(transformed[2].time, 3);
});

test('volume-at-price profile allocates candle volume and identifies one point of control', () => {
  const profile = buildVolumeAtPriceProfile(bars, 6);
  assert.equal(profile.length, 6);
  assert.equal(profile.reduce((sum, bin) => sum + bin.volume, 0), 600);
  assert.equal(profile.filter((bin) => bin.isPointOfControl).length, 1);
  assert.equal(profile.find((bin) => bin.isPointOfControl)?.volume, 300);
  assert.ok(profile.every((bin) => bin.high >= bin.low));
});

test('empty volume profile is empty and invalid bin counts are rejected', () => {
  assert.deepEqual(buildVolumeAtPriceProfile([]), []);
  assert.throws(() => buildVolumeAtPriceProfile(bars, 1), /between 2 and 100/);
  const flat = buildVolumeAtPriceProfile([{ time: 1, open: 10, high: 10, low: 10, close: 10, volume: 5 }], 4);
  assert.ok(flat.every((bin) => bin.high > bin.low));
  assert.equal(flat.reduce((sum, bin) => sum + bin.volume, 0), 5);
});
