/**
 * MEVO Charting Data Gateway.
 *
 * Provider-neutral registry, quota accounting, health tracking and historical
 * fallback orchestration. This build ships with a deterministic educational
 * fixture source only. It does not connect to external providers or brokers.
 */

export type ChartingAssetClass = 'stocks' | 'forex' | 'crypto' | 'commodities';
export type ChartingDataMode = 'simulated' | 'historical' | 'delayed' | 'realtime';
export type ProviderKind = 'independent' | 'broker';
export type ProviderHealth = 'healthy' | 'degraded' | 'offline' | 'unknown';

export interface ProviderPermissions {
  display: boolean;
  redistribution: boolean;
}

export interface ProviderQuota {
  /** Remaining units in the active quota window; null means unmetered/unknown. */
  remaining: number | null;
  resetsAt?: string;
  /** Optional configured window length, in milliseconds. */
  windowMs?: number;
  /** Maximum units allowed per window. */
  limit?: number;
}

export interface DataProviderDescriptor {
  id: string;
  name: string;
  kind: ProviderKind;
  enabled: boolean;
  priority: number;
  health: ProviderHealth;
  assetClasses: ChartingAssetClass[];
  modes: ChartingDataMode[];
  symbols?: string[];
  permissions: ProviderPermissions;
  quota: ProviderQuota;
}

export interface ChartingDataRequest {
  assetClass: ChartingAssetClass;
  symbol: string;
  mode: ChartingDataMode;
  requiresRedistributionPermission?: boolean;
}

export type ProviderSkipReason =
  | 'disabled' | 'unhealthy' | 'asset_class_unsupported' | 'mode_unsupported'
  | 'symbol_unsupported' | 'display_permission_missing'
  | 'redistribution_permission_missing' | 'quota_exhausted';

export interface ProviderSelection {
  provider: DataProviderDescriptor | null;
  skipped: Array<{ providerId: string; reason: ProviderSkipReason }>;
}

export interface NormalizedOhlcvBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
  symbol: string;
  assetClass: ChartingAssetClass;
  sourceProviderId: string;
  dataMode: ChartingDataMode;
}

export interface HistoricalBarsRequest extends ChartingDataRequest {
  from: number;
  to: number;
  interval: string;
}

export interface DataProviderAdapter {
  readonly descriptor: DataProviderDescriptor;
  getHistoricalBars(request: HistoricalBarsRequest): Promise<NormalizedOhlcvBar[]>;
}

export function selectDataProvider(
  request: ChartingDataRequest,
  providers: DataProviderDescriptor[]
): ProviderSelection {
  const skipped: ProviderSelection['skipped'] = [];
  const eligible: DataProviderDescriptor[] = [];

  for (const provider of providers) {
    let reason: ProviderSkipReason | undefined;
    if (!provider.enabled) reason = 'disabled';
    else if (provider.health === 'offline' || provider.health === 'unknown') reason = 'unhealthy';
    else if (!provider.assetClasses.includes(request.assetClass)) reason = 'asset_class_unsupported';
    else if (!provider.modes.includes(request.mode)) reason = 'mode_unsupported';
    else if (provider.symbols && !provider.symbols.includes(request.symbol)) reason = 'symbol_unsupported';
    else if (!provider.permissions.display) reason = 'display_permission_missing';
    else if (request.requiresRedistributionPermission && !provider.permissions.redistribution) {
      reason = 'redistribution_permission_missing';
    } else if (provider.quota.remaining !== null && provider.quota.remaining <= 0) {
      reason = 'quota_exhausted';
    }
    if (reason) skipped.push({ providerId: provider.id, reason });
    else eligible.push(provider);
  }

  eligible.sort((a, b) => Number(a.health === 'degraded') - Number(b.health === 'degraded') || a.priority - b.priority || a.id.localeCompare(b.id));
  return { provider: eligible[0] ?? null, skipped };
}

export interface QuotaSnapshot {
  used: number;
  remaining: number | null;
  resetsAt: string | null;
}

interface QuotaState {
  windowStartedAt: number;
  used: number;
}

/** In-memory quota accounting. Persist this behind a shared store before multi-instance deployment. */
export class ProviderQuotaTracker {
  private readonly states = new Map<string, QuotaState>();

