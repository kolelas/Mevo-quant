import { useEffect, useRef, useState } from 'react';
import { VelaWorkspace } from '@luxalgo/vela/workspace';
import { Activity, AlertCircle } from 'lucide-react';
import { MevoSimulatedProvider } from '../data/MevoSimulatedProvider';
import './charting-terminal.css';

export function ChartingTerminal() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<InstanceType<typeof VelaWorkspace> | null>(null);
  const [status, setStatus] = useState('Preparing synthetic demonstration series…');
  const [error, setError] = useState('');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let mounted = true;
    try {
      const workspace = new VelaWorkspace(host, {
        layout: '1',
        symbol: 'EURUSD',
        timeframe: '60',
        bars: 240,
        priceStyle: 'candles',
        theme: {
          background: '#050916',
          textColor: '#e8efff',
          gridColor: 'rgba(132,148,179,.14)',
          borderColor: 'rgba(132,148,179,.18)',
          upColor: '#45dfb1',
          downColor: '#e56b91',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        },
        upColor: '#45dfb1',
        downColor: '#e56b91',
        volume: true,
        glow: 0.25,
        live: false,
        timeframes: ['1', '5', '15', '60', '240', 'D', 'W'],
        providers: {
          mevo: () => new MevoSimulatedProvider((message) => {
            if (mounted) setStatus(message);
          }),
        },
        cells: {
          main: { symbol: 'EURUSD', timeframe: '60', bars: 240 },
          crypto: { symbol: 'BTCUSD', timeframe: '60', bars: 240 },
          metals: { symbol: 'XAUUSD', timeframe: '60', bars: 240 },
          equities: { symbol: 'AAPL', timeframe: '60', bars: 240 },
        },
        sync: { crosshair: true },
        persist: 'mevo-charting-workspace-v1',
        maxWebglCells: 4,
        layoutMode: 'auto',
        autofocus: false,
      });
      workspaceRef.current = workspace;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The chart workspace could not be started.');
    }

    return () => {
      mounted = false;
      workspaceRef.current?.destroy();
      workspaceRef.current = null;
    };
  }, []);

  return (
    <section className="mevo-chart-terminal" aria-label="Interactive simulated chart workspace">
      <div className="mevo-chart-terminal-meta">
        <span className="mevo-chart-terminal-source"><Activity size={12} /> SIMULATED DATA</span>
        <span className="mevo-chart-terminal-meta-copy">Stocks · Forex · Crypto · Commodities</span>
        <span className="mevo-chart-terminal-meta-copy">Single · 2-chart · 4-chart layouts</span>
      </div>

      {error ? (
        <div className="mevo-chart-terminal-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      ) : (
        <div ref={hostRef} className="mevo-chart-terminal-workspace" />
      )}

      <div className="mevo-chart-terminal-foot">
        <span>{status}</span>
        <span>All candles are synthetic, not actual or historical market prices.</span>
      </div>
      <div className="mevo-chart-terminal-attribution">
        Chart renderer: <a href="https://vela.dev/" target="_blank" rel="noreferrer">Vela™</a> · Open-source core
      </div>
    </section>
  );
}
