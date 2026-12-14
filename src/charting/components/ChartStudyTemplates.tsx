import { useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Check, Layers3, Trash2, X } from 'lucide-react';

type IndicatorStyle = { color: string; lineWidth: number; lineStyle: 'solid' | 'dashed' | 'dotted'; opacity: number; fillOpacity: number; seriesColors?: Record<string, string> };
export type ChartStudySnapshot = {
  studies: string[];
  indicatorSettings: { rsiPeriod: number; macdFast: number; macdSlow: number; macdSignal: number };
  indicatorParameters: Record<string, Record<string, number>>;
  indicatorStyles: Record<string, IndicatorStyle>;
};
type SavedTemplate = { id: string; name: string; snapshot: ChartStudySnapshot; savedAt: string };
const STORAGE_KEY = 'mevo-chart-study-templates-v1';
const BUILT_INS: Array<{ name: string; description: string; studies: string[] }> = [
  { name: 'Trend structure', description: 'Moving averages and volume context.', studies: ['ema', 'sma', 'volume'] },
  { name: 'Momentum workspace', description: 'Momentum oscillators and volume context.', studies: ['rsi', 'macd', 'volume'] },
  { name: 'Volatility workspace', description: 'Volatility bands and range context.', studies: ['bollinger', 'atr', 'volume'] },
  { name: 'VWAP context', description: 'Session value reference with volume.', studies: ['vwap', 'volume'] },
];
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const sanitizeSnapshot = (value: unknown, available: string[]): ChartStudySnapshot | null => {
  if (!isRecord(value) || !Array.isArray(value.studies)) return null;
  const studies = [...new Set(value.studies.filter((item): item is string => typeof item === 'string' && available.includes(item)))].slice(0, 40);
  const settings = isRecord(value.indicatorSettings) ? value.indicatorSettings : {};
  const indicatorSettings = Object.fromEntries(Object.entries(settings).filter(([, n]) => typeof n === 'number' && Number.isFinite(n)).slice(0, 20)) as ChartStudySnapshot['indicatorSettings'];
  const params: Record<string, Record<string, number>> = {};
  if (isRecord(value.indicatorParameters)) for (const [id, raw] of Object.entries(value.indicatorParameters).slice(0, 40)) {
    if (isRecord(raw)) params[id] = Object.fromEntries(Object.entries(raw).filter(([, n]) => typeof n === 'number' && Number.isFinite(n)).slice(0, 20)) as Record<string, number>;
  }
  const styles: Record<string, IndicatorStyle> = {};
  if (isRecord(value.indicatorStyles)) for (const [id, raw] of Object.entries(value.indicatorStyles).slice(0, 40)) {
    if (!isRecord(raw) || typeof raw.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(raw.color)
      || typeof raw.lineWidth !== 'number' || typeof raw.opacity !== 'number' || typeof raw.fillOpacity !== 'number'
      || !['solid', 'dashed', 'dotted'].includes(String(raw.lineStyle))) continue;
    styles[id] = { color: raw.color, lineWidth: Math.min(8, Math.max(.5, raw.lineWidth)), opacity: Math.min(1, Math.max(0, raw.opacity)), fillOpacity: Math.min(1, Math.max(0, raw.fillOpacity)), lineStyle: raw.lineStyle as IndicatorStyle['lineStyle'] };
  }
  return { studies, indicatorSettings, indicatorParameters: params, indicatorStyles: styles };
};
const readTemplates = (raw: string, available: string[]): SavedTemplate[] => {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.slice(0, 12).flatMap((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.savedAt !== 'string') return [];
    const snapshot = sanitizeSnapshot(item.snapshot, available);
    return snapshot ? [{ id: item.id.slice(0, 100), name: item.name.trim().slice(0, 36), savedAt: item.savedAt, snapshot }] : [];
  }).filter((item) => item.name);
};

export function ChartStudyTemplates({ snapshot, availableStudies, onApply }: {
  snapshot: ChartStudySnapshot;
  availableStudies: string[];
  onApply: (snapshot: ChartStudySnapshot) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState<SavedTemplate[]>([]);
  const [message, setMessage] = useState('');
  useEffect(() => {
    try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) setSaved(readTemplates(raw, availableStudies)); }
    catch { setMessage('Saved templates could not be read.'); }
  }, [availableStudies]);
  const builtIns = useMemo(() => BUILT_INS.map((item) => ({ ...item, studies: item.studies.filter((id) => availableStudies.includes(id)) })).filter((item) => item.studies.length), [availableStudies]);
  const persist = (next: SavedTemplate[]) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 12))); setSaved(next.slice(0, 12)); setMessage('Templates saved in this browser.'); }
    catch { setMessage('Browser storage is unavailable; template changes were not saved.'); }
  };
  const saveCurrent = () => {
    const cleanName = name.trim();
    if (!cleanName || saved.length >= 12) return;
    const clean = sanitizeSnapshot(snapshot, availableStudies);
    if (!clean) return;
    persist([{ id: 'template-' + Date.now().toString(36), name: cleanName.slice(0, 36), snapshot: clean, savedAt: new Date().toISOString() }, ...saved]);
    setName('');
  };
  const apply = (value: unknown) => {
    const clean = sanitizeSnapshot(value, availableStudies);
    if (!clean) return;
    onApply(clean);
    setMessage('Study template applied to the current chart workspace.');
  };
  return <section className="mevo-chart-template-area">
    <button type="button" className="mevo-chart-action-button mevo-chart-template-trigger" aria-expanded={open} onClick={() => setOpen((value) => !value)}><Layers3 size={13}/> Study templates</button>
    {open && <div className="mevo-chart-template-panel">
      <div className="mevo-chart-template-head"><div><strong>Reusable study templates</strong><span>Apply a preset or save your current indicator configuration locally.</span></div><button type="button" aria-label="Close study templates" onClick={() => setOpen(false)}><X size={14}/></button></div>
      <div className="mevo-chart-template-grid">{builtIns.map((item) => <article key={item.name}><div><strong>{item.name}</strong><span>{item.description}</span><small>{item.studies.join(' · ')}</small></div><button type="button" onClick={() => apply({ ...snapshot, studies: item.studies })}><Check size={12}/> Apply</button></article>)}</div>
      <form className="mevo-chart-template-save" onSubmit={(event) => { event.preventDefault(); saveCurrent(); }}><input aria-label="Template name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this study template" maxLength={36}/><button type="submit" disabled={!name.trim() || saved.length >= 12}><BookmarkPlus size={13}/> Save current</button></form>
      {saved.length > 0 && <div className="mevo-chart-template-saved">{saved.map((item) => <div key={item.id}><span><strong>{item.name}</strong><small>{item.snapshot.studies.length} studies · {new Date(item.savedAt).toLocaleDateString()}</small></span><button type="button" onClick={() => apply(item.snapshot)}>Apply</button><button type="button" aria-label={'Delete ' + item.name} onClick={() => persist(saved.filter((entry) => entry.id !== item.id))}><Trash2 size={13}/></button></div>)}</div>}
      {message && <p className="mevo-chart-template-message" role="status">{message}</p>}
      <small className="mevo-chart-template-note">Templates are stored only in this browser. They do not contain data connections or trading instructions.</small>
    </div>}
  </section>;
}