  constructor(private readonly now: () => number = Date.now) {}

  snapshot(provider: DataProviderDescriptor): QuotaSnapshot {
    const limit = provider.quota.limit;
    const windowMs = provider.quota.windowMs;
    if (limit === undefined || windowMs === undefined || limit < 0 || windowMs <= 0) {
      return { used: 0, remaining: provider.quota.remaining, resetsAt: provider.quota.resetsAt ?? null };
    }

    const current = this.getCurrentState(provider.id, windowMs);
    return {
      used: current.used,
      remaining: Math.max(0, limit - current.used),
      resetsAt: new Date(current.windowStartedAt + windowMs).toISOString(),
    };
  }

  consume(provider: DataProviderDescriptor, units = 1): boolean {
    if (!Number.isFinite(units) || units <= 0) throw new Error('Quota units must be a positive finite number.');
    const limit = provider.quota.limit;
    const windowMs = provider.quota.windowMs;
    if (limit === undefined || windowMs === undefined || limit < 0 || windowMs <= 0) {
      if (provider.quota.remaining === null) return true;
      if (provider.quota.remaining < units) return false;
      provider.quota.remaining -= units;
      return true;
    }

    const state = this.getCurrentState(provider.id, windowMs);
    if (state.used + units > limit) return false;
    state.used += units;
    return true;
  }

  private getCurrentState(providerId: string, windowMs: number): QuotaState {
    const now = this.now();
    const existing = this.states.get(providerId);
    if (!existing || now >= existing.windowStartedAt + windowMs) {
      const fresh = { windowStartedAt: now, used: 0 };
      this.states.set(providerId, fresh);
      return fresh;
    }
    return existing;
  }
}

export interface ProviderHealthSnapshot {
  health: ProviderHealth;
  consecutiveFailures: number;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
}

interface HealthState extends ProviderHealthSnapshot {}

export class ProviderHealthMonitor {
  private readonly states = new Map<string, HealthState>();

  constructor(private readonly failureThreshold = 2) {
    if (!Number.isInteger(failureThreshold) || failureThreshold < 1) {
      throw new Error('Failure threshold must be a positive integer.');
    }
  }

  recordProbeSuccess(providerId: string): void {\n    this.recordSuccess(providerId);\n  }\n\n  recordSuccess(providerId: string): void {
    this.states.set(providerId, {
      health: 'healthy',
      consecutiveFailures: 0,
      lastSuccessAt: new Date().toISOString(),
      lastFailureAt: this.states.get(providerId)?.lastFailureAt ?? null,
    });
  }

  recordFailure(providerId: string): void {
    const previous = this.states.get(providerId);
    const failures = (previous?.consecutiveFailures ?? 0) + 1;
    this.states.set(providerId, {
      health: failures >= this.failureThreshold ? 'offline' : 'degraded',
      consecutiveFailures: failures,
      lastSuccessAt: previous?.lastSuccessAt ?? null,
      lastFailureAt: new Date().toISOString(),
    });
  }

  snapshot(providerId: string): ProviderHealthSnapshot {
    return this.states.get(providerId) ?? {
      health: 'unknown', consecutiveFailures: 0, lastSuccessAt: null, lastFailureAt: null,
    };
  }
}

export interface GatewayResult {
  bars: NormalizedOhlcvBar[];
  providerId: string;
  attempts: Array<{ providerId: string; outcome: 'success' | 'failed'; reason?: string }>;
}

export class ChartingDataGateway {
  private readonly adapters = new Map<string, DataProviderAdapter>();

  constructor(
    private readonly quotas = new ProviderQuotaTracker(),
    private readonly health = new ProviderHealthMonitor()
  ) {}

  register(adapter: DataProviderAdapter): void {
    const id = adapter.descriptor.id.trim();
    if (!id) throw new Error('Provider id is required.');
    if (this.adapters.has(id)) throw new Error(`Provider "${id}" is already registered.`);
    this.adapters.set(id, adapter);
  }

