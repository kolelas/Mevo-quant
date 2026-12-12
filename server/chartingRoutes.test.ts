import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createChartingRouter, parseChartingBarsQuery } from './chartingRoutes';

test('accepts supported simulated chart query values and defaults the bar count', () => {
  assert.deepEqual(parseChartingBarsQuery({
    assetClass: 'forex',
    symbol: 'eurusd',
    timeframe: '1h',
  }), {
    assetClass: 'forex',
    symbol: 'EURUSD',
    timeframe: '1h',
    limit: 240,
  });
});

test('accepts bounded Vela history ranges', () => {
  assert.deepEqual(parseChartingBarsQuery({
    assetClass: 'crypto',
    symbol: 'BTCUSD',
    timeframe: '15m',
    from: '1700000000000',
    to: '1700009000000',
    limit: '60',
  }), {
    assetClass: 'crypto',
    symbol: 'BTCUSD',
    timeframe: '15m',
    from: 1700000000000,
    to: 1700009000000,
    limit: 60,
  });
});

test('rejects unsupported asset classes, symbols, timeframes and invalid ranges', () => {
  assert.equal(parseChartingBarsQuery({ assetClass: 'options', symbol: 'ABC', timeframe: '1h' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'stocks', symbol: 'AAPL<script>', timeframe: '1h' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'crypto', symbol: 'BTCUSD', timeframe: '10s' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'crypto', symbol: 'BTCUSD', from: 'bad' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'crypto', symbol: 'BTCUSD', limit: '501' }), null);
  assert.equal(parseChartingBarsQuery({ assetClass: 'crypto', symbol: 'BTCUSD', from: '1700000000000', to: '1600000000000' }), null);
});

test('defaults an omitted timeframe to one hour', () => {
  assert.deepEqual(parseChartingBarsQuery({
    assetClass: 'commodities',
    symbol: 'XAUUSD',
  }), {
    assetClass: 'commodities',
    symbol: 'XAUUSD',
    timeframe: '1h',
    limit: 240,
  });
});

test('Charting API returns clearly labelled simulated OHLCV bars for a ranged request', async () => {
  const app = express();
  app.use('/api/v1/charting', createChartingRouter());
  const server = app.listen(0);
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const response = await fetch(
      `http://127.0.0.1:${address.port}/api/v1/charting/bars?assetClass=forex&symbol=EURUSD&timeframe=1h&limit=48`
    );
    assert.equal(response.status, 200);
    const payload = await response.json() as {
      dataMode: string;
      providerId: string;
      notice: string;
      bars: Array<{ timestamp: number; open: number; high: number; low: number; close: number; dataMode: string }>;
    };
    assert.equal(payload.dataMode, 'simulated');
    assert.match(payload.notice, /not live or historical/);
    assert.ok(payload.providerId);
    assert.ok(payload.bars.length > 0);
    assert.ok(payload.bars.length <= 48);
    assert.ok(payload.bars.every((bar) =>
      bar.dataMode === 'simulated' &&
      bar.high >= Math.max(bar.open, bar.close) &&
      bar.low <= Math.min(bar.open, bar.close)
    ));
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
