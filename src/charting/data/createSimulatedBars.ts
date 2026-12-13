export type SimulatedBar = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

const TIMEFRAME_INTERVAL_MS: Record<string, number> = {
  '1m': 60_000,
  '5m': 300_000,
  '15m': 900_000,
  '1h': 3_600_000,
  '4h': 14_400_000,
  '1d': 86_400_000,
  '1w': 604_800_000,
};

function hashSymbol(symbol: string): number {
  let hash = 2166136261;
  for (const character of symbol.toUpperCase()) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Builds clearly synthetic OHLCV fixtures for the browser-only educational
 * chart preview. These values are invented and are never market observations.
 */
export function createSimulatedBars(
  symbol: string,
  timeframe: string,
  limit = 180,
  now = Date.now(),
): SimulatedBar[] {
  const interval = TIMEFRAME_INTERVAL_MS[timeframe];
  if (!interval) throw new Error('Unsupported simulated chart timeframe.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) {
    throw new Error('Simulated chart bar limit must be between 1 and 500.');
  }

  const seed = hashSymbol(symbol);
  const base = 20 + (seed % 9000) / 100;
  const lastTime = Math.floor(now / interval) * interval;
  const firstTime = lastTime - interval * (limit - 1);
  const bars: SimulatedBar[] = [];

  // Anchor each synthetic candle to its absolute timeframe bucket. Overlapping
  // requests therefore return identical OHLCV values for the same timestamp.
  const priceAt = (barIndex: number) => Math.max(
    0.0001,
    base
      + Math.sin((barIndex + (seed % 97)) / 5.5) * base * 0.002
      + Math.cos((barIndex + (seed % 53)) / 13) * base * 0.0007,
  );

  for (let index = 0; index < limit; index += 1) {
    const time = firstTime + index * interval;
    const barIndex = time / interval;
    const open = priceAt(barIndex - 1);
    const close = priceAt(barIndex);
    const wick = Math.max(base * 0.00015, Math.abs(close - open) * 0.65);
    bars.push({
      time,
      open,
      high: Math.max(open, close) + wick,
      low: Math.max(0.00001, Math.min(open, close) - wick * 0.9),
      close,
      volume: 100 + ((seed + barIndex * 7919) % 50_000),
    });
  }

  return bars;
}
