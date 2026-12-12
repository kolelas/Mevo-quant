import { useEffect, useRef, useState } from 'react';
import { Vela } from '@luxalgo/vela';
import { Activity, AlertCircle, RefreshCw } from 'lucide-react';
import './charting-terminal.css';

type AssetClass = 'stocks' | 'forex' | 'crypto' | 'commodities';
type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

interface ApiBar {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
}

interface ChartBarsResponse {
  symbol: string;
  assetClass: AssetClass;
  timeframe: Timeframe;
  dataMode: 'simulated';
  providerId: string;
  notice: string;
  bars: ApiBar[];
  error?: string;
}

const SYMBOLS: Record<AssetClass, string[]> = {
  stocks: ['AAPL', 'MSFT', 'NVDA', 'TSLA'],
  forex: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'],
  crypto: ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD'],
  commodities: ['XAUUSD', 'XAGUSD', 'WTIUSD', 'BRENT'],
};

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];

export function ChartingTerminal() {
  const chartHostRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<InstanceType<typeof Vela> | null>(null);
  const [assetClass, setAssetClass] = useState<AssetClass>('forex');
  const [symbol, setSymbol] = useState('EURUSD');
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [source, setSource] = useState('');
  const [barCount, setBarCount] = useState(0);
  const [notice, setNotice] = useState('Synthetic demonstration values only.');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    setLoading(true);
    setError('');

    const params = new URLSearchParams({
      assetClass,
      symbol,
      timeframe,
    });

    fetch(`/api/v1/charting/bars?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json() as ChartBarsResponse;
        if (!response.ok) throw new Error(payload.error || 'Unable to load demonstration chart data.');
        return payload;
      })
      .then(async (payload) => {
        if (disposed || !chartHostRef.current) return;
        chartRef.current?.destroy();
        chartRef.current = null;

        const velaBars = payload.bars.map((bar) => ({
          time: bar.timestamp,
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
          volume: bar.volume ?? undefined,
        }));

        const chart = new Vela(chartHostRef.current, {
          data: velaBars,
          timeframe: payload.timeframe,
          theme: 'dark',
        });
        chartRef.current = chart;
        await chart.ready();
        if (disposed) {
          chart.destroy();
          return;
        }
        setSource(payload.providerId);
        setBarCount(payload.bars.length);
        setNotice(payload.notice);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (disposed || (reason instanceof Error && reason.name === 'AbortError')) return;
        setError(reason instanceof Error ? reason.message : 'Chart data could not be loaded.');
        setLoading(false);
      });

    return () => {
      disposed = true;
      controller.abort();
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [assetClass, symbol, timeframe, refreshKey]);

  const changeAssetClass = (next: AssetClass) => {
    setAssetClass(next);
    setSymbol(SYMBOLS[next][0]);
  };

  return (
    <section className="mevo-chart-terminal" aria-label="Interactive simulated chart">
      <div className="mevo-chart-terminal-toolbar">
        <div className="mevo-chart-terminal-market">
          <label>
            <span>Asset class</span>
            <select value={assetClass} onChange={(event) => changeAssetClass(event.target.value as AssetClass)}>
              <option value="stocks">Stocks</option>
              <option value="forex">Forex</option>
              <option value="crypto">Crypto</option>
              <option value="commodities">Commodities</option>
            </select>
          </label>
          <label>
            <span>Instrument</span>
            <select value={symbol} onChange={(event) => setSymbol(event.target.value)}>
              {SYMBOLS[assetClass].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>Timeframe</span>
            <select value={timeframe} onChange={(event) => setTimeframe(event.target.value as Timeframe)}>
              {TIMEFRAMES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <button
          type="button"
          className="mevo-chart-terminal-refresh"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
        >
          <RefreshCw size={13} /> Refresh demo
        </button>
      </div>

      <div className="mevo-chart-terminal-meta">
        <span className="mevo-chart-terminal-symbol">{symbol}</span>
        <span className="mevo-chart-terminal-timeframe">{timeframe}</span>
        <span className="mevo-chart-terminal-source"><Activity size={12} /> SIMULATED</span>
        <span className="mevo-chart-terminal-bars">{barCount} bars</span>
      </div>

      <div className="mevo-chart-terminal-canvas-wrap">
        <div ref={chartHostRef} className="mevo-chart-terminal-canvas" />
        {loading && (
          <div className="mevo-chart-terminal-overlay" role="status">
            <span className="mevo-chart-terminal-spinner" />
            Loading simulated chart data…
          </div>
        )}
        {error && (
          <div className="mevo-chart-terminal-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={() => setRefreshKey((value) => value + 1)}>Try again</button>
          </div>
        )}
      </div>

      <div className="mevo-chart-terminal-foot">
        <span>{notice}</span>
        {source && <span>Source: {source}</span>}
      </div>
      <div className="mevo-chart-terminal-attribution">
        Chart renderer: <a href="https://vela.dev/" target="_blank" rel="noreferrer">Vela™</a> · Open-source core
      </div>
    </section>
  );
}
