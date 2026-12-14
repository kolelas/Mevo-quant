export type TimedClose = { time: number; close: number };
export type StrengthSnapshot = { symbol: string; returnPct: number; relativePct: number; positiveBarsPct: number; rank: number };
export type SeasonalityBucket = { key: string; label: string; observations: number; averageReturnPct: number; positivePct: number };

export function calculateRelativeStrength(inputs: Array<{ symbol: string; bars: TimedClose[] }>, benchmarkSymbol: string, lookback = 24): StrengthSnapshot[] {
  const period = Number.isInteger(lookback) ? Math.min(120, Math.max(2, lookback)) : 24;
  const maps = new Map(inputs.slice(0, 4).map(({ symbol, bars }) => [symbol, new Map(bars.filter((b) => Number.isFinite(b.time) && Number.isFinite(b.close) && b.close > 0).map((b) => [b.time, b.close]))]));
  const benchmark = maps.get(benchmarkSymbol);
  if (!benchmark) return [];
  const times = [...benchmark.keys()].filter((time) => [...maps.values()].every((series) => series.has(time))).sort((a, b) => a - b);
  if (times.length <= period) return [];
  const start = times[times.length - 1 - period], end = times[times.length - 1];
  const benchmarkReturn = (benchmark.get(end)! / benchmark.get(start)! - 1) * 100;
  return [...maps.entries()].map(([symbol, series]) => {
    const returnPct = (series.get(end)! / series.get(start)! - 1) * 100;
    let positive = 0;
    for (let i = times.length - period; i < times.length; i++) if (series.get(times[i])! > series.get(times[i - 1])!) positive++;
    return { symbol, returnPct, relativePct: returnPct - benchmarkReturn, positiveBarsPct: positive / period * 100, rank: 0 };
  }).sort((a, b) => b.relativePct - a.relativePct).map((item, index) => ({ ...item, rank: index + 1 }));
}

export function calculateSeasonality(bars: TimedClose[], dimension: 'hour' | 'weekday'): SeasonalityBucket[] {
  const sorted = bars.filter((b) => Number.isFinite(b.time) && Number.isFinite(b.close) && b.close > 0).slice().sort((a, b) => a.time - b.time);
  const buckets = new Map<string, { label: string; returns: number[] }>();
  sorted.slice(1).forEach((bar, index) => {
    const previous = sorted[index];
    if (bar.time <= previous.time) return;
    const date = new Date(bar.time), hour = date.getUTCHours(), weekday = date.getUTCDay();
    const key = dimension === 'hour' ? String(hour).padStart(2, '0') : String(weekday);
    const label = dimension === 'hour' ? key + ':00 UTC' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][weekday];
    const bucket = buckets.get(key) ?? { label, returns: [] };
    bucket.returns.push((bar.close / previous.close - 1) * 100);
    buckets.set(key, bucket);
  });
  return [...buckets.entries()].map(([key, bucket]) => ({
    key, label: bucket.label, observations: bucket.returns.length,
    averageReturnPct: bucket.returns.reduce((sum, value) => sum + value, 0) / bucket.returns.length,
    positivePct: bucket.returns.filter((value) => value > 0).length / bucket.returns.length * 100,
  })).sort((a, b) => Number(a.key) - Number(b.key));
}
