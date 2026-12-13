import {
  ChartingDataGateway,
  DataProviderAdapter,
  DataProviderDescriptor,
  HistoricalBarsRequest,
  NormalizedOhlcvBar,
} from './chartingDataGateway';

/**
 * Deterministic synthetic OHLCV fixture for UI development and automated tests.
 * Values are invented demo values, not observed or historical market prices.
 */
export const SIMULATED_FIXTURE_PROVIDER: DataProviderDescriptor = {
  id: 'mevo-simulated-fixture',
  name: 'MEVO Simulated Fixture',
  kind: 'independent',
  enabled: true,
  priority: 1,
  health: 'healthy',
  assetClasses: ['stocks', 'forex', 'crypto', 'commodities'],
  modes: ['simulated'],
  permissions: { display: true, redistribution: true },
  quota: { remaining: null },
};

function hashSymbol(symbol: string): number {
  let hash = 2166136261;
  for (const character of symbol.toUpperCase()) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function intervalMilliseconds(interval: string): number {
  const match = /^(\d+)(m|h|d|w)$/i.exec(interval.trim());
  if (!match) throw new Error('Unsupported interval. Use values such as 5m, 1h, 1d or 1w.');
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multiplier = unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : unit === 'd' ? 86_400_000 : 604_800_000;
  const result = amount * multiplier;
  if (!Number.isSafeInteger(result) || result <= 0) throw new Error('Invalid interval.');
  return result;
}

export class SimulatedFixtureAdapter implements DataProviderAdapter {
  readonly descriptor = SIMULATED_FIXTURE_PROVIDER;

  async getHistoricalBars(request: HistoricalBarsRequest): Promise<NormalizedOhlcvBar[]> {
    if (request.mode !== 'simulated') {
      throw new Error('The fixture provider only serves explicitly simulated data.');
    }
    const step = intervalMilliseconds(request.interval);
    const first = Math.ceil(request.from / step) * step;
    const count = Math.min(500, Math.floor((request.to - first) / step) + 1);
    if (count <= 0) return [];

    const seed = hashSymbol(request.symbol);
    const base = 20 + (seed % 9000) / 100;
    const output: NormalizedOhlcvBar[] = [];

    // Use the absolute timeframe bucket so the same timestamp always maps to
    // the same synthetic candle, regardless of the requested window.
    const priceAt = (barIndex: number) => Math.max(
      0.0001,
      base
        + Math.sin((barIndex + (seed % 97)) / 5.5) * base * 0.002
        + Math.cos((barIndex + (seed % 53)) / 13) * base * 0.0007,
    );

    for (let index = 0; index < count; index += 1) {
      const timestamp = first + index * step;
      const barIndex = timestamp / step;
      const open = priceAt(barIndex - 1);
      const close = priceAt(barIndex);
      const wick = Math.max(base * 0.00015, Math.abs(close - open) * 0.65);
      const high = Math.max(open, close) + wick;
      const low = Math.max(0.00001, Math.min(open, close) - wick * 0.9);
      output.push({
        timestamp, open, high, low, close,
        volume: 100 + ((seed + barIndex * 7919) % 50_000),
        symbol: request.symbol,
        assetClass: request.assetClass,
        sourceProviderId: this.descriptor.id,
        dataMode: 'simulated',
      });
    }

    return output;
  }
}

export function createSimulatedChartingGateway(): ChartingDataGateway {
  const gateway = new ChartingDataGateway();
  gateway.register(new SimulatedFixtureAdapter());
  return gateway;
}
