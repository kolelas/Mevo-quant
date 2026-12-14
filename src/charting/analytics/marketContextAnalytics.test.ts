import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRelativeStrength, calculateSeasonality } from './marketContextAnalytics';

test('ranks aligned symbols by relative return and positive-bar participation', () => {
  const bars = (factor: number) => [1, 2, 3, 4, 5].map((time) => ({ time, close: 100 + time * factor }));
  const result = calculateRelativeStrength([{ symbol: 'BASE', bars: bars(1) }, { symbol: 'FAST', bars: bars(2) }], 'BASE', 2);
  assert.equal(result[0].symbol, 'FAST');
  assert.equal(result[0].rank, 1);
  assert.equal(result[0].positiveBarsPct, 100);
  assert.ok(result[0].relativePct > 0);
});

test('returns empty strength when common history is insufficient', () => {
  assert.deepEqual(calculateRelativeStrength([], 'BASE'), []);
  assert.deepEqual(calculateRelativeStrength([{ symbol: 'BASE', bars: [{ time: 1, close: 10 }] }], 'BASE', 2), []);
});

test('groups close changes by UTC hour and weekday', () => {
  const bars = [
    { time: Date.UTC(2026, 0, 5, 9), close: 100 },
    { time: Date.UTC(2026, 0, 5, 10), close: 101 },
    { time: Date.UTC(2026, 0, 6, 10), close: 100 },
    { time: Date.UTC(2026, 0, 6, 11), close: 102 },
  ];
  const hourly = calculateSeasonality(bars, 'hour');
  assert.deepEqual(hourly.map((b) => b.label), ['10:00 UTC', '11:00 UTC']);
  assert.equal(hourly[0].observations, 2);
  assert.equal(hourly[0].positivePct, 50);
  assert.deepEqual(calculateSeasonality(bars, 'weekday').map((b) => b.label), ['Mon', 'Tue']);
});
