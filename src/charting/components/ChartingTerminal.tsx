import { useEffect, useRef, useState } from 'react';
import { VelaWorkspace } from '@luxalgo/vela/workspace';
import { Activity, AlertCircle, Layers3, Save, Trash2, FolderOpen, Pencil, Check, X } from 'lucide-react';
import { MevoSimulatedProvider } from '../data/MevoSimulatedProvider';
import './charting-terminal.css';

type SavedLayout = { id: string; name: string; savedAt: string; state: unknown };
const SAVED_LAYOUTS_KEY = 'mevo-charting-saved-layouts-v1';
const MAX_SAVED_LAYOUTS = 20;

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
  const [status, setStatus] = useState('Preparing synthetic demonstration series…');
  const [error, setError] = useState('');
  const [managerOpen, setManagerOpen] = useState(false);
  const [savedLayouts, setSavedLayouts] = useState<SavedLayout[]>([]);
  const [layoutName, setLayoutName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => setSavedLayouts(readSavedLayouts()), []);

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

  return (
    <section className="mevo-chart-terminal" aria-label="Interactive simulated chart workspace">
      <div className="mevo-chart-terminal-meta">
        <span className="mevo-chart-terminal-source"><Activity size={12} /> SIMULATED DATA</span>
        <span className="mevo-chart-terminal-meta-copy">Stocks · Forex · Crypto · Commodities</span>
        <span className="mevo-chart-terminal-meta-copy">Single · 2-chart · 4-chart layouts</span>
      </div>

      <div className="mevo-chart-layout-actions">
        <div className="mevo-chart-layout-copy"><Layers3 size={14} /> Workspace presets <span>{savedLayouts.length}/{MAX_SAVED_LAYOUTS}</span></div>
        <button type="button" className="mevo-chart-layout-button" onClick={() => setManagerOpen((open) => !open)} aria-expanded={managerOpen}>
          <FolderOpen size={14} /> {managerOpen ? 'Close manager' : 'Manage layouts'}
        </button>
      </div>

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
