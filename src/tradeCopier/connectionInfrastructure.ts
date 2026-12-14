export type ConnectionProviderId = 'mt5-demo' | 'ctrader-demo' | 'sandbox';
export type OfflineConnectionCheck = {
  id: string;
  providerId: ConnectionProviderId;
  providerLabel: string;
  checkedAt: string;
  status: 'SIMULATED_ONLY';
  transport: 'LOCAL_ADAPTER';
  networkRequests: 0;
  accountDataRead: false;
  orderChannelAvailable: false;
  message: string;
};

export const OFFLINE_CONNECTION_POLICY = Object.freeze({
  environment: 'OFFLINE_DEVELOPMENT' as const,
  networkAllowed: false as const,
  credentialsAllowed: false as const,
  accountDataAllowed: false as const,
  orderTransmissionAllowed: false as const,
});

export const OFFLINE_CONNECTION_ADAPTERS = [
  { id: 'mt5-demo', label: 'MetaTrader 5 · Demo adapter', description: 'Local adapter contract for a future MT5 integration.', capabilities: ['Profile metadata schema', 'Symbol label mapping', 'Local health contract'] },
  { id: 'ctrader-demo', label: 'cTrader · Demo adapter', description: 'Local adapter contract for a future cTrader integration.', capabilities: ['Profile metadata schema', 'Symbol label mapping', 'Local health contract'] },
  { id: 'sandbox', label: 'Generic sandbox adapter', description: 'Provider-neutral contract for isolated test fixtures.', capabilities: ['Fixture validation', 'Schema compatibility', 'Local health contract'] },
] as const;

export function runOfflineConnectionCheck(providerId: string, checkedAt = new Date()): OfflineConnectionCheck {
  const adapter = OFFLINE_CONNECTION_ADAPTERS.find(item => item.id === providerId);
  if (!adapter) throw new Error('Unknown offline adapter.');
  return {
    id: 'LOCAL-CHECK-' + adapter.id + '-' + checkedAt.getTime(),
    providerId: adapter.id,
    providerLabel: adapter.label,
    checkedAt: checkedAt.toISOString(),
    status: 'SIMULATED_ONLY',
    transport: 'LOCAL_ADAPTER',
    networkRequests: 0,
    accountDataRead: false,
    orderChannelAvailable: false,
    message: 'Local adapter contract passed. No external service was contacted.',
  };
}

export function assertOfflineConnectionPolicy(): typeof OFFLINE_CONNECTION_POLICY {
  if (OFFLINE_CONNECTION_POLICY.networkAllowed || OFFLINE_CONNECTION_POLICY.credentialsAllowed ||
      OFFLINE_CONNECTION_POLICY.accountDataAllowed || OFFLINE_CONNECTION_POLICY.orderTransmissionAllowed) {
    throw new Error('Offline connection policy must remain locked.');
  }
  return OFFLINE_CONNECTION_POLICY;
}

export function sanitizeOfflineConnectionChecks(value: unknown): OfflineConnectionCheck[] {
  if (!Array.isArray(value)) return [];
  const allowed = new Map(OFFLINE_CONNECTION_ADAPTERS.map(adapter => [adapter.id, adapter.label]));
  return value.filter((item): item is OfflineConnectionCheck => {
    if (!item || typeof item !== 'object') return false;
    const check = item as Partial<OfflineConnectionCheck>;
    return typeof check.id === 'string' && check.id.length <= 120 &&
      typeof check.providerId === 'string' && allowed.has(check.providerId as ConnectionProviderId) &&
      check.providerLabel === allowed.get(check.providerId as ConnectionProviderId) &&
      typeof check.checkedAt === 'string' && Number.isFinite(Date.parse(check.checkedAt)) &&
      check.status === 'SIMULATED_ONLY' && check.transport === 'LOCAL_ADAPTER' &&
      check.networkRequests === 0 && check.accountDataRead === false &&
      check.orderChannelAvailable === false && typeof check.message === 'string' &&
      check.message.length <= 240;
  }).slice(0, 20);
}
