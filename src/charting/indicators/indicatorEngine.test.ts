import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateIndicator, getIndicatorSeries, INDICATOR_CATALOG, simpleMovingAverage, exponentialMovingAverage, type IndicatorBar } from './indicatorEngine';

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
