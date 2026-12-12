import { useCallback, useEffect, useRef, useState } from 'react';
import { VelaWorkspace } from '@luxalgo/vela/workspace';
import { Activity, AlertCircle, Layers3, Save, Trash2, FolderOpen, Pencil, Check, X, Search, Plus, SlidersHorizontal } from 'lucide-react';
import { MevoSimulatedProvider } from '../data/MevoSimulatedProvider';
import './charting-terminal.css';

type SavedLayout = { id: string; name: string; savedAt: string; state: unknown };
type NativeIndicatorInfo = {
  readonly type: string;
  readonly title: string;
  readonly supported: boolean;
  readonly present: boolean;
  readonly multiInstance?: boolean;
  readonly beta?: boolean;
};

const SAVED_LAYOUTS_KEY = 'mevo-charting-saved-layouts-v1';
const MAX_SAVED_LAYOUTS = 20;
const INDICATOR_CATEGORIES = ['All', 'Trend', 'Momentum', 'Volatility', 'Levels'] as const;
const CURATED_INDICATORS = [
  { type: 'ema', category: 'Trend', description: 'Exponential average of recent closing prices.' },
  { type: 'sma', category: 'Trend', description: 'Simple average of closing prices over a selected period.' },
  { type: 'supertrend', category: 'Trend', description: 'Volatility-based trend overlay for chart study.' },
  { type: 'average-directional-index', category: 'Trend', description: 'Measures trend strength, not its direction.' },
  { type: 'rsi', category: 'Momentum', description: 'Momentum oscillator comparing recent gains and losses.' },
  { type: 'macd', category: 'Momentum', description: 'Compares moving-average momentum and its signal line.' },
  { type: 'commodity-channel-index', category: 'Momentum', description: 'Measures how far price deviates from its statistical average.' },
  { type: 'bollinger-bands', category: 'Volatility', description: 'A moving average with volatility-based outer bands.' },
  { type: 'average-true-range', category: 'Volatility', description: 'Measures recent price range; it does not indicate direction.' },
  { type: 'vwap', category: 'Levels', description: 'Volume-weighted average price, anchored by the study settings.' },
  { type: 'pivot-points', category: 'Levels', description: 'Reference levels calculated from prior-period price data.' },
] as const;

function readSavedLayouts(): SavedLayout[] {
  try {
    const raw = localStorage.getItem(SAVED_LAYOUTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SavedLayout =>
      !!item && typeof item === 'object' &&
      typeof item.id === 'string' && typeof item.name === 'string' &&
      typeof item.savedAt === 'string' && 'state' in item
    ).slice(0, MAX_SAVED_LAYOUTS);
  } catch {
    return [];
  }
}

function writeSavedLayouts(layouts: SavedLayout[]) {
  try {
    localStorage.setItem(SAVED_LAYOUTS_KEY, JSON.stringify(layouts.slice(0, MAX_SAVED_LAYOUTS)));
    return true;
  } catch {
    return false;
  }
}

