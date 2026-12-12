import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChartingBarsQuery } from './chartingRoutes';

test('accepts supported simulated chart query values', () => {
  assert.deepEqual(parseChartingBarsQuery({
    assetClass: 'forex',
    symbol: 'eurusd',
    timeframe: '1h',
  }), {
    assetClass: 'forex',
    symbol: 'EURUSD',
    timeframe: '1h',
  });
});

test('rejects unsupported asset classes, symbols and timeframes', () => {
  assert.equal(parseChartingBarsQuery({ assetClass: 'options', symbol: 'ABC', timeframe: '1h' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'stocks', symbol: 'AAPL<script>', timeframe: '1h' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'crypto', symbol: 'BTCUSD', timeframe: '10s' }), null);
});

test('defaults an omitted timeframe to one hour', () => {
  assert.deepEqual(parseChartingBarsQuery({
    assetClass: 'commodities',
    symbol: 'XAUUSD',
  }), {
    assetClass: 'commodities',
    symbol: 'XAUUSD',
    timeframe: '1h',
  });
});
