import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SimulatedFixtureAdapter,
  createSimulatedChartingGateway,
  SIMULATED_FIXTURE_PROVIDER,
} from './chartingSimulatedProvider';

const adapter = new SimulatedFixtureAdapter();

test('fixture provides deterministic, clearly labelled simulated bars for all asset classes', async () => {
  for (const assetClass of ['stocks', 'forex', 'crypto', 'commodities'] as const) {
    const request = {
      assetClass, symbol: 'DEMO-1', mode: 'simulated' as const,
      from: 1_700_000_000_000, to: 1_700_036_000_000, interval: '1h',
    };
    const first = await adapter.getHistoricalBars(request);
    const second = await adapter.getHistoricalBars(request);
    assert.ok(first.length > 0);
    assert.deepEqual(first, second);
    assert.ok(first.every((bar) =>
      bar.sourceProviderId === SIMULATED_FIXTURE_PROVIDER.id &&
      bar.dataMode === 'simulated' &&
      bar.assetClass === assetClass
    ));
  }
});

test('fixture rejects requests that try to label synthetic data as historical', async () => {
  await assert.rejects(() => adapter.getHistoricalBars({
    assetClass: 'forex', symbol: 'EURUSD', mode: 'historical',
    from: 1_700_000_000_000, to: 1_700_003_600_000, interval: '1h',
  }), /only serves explicitly simulated/);
});

test('fixture enforces interval format and limits response size', async () => {
  await assert.rejects(() => adapter.getHistoricalBars({
    assetClass: 'stocks', symbol: 'DEMO', mode: 'simulated',
    from: 1_700_000_000_000, to: 1_700_003_600_000, interval: 'bad',
  }), /Unsupported interval/);
  const bars = await adapter.getHistoricalBars({
    assetClass: 'crypto', symbol: 'DEMO', mode: 'simulated',
    from: 1_600_000_000_000, to: 1_700_000_000_000, interval: '1m',
  });
  assert.equal(bars.length, 500);
});

test('factory registers the fixture in the shared Gateway', async () => {
  const gateway = createSimulatedChartingGateway();
  const result = await gateway.getHistoricalBars({
    assetClass: 'commodities', symbol: 'DEMO-XAU', mode: 'simulated',
    from: 1_700_000_000_000, to: 1_700_003_600_000, interval: '1h',
  });
  assert.equal(result.providerId, SIMULATED_FIXTURE_PROVIDER.id);
  assert.ok(result.bars.length > 0);
});
