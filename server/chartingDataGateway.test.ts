import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DataProviderDescriptor,
  selectDataProvider,
  CHARTING_DATA_GATEWAY_POLICY,
} from './chartingDataGateway';

function provider(overrides: Partial<DataProviderDescriptor> = {}): DataProviderDescriptor {
  return {
    id: 'provider-a',
    name: 'Provider A',
    kind: 'independent',
    enabled: true,
    priority: 10,
    health: 'healthy',
    assetClasses: ['stocks', 'forex', 'crypto', 'commodities'],
    modes: ['simulated', 'historical', 'delayed'],
    permissions: { display: true, redistribution: true },
    quota: { remaining: 100 },
    ...overrides,
  };
}

test('selects the lowest-priority-number eligible provider', () => {
  const result = selectDataProvider(
    { assetClass: 'forex', symbol: 'EURUSD', mode: 'historical' },
    [provider({ id: 'second', priority: 20 }), provider({ id: 'first', priority: 1 })]
  );
  assert.equal(result.provider?.id, 'first');
  assert.deepEqual(result.skipped, []);
});

test('skips unhealthy, exhausted and disabled providers before selecting a fallback', () => {
  const result = selectDataProvider(
    { assetClass: 'crypto', symbol: 'BTCUSD', mode: 'historical' },
    [
      provider({ id: 'offline', health: 'offline', priority: 1 }),
      provider({ id: 'empty', quota: { remaining: 0 }, priority: 2 }),
      provider({ id: 'disabled', enabled: false, priority: 3 }),
      provider({ id: 'fallback', priority: 4 }),
    ]
  );
  assert.equal(result.provider?.id, 'fallback');
  assert.deepEqual(result.skipped.map((item) => item.reason), [
    'unhealthy',
    'quota_exhausted',
    'disabled',
  ]);
});

test('does not select providers without display or required redistribution permission', () => {
  const result = selectDataProvider(
    {
      assetClass: 'stocks',
      symbol: 'AAPL',
      mode: 'historical',
      requiresRedistributionPermission: true,
    },
    [
      provider({ id: 'no-display', permissions: { display: false, redistribution: true } }),
      provider({ id: 'no-redistribution', permissions: { display: true, redistribution: false } }),
    ]
  );
  assert.equal(result.provider, null);
  assert.deepEqual(result.skipped.map((item) => item.reason), [
    'display_permission_missing',
    'redistribution_permission_missing',
  ]);
});

test('enforces asset class, mode and symbol coverage', () => {
  const result = selectDataProvider(
    { assetClass: 'commodities', symbol: 'XAUUSD', mode: 'historical' },
    [
      provider({ id: 'wrong-asset', assetClasses: ['stocks'] }),
      provider({ id: 'wrong-mode', modes: ['delayed'] }),
      provider({ id: 'wrong-symbol', symbols: ['EURUSD'] }),
    ]
  );
  assert.equal(result.provider, null);
  assert.deepEqual(result.skipped.map((item) => item.reason), [
    'asset_class_unsupported',
    'mode_unsupported',
    'symbol_unsupported',
  ]);
});

test('keeps realtime, broker connections and order execution disabled in the foundation', () => {
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.realtimeEnabled, false);
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.brokerConnectionsEnabled, false);
  assert.equal(CHARTING_DATA_GATEWAY_POLICY.orderExecutionEnabled, false);
  assert.deepEqual(CHARTING_DATA_GATEWAY_POLICY.allowedInitialModes, ['simulated', 'historical']);
});
