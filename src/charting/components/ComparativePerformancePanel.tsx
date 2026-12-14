import { useMemo, useState } from 'react';
import { buildRelativePerformance } from '../analytics/relativePerformance';
import { calculateRelativeStrength, calculateSeasonality } from '../analytics/marketContextAnalytics';
import { createSimulatedBars } from '../data/createSimulatedBars';

const SYMBOL_OPTIONS = ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'XAGUSD', 'BTCUSD', 'ETHUSD', 'SOLUSD', 'AAPL', 'MSFT', 'NVDA', 'TSLA'];
const SERIES_COLORS = ['#58c7ff', '#b58cff', '#f3bd72', '#42d9b0'];
const formatPct = (value: number) => (value > 0 ? '+' : '') + value.toFixed(2) + '%';

export function ComparativePerformancePanel({ timeframe }: { timeframe: string }) {
  const [symbols, setSymbols] = useState(['EURUSD', 'BTCUSD', 'XAUUSD']);
  const [benchmark, setBenchmark] = useState('EURUSD');
  const [candidate, setCandidate] = useState('MSFT');
  const [visibleSeries, setVisibleSeries] = useState<Record<string, boolean>>({});
  const anchorTime = useMemo(() => Date.now(), [timeframe]);
  const result = useMemo(() => buildRelativePerformance(
    symbols.map((symbol) => ({ symbol, bars: createSimulatedBars(symbol, timeframe, 180, anchorTime) })),
    benchmark,
  ), [symbols, timeframe, benchmark, anchorTime]);
  const strength = useMemo(() => calculateRelativeStrength(symbols.map((symbol) => ({ symbol, bars: createSimulatedBars(symbol, timeframe, 180, anchorTime) })), benchmark, 24), [symbols, timeframe, benchmark, anchorTime]);
  const [seasonalityDimension, setSeasonalityDimension] = useState<'hour' | 'weekday'>('hour');
  const seasonalBuckets = useMemo(() => calculateSeasonality(createSimulatedBars(symbols[0], '1h', 180, anchorTime), seasonalityDimension), [symbols, anchorTime, seasonalityDimension]);
  const displayedSeries = result.series.filter((item) => visibleSeries[item.symbol] !== false);
  const allValues = displayedSeries.flatMap((item) => item.points.map((point) => point.value));
  const low = Math.min(100, ...allValues);
  const high = Math.max(100, ...allValues);
  const range = Math.max(0.5, high - low);
  const x = (index: number) => 42 + (index / Math.max(1, result.timestamps.length - 1)) * 870;
  const y = (value: number) => 18 + ((high + range * 0.08 - value) / (range * 1.16)) * 220;
  const addSymbol = () => {
    if (!SYMBOL_OPTIONS.includes(candidate) || symbols.includes(candidate) || symbols.length >= 4) return;
    setSymbols((current) => [...current, candidate]);
  };
  const removeSymbol = (symbol: string) => {
    if (symbols.length <= 2) return;
    const next = symbols.filter((item) => item !== symbol);
    setSymbols(next);
    if (benchmark === symbol) setBenchmark(next[0]);
  };

  return <section className="mevo-chart-comparison" aria-label="Relative performance comparison">
    <div className="mevo-chart-comparison-head">
      <div><strong>Multi-symbol overlay &amp; relative performance</strong><span>Rebased to 100 · {timeframe} · 180 synthetic bars</span></div>
      <div className="mevo-chart-comparison-controls">
        <label>Benchmark<select aria-label="Comparison benchmark" value={benchmark} onChange={(event) => setBenchmark(event.target.value)}>{symbols.map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}</select></label>
        <label>Add symbol<select aria-label="Add comparison symbol" value={candidate} onChange={(event) => setCandidate(event.target.value)}>{SYMBOL_OPTIONS.filter((symbol) => !symbols.includes(symbol)).map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}</select></label>
        <button type="button" disabled={symbols.length >= 4 || symbols.includes(candidate)} onClick={addSymbol}>Add</button>
      </div>
    </div>
    <div className="mevo-chart-comparison-legend">{result.series.map((item, index) => <span key={item.symbol} className={visibleSeries[item.symbol] === false ? 'is-muted' : ''}><button type="button" className="mevo-chart-overlay-toggle" aria-pressed={visibleSeries[item.symbol] !== false} onClick={() => setVisibleSeries((current) => ({ ...current, [item.symbol]: current[item.symbol] === false }))}><i style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }} />{item.symbol}</button><button type="button" aria-label={'Remove ' + item.symbol} disabled={symbols.length <= 2} onClick={() => removeSymbol(item.symbol)}>×</button></span>)}</div>
    {result.timestamps.length < 2 ? <p className="mevo-chart-empty">Not enough aligned demonstration bars to compare these symbols.</p> : <>
      <svg className="mevo-chart-comparison-svg" viewBox="0 0 960 270" role="img" aria-label="Synthetic relative performance chart, rebased to 100">
        {[0, 1, 2, 3, 4].map((step) => { const value = high + range * .08 - (range * 1.16 * step / 4); return <g key={step}><line x1="42" x2="912" y1={y(value)} y2={y(value)} /><text x="34" y={y(value) + 4} textAnchor="end">{value.toFixed(1)}</text></g>; })}
        <line x1="42" x2="912" y1={y(100)} y2={y(100)} className="baseline" />
        {displayedSeries.map((item) => { const index = result.series.findIndex((entry) => entry.symbol === item.symbol); return <polyline key={item.symbol} points={item.points.map((point, pointIndex) => x(pointIndex) + ',' + y(point.value)).join(' ')} style={{ stroke: SERIES_COLORS[index % SERIES_COLORS.length] }} />; })}
        <text x="42" y="258">Start · 100</text><text x="912" y="258" textAnchor="end">Latest</text>
      </svg>
      <div className="mevo-chart-comparison-table"><div className="header"><span>SYMBOL</span><span>RETURN</span><span>VS {benchmark}</span><span>MAX DRAWDOWN</span></div>
        {displayedSeries.map((item, index) => <div key={item.symbol}><span><i style={{ background: SERIES_COLORS[index % SERIES_COLORS.length] }} />{item.symbol}</span><b className={item.totalReturnPct >= 0 ? 'positive' : 'negative'}>{formatPct(item.totalReturnPct)}</b><b className={item.relativeReturnPct >= 0 ? 'positive' : 'negative'}>{formatPct(item.relativeReturnPct)}</b><b>{item.maxDrawdownPct.toFixed(2)}%</b></div>)}
      </div>
    </>}
    <div className="mevo-chart-insights-grid">
      <section className="mevo-chart-insight-card">
        <div className="mevo-chart-insight-title"><strong>Relative strength</strong><span>24-bar lookback · vs {benchmark}</span></div>
        {strength.length ? <div className="mevo-chart-strength-list">{strength.map((item) => <div key={item.symbol}><b>#{item.rank}</b><strong>{item.symbol}</strong><span className={item.relativePct >= 0 ? 'positive' : 'negative'}>{formatPct(item.relativePct)}</span><small>{item.positiveBarsPct.toFixed(0)}% rising bars</small></div>)}</div> : <p className="mevo-chart-empty">Not enough common bars for this lookback.</p>}
      </section>
      <section className="mevo-chart-insight-card">
        <div className="mevo-chart-insight-title"><strong>Seasonality explorer</strong><span>{symbols[0]} · synthetic hourly sample</span></div>
        <div className="mevo-chart-seasonality-controls"><button type="button" className={seasonalityDimension === 'hour' ? 'active' : ''} onClick={() => setSeasonalityDimension('hour')}>Hour of day</button><button type="button" className={seasonalityDimension === 'weekday' ? 'active' : ''} onClick={() => setSeasonalityDimension('weekday')}>Weekday</button></div>
        <div className="mevo-chart-seasonality-list">{seasonalBuckets.map((bucket) => <div key={bucket.key}><span>{bucket.label}</span><div><i style={{ width: Math.min(100, Math.abs(bucket.averageReturnPct) * 18 + 2) + '%', marginLeft: bucket.averageReturnPct < 0 ? 'auto' : 0 }} className={bucket.averageReturnPct >= 0 ? 'positive' : 'negative'} /></div><b className={bucket.averageReturnPct >= 0 ? 'positive' : 'negative'}>{formatPct(bucket.averageReturnPct)}</b><small>{bucket.observations} obs.</small></div>)}</div>
      </section>
    </div>
    <p className="mevo-chart-comparison-disclaimer">Illustrative synthetic data only. Relative performance, strength rankings and seasonality are descriptive research examples, not forecasts, recommendations or trading signals. Seasonality buckets use UTC timestamps.</p>
  </section>;
}
