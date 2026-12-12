import test from 'node:test';
import assert from 'node:assert/strict';
import { MevoSimulatedProvider } from './MevoSimulatedProvider';

test('lists supported symbols across all four educational asset classes', async () => {
  const provider = new MevoSimulatedProvider();
  const symbols = await provider.listSymbols();
  assert.equal(symbols.length, 16);
  assert.ok(symbols.some((symbol) => symbol.ticker === 'EURUSD' && symbol.type === 'forex'));
  assert.ok(symbols.some((symbol) => symbol.ticker === 'AAPL' && symbol.type === 'stocks'));
  assert.ok(symbols.some((symbol) => symbol.ticker === 'BTCUSD' && symbol.type === 'crypto'));
  assert.ok(symbols.some((symbol) => symbol.ticker === 'XAUUSD' && symbol.type === 'commodities'));
});

test('exposes MEVO simulated provider capabilities without a live stream', () => {
  const provider = new MevoSimulatedProvider();
  assert.deepEqual(provider.info().capabilities, {
    enumerate: true,
    stream: false,
    symbolInfo: false,
  });
  assert.deepEqual(provider.info().supportedTimeframes, ['1', '5', '15', '60', '240', 'D', 'W']);
});

test('maps timeframe and range into the MEVO simulated API and returns OHLCV bars', async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = '';
  globalThis.fetch = async (input: RequestInfo | URL) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify({
      providerId: 'mevo-simulated-fixture',
      notice: 'Synthetic demonstration values.',
      bars: [{
        timestamp: 1700000000000,
        open: 100,
        high: 105,
        low: 98,
        close: 103,
        volume: 1200,
      }],
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    const provider = new MevoSimulatedProvider();
    const bars = await provider.getBars('EURUSD', '60', {
      from: 1699990000000,
      to: 1700005000000,
      limit: 48,
    });
    const url = new URL(requestedUrl, 'https://mevo.test');
    assert.equal(url.pathname, '/api/v1/charting/bars');
    assert.equal(url.searchParams.get('assetClass'), 'forex');
    assert.equal(url.searchParams.get('symbol'), 'EURUSD');
    assert.equal(url.searchParams.get('timeframe'), '1h');
    assert.equal(url.searchParams.get('from'), '1699990000000');
    assert.equal(url.searchParams.get('to'), '1700005000000');
    assert.equal(url.searchParams.get('limit'), '48');
    assert.deepEqual(bars, [{
      time: 1700000000000,
      open: 100,
      high: 105,
      low: 98,
      close: 103,
      volume: 1200,
    }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('returns no bars for symbols that are not in the simulated catalogue', async () => {
  const provider = new MevoSimulatedProvider();
  assert.deepEqual(await provider.getBars('UNKNOWN', '60', { limit: 10 }), []);
});
