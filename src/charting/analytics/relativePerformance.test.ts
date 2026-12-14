import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRelativePerformance } from './relativePerformance';

test('rebases each symbol to 100 and calculates return relative to benchmark', () => {
  const result = buildRelativePerformance([
    { symbol: 'AAA', bars: [{ time: 1, close: 10 }, { time: 2, close: 12 }, { time: 3, close: 11 }] },
    { symbol: 'BBB', bars: [{ time: 1, close: 20 }, { time: 2, close: 22 }, { time: 3, close: 24 }] },
  ], 'AAA');
  assert.deepEqual(result.timestamps, [1, 2, 3]);
  assert.equal(result.series[0].points[0].value, 100);
  assert.ok(Math.abs(result.series[0].totalReturnPct - 10) < 1e-9);
  assert.ok(Math.abs(result.series[1].totalReturnPct - 20) < 1e-9);
  assert.ok(Math.abs(result.series[1].relativeReturnPct - 10) < 1e-9);
  assert.ok(Math.abs(result.series[0].maxDrawdownPct - 8.3333333333) < 0.00001);
});

test('aligns symbols only on common timestamps', () => {
  const result = buildRelativePerformance([
    { symbol: 'AAA', bars: [{ time: 1, close: 10 }, { time: 2, close: 11 }, { time: 3, close: 12 }] },
    { symbol: 'BBB', bars: [{ time: 2, close: 20 }, { time: 3, close: 22 }, { time: 4, close: 23 }] },
  ], 'AAA');
  assert.deepEqual(result.timestamps, [2, 3]);
  assert.equal(result.series[0].points[0].value, 100);
});

test('returns an empty comparison when benchmark is missing or fewer than two common bars exist', () => {
  assert.equal(buildRelativePerformance([], 'AAA').series.length, 0);
  const result = buildRelativePerformance([
    { symbol: 'AAA', bars: [{ time: 1, close: 10 }] },
    { symbol: 'BBB', bars: [{ time: 1, close: 20 }] },
  ], 'AAA');
  assert.equal(result.series.length, 0);
});

test('ignores invalid closes and duplicate symbols', () => {
  const result = buildRelativePerformance([
    { symbol: 'AAA', bars: [{ time: 1, close: 10 }, { time: 2, close: 11 }] },
    { symbol: 'AAA', bars: [{ time: 1, close: 50 }, { time: 2, close: 60 }] },
    { symbol: 'BBB', bars: [{ time: 1, close: 10 }, { time: 2, close: 12 }, { time: 3, close: 0 }] },
  ], 'AAA');
  assert.equal(result.series.length, 2);
  assert.ok(Math.abs(result.series[0].totalReturnPct - 10) < 1e-9);
  assert.ok(Math.abs(result.series[1].totalReturnPct - 20) < 1e-9);
});