  listProviders(): DataProviderDescriptor[] {
    return [...this.adapters.values()].map(({ descriptor }) => {
      const quota = this.quotas.snapshot(descriptor);
      const health = this.health.snapshot(descriptor.id);
      return {
        ...descriptor,
        health: health.health === 'unknown' ? descriptor.health : health.health,
        quota: { ...descriptor.quota, remaining: quota.remaining, resetsAt: quota.resetsAt ?? undefined },
      };
    });
  }

  getProviderHealth(providerId: string): ProviderHealthSnapshot {
    return this.health.snapshot(providerId);
  }

  async getHistoricalBars(request: HistoricalBarsRequest): Promise<GatewayResult> {
    if (request.mode !== 'historical' && request.mode !== 'simulated') {
      throw new Error('This gateway build only permits simulated and historical educational data.');
    }
    if (!Number.isFinite(request.from) || !Number.isFinite(request.to) || request.from >= request.to) {
      throw new Error('A valid historical time range is required.');
    }
    if (!request.symbol.trim() || !request.interval.trim()) throw new Error('Symbol and interval are required.');

    const attempts: GatewayResult['attempts'] = [];
    const tried = new Set<string>();

    while (true) {
      const candidates = this.listProviders().filter((p) => !tried.has(p.id));
      const selection = selectDataProvider(request, candidates);
      if (!selection.provider) break;
      const adapter = this.adapters.get(selection.provider.id);
      if (!adapter) break;
      tried.add(selection.provider.id);

      if (!this.quotas.consume(adapter.descriptor)) {
        attempts.push({ providerId: adapter.descriptor.id, outcome: 'failed', reason: 'quota_exhausted' });
        continue;
      }

      try {
        const bars = await adapter.getHistoricalBars(request);
        validateBars(bars, request, adapter.descriptor.id);
        this.health.recordSuccess(adapter.descriptor.id);
        attempts.push({ providerId: adapter.descriptor.id, outcome: 'success' });
        return { bars, providerId: adapter.descriptor.id, attempts };
      } catch (error) {
        this.health.recordFailure(adapter.descriptor.id);
        attempts.push({
          providerId: adapter.descriptor.id,
          outcome: 'failed',
          reason: error instanceof Error ? error.message : 'Provider request failed.',
        });
      }
    }

    throw new Error(`No eligible data provider returned valid bars. Attempts: ${JSON.stringify(attempts)}`);
  }
}

function validateBars(bars: NormalizedOhlcvBar[], request: HistoricalBarsRequest, providerId: string): void {
  if (!Array.isArray(bars) || bars.length === 0) throw new Error('Provider returned no bars.');
  let previousTimestamp = -Infinity;
  for (const bar of bars) {
    const values = [bar.timestamp, bar.open, bar.high, bar.low, bar.close];
    if (!values.every(Number.isFinite)) throw new Error('Provider returned non-finite OHLC values.');
    if (bar.timestamp < request.from || bar.timestamp > request.to) throw new Error('Provider returned a bar outside the requested time range.');
    if (bar.low > bar.high || bar.low > Math.min(bar.open, bar.close) || bar.high < Math.max(bar.open, bar.close)) {
      throw new Error('Provider returned an invalid OHLC range.');
    }
    if (bar.timestamp <= previousTimestamp) throw new Error('Provider bars must be strictly chronological and unique.');
    if (bar.symbol !== request.symbol || bar.assetClass !== request.assetClass) {
      throw new Error('Provider returned a mismatched instrument.');
    }
    if (bar.sourceProviderId !== providerId || bar.dataMode !== request.mode) {
      throw new Error('Provider returned incorrect source or data-mode metadata.');
    }
    if (bar.volume !== null && (!Number.isFinite(bar.volume) || bar.volume < 0)) {
      throw new Error('Provider returned invalid volume.');
    }
    previousTimestamp = bar.timestamp;
  }
}

/** Realtime and broker connections remain deliberately disabled. */
export const CHARTING_DATA_GATEWAY_POLICY = Object.freeze({
  realtimeEnabled: false,
  brokerConnectionsEnabled: false,
  orderExecutionEnabled: false,
  allowedInitialModes: ['simulated', 'historical'] as const,
  supportedAssetClasses: ['stocks', 'forex', 'crypto', 'commodities'] as const,
});