export function ChartingTerminal() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<InstanceType<typeof VelaWorkspace> | null>(null);
  const mountedRef = useRef(false);
  const [status, setStatus] = useState('Preparing synthetic demonstration series…');
  const [error, setError] = useState('');
  const [managerOpen, setManagerOpen] = useState(false);
  const [savedLayouts, setSavedLayouts] = useState<SavedLayout[]>([]);
  const [layoutName, setLayoutName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [indicatorOpen, setIndicatorOpen] = useState(false);
  const [indicatorSearch, setIndicatorSearch] = useState('');
  const [indicatorCategory, setIndicatorCategory] = useState<(typeof INDICATOR_CATEGORIES)[number]>('All');
  const [nativeCatalog, setNativeCatalog] = useState<NativeIndicatorInfo[]>([]);
  const [indicatorLoading, setIndicatorLoading] = useState(false);
  const [indicatorError, setIndicatorError] = useState('');

  const refreshNativeCatalog = useCallback(async () => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    setIndicatorLoading(true);
    setIndicatorError('');
    try {
      const catalog = await workspace.chart.availableNativeIndicators();
      if (mountedRef.current) setNativeCatalog(catalog as NativeIndicatorInfo[]);
    } catch (reason) {
      if (mountedRef.current) setIndicatorError(reason instanceof Error ? reason.message : 'The native indicator catalogue could not be loaded.');
    } finally {
      if (mountedRef.current) setIndicatorLoading(false);
    }
  }, []);

  useEffect(() => setSavedLayouts(readSavedLayouts()), []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let mounted = true;
    mountedRef.current = true;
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
      workspace.on('cell:active', () => { void refreshNativeCatalog(); });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The chart workspace could not be started.');
    }

    return () => {
      mounted = false;
      mountedRef.current = false;
      workspaceRef.current?.destroy();
      workspaceRef.current = null;
    };
  }, [refreshNativeCatalog]);

  const saveLayout = () => {
    const workspace = workspaceRef.current;
    const name = layoutName.trim();
    if (!workspace || !name) return;
    if (savedLayouts.length >= MAX_SAVED_LAYOUTS) {
      setStatus(`Saved layout limit reached (${MAX_SAVED_LAYOUTS}). Delete one before saving another.`);
      return;
    }
    try {
      const snapshot = JSON.parse(JSON.stringify(workspace.getState())) as unknown;
      const next = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name, savedAt: new Date().toISOString(), state: snapshot }, ...savedLayouts];
      if (!writeSavedLayouts(next)) throw new Error('Browser storage is unavailable or full.');
      setSavedLayouts(next);
      setLayoutName('');
      setStatus(`Saved layout “${name}”.`);
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'Could not save this layout.');
    }
  };

  const loadLayout = (layout: SavedLayout) => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    try {
      workspace.applyState(layout.state as Parameters<typeof workspace.applyState>[0]);
      setStatus(`Loaded layout “${layout.name}”.`);
      setManagerOpen(false);
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'This saved layout could not be loaded.');
    }
  };

  const deleteLayout = (id: string) => {
    const next = savedLayouts.filter((layout) => layout.id !== id);
    if (!writeSavedLayouts(next)) {
      setStatus('Could not update browser storage.');
      return;
    }
    setSavedLayouts(next);
    setStatus('Saved layout deleted.');
  };

  const beginRename = (layout: SavedLayout) => {
    setEditingId(layout.id);
    setEditingName(layout.name);
  };

  const commitRename = () => {
    if (!editingId || !editingName.trim()) return;
    const next = savedLayouts.map((layout) => layout.id === editingId ? { ...layout, name: editingName.trim() } : layout);
    if (!writeSavedLayouts(next)) {
      setStatus('Could not update browser storage.');
      return;
    }
    setSavedLayouts(next);
    setEditingId(null);
    setEditingName('');
    setStatus('Saved layout renamed.');
  };

  const addIndicator = (item: (typeof CURATED_INDICATORS)[number]) => {
    const chart = workspaceRef.current?.chart;
    const info = nativeCatalog.find((entry) => entry.type === item.type);
    if (!chart || !info?.supported || (info.present && !info.multiInstance)) return;
    try {
      const handle = chart.addNativeIndicator(item.type);
      setStatus(`Adding ${info.title} to the active chart…`);
      handle.on('ready', () => setStatus(`${info.title} added to the active chart.`));
      handle.on('error', ({ error: indicatorFailure }) => setStatus(`${info.title}: ${indicatorFailure.message}`));
      void refreshNativeCatalog();
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : `Could not add ${info.title}.`);
    }
  };

  const filteredIndicators = CURATED_INDICATORS.filter((item) => {
    const info = nativeCatalog.find((entry) => entry.type === item.type);
    const matchesCategory = indicatorCategory === 'All' || item.category === indicatorCategory;
    const matchesSearch = !indicatorSearch.trim() || `${info?.title ?? item.type} ${item.description}`.toLowerCase().includes(indicatorSearch.trim().toLowerCase());
    return !!info && matchesCategory && matchesSearch;
  });

  return (
    <section className="mevo-chart-terminal" aria-label="Interactive simulated chart workspace">
      <div className="mevo-chart-terminal-meta">
        <span className="mevo-chart-terminal-source"><Activity size={12} /> SIMULATED DATA</span>
        <span className="mevo-chart-terminal-meta-copy">Stocks · Forex · Crypto · Commodities</span>
        <span className="mevo-chart-terminal-meta-copy">Single · 2-chart · 4-chart layouts</span>
      </div>

      <div className="mevo-chart-layout-actions">
        <div className="mevo-chart-layout-copy"><Layers3 size={14} /> Workspace presets <span>{savedLayouts.length}/{MAX_SAVED_LAYOUTS}</span></div>
        <div className="mevo-chart-layout-toolbar">
          <button type="button" className="mevo-chart-layout-button" onClick={() => { setIndicatorOpen((open) => !open); if (!indicatorOpen) void refreshNativeCatalog(); }} aria-expanded={indicatorOpen}>
            <SlidersHorizontal size={14} /> {indicatorOpen ? 'Close studies' : 'Quick studies'}
          </button>
          <button type="button" className="mevo-chart-layout-button" onClick={() => setManagerOpen((open) => !open)} aria-expanded={managerOpen}>
            <FolderOpen size={14} /> {managerOpen ? 'Close manager' : 'Manage layouts'}
          </button>
        </div>
      </div>

      {indicatorOpen && (
        <section className="mevo-chart-indicator-panel" aria-label="MEVO curated native indicators">
          <div className="mevo-chart-indicator-head">
            <div><strong>Quick studies</strong><span>Native studies from the active chart's supported catalogue. Educational reference tools, not trade instructions.</span></div>
            <span className="mevo-chart-indicator-count">{nativeCatalog.filter((entry) => entry.supported).length} available</span>
          </div>
          <div className="mevo-chart-indicator-filters">
            <div className="mevo-chart-indicator-search"><Search size={13} /><input type="search" aria-label="Search studies" placeholder="Find a study…" value={indicatorSearch} onChange={(event) => setIndicatorSearch(event.target.value)} /></div>
            <div className="mevo-chart-indicator-categories">
              {INDICATOR_CATEGORIES.map((category) => <button type="button" key={category} className={indicatorCategory === category ? 'is-active' : ''} onClick={() => setIndicatorCategory(category)}>{category}</button>)}
            </div>
          </div>
          {indicatorLoading ? (
            <div className="mevo-chart-indicator-empty">Loading studies for the active chart…</div>
          ) : indicatorError ? (
            <div className="mevo-chart-indicator-empty is-error" role="alert">{indicatorError}</div>
          ) : filteredIndicators.length === 0 ? (
            <div className="mevo-chart-indicator-empty">No matching supported studies for this symbol.</div>
          ) : (
            <div className="mevo-chart-indicator-grid">
              {filteredIndicators.map((item) => {
                const info = nativeCatalog.find((entry) => entry.type === item.type)!;
                const alreadyAdded = info.present && !info.multiInstance;
                return (
                  <article className="mevo-chart-indicator-item" key={item.type}>
                    <div className="mevo-chart-indicator-item-copy">
                      <strong>{info.title}</strong>
                      <span>{item.description}</span>
                    </div>
                    <button type="button" className="mevo-chart-indicator-add" disabled={!info.supported || alreadyAdded} onClick={() => addIndicator(item)} title={alreadyAdded ? 'Already on this chart' : 'Add to the active chart'}>
                      {alreadyAdded ? <Check size={13} /> : <Plus size={13} />}
                      {alreadyAdded ? 'Added' : info.present ? 'Add another' : 'Add'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
          <div className="mevo-chart-indicator-note">Studies are computed from the current synthetic demonstration candles. Select the built-in Vela Indicators control for its full catalogue.</div>
        </section>
      )}

      {managerOpen && (
        <section className="mevo-chart-layout-manager" aria-label="Saved layout manager" id="saved-layouts">
          <div className="mevo-chart-layout-manager-head">
            <div><strong>Saved layouts</strong><span>Store and restore complete chart workspace snapshots on this browser.</span></div>
            <button type="button" className="mevo-chart-layout-icon-button" onClick={() => setManagerOpen(false)} aria-label="Close saved layouts"><X size={16} /></button>
          </div>
          <form className="mevo-chart-layout-save-form" onSubmit={(event) => { event.preventDefault(); saveLayout(); }}>
            <input aria-label="New layout name" value={layoutName} onChange={(event) => setLayoutName(event.target.value)} placeholder="Name this workspace…" maxLength={48} />
            <button type="submit" disabled={!layoutName.trim() || savedLayouts.length >= MAX_SAVED_LAYOUTS}><Save size={14} /> Save current</button>
          </form>
          {savedLayouts.length === 0 ? (
            <div className="mevo-chart-layout-empty">No saved layouts yet. Arrange your charts, then save the workspace here.</div>
          ) : (
            <div className="mevo-chart-layout-list">
              {savedLayouts.map((layout) => (
                <div className="mevo-chart-layout-row" key={layout.id}>
                  <div className="mevo-chart-layout-details">
                    {editingId === layout.id ? (
                      <form className="mevo-chart-layout-rename" onSubmit={(event) => { event.preventDefault(); commitRename(); }}>
                        <input aria-label="Rename saved layout" value={editingName} onChange={(event) => setEditingName(event.target.value)} maxLength={48} autoFocus />
                        <button type="submit" aria-label="Confirm rename" disabled={!editingName.trim()}><Check size={14} /></button>
                        <button type="button" aria-label="Cancel rename" onClick={() => setEditingId(null)}><X size={14} /></button>
                      </form>
                    ) : (
                      <><strong>{layout.name}</strong><span>{new Date(layout.savedAt).toLocaleString()}</span></>
                    )}
                  </div>
                  <div className="mevo-chart-layout-row-actions">
                    <button type="button" onClick={() => loadLayout(layout)}><FolderOpen size={13} /> Load</button>
                    <button type="button" onClick={() => beginRename(layout)} aria-label={`Rename ${layout.name}`}><Pencil size={13} /></button>
                    <button type="button" onClick={() => deleteLayout(layout.id)} aria-label={`Delete ${layout.name}`}><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mevo-chart-layout-storage-note">Saved locally in this browser only. These presets are not synced between devices or accounts.</div>
        </section>
      )}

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
