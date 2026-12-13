import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateIndicator, getIndicatorSeries, INDICATOR_CATALOG, simpleMovingAverage, exponentialMovingAverage, type IndicatorBar } from './indicatorEngine';
import { buildIndicatorBandPaths } from './indicatorRendering';
import { isIndicatorSeriesVisible, toggleIndicatorVisibility } from './indicatorVisibility';

const bars: IndicatorBar[] = Array.from({ length: 40 }, (_, i) => ({
  open: 100 + i,
  high: 102 + i,
  low: 99 + i,
  close: 101 + i,
  volume: 1000 + i * 10,
}));

test('indicator catalogue has unique IDs and honest availability states', () => {
  const ids = INDICATOR_CATALOG.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(INDICATOR_CATALOG.some((item) => item.status === 'available'));
  assert.ok(INDICATOR_CATALOG.some((item) => item.status === 'in-development'));
});

test('simple and exponential averages seed at the first complete period', () => {
  assert.deepEqual(simpleMovingAverage([1, 2, 3, 4], 3), [null, null, 2, 3]);
  assert.deepEqual(exponentialMovingAverage([1, 2, 3, 4], 3), [null, null, 2, 3]);
});

test('trend and volatility calculations return aligned output series', () => {
  for (const id of ['sma', 'ema', 'smma', 'lwma', 'bollinger', 'envelopes', 'atr', 'adx', 'standard-deviation'] as const) {
    const output = calculateIndicator(id, bars, { period: 5 });
    assert.ok(Object.keys(output).length > 0, id + ' should return output');
    for (const series of Object.values(output)) assert.equal(series.length, bars.length, id + ' output length');
  }
});

test('momentum and volume calculations return aligned output series', () => {
  for (const id of ['rsi', 'macd', 'stochastic', 'cci', 'momentum', 'roc', 'williams-r', 'obv', 'mfi'] as const) {
    const output = calculateIndicator(id, bars, { period: 5, fast: 3, slow: 7, signal: 3, kPeriod: 5, dPeriod: 3, slowing: 2 });
    assert.ok(Object.keys(output).length > 0, id + ' should return output');
    for (const series of Object.values(output)) assert.equal(series.length, bars.length, id + ' output length');
  }
});

test('RSI remains bounded between zero and one hundred', () => {
  const values = calculateIndicator('rsi', bars, { period: 7 }).value;
  assert.ok(values.filter((value): value is number => value !== null).every((value) => value >= 0 && value <= 100));
});

test('unimplemented catalog entries are not falsely exposed as available', () => {
  const inDevelopment = INDICATOR_CATALOG.filter((item) => item.status === 'in-development');
  assert.deepEqual(inDevelopment.map((item) => item.id), ['parabolic-sar', 'ichimoku', 'awesome-oscillator', 'acceleration-oscillator', 'alligator', 'fractals']);
});


test('multi-line indicators expose every populated output line in stable order', () => {
  const envelopes = getIndicatorSeries(calculateIndicator('envelopes', bars, { period: 5, percent: 1 }));
  assert.deepEqual(envelopes.map(([key]) => key), ['middle', 'upper', 'lower']);
  const bands = getIndicatorSeries(calculateIndicator('bollinger', bars, { period: 5, deviation: 2 }));
  assert.deepEqual(bands.map(([key]) => key), ['middle', 'upper', 'lower']);
  assert.ok(envelopes.every(([, values]) => values.length === bars.length));
});

test('indicator band renderer builds a closed polygon between upper and lower series', () => {
  const paths = buildIndicatorBandPaths([12, 13, 14], [8, 9, 10], 0, 3, (i) => i * 10, (v) => 100 - v);
  assert.deepEqual(paths, ['M 0,88 L 10,87 L 20,86 L 20,90 L 10,91 L 0,92 Z']);
});

test('indicator band renderer splits at missing or non-finite values', () => {
  const paths = buildIndicatorBandPaths([12, 13, null, 15, 16, Number.NaN], [8, 9, 10, 11, 12, 13], 0, 6, (i) => i, (v) => v);
  assert.equal(paths.length, 2);
  assert.equal(paths[0], 'M 0,12 L 1,13 L 1,9 L 0,8 Z');
  assert.equal(paths[1], 'M 3,15 L 4,16 L 4,12 L 3,11 Z');
});

test('indicator band renderer respects the visible chart range', () => {
  const paths = buildIndicatorBandPaths([10, 11, 12, 13], [6, 7, 8, 9], 1, 3, (i) => i, (v) => v);
  assert.deepEqual(paths, ['M 1,11 L 2,12 L 2,8 L 1,7 Z']);
});

test('indicator visibility toggles independently and preserves other series', () => {
  const hidden = toggleIndicatorVisibility({}, 'study:macd:signal');
  assert.equal(isIndicatorSeriesVisible(hidden, 'study:macd:signal'), false);
  assert.equal(isIndicatorSeriesVisible(hidden, 'study:macd:line'), true);
  const restored = toggleIndicatorVisibility(hidden, 'study:macd:signal');
  assert.equal(isIndicatorSeriesVisible(restored, 'study:macd:signal'), true);
});

test('indicator visibility defaults to visible for legacy workspaces without saved state', () => {
  assert.equal(isIndicatorSeriesVisible({}, 'study:rsi:value'), true);
});


test('MACD signal line uses EMA smoothing after its first complete signal period', () => {
  const sample: IndicatorBar[] = [100, 102, 101, 105, 103, 108, 107, 111].map((close, index) => ({
    open: close - 0.5, high: close + 1, low: close - 1, close, volume: 100 + index,
  }));
  const output = calculateIndicator('macd', sample, { fast: 2, slow: 3, signal: 2 });
  const firstLineIndex = output.line.findIndex((value) => value !== null);
  const firstSignalIndex = firstLineIndex + 1;
  assert.ok(firstLineIndex >= 0);
  assert.equal(output.signal[firstSignalIndex - 1], null);
  const seed = ((output.line[firstSignalIndex - 1] as number) + (output.line[firstSignalIndex] as number)) / 2;
  assert.ok(Math.abs((output.signal[firstSignalIndex] as number) - seed) < 1e-10);
  const alpha = 2 / 3;
  const expectedNext = (output.line[firstSignalIndex + 1] as number) * alpha + seed * (1 - alpha);
  assert.ok(Math.abs((output.signal[firstSignalIndex + 1] as number) - expectedNext) < 1e-10);
});
