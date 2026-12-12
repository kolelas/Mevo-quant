/**
 * MEVO Charting Data Gateway foundation.
 *
 * This module contains provider-neutral contracts and deterministic source
 * selection only. It deliberately does not connect to brokers or external
 * market-data services. Live/realtime access remains disabled until provider
 * permissions, age-appropriate product scope, and operational controls are
 * separately approved.
 */

export type ChartingAssetClass = 'stocks' | 'forex' | 'crypto' | 'commodities';
export type ChartingDataMode = 'simulated' | 'historical' | 'delayed' | 'realtime';
export type ProviderKind = 'independent' | 'broker';
export type ProviderHealth = 'healthy' | 'degraded' | 'offline' | 'unknown';

export interface ProviderPermissions {
  /** Permission for MEVO to display this provider's data in the chart UI. */
  display: boolean;
  /** Permission to redistribute the data to other MEVO users. */
  redistribution: boolean;
}

export interface ProviderQuota {
  /** Remaining units in the active quota window; null means provider did not publish a limit. */
  remaining: number | null;
  /** Quota reset timestamp in ISO 8601 format, when known. */
  resetsAt?: string;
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
  /** Optional allow-list. Omit to indicate provider-wide symbol coverage. */
  symbols?: string[];
  permissions: ProviderPermissions;
  quota: ProviderQuota;
}

export interface ChartingDataRequest {
  assetClass: ChartingAssetClass;
  symbol: string;
  mode: ChartingDataMode;
  /** Set true when the result will be shown to users beyond the account owner. */
  requiresRedistributionPermission?: boolean;
}

export type ProviderSkipReason =
  | 'disabled'
  | 'unhealthy'
  | 'asset_class_unsupported'
  | 'mode_unsupported'
  | 'symbol_unsupported'
  | 'display_permission_missing'
  | 'redistribution_permission_missing'
  | 'quota_exhausted';

export interface ProviderSelection {
  provider: DataProviderDescriptor | null;
  skipped: Array<{ providerId: string; reason: ProviderSkipReason }>;
}

export interface NormalizedOhlcvBar {
  /** Unix timestamp in milliseconds, aligned to the bar open time. */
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

export interface DataProviderAdapter {
  readonly descriptor: DataProviderDescriptor;
  getHistoricalBars(
    request: ChartingDataRequest & { from: number; to: number; interval: string }
  ): Promise<NormalizedOhlcvBar[]>;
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
    else if (provider.health !== 'healthy') reason = 'unhealthy';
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

  eligible.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
  return { provider: eligible[0] ?? null, skipped };
}

/** Realtime is intentionally off in this foundation build. */
export const CHARTING_DATA_GATEWAY_POLICY = Object.freeze({
  realtimeEnabled: false,
  brokerConnectionsEnabled: false,
  orderExecutionEnabled: false,
  allowedInitialModes: ['simulated', 'historical'] as const,
  supportedAssetClasses: ['stocks', 'forex', 'crypto', 'commodities'] as const,
});
