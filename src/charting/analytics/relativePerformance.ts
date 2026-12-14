export type ComparativeBar = { time: number; close: number };

export type RelativePerformancePoint = { time: number; value: number; returnPct: number; relativePct: number };
export type RelativePerformanceSeries = {
  symbol: string;
  points: RelativePerformancePoint[];
  totalReturnPct: number;
  relativeReturnPct: number;
  maxDrawdownPct: number;
};
export type RelativePerformanceResult = {
  benchmarkSymbol: string;
  benchmarkReturnPct: number;
  timestamps: number[];
  series: RelativePerformanceSeries[];
};

/**
 * Rebases multiple close-price series to 100 at their first common timestamp.
 * Relative return is measured against the selected benchmark. This is an
 * educational comparison of supplied demo bars, not a trading signal.
 */
export function buildRelativePerformance(
  inputs: Array<{ symbol: string; bars: ComparativeBar[] }>,
  benchmarkSymbol: string,
): RelativePerformanceResult {
  const unique = new Map<string, ComparativeBar[]>();
  inputs.slice(0, 4).forEach(({ symbol, bars }) => {
    if (typeof symbol !== 'string' || !symbol.trim() || unique.has(symbol)) return;
    const valid = bars.filter((bar) => Number.isFinite(bar.time) && Number.isFinite(bar.close) && bar.close > 0);
    unique.set(symbol, valid);
  });
  const benchmark = unique.get(benchmarkSymbol);
  if (!benchmark) return { benchmarkSymbol, benchmarkReturnPct: 0, timestamps: [], series: [] };
  const maps = new Map([...unique].map(([symbol, bars]) => [symbol, new Map(bars.map((bar) => [bar.time, bar.close]))]));
  const timestamps = benchmark.map((bar) => bar.time).filter((time) =>
    [...maps.values()].every((prices) => prices.has(time)),
  );
  if (timestamps.length < 2) return { benchmarkSymbol, benchmarkReturnPct: 0, timestamps, series: [] };

  const benchmarkPrices = maps.get(benchmarkSymbol)!;
  const benchmarkBase = benchmarkPrices.get(timestamps[0])!;
  const benchmarkReturnPct = ((benchmarkPrices.get(timestamps[timestamps.length - 1])! / benchmarkBase) - 1) * 100;
  const series = [...maps.entries()].map(([symbol, prices]) => {
    const base = prices.get(timestamps[0])!;
    let peak = 100;
    let maxDrawdownPct = 0;
    const points = timestamps.map((time) => {
      const value = (prices.get(time)! / base) * 100;
      peak = Math.max(peak, value);
      maxDrawdownPct = Math.max(maxDrawdownPct, ((peak - value) / peak) * 100);
      const returnPct = value - 100;
      const benchmarkValue = (benchmarkPrices.get(time)! / benchmarkBase) * 100;
      return { time, value, returnPct, relativePct: returnPct - (benchmarkValue - 100) };
    });
    return {
      symbol,
      points,
      totalReturnPct: points[points.length - 1].returnPct,
      relativeReturnPct: points[points.length - 1].relativePct,
      maxDrawdownPct,
    };
  });
  return { benchmarkSymbol, benchmarkReturnPct, timestamps, series };
}
