import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DataProviderAdapter, DataProviderDescriptor, HistoricalBarsRequest,
  NormalizedOhlcvBar, selectDataProvider, CHARTING_DATA_GATEWAY_POLICY,
  ProviderQuotaTracker, ProviderHealthMonitor, ChartingDataGateway,
} from './chartingDataGateway';

function provider(overrides: Partial<DataProviderDescriptor> = {}): DataProviderDescriptor {
  return {
    id: 'provider-a', name: 'Provider A', kind: 'independent', enabled: true,
    priority: 10, health: 'healthy',
    assetClasses: ['stocks', 'forex', 'crypto', 'commodities'],
    modes: ['simulated', 'historical'], permissions: { display: true, redistribution: true },
    quota: { remaining: 100 }, ...overrides,
  };
}

function request(overrides: Partial<HistoricalBarsRequest> = {}): HistoricalBarsRequest {
  return {
    assetClass: 'forex', symbol: 'EURUSD', mode: 'historical',
    from: 1_700_000_000_000, to: 1_700_003_600_000, interval: '1h', ...overrides,
  };
}

function bars(req: HistoricalBarsRequest, providerId: string): NormalizedOhlcvBar[] {
  return [{
    timestamp: req.from + 60_000, open: 1.1, high: 1.2, low: 1.0, close: 1.15,
    volume: 12, symbol: req.symbol, assetClass: req.assetClass,
    sourceProviderId: providerId, dataMode: req.mode,
  }];
}

function adapter(descriptor: DataProviderDescriptor, getBars: (req: HistoricalBarsRequest) => Promise<NormalizedOhlcvBar[]>): DataProviderAdapter {
  return { descriptor, getHistoricalBars: getBars };
}

test('selects the lowest-priority-number eligible provider', () => {
  const result = selectDataProvider(request(), [provider({ id: 'second', priority: 20 }), provider({ id: 'first', priority: 1 })]);
  assert.equal(result.provider?.id, 'first');
  assert.deepEqual(result.skipped, []);
});

test('skips unhealthy, exhausted and disabled providers before selecting a fallback', () => {
  const result = selectDataProvider(request({ mode: 'historical' }), [
    provider({ id: 'offline', health: 'offline', priority: 1 }),
    provider({ id: 'empty', quota: { remaining: 0 }, priority: 2 }),
    provider({ id: 'disabled', enabled: false, priority: 3 }),
    provider({ id: 'fallback', priority: 4 }),
  ]);
  assert.equal(result.provider?.id, 'fallback');
  assert.deepEqual(result.skipped.map((item) => item.reason), ['unhealthy', 'quota_exhausted', 'disabled']);
});

test('requires display and redistribution permissions when requested', () => {
  const result = selectDataProvider(request({ requiresRedistributionPermission: true }), [
    provider({ id: 'no-display', permissions: { display: false, redistribution: true } }),
    provider({ id: 'no-redistribution', permissions: { display: true, redistribution: false } }),
  ]);
  assert.equal(result.provider, null);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['display_permission_missing', 'redistribution_permission_missing']);
});

test('enforces asset class, mode and symbol coverage', () => {
  const result = selectDataProvider(request({ assetClass: 'commodities', symbol: 'XAUUSD' }), [
    provider({ id: 'wrong-asset', assetClasses: ['stocks'] }),
    provider({ id: 'wrong-mode', modes: ['simulated'] }),
    provider({ id: 'wrong-symbol', symbols: ['EURUSD'] }),
  ]);
  assert.equal(result.provider, null);
  assert.deepEqual(result.skipped.map((item) => item.reason), ['asset_class_unsupported', 'mode_unsupported', 'symbol_unsupported']);
});

test('quota tracker enforces and resets a configured window', () => {
  let now = 1_000;
  const tracker = new ProviderQuotaTracker(() => now);
  const p = provider({ quota: { remaining: null, limit: 2, windowMs: 1_000 } });
  assert.equal(tracker.consume(p), true);
  assert.equal(tracker.consume(p), true);
  assert.equal(tracker.consume(p), false);
  assert.equal(tracker.snapshot(p).remaining, 0);
  now = 2_001;
  assert.equal(tracker.consume(p), true);
  assert.equal(tracker.snapshot(p).remaining, 1);
});

test('health monitor degrades and then marks a failing provider offline', () => {
  const monitor = new ProviderHealthMonitor(2);
  monitor.recordFailure('p1');
  assert.equal(monitor.snapshot('p1').health, 'degraded');
  monitor.recordFailure('p1');
  assert.equal(monitor.snapshot('p1').health, 'offline');
  monitor.recordSuccess('p1');
  assert.equal(monitor.snapshot('p1').health, 'healthy');
  assert.equal(monitor.snapshot('p1').consecutiveFailures, 0);
});

test('gateway falls back after a provider failure and validates source metadata', async () => {
  const gateway = new ChartingDataGateway();
  gateway.register(adapter(provider({ id: 'primary', priority: 1 }), async () => { throw new Error('fixture unavailable'); }));
  gateway.register(adapter(provider({ id: 'secondary', priority: 2 }), async (req) => bars(req, 'secondary')));
  const result = await gateway.getHistoricalBars(request());
  assert.equal(result.providerId, 'secondary');
  assert.deepEqual(result.attempts.map((item) => item.outcome), ['failed', 'success']);
});

test('gateway rejects malformed provider data and tries the next source', async () => {
  const gateway = new ChartingDataGateway();
  gateway.register(adapter(provider({ id: 'bad', priority: 1 }), async (req) => [{
    ...bars(req, 'bad')[0], high: 0.9,
  }]));
  gateway.register(adapter(provider({ id: 'good', priority: 2 }), async (req) => bars(req, 'good')));
  const result = await gateway.getHistoricalBars(request());
  assert.equal(result.providerId, 'good');
  assert.equal(result.attempts[0].outcome, 'failed');
});


test('degraded providers can be retried behind healthy providers and recover after success', async () => {
  const gateway = new ChartingDataGateway();
  const flaky = provider({ id: 'flaky', priority: 1 });
  const stable = provider({ id: 'stable', priority: 2 });
  gateway.register(adapter(flaky, async () => { throw new Error('temporary failure'); }));
  gateway.register(adapter(stable, async (req) => bars(req, 'stable')));

  const first = await gateway.getHistoricalBars(request());
  assert.equal(first.providerId, 'stable');
  assert.equal(gateway.getProviderHealth('flaky').health, 'degraded');

  const retryGateway = new ChartingDataGateway();
  retryGateway.register(adapter(flaky, async (req) => bars(req, 'flaky')));
  const recovered = await retryGateway.getHistoricalBars(request());
  assert.equal(recovered.providerId, 'flaky');
  assert.equal(retryGateway.getProviderHealth('flaky').health, 'healthy');
});

test('gateway refuses delayed or realtime requests in this build', async () => {
  const gateway = new ChartingDataGateway();
  await assert.rejects(() => gateway.getHistoricalBars(request({ mode: 'realtime' })), /only permits simulated and historical/);
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.realtimeEnabled, false);
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.brokerConnectionsEnabled, false);
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.orderExecutionEnabled, false);
});
