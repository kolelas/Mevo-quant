import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulatedBars } from './createSimulatedBars';

test('creates the requested number of chronologically ordered synthetic bars', () => {
  const bars = createSimulatedBars('EURUSD', '1h', 180, 1_700_000_000_000);
  assert.equal(bars.length, 180);
  assert.ok(bars.every((bar, index) => index === 0 || bar.time > bars[index - 1].time));
  assert.equal(bars[179].time, Math.floor(1_700_000_000_000 / 3_600_000) * 3_600_000);
});

test('produces valid OHLC ranges and finite volume values', () => {
  const bars = createSimulatedBars('XAUUSD', '15m', 90, 1_700_000_000_000);
  for (const bar of bars) {
    assert.ok(Number.isFinite(bar.open) && Number.isFinite(bar.high));
    assert.ok(Number.isFinite(bar.low) && Number.isFinite(bar.close));
    assert.ok(bar.low <= Math.min(bar.open, bar.close));
    assert.ok(bar.high >= Math.max(bar.open, bar.close));
    assert.ok(Number.isFinite(bar.volume) && bar.volume >= 0);
  }
});

test('returns repeatable fixture values for the same symbol and time window', () => {
  assert.deepEqual(
    createSimulatedBars('BTCUSD', '5m', 30, 1_700_000_000_000),
    createSimulatedBars('BTCUSD', '5m', 30, 1_700_000_000_000),
  );
  assert.notDeepEqual(
    createSimulatedBars('BTCUSD', '5m', 30, 1_700_000_000_000),
    createSimulatedBars('ETHUSD', '5m', 30, 1_700_000_000_000),
  );
});

test('rejects unsupported timeframes and invalid bar limits', () => {
  assert.throws(() => createSimulatedBars('EURUSD', '2h'));
  assert.throws(() => createSimulatedBars('EURUSD', '1h', 0));
  assert.throws(() => createSimulatedBars('EURUSD', '1h', 501));
});


test('overlapping windows preserve identical synthetic candles by timestamp', () => {
  const interval = 60_000;
  const end = 1_700_000_000_000;
  const earlier = createSimulatedBars('EURUSD', '1m', 3, end);
  const later = createSimulatedBars('EURUSD', '1m', 3, end + interval);
  assert.deepEqual(earlier[2], later[1]);
  assert.deepEqual(earlier[1], later[0]);
});
