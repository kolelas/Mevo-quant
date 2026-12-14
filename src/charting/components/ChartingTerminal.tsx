import { useEffect, useMemo, useState } from 'react';
import { Activity, CandlestickChart, ChevronDown, Copy, Eye, EyeOff, Layers3, Lock, Minus, Redo2, RefreshCw, Save, Search, SlidersHorizontal, Sparkles, Trash2, TrendingUp, Unlock, Undo2, X } from 'lucide-react';
import './charting-terminal.css';
import { commitDrawingHistory, undoDrawingHistory, redoDrawingHistory, type DrawingHistory } from './drawingHistory';
import { cloneWorkspaceSnapshot } from './workspaceSnapshot';
import { calculateIndicator, getIndicatorSeries, INDICATOR_CATALOG, type IndicatorId } from '../indicators/indicatorEngine';
import { buildIndicatorBandPaths } from '../indicators/indicatorRendering';
import { toggleIndicatorVisibility } from '../indicators/indicatorVisibility';
import { createSimulatedBars } from '../data/createSimulatedBars';
import { buildVolumeAtPriceProfile, createHeikinAshiBars } from '../analytics/advancedChartAnalytics';
import { advanceReplayIndex, getReplayWindow } from '../analytics/replayTimeline';
import { ComparativePerformancePanel } from './ComparativePerformancePanel';
import { ChartStudyTemplates, type ChartStudySnapshot } from './ChartStudyTemplates';

type Bar = { time: number; open: number; high: number; low: number; close: number; volume?: number };
type AssetClass = 'stocks' | 'forex' | 'crypto' | 'commodities';
type SymbolInfo = { symbol: string; assetClass: AssetClass; label: string };
type Study = IndicatorId | 'vwap' | 'volume';
type IndicatorStyle = { color: string; lineWidth: number; lineStyle: 'solid' | 'dashed' | 'dotted'; opacity: number; fillOpacity: number; seriesColors?: Record<string, string> };
type IndicatorInstance = { id: string; indicatorId: IndicatorId; params: Record<string, number>; color: string; visible: boolean; style?: IndicatorStyle };
const DEFAULT_INDICATOR_STYLE: IndicatorStyle = { color: '#b58cff', lineWidth: 1.8, lineStyle: 'solid', opacity: 0.95, fillOpacity: 0.12 };
type Drawing = ({ id: string; kind: 'level'; y: number; price?: number } | { id: string; kind: 'trend' | 'ray' | 'rectangle' | 'fib' | 'vertical' | 'text'; x1: number; y1: number; x2: number; y2: number; time1?: number; price1?: number; time2?: number; price2?: number }) & { hidden?: boolean; locked?: boolean; label?: string; color?: string };
type DrawingTool = 'select' | 'level' | 'trend' | 'ray' | 'rectangle' | 'fib' | 'vertical' | 'text';
type IndicatorSettings = { rsiPeriod: number; macdFast: number; macdSlow: number; macdSignal: number };
type SessionId = 'london' | 'newYork' | 'tokyo';
type SessionPreferences = { showSessions: boolean; showCountdown: boolean; showNewsMarkers: boolean; sessions: Record<SessionId, boolean>; newsImpacts: Record<'high' | 'medium' | 'low', boolean>; sessionConfig: Record<SessionId, { open: string; close: string; timeZone: string }> };
type NewsEvent = { id: string; title: string; time: string; impact: 'high' | 'medium' | 'low' };
const DEFAULT_SESSION_PREFERENCES: SessionPreferences = { showSessions: true, showCountdown: true, showNewsMarkers: true, sessions: { london: true, newYork: true, tokyo: false }, newsImpacts: { high: true, medium: true, low: true }, sessionConfig: { london: { open: '08:00', close: '17:00', timeZone: 'Europe/London' }, newYork: { open: '08:00', close: '17:00', timeZone: 'America/New_York' }, tokyo: { open: '09:00', close: '15:00', timeZone: 'Asia/Tokyo' } } };
const SESSION_DEFINITIONS: { id: SessionId; label: string; timeZone: string; open: number; close: number; color: string }[] = [
  { id: 'london', label: 'London', timeZone: 'Europe/London', open: 480, close: 1020, color: '#58c7ff' },
  { id: 'newYork', label: 'New York', timeZone: 'America/New_York', open: 480, close: 1020, color: '#b58cff' },
  { id: 'tokyo', label: 'Tokyo', timeZone: 'Asia/Tokyo', open: 540, close: 900, color: '#f3bd72' },
];
const CHART_PREFERENCES_KEY = 'mevo-chart-display-preferences-v1';
const NEWS_EVENTS_KEY = 'mevo-chart-news-events-v1';
const zonedParts = (date: Date, timeZone: string) => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  return Object.fromEntries(parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)])) as Record<string, number>;
};
const zonedEpoch = (year: number, month: number, day: number, minute: number, timeZone: string) => {
  const target = Date.UTC(year, month - 1, day, Math.floor(minute / 60), minute % 60); let guess = target;
  for (let i = 0; i < 3; i++) { const p = zonedParts(new Date(guess), timeZone); guess += target - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); }
  return guess;
};
const sessionConfig = (prefs: SessionPreferences, session: typeof SESSION_DEFINITIONS[number]) => { const c = prefs.sessionConfig[session.id] ?? { open: '08:00', close: '17:00', timeZone: session.timeZone }; const mins = (v: string, fallback: number) => { const m = /^(\d{2}):(\d{2})$/.exec(v); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : fallback; }; return { timeZone: c.timeZone, open: mins(c.open, session.open), close: mins(c.close, session.close), openText: c.open, closeText: c.close }; };
const sessionActive = (date: Date, session: typeof SESSION_DEFINITIONS[number], prefs: SessionPreferences) => { const c = sessionConfig(prefs, session); const p = zonedParts(date, c.timeZone); const minute = p.hour * 60 + p.minute; const weekday = new Intl.DateTimeFormat('en-US', { timeZone: c.timeZone, weekday: 'short' }).format(date); const active = c.open < c.close ? minute >= c.open && minute < c.close : minute >= c.open || minute < c.close; return { active: weekday !== 'Sat' && weekday !== 'Sun' && active, parts: p, config: c }; };
const sessionCountdown = (prefs: SessionPreferences, now: Date) => {
  const next = SESSION_DEFINITIONS.filter((s) => prefs.sessions[s.id]).map((s) => {
    const state = sessionActive(now, s, prefs); const current = state.parts.hour * 60 + state.parts.minute;
    const opening = !state.active; const dayOffset = opening && current >= state.config.open ? 1 : 0;
    let day = new Date(Date.UTC(state.parts.year, state.parts.month - 1, state.parts.day + dayOffset));
    if (opening) { while (['Sat', 'Sun'].includes(new Intl.DateTimeFormat('en-US', { timeZone: state.config.timeZone, weekday: 'short' }).format(zonedEpoch(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), state.config.open, state.config.timeZone)))) day = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + 1)); }
    return { s, opening, target: zonedEpoch(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), opening ? state.config.open : state.config.close, state.config.timeZone) };
  }).sort((a,b)=>a.target-b.target)[0];
  if (!next) return 'No sessions selected';
  const secs=Math.max(0,Math.floor((next.target-now.getTime())/1000)); const h=Math.floor(secs/3600),m=Math.floor(secs%3600/60),s=secs%60;
  return next.s.label+' '+(next.opening?'opens':'closes')+' in '+[h,m,s].map(v=>String(v).padStart(2,'0')).join(':');
};
type SavedWorkspace = { id: string; name: string; symbols: string[]; timeframe: string; studies: Study[]; layout: '1' | '2' | '3' | '4'; timeframeByChart?: Record<string, string>; studiesByChart?: Record<string, Study[]>; indicatorSettings?: IndicatorSettings; indicatorParameters?: Record<string, Record<string, number>>; indicatorInstances?: IndicatorInstance[]; indicatorStyles?: Record<string, IndicatorStyle>; drawingsByChart?: Record<string, Drawing[]>; hiddenIndicatorLinesByChart?: Record<string, Record<string, boolean>>; savedAt: string };
type Watchlist = { id: string; name: string; symbols: string[] };
const DEFAULT_INDICATOR_SETTINGS: IndicatorSettings = { rsiPeriod: 14, macdFast: 12, macdSlow: 26, macdSignal: 9 };
const INDICATOR_PARAMETER_META: Record<string, { label: string; min: number; max: number; step: number }> = {
  period: { label: 'Period', min: 2, max: 200, step: 1 },
  deviation: { label: 'Deviation', min: 0.1, max: 5, step: 0.1 },
  percent: { label: 'Band distance (%)', min: 0.01, max: 10, step: 0.01 },
  fast: { label: 'Fast period', min: 2, max: 50, step: 1 },
  slow: { label: 'Slow period', min: 3, max: 100, step: 1 },
  signal: { label: 'Signal period', min: 2, max: 50, step: 1 },
  kPeriod: { label: '%K period', min: 2, max: 100, step: 1 },
  dPeriod: { label: '%D period', min: 1, max: 50, step: 1 },
  slowing: { label: 'Slowing', min: 1, max: 50, step: 1 },
  step: { label: 'Acceleration step', min: 0.001, max: 0.1, step: 0.001 },
  maximum: { label: 'Maximum acceleration', min: 0.01, max: 1, step: 0.01 },
  conversion: { label: 'Conversion period', min: 2, max: 100, step: 1 },
  base: { label: 'Base period', min: 2, max: 150, step: 1 },
  spanB: { label: 'Span B period', min: 2, max: 200, step: 1 },
  displacement: { label: 'Displacement', min: 0, max: 100, step: 1 },
  jaw: { label: 'Jaw period', min: 2, max: 100, step: 1 },
  teeth: { label: 'Teeth period', min: 2, max: 100, step: 1 },
  lips: { label: 'Lips period', min: 2, max: 100, step: 1 },
  wings: { label: 'Wing size', min: 1, max: 10, step: 1 },
};
const indicatorParameterMeta = (key: string) => INDICATOR_PARAMETER_META[key] ?? { label: key.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase()), min: 1, max: 200, step: 1 };
const chartDrawingKey = (index: number, symbol: string, timeframe: string) => index + '|' + symbol + '|' + timeframe;

const SYMBOLS: SymbolInfo[] = [
  { symbol: 'EURUSD', assetClass: 'forex', label: 'Euro / US Dollar' },
  { symbol: 'GBPUSD', assetClass: 'forex', label: 'British Pound / US Dollar' },
  { symbol: 'USDJPY', assetClass: 'forex', label: 'US Dollar / Japanese Yen' },
  { symbol: 'AUDUSD', assetClass: 'forex', label: 'Australian Dollar / US Dollar' },
  { symbol: 'XAUUSD', assetClass: 'commodities', label: 'Gold / US Dollar' },
  { symbol: 'XAGUSD', assetClass: 'commodities', label: 'Silver / US Dollar' },
  { symbol: 'WTIUSD', assetClass: 'commodities', label: 'WTI Crude Oil' },
  { symbol: 'BRENT', assetClass: 'commodities', label: 'Brent Crude Oil' },
  { symbol: 'BTCUSD', assetClass: 'crypto', label: 'Bitcoin / US Dollar' },
  { symbol: 'ETHUSD', assetClass: 'crypto', label: 'Ethereum / US Dollar' },
  { symbol: 'SOLUSD', assetClass: 'crypto', label: 'Solana / US Dollar' },
  { symbol: 'XRPUSD', assetClass: 'crypto', label: 'XRP / US Dollar' },
  { symbol: 'AAPL', assetClass: 'stocks', label: 'Apple Inc.' },
  { symbol: 'MSFT', assetClass: 'stocks', label: 'Microsoft' },
  { symbol: 'NVDA', assetClass: 'stocks', label: 'NVIDIA' },
  { symbol: 'TSLA', assetClass: 'stocks', label: 'Tesla' },
];
const TIMEFRAMES = [{ value: '1m', label: '1m' }, { value: '5m', label: '5m' }, { value: '15m', label: '15m' }, { value: '1h', label: '1H' }, { value: '4h', label: '4H' }, { value: '1d', label: '1D' }, { value: '1w', label: '1W' }];
const STUDIES: { id: Study; label: string; color: string; description: string; category: string; overlay: boolean; status: string }[] = [
  ...INDICATOR_CATALOG.map((item, index) => ({ id: item.id as Study, label: item.name, color: ['#b58cff', '#46c6ff', '#f3bd72', '#42d9b0', '#c49aff', '#55c8ff'][index % 6], description: item.description, category: item.category, overlay: item.overlay, status: item.status })),
  { id: 'vwap', label: 'Volume Weighted Average Price', color: '#42d9b0', description: 'Cumulative volume-weighted average price.', category: 'volume', overlay: true, status: 'available' },
  { id: 'volume', label: 'Volume', color: '#7b91b7', description: 'Bar volume display.', category: 'volume', overlay: true, status: 'available' },
];
const STORAGE_KEY = 'mevo-charting-workspaces-v2';
const AVAILABLE_STUDY_IDS = STUDIES.filter((item) => item.status === 'available').map((item) => item.id);
const WATCHLIST_STORAGE_KEY = 'mevo-charting-watchlists-v1';
const DEFAULT_WATCHLISTS: Watchlist[] = [{ id: 'default', name: 'My Watchlist', symbols: ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'BTCUSD', 'AAPL'] }];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);

function sanitizeDrawingsByChart(value: unknown): Record<string, Drawing[]> | undefined {
  if (!isRecord(value)) return undefined;
  const result: Record<string, Drawing[]> = {};
  for (const [key, entries] of Object.entries(value).slice(0, 16)) {
    if (!Array.isArray(entries)) continue;
    const valid = entries.slice(0, 300).filter((entry): entry is Drawing => {
      if (!isRecord(entry) || typeof entry.id !== 'string' || entry.id.length > 120) return false;
      if (entry.kind === 'level') return isFiniteNumber(entry.y) && (entry.price === undefined || isFiniteNumber(entry.price));
      if (!['trend', 'ray', 'rectangle', 'fib', 'vertical', 'text'].includes(String(entry.kind))) return false;
      return isFiniteNumber(entry.x1) && isFiniteNumber(entry.y1) && isFiniteNumber(entry.x2) && isFiniteNumber(entry.y2)
        && (entry.time1 === undefined || isFiniteNumber(entry.time1))
        && (entry.time2 === undefined || isFiniteNumber(entry.time2))
        && (entry.price1 === undefined || isFiniteNumber(entry.price1))
        && (entry.price2 === undefined || isFiniteNumber(entry.price2));
    });
    result[key] = valid.map((entry) => ({
      ...entry,
      ...(typeof entry.label === 'string' ? { label: entry.label.slice(0, 120) } : {}),
      ...(isHexColor(entry.color) ? { color: entry.color } : {}),
      ...(typeof entry.hidden === 'boolean' ? { hidden: entry.hidden } : {}),
      ...(typeof entry.locked === 'boolean' ? { locked: entry.locked } : {}),
    }));
  }
  return result;
}

function sanitizeIndicatorStyle(value: unknown): IndicatorStyle | undefined {
  if (!isRecord(value) || !isHexColor(value.color) || !isFiniteNumber(value.lineWidth)
    || !isFiniteNumber(value.opacity) || !isFiniteNumber(value.fillOpacity)
    || !['solid', 'dashed', 'dotted'].includes(String(value.lineStyle))) return undefined;
  let seriesColors: Record<string, string> | undefined;
  if (isRecord(value.seriesColors)) {
    seriesColors = {};
    for (const [key, color] of Object.entries(value.seriesColors)) {
      if (isHexColor(color)) seriesColors[key] = color;
    }
  }
  return {
    color: value.color,
    lineWidth: Math.min(8, Math.max(0.5, value.lineWidth)),
    opacity: Math.min(1, Math.max(0, value.opacity)),
    fillOpacity: Math.min(1, Math.max(0, value.fillOpacity)),
    lineStyle: value.lineStyle as IndicatorStyle['lineStyle'],
    ...(seriesColors ? { seriesColors } : {}),
  };
}

function sanitizeSavedWorkspace(value: unknown): SavedWorkspace | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id || value.id.length > 160
    || typeof value.name !== 'string' || !value.name.trim() || typeof value.savedAt !== 'string'
    || !Number.isFinite(Date.parse(value.savedAt))) return null;
  if (!Array.isArray(value.symbols) || !Array.isArray(value.studies)
    || !['1', '2', '3', '4'].includes(String(value.layout))
    || typeof value.timeframe !== 'string' || !TIMEFRAMES.some((item) => item.value === value.timeframe)) return null;

  const symbols = [...new Set(value.symbols.filter((symbol): symbol is string =>
    typeof symbol === 'string' && SYMBOLS.some((item) => item.symbol === symbol)))].slice(0, 4);
  if (!symbols.length) return null;
  const studies = [...new Set(value.studies.filter((study): study is Study =>
    typeof study === 'string' && STUDIES.some((item) => item.id === study && item.status === 'available')))];
  const timeframeByChart = isRecord(value.timeframeByChart) ? Object.fromEntries(Object.entries(value.timeframeByChart).filter(([key, frame]) => ['0','1','2','3'].includes(key) && typeof frame === 'string' && TIMEFRAMES.some((item) => item.value === frame))) as Record<string, string> : undefined;
  const settings = isRecord(value.indicatorSettings) ? value.indicatorSettings : {};
  const indicatorSettings: IndicatorSettings = {
    rsiPeriod: isFiniteNumber(settings.rsiPeriod) && settings.rsiPeriod >= 2 && settings.rsiPeriod <= 200 ? settings.rsiPeriod : DEFAULT_INDICATOR_SETTINGS.rsiPeriod,
    macdFast: isFiniteNumber(settings.macdFast) && settings.macdFast >= 2 && settings.macdFast <= 100 ? settings.macdFast : DEFAULT_INDICATOR_SETTINGS.macdFast,
    macdSlow: isFiniteNumber(settings.macdSlow) && settings.macdSlow >= 3 && settings.macdSlow <= 200 ? settings.macdSlow : DEFAULT_INDICATOR_SETTINGS.macdSlow,
    macdSignal: isFiniteNumber(settings.macdSignal) && settings.macdSignal >= 2 && settings.macdSignal <= 100 ? settings.macdSignal : DEFAULT_INDICATOR_SETTINGS.macdSignal,
  };

  let indicatorParameters: SavedWorkspace['indicatorParameters'];
  if (isRecord(value.indicatorParameters)) {
    const entries = Object.entries(value.indicatorParameters).slice(0, 100);
    if (entries.every(([, params]) => isRecord(params) && Object.values(params).every(isFiniteNumber))) {
      indicatorParameters = Object.fromEntries(entries.map(([id, params]) => [id, { ...(params as Record<string, number>) }]));
    }
  }

  let indicatorInstances: IndicatorInstance[] | undefined;
  if (Array.isArray(value.indicatorInstances) && value.indicatorInstances.length <= 100
    && value.indicatorInstances.every((item) => isRecord(item) && typeof item.id === 'string'
      && INDICATOR_CATALOG.some((definition) => definition.id === item.indicatorId)
      && typeof item.visible === 'boolean' && isHexColor(item.color) && isRecord(item.params)
      && Object.values(item.params).every(isFiniteNumber)
      && (item.style === undefined || sanitizeIndicatorStyle(item.style) !== undefined))) {
    indicatorInstances = value.indicatorInstances.map((item) => ({
      id: String((item as Record<string, unknown>).id),
      indicatorId: (item as Record<string, unknown>).indicatorId as IndicatorId,
      visible: (item as Record<string, unknown>).visible as boolean,
      color: (item as Record<string, unknown>).color as string,
      params: { ...((item as Record<string, unknown>).params as Record<string, number>) },
      ...(sanitizeIndicatorStyle((item as Record<string, unknown>).style) ? { style: sanitizeIndicatorStyle((item as Record<string, unknown>).style) } : {}),
    }));
  }

  const indicatorStyles = isRecord(value.indicatorStyles)
    ? Object.fromEntries(Object.entries(value.indicatorStyles).flatMap(([id, style]) => {
        const safeStyle = sanitizeIndicatorStyle(style);
        return safeStyle ? [[id, safeStyle]] : [];
      }))
    : undefined;
  const hiddenIndicatorLinesByChart = isRecord(value.hiddenIndicatorLinesByChart)
    ? Object.fromEntries(Object.entries(value.hiddenIndicatorLinesByChart).filter(([, lines]) =>
        isRecord(lines) && Object.values(lines).every((hidden) => typeof hidden === 'boolean')))
    : undefined;

  return {
    id: value.id,
    name: value.name.trim().slice(0, 40),
    savedAt: value.savedAt,
    symbols,
    timeframe: value.timeframe,
    studies,
    layout: value.layout as SavedWorkspace['layout'],
    timeframeByChart,
    indicatorSettings,
    indicatorParameters,
    indicatorInstances,
    indicatorStyles: indicatorStyles as SavedWorkspace['indicatorStyles'],
    drawingsByChart: sanitizeDrawingsByChart(value.drawingsByChart),
    hiddenIndicatorLinesByChart: hiddenIndicatorLinesByChart as SavedWorkspace['hiddenIndicatorLinesByChart'],
  };
}

function parseSavedWorkspaces(raw: string): SavedWorkspace[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  return parsed.slice(0, 20).flatMap((entry) => {
    const workspace = sanitizeSavedWorkspace(entry);
    if (!workspace || seen.has(workspace.id)) return [];
    seen.add(workspace.id);
    return [workspace];
  });
}


function relativeStrengthIndex(values: number[], period = 14): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null);
  if (values.length <= period) return result;
  let gains = 0; let losses = 0;
  for (let i = 1; i <= period; i++) { const change = values[i] - values[i - 1]; gains += Math.max(change, 0); losses += Math.max(-change, 0); }
  let averageGain = gains / period; let averageLoss = losses / period;
  const score = () => averageLoss === 0 ? (averageGain === 0 ? 50 : 100) : 100 - 100 / (1 + averageGain / averageLoss);
  result[period] = score();
  for (let i = period + 1; i < values.length; i++) { const change = values[i] - values[i - 1]; averageGain = (averageGain * (period - 1) + Math.max(change, 0)) / period; averageLoss = (averageLoss * (period - 1) + Math.max(-change, 0)) / period; result[i] = score(); }
  return result;
}

function exponentialNullable(values: (number | null)[], period: number): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null); const alpha = 2 / (period + 1);
  let seed: number[] = []; let previous: number | null = null;
  values.forEach((value, index) => { if (value === null) return; if (previous === null) { seed.push(value); if (seed.length === period) { previous = seed.reduce((sum, item) => sum + item, 0) / period; result[index] = previous; } return; } previous = value * alpha + previous * (1 - alpha); result[index] = previous; });
  return result;
}
function average(values: number[], period: number, exponential = false): (number | null)[] {
  const result: (number | null)[] = [];
  let previous: number | null = null;
  const alpha = 2 / (period + 1);
  values.forEach((value, index) => {
    if (index + 1 < period) { result.push(null); return; }
    if (exponential) {
      previous = previous === null ? values.slice(index + 1 - period, index + 1).reduce((a, b) => a + b, 0) / period : value * alpha + previous * (1 - alpha);
      result.push(previous);
    } else result.push(values.slice(index + 1 - period, index + 1).reduce((a, b) => a + b, 0) / period);
  });
  return result;
}

function formatPrice(value: number, symbol: string) {
  const digits = symbol.includes('JPY') ? 3 : ['XAUUSD', 'XAGUSD', 'WTIUSD', 'BRENT'].includes(symbol) ? 2 : ['BTCUSD', 'ETHUSD', 'SOLUSD'].includes(symbol) ? 1 : value < 10 ? 5 : 2;
  return value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function ChartPanel({ symbol, timeframe, studies: panelStudies, indicatorSettings, indicatorParameters, indicatorInstances, indicatorStyles, drawings, onDrawingsChange, onSymbolChange, onTimeframeChange, index, sessionPreferences, newsEvents, clock, hiddenIndicatorLines, onToggleIndicatorLine, initialAssetClass, replayIndex, synchronizedTime, onSyncTimeChange }: { initialAssetClass?: AssetClass; replayIndex: number | null; synchronizedTime: number | null; onSyncTimeChange: (time: number | null) => void; symbol: string; timeframe: string; studies: Study[]; indicatorSettings: IndicatorSettings; indicatorParameters: Record<string, Record<string, number>>; indicatorInstances: IndicatorInstance[]; indicatorStyles: Record<string, IndicatorStyle>; drawings: Drawing[]; onDrawingsChange: (drawings: Drawing[]) => void; onSymbolChange: (symbol: string) => void; onTimeframeChange: (timeframe: string) => void; index: number; sessionPreferences: SessionPreferences; newsEvents: NewsEvent[]; clock: Date; hiddenIndicatorLines: Record<string, boolean>; onToggleIndicatorLine: (key: string) => void }) {
  const [bars, setBars] = useState<Bar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);
  const [inspectedBarIndex, setInspectedBarIndex] = useState<number | null>(null);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('select');
  const [pendingTrendPoint, setPendingTrendPoint] = useState<{ x: number; y: number; time: number; price: number } | null>(null);
  const [drawingManagerOpen, setDrawingManagerOpen] = useState(false);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [drawingLabelDraft, setDrawingLabelDraft] = useState('');
  useEffect(() => { setDrawingLabelDraft(drawings.find((drawing) => drawing.id === selectedDrawingId)?.label ?? ''); }, [selectedDrawingId, drawings]);
  useEffect(() => {
    const handleDrawingKeys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedDrawingId) {
        const selectedDrawing = drawings.find((drawing) => drawing.id === selectedDrawingId);
        if (!selectedDrawing || selectedDrawing.locked) return;
        event.preventDefault();
        commitDrawings(drawings.filter((drawing) => drawing.id !== selectedDrawingId));
        setSelectedDrawingId(null);
      } else if (event.key === 'Escape') {
        setDrawingTool('select');
        setPendingTrendPoint(null);
        setSelectedDrawingId(null);
      }
    };
    window.addEventListener('keydown', handleDrawingKeys);
    return () => window.removeEventListener('keydown', handleDrawingKeys);
  }, [selectedDrawingId, drawings, drawingTool]);
  const [drawingHistory, setDrawingHistory] = useState<DrawingHistory<Drawing[]>>({ past: [], future: [] });
  const commitDrawings = (next: Drawing[]) => { setDrawingHistory((history) => commitDrawingHistory(history, drawings, next)); onDrawingsChange(next); };
  const undoDrawing = () => { const result = undoDrawingHistory(drawingHistory, drawings); if (!result) return; setDrawingHistory(result.history); onDrawingsChange(result.value); setSelectedDrawingId(null); };
  const redoDrawing = () => { const result = redoDrawingHistory(drawingHistory, drawings); if (!result) return; setDrawingHistory(result.history); onDrawingsChange(result.value); setSelectedDrawingId(null); };
  const duplicateDrawing = (drawing: Drawing) => {
    if (drawing.locked) return;
    const offset = Math.max((plot?.high ?? 1) - (plot?.low ?? 0), 0.0001) * 0.02;
    const interval = bars.length > 1 ? Math.max(1, bars[bars.length - 1].time - bars[bars.length - 2].time) : 60_000;
    const id = Date.now().toString() + Math.random().toString(36).slice(2);
    const copy: Drawing = drawing.kind === 'level'
      ? { ...drawing, id, y: drawing.y - 14, price: (drawing.price ?? plot?.high ?? 0) + offset, label: 'Copy of ' + (drawing.label || 'Price level') }
      : { ...drawing, id, x1: drawing.x1 + 14, x2: drawing.x2 + 14, y1: drawing.y1 - 14, y2: drawing.y2 - 14, time1: drawing.time1 === undefined ? undefined : drawing.time1 + interval, time2: drawing.time2 === undefined ? undefined : drawing.time2 + interval, price1: drawing.price1 === undefined ? undefined : drawing.price1 + offset, price2: drawing.price2 === undefined ? undefined : drawing.price2 + offset, label: 'Copy of ' + (drawing.label || drawing.kind) };
    commitDrawings([...drawings, copy]); setSelectedDrawingId(copy.id); setDrawingManagerOpen(true);
  };
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 0 });
  useEffect(() => {
    if (!bars.length) return;
    if (replayIndex === null) setVisibleRange({ start: Math.max(0, bars.length - 120), end: bars.length });
    else setVisibleRange(getReplayWindow(replayIndex, bars.length, 120));
  }, [replayIndex, bars.length]);
  const [panGesture, setPanGesture] = useState<{ pointerId: number; clientX: number; start: number; end: number } | null>(null);
  const [drawingDrag, setDrawingDrag] = useState<{ id: string; mode: 'move' | 'start' | 'end'; pointerId: number; originX: number; originY: number; original: Drawing; originalDrawings: Drawing[] } | null>(null);
  useEffect(() => {
    setDrawingHistory({ past: [], future: [] });
    setDrawingDrag(null);
    setPanGesture(null);
    setSelectedDrawingId(null);
    setPendingTrendPoint(null);
    setDrawingTool('select');
    setCrosshair(null);
    setInspectedBarIndex(null);
  }, [index, symbol, timeframe]);
  const [symbolMenu, setSymbolMenu] = useState(false);
  const [query, setQuery] = useState('');
  const [chartStyle, setChartStyle] = useState<'candles' | 'line' | 'ohlc' | 'heikin-ashi'>('candles');
  const [showVolumeProfile, setShowVolumeProfile] = useState(false);
  const displayBars = useMemo(() => chartStyle === 'heikin-ashi' ? createHeikinAshiBars(bars) : bars, [bars, chartStyle]);
  const selected = SYMBOLS.find((item) => item.symbol === symbol) ?? { symbol, assetClass: initialAssetClass ?? (symbol.startsWith('BTC') || symbol.startsWith('ETH') || symbol.startsWith('SOL') ? 'crypto' : symbol.includes('USD') ? 'forex' : 'stocks'), label: 'Synthetic screener instrument' };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ assetClass: selected.assetClass, symbol, timeframe, limit: '180' });
    fetch('/api/v1/charting/bars?' + params.toString())
      .then(async (response) => {
        if (!response.ok) throw new Error('Chart data request failed (' + response.status + ').');
        const payload = await response.json() as { bars?: Bar[] };
        if (!Array.isArray(payload.bars) || payload.bars.length === 0) throw new Error('No demonstration bars are available for this selection.');
        if (active) { setBars(payload.bars); setVisibleRange({ start: Math.max(0, payload.bars.length - 120), end: payload.bars.length }); }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        try {
          const fallbackBars = createSimulatedBars(symbol, timeframe, 180);
          setBars(fallbackBars);
          setVisibleRange({ start: Math.max(0, fallbackBars.length - 120), end: fallbackBars.length });
          setError('');
        } catch {
          setError(reason instanceof Error ? reason.message : 'Chart data could not be loaded.');
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [symbol, timeframe, selected.assetClass]);

  const metrics = useMemo(() => {
    const closes = bars.map((bar) => bar.close);
    const ema = average(closes, 20, true);
    const sma = average(closes, 50);
    const middle = average(closes, 20);
    const deviation = closes.map((_, i) => {
      if (i < 19) return null;
      const sample = closes.slice(i - 19, i + 1);
      const mean = sample.reduce((a, b) => a + b, 0) / sample.length;
      return Math.sqrt(sample.reduce((sum, n) => sum + (n - mean) ** 2, 0) / sample.length);
    });
    const vwap: (number | null)[] = [];
    let pv = 0; let volume = 0;
    bars.forEach((bar) => { const v = bar.volume ?? 1; pv += ((bar.high + bar.low + bar.close) / 3) * v; volume += v; vwap.push(pv / volume); });
    const rsi = relativeStrengthIndex(closes, indicatorSettings.rsiPeriod);
    const fast = average(closes, indicatorSettings.macdFast, true);
    const slow = average(closes, indicatorSettings.macdSlow, true);
    const macd = fast.map((value, i) => value === null || slow[i] === null ? null : value - (slow[i] as number));
    const signal = exponentialNullable(macd, indicatorSettings.macdSignal);
    const histogram = macd.map((value, i) => value === null || signal[i] === null ? null : value - (signal[i] as number));
    const macdScale = Math.max(0.000001, ...histogram.filter((value): value is number => value !== null).map(Math.abs), ...macd.filter((value): value is number => value !== null).map(Math.abs), ...signal.filter((value): value is number => value !== null).map(Math.abs));
    const indicatorOutputs = Object.fromEntries(INDICATOR_CATALOG.filter((item) => panelStudies.includes(item.id as Study) && item.status === 'available').map((item) => [item.id, calculateIndicator(item.id, bars, { ...item.defaults, ...(indicatorParameters[item.id] ?? {}), ...(item.id === 'rsi' ? { period: indicatorSettings.rsiPeriod } : {}), ...(item.id === 'macd' ? { fast: indicatorSettings.macdFast, slow: indicatorSettings.macdSlow, signal: indicatorSettings.macdSignal } : {}) })]));
    const instanceOutputs = Object.fromEntries(indicatorInstances.map((instance) => [instance.id, calculateIndicator(instance.indicatorId, bars, { ...(INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId)?.defaults ?? {}), ...instance.params })]));
    return { ema, sma, middle, deviation, vwap, rsi, macd, signal, histogram, macdScale, indicatorOutputs, instanceOutputs };
  }, [bars, indicatorSettings, indicatorParameters, panelStudies, indicatorInstances]);

  const plot = useMemo(() => {
    if (!bars.length) return null;
    const width = 1000; const height = 440; const left = 12; const right = 78; const top = 18; const bottom = 56;
    const count = Math.max(1, Math.min(bars.length, visibleRange.end - visibleRange.start || Math.min(120, bars.length)));
    const start = Math.max(0, Math.min(bars.length - count, visibleRange.end - visibleRange.start ? visibleRange.start : bars.length - count));
    const end = start + count; const visibleBars = bars.slice(start, end);
    const overlayArrays: (number | null)[][] = [];
    if (panelStudies.includes('ema')) overlayArrays.push(metrics.ema);
    if (panelStudies.includes('sma')) overlayArrays.push(metrics.sma);
    if (panelStudies.includes('vwap')) overlayArrays.push(metrics.vwap);
    panelStudies.forEach((id) => {
      const definition = INDICATOR_CATALOG.find((item) => item.id === id);
      if (!definition?.overlay || definition.status !== 'available' || id === 'ema' || id === 'sma') return;
      getIndicatorSeries(metrics.indicatorOutputs[id] ?? {}).forEach(([, values]) => overlayArrays.push(values));
    });
    indicatorInstances.filter((instance) => instance.visible).forEach((instance) => {
      const definition = INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId);
      if (definition?.overlay) getIndicatorSeries(metrics.instanceOutputs[instance.id] ?? {}).forEach(([, values]) => overlayArrays.push(values));
    });
    const visibleOverlayValues = overlayArrays.flatMap((values) => values.slice(start, end).filter((value): value is number => typeof value === 'number' && Number.isFinite(value)));
    const min = Math.min(...visibleBars.map((bar) => bar.low), ...visibleOverlayValues);
    const max = Math.max(...visibleBars.map((bar) => bar.high), ...visibleOverlayValues);
    const pad = (max - min) * 0.09 || Math.abs(max) * 0.002;
    const low = min - pad; const high = max + pad;
    const xStep = (width - left - right) / count;
    const x = (i: number) => left + xStep * (i - start + 0.5);
    const y = (value: number) => top + (high - value) / (high - low) * (height - top - bottom);
    const points = (values: (number | null)[]) => values.map((value, i) => value === null || i < start || i >= end ? '' : x(i) + ',' + y(value)).filter(Boolean).join(' ');
    return { width, height, left, right, top, bottom, low, high, xStep, x, y, points, start, end, count, last: visibleBars[visibleBars.length - 1] };
  }, [bars, visibleRange, metrics, panelStudies, indicatorInstances]);

  const volumeProfile = useMemo(() => plot ? buildVolumeAtPriceProfile(bars.slice(plot.start, plot.end), 24) : [], [bars, plot]);
  const synchronizedBarIndex = synchronizedTime === null || !bars.length ? -1 : bars.reduce((best, bar, index) => Math.abs(bar.time - synchronizedTime) < Math.abs(bars[best].time - synchronizedTime) ? index : best, 0);
  const synchronizedBarVisible = synchronizedBarIndex >= (plot?.start ?? 0) && synchronizedBarIndex < (plot?.end ?? 0) && (replayIndex === null || synchronizedBarIndex <= replayIndex);
  const hoveredBar = crosshair && plot && bars.length ? bars[Math.max(0,Math.min(bars.length-1,Math.floor((crosshair.x-plot.left)/plot.xStep+plot.start)))] : null;
  const hoveredBarTime = hoveredBar ? new Date(hoveredBar.time * 1000).toLocaleString() : '';
  const hoveredBarIndex = hoveredBar ? bars.indexOf(hoveredBar) : -1;
  const maxInspectableIndex = Math.max(0, Math.min(bars.length - 1, replayIndex ?? bars.length - 1));
  const activeInspectorIndex = Math.max(0, Math.min(maxInspectableIndex, inspectedBarIndex ?? (hoveredBarIndex >= 0 ? hoveredBarIndex : maxInspectableIndex)));
  const inspectedBar = bars[activeInspectorIndex];
  const inspectorIndicatorValues = [
    ...(panelStudies.includes('ema') ? [{ name: 'EMA 20', value: metrics.ema[activeInspectorIndex] }] : []),
    ...(panelStudies.includes('sma') ? [{ name: 'SMA 50', value: metrics.sma[activeInspectorIndex] }] : []),
    ...(panelStudies.includes('vwap') ? [{ name: 'VWAP', value: metrics.vwap[activeInspectorIndex] }] : []),
    ...(panelStudies.includes('rsi') ? [{ name: 'RSI ' + indicatorSettings.rsiPeriod, value: metrics.rsi[activeInspectorIndex] }] : []),
    ...(panelStudies.includes('macd') ? [{ name: 'MACD', value: metrics.macd[activeInspectorIndex] }, { name: 'Signal', value: metrics.signal[activeInspectorIndex] }, { name: 'Histogram', value: metrics.histogram[activeInspectorIndex] }] : []),
    ...panelStudies.filter((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id); return def?.status === 'available' && !['ema','sma','rsi','macd'].includes(id); }).flatMap((id) => getIndicatorSeries(metrics.indicatorOutputs[id] ?? {}).map(([key, values]) => ({ name: id.toUpperCase() + ' · ' + key, value: values[activeInspectorIndex] }))),
    ...indicatorInstances.filter((instance) => instance.visible).flatMap((instance) => getIndicatorSeries(metrics.instanceOutputs[instance.id] ?? {}).map(([key, values]) => ({ name: (INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId)?.name ?? instance.indicatorId) + ' #' + instance.id.slice(-3) + ' · ' + key, value: values[activeInspectorIndex] })))
  ];
  const indicatorLegendItems = [
    ...(panelStudies.includes('ema') ? [{ key: 'study:ema:value', label: 'EMA 20', color: indicatorStyles.ema?.color ?? '#46c6ff' }] : []),
    ...(panelStudies.includes('sma') ? [{ key: 'study:sma:value', label: 'SMA 50', color: indicatorStyles.sma?.color ?? '#f3bd72' }] : []),
    ...(panelStudies.includes('vwap') ? [{ key: 'study:vwap:value', label: 'VWAP', color: indicatorStyles.vwap?.color ?? '#42d9b0' }] : []),
    ...panelStudies.filter((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id); return def?.overlay && def.status === 'available' && id !== 'ema' && id !== 'sma'; }).flatMap((id) => getIndicatorSeries(metrics.indicatorOutputs[id] ?? {}).map(([seriesKey]) => ({ key: 'study:' + id + ':' + seriesKey, label: (INDICATOR_CATALOG.find((item) => item.id === id)?.name ?? id) + ' · ' + seriesKey, color: indicatorStyles[id]?.seriesColors?.[seriesKey] ?? indicatorStyles[id]?.color ?? STUDIES.find((item) => item.id === id)?.color ?? '#c49aff' }))),
    ...indicatorInstances.filter((instance) => instance.visible && INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId)?.overlay).flatMap((instance) => getIndicatorSeries(metrics.instanceOutputs[instance.id] ?? {}).map(([seriesKey]) => ({ key: 'instance:' + instance.id + ':' + seriesKey, label: (INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId)?.name ?? instance.indicatorId) + ' #' + instance.id.slice(-3) + ' · ' + seriesKey, color: instance.style?.seriesColors?.[seriesKey] ?? instance.style?.color ?? instance.color }))),
    ...(panelStudies.includes('rsi') ? [{ key: 'study:rsi:value', label: 'RSI ' + indicatorSettings.rsiPeriod, color: indicatorStyles.rsi?.color ?? '#46c6ff' }] : []),
    ...(panelStudies.includes('macd') ? [
      { key: 'study:macd:line', label: 'MACD · Main', color: indicatorStyles.macd?.seriesColors?.line ?? indicatorStyles.macd?.color ?? '#46c6ff' },
      { key: 'study:macd:signal', label: 'MACD · Signal', color: indicatorStyles.macd?.seriesColors?.signal ?? '#f3bd72' },
      { key: 'study:macd:histogram', label: 'MACD · Histogram', color: indicatorStyles.macd?.seriesColors?.histogram ?? '#42d9b0' },
    ] : []),
    ...panelStudies.filter((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id); return def && !def.overlay && def.status === 'available' && !['rsi','macd'].includes(id); }).flatMap((id) => getIndicatorSeries(metrics.indicatorOutputs[id] ?? {}).map(([seriesKey]) => ({ key: 'study:' + id + ':' + seriesKey, label: (INDICATOR_CATALOG.find((item) => item.id === id)?.name ?? id) + ' · ' + seriesKey, color: indicatorStyles[id]?.seriesColors?.[seriesKey] ?? indicatorStyles[id]?.color ?? STUDIES.find((item) => item.id === id)?.color ?? '#c49aff' }))),
  ];
  const filteredSymbols = SYMBOLS.filter((item) => (item.symbol + ' ' + item.label).toLowerCase().includes(query.toLowerCase()));
  const lastIndex = Math.max(0, Math.min(bars.length - 1, replayIndex ?? bars.length - 1));
  const last = bars[lastIndex];
  const prior = bars[Math.max(0, lastIndex - 1)];
  const change = bars.length > 1 && last && prior ? ((last.close - prior.close) / prior.close) * 100 : 0;
  const selectedDrawing = drawings.find((drawing) => drawing.id === selectedDrawingId);
  const drawingInstruction = drawingTool === 'select'
    ? selectedDrawing ? 'Selected: ' + (selectedDrawing.label || selectedDrawing.kind) + ' · Drag to move or adjust its anchors · Delete to remove · Esc to deselect tool' : 'Select a drawing to edit it · Drag the chart to pan · Choose a drawing tool to annotate'
    : drawingTool === 'level' ? 'Price level · Click anywhere in the plot to place a horizontal level · Esc to cancel'
    : drawingTool === 'vertical' ? 'Time marker · Click the plot to place a vertical marker · Esc to cancel'
    : drawingTool === 'text' ? 'Text note · Click the plot to add a note, then rename it in Drawing Manager · Esc to cancel'
    : pendingTrendPoint ? (drawingTool === 'fib' ? 'Fibonacci · First swing point set · Click the second swing point to finish · Esc to cancel' : 'Drawing · First anchor set · Click the second point to finish · Esc to cancel')
    : drawingTool === 'fib' ? 'Fibonacci retracement · Click the first swing point, then the second · Esc to cancel'
    : drawingTool === 'rectangle' ? 'Rectangle · Click the first corner, then the opposite corner · Esc to cancel'
    : drawingTool === 'ray' ? 'Ray · Click the start point, then the direction point · Esc to cancel'
    : 'Trendline · Click the first point, then the second point · Esc to cancel';

  const nudgeDrawingAnchor = (event: React.KeyboardEvent<SVGCircleElement>, drawing: Drawing, mode: 'start' | 'end') => {
    if (drawing.locked || !plot || drawing.kind === 'level') return;
    const key = event.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    const isStart = mode === 'start';
    const oldTime = isStart ? drawing.time1 : drawing.time2;
    const oldPrice = isStart ? drawing.price1 : drawing.price2;
    const oldX = isStart ? drawing.x1 : drawing.x2;
    const oldY = isStart ? drawing.y1 : drawing.y2;
    let oldIndex = oldTime === undefined
      ? Math.max(0, Math.min(bars.length - 1, Math.round((oldX - plot.left) / plot.xStep + plot.start - .5)))
      : 0;
    if (oldTime !== undefined && bars.length) {
      for (let i = 1; i < bars.length; i++) {
        if (Math.abs(bars[i].time - oldTime) < Math.abs(bars[oldIndex].time - oldTime)) oldIndex = i;
      }
    }
    const timeStep = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    const priceStep = (plot.high - plot.low) / 200;
    const priceDirection = key === 'ArrowUp' ? 1 : key === 'ArrowDown' ? -1 : 0;
    const nextIndex = Math.max(0, Math.min(bars.length - 1, oldIndex + timeStep));
    const basePrice = oldPrice ?? plot.high - ((oldY - plot.top) / (plot.height - plot.top - plot.bottom)) * (plot.high - plot.low);
    const nextPrice = drawing.kind === 'vertical' ? basePrice : basePrice + priceDirection * priceStep;
    const patch = isStart
      ? { time1: bars[nextIndex]?.time ?? oldTime, price1: nextPrice, x1: plot.x(nextIndex), y1: plot.y(nextPrice) }
      : { time2: bars[nextIndex]?.time ?? oldTime, price2: nextPrice, x2: plot.x(nextIndex), y2: plot.y(nextPrice) };
    const updated = drawings.map(item => item.id === drawing.id ? { ...item, ...patch } as Drawing : item);
    setDrawingHistory(history => ({ past: [...history.past.slice(-39), drawings], future: [] }));
    onDrawingsChange(updated);
    setSelectedDrawingId(drawing.id);
  };

  const beginAnchorDrag = (event: React.PointerEvent<SVGCircleElement>, drawing: Drawing, mode: 'start' | 'end') => {
    if (drawing.locked || !plot) return;
    event.stopPropagation();
    const svg = event.currentTarget.ownerSVGElement;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return;
    const point = svg.createSVGPoint(); point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    setSelectedDrawingId(drawing.id); setDrawingManagerOpen(true);
    setDrawingDrag({ id: drawing.id, mode, pointerId: event.pointerId, originX: local.x, originY: local.y, original: drawing, originalDrawings: drawings });
    svg.setPointerCapture(event.pointerId);
  };

  return (
    <article className="mevo-chart-panel">
      <div className="mevo-chart-panel-toolbar">
        <div className="mevo-chart-symbol-wrap">
          <button type="button" className="mevo-chart-symbol-trigger" onClick={() => setSymbolMenu(!symbolMenu)} aria-expanded={symbolMenu}>
            <span className="mevo-chart-symbol-code">{symbol}</span><ChevronDown size={13} />
          </button>
          <span className="mevo-chart-symbol-name">{selected.label}</span>
          {symbolMenu && <div className="mevo-chart-symbol-menu">
            <div className="mevo-chart-symbol-search"><Search size={13} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search symbols" autoFocus /></div>
            {filteredSymbols.map((item) => <button type="button" key={item.symbol} onClick={() => { onSymbolChange(item.symbol); setSymbolMenu(false); setQuery(''); }}><strong>{item.symbol}</strong><span>{item.label}</span></button>)}
          </div>}
        </div>
        <div className="mevo-chart-panel-actions">
          <div className="mevo-chart-timeframes">{TIMEFRAMES.map((item) => <button type="button" key={item.value} className={timeframe === item.value ? 'active' : ''} onClick={() => onTimeframeChange(item.value)}>{item.label}</button>)}</div>
          <label className="mevo-chart-style-select"><CandlestickChart size={13}/><select aria-label="Chart style" value={chartStyle} onChange={(event) => setChartStyle(event.target.value as typeof chartStyle)}><option value="candles">Candles</option><option value="ohlc">OHLC bars</option><option value="heikin-ashi">Heikin-Ashi</option><option value="line">Line</option></select></label>
          <button type="button" className={'mevo-chart-icon-action ' + (showVolumeProfile ? 'active' : '')} title="Toggle illustrative volume-at-price profile" aria-pressed={showVolumeProfile} onClick={() => setShowVolumeProfile((value) => !value)}>VAP</button>
          <button type="button" className="mevo-chart-icon-action" title="Zoom in" aria-label="Zoom in" onClick={() => { if (!plot) return; const count = Math.max(20, Math.floor(plot.count * .8)); const start = Math.max(0, Math.min(bars.length - count, plot.end - count)); setVisibleRange({ start, end: start + count }); }}>+</button>
          <button type="button" className="mevo-chart-icon-action" title="Zoom out" aria-label="Zoom out" onClick={() => { if (!plot) return; const count = Math.min(bars.length, Math.ceil(plot.count * 1.25)); const start = Math.max(0, plot.end - count); setVisibleRange({ start, end: start + count }); }}>−</button>
          <button type="button" className="mevo-chart-icon-action" title="Reset zoom" onClick={() => setVisibleRange({ start: Math.max(0, bars.length - 120), end: bars.length })}>Reset</button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'level' ? 'active' : '')} title="Draw horizontal price level" aria-pressed={drawingTool === 'level'} onClick={() => { setDrawingTool(drawingTool === 'level' ? 'select' : 'level'); setPendingTrendPoint(null); }}><Minus size={14} /></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'trend' ? 'active' : '')} title="Draw trendline: select two points" aria-pressed={drawingTool === 'trend'} onClick={() => { setDrawingTool(drawingTool === 'trend' ? 'select' : 'trend'); setPendingTrendPoint(null); }}><TrendingUp size={14} /></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'ray' ? 'active' : '')} title="Draw ray: select two points" aria-pressed={drawingTool === 'ray'} onClick={() => { setDrawingTool(drawingTool === 'ray' ? 'select' : 'ray'); setPendingTrendPoint(null); }}><TrendingUp size={14} /></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'rectangle' ? 'active' : '')} title="Draw price/time rectangle" aria-pressed={drawingTool === 'rectangle'} onClick={() => { setDrawingTool(drawingTool === 'rectangle' ? 'select' : 'rectangle'); setPendingTrendPoint(null); }}><Layers3 size={14} /></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'fib' ? 'active' : '')} title="Fibonacci retracement: select swing high and low" aria-pressed={drawingTool === 'fib'} onClick={() => { setDrawingTool(drawingTool === 'fib' ? 'select' : 'fib'); setPendingTrendPoint(null); }}><span className="mevo-chart-fib-glyph">ƒ</span></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'vertical' ? 'active' : '')} title="Add vertical time marker" aria-pressed={drawingTool === 'vertical'} onClick={() => { setDrawingTool(drawingTool === 'vertical' ? 'select' : 'vertical'); setPendingTrendPoint(null); }}>│</button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingTool === 'text' ? 'active' : '')} title="Add text annotation" aria-pressed={drawingTool === 'text'} onClick={() => { setDrawingTool(drawingTool === 'text' ? 'select' : 'text'); setPendingTrendPoint(null); }}>T</button>
          <button type="button" className="mevo-chart-icon-action" title="Undo drawing" aria-label="Undo drawing" disabled={!drawingHistory.past.length} onClick={undoDrawing}><Undo2 size={14} /></button>
          <button type="button" className="mevo-chart-icon-action" title="Redo drawing" aria-label="Redo drawing" disabled={!drawingHistory.future.length} onClick={redoDrawing}><Redo2 size={14} /></button>
          <button type="button" className={'mevo-chart-icon-action ' + (drawingManagerOpen ? 'active' : '')} title="Drawing manager" aria-expanded={drawingManagerOpen} onClick={() => setDrawingManagerOpen(!drawingManagerOpen)}><Layers3 size={14} /></button>
          <button type="button" className="mevo-chart-icon-action" title="Clear drawings" onClick={() => { if(drawings.some((drawing)=>!drawing.locked)) commitDrawings(drawings.filter((drawing)=>drawing.locked)); setPendingTrendPoint(null); setDrawingTool('select'); }}><Trash2 size={13} /></button>
        </div>
      </div>
      {drawingManagerOpen && <div className="mevo-chart-drawing-manager"><div className="mevo-chart-drawing-manager-head"><strong>Drawing manager</strong><span>{drawings.length} objects · saved with this chart workspace</span></div>{drawings.length === 0 ? <p className="mevo-chart-drawing-empty">No drawings yet. Choose a drawing tool and add one to the chart.</p> : drawings.map((drawing) => <div key={drawing.id} className={'mevo-chart-drawing-row ' + (selectedDrawingId === drawing.id ? 'selected' : '')}><button type="button" className="mevo-chart-drawing-select" onClick={() => setSelectedDrawingId(drawing.id)}><i className="mevo-chart-drawing-swatch" style={{background:drawing.color || '#b58cff'}}/><strong>{drawing.label || ({level:'Price level',trend:'Trendline',ray:'Ray',rectangle:'Rectangle',fib:'Fibonacci retracement',vertical:'Vertical marker',text:'Text annotation'} as Record<string,string>)[drawing.kind]}</strong><span>{drawing.kind === 'level' && drawing.price !== undefined ? formatPrice(drawing.price,symbol) : drawing.kind === 'level' ? 'Horizontal level' : drawing.kind === 'fib' ? 'Retracement levels' : 'Time / price drawing'}</span></button><button type="button" title={drawing.hidden ? 'Show drawing' : 'Hide drawing'} aria-label={drawing.hidden ? 'Show drawing' : 'Hide drawing'} onClick={() => commitDrawings(drawings.map((item)=>item.id===drawing.id?{...item,hidden:!item.hidden}:item))}>{drawing.hidden ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button type="button" title={drawing.locked ? 'Unlock drawing' : 'Lock drawing'} aria-label={drawing.locked ? 'Unlock drawing' : 'Lock drawing'} onClick={() => commitDrawings(drawings.map((item)=>item.id===drawing.id?{...item,locked:!item.locked}:item))}>{drawing.locked ? <Lock size={14}/> : <Unlock size={14}/>}</button><button type="button" title="Delete drawing" aria-label="Delete drawing" disabled={drawing.locked} onClick={() => {commitDrawings(drawings.filter((item)=>item.id!==drawing.id));if(selectedDrawingId===drawing.id)setSelectedDrawingId(null);}}><Trash2 size={14}/></button><button type="button" title="Duplicate drawing" aria-label="Duplicate drawing" disabled={drawing.locked} onClick={() => duplicateDrawing(drawing)}><Copy size={13}/></button>{selectedDrawingId===drawing.id && <div className="mevo-chart-drawing-edit"><label>Rename<input aria-label="Rename drawing" value={drawingLabelDraft} placeholder="e.g. Support, resistance, entry" maxLength={48} disabled={drawing.locked} onChange={(event)=>setDrawingLabelDraft(event.target.value)} onBlur={()=>{const label=drawingLabelDraft.trim();if(label!==(drawing.label??''))commitDrawings(drawings.map((item)=>item.id===drawing.id?{...item,label}:item));}} onKeyDown={(event)=>{if(event.key==='Enter')event.currentTarget.blur();if(event.key==='Escape')setDrawingLabelDraft(drawing.label??'');}}/></label><label>Line colour<input aria-label="Drawing line colour" type="color" value={drawing.color || '#b58cff'} disabled={drawing.locked} onChange={(event)=>commitDrawings(drawings.map((item)=>item.id===drawing.id?{...item,color:event.target.value}:item))}/></label></div>}</div>)}</div>}
      <div className="mevo-chart-price-strip">{sessionPreferences.showCountdown && <span className="mevo-chart-session-countdown">{sessionCountdown(sessionPreferences, clock)}</span>}
        {last ? <><strong>{formatPrice(last.close, symbol)}</strong><span className={change >= 0 ? 'positive' : 'negative'}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</span><span className="mevo-chart-strip-muted">DEMO SERIES</span></> : <span>Loading series…</span>}
      </div>
      {indicatorLegendItems.length > 0 && <div className="mevo-chart-indicator-legend" aria-label="Indicator visibility manager">
        <span className="mevo-chart-indicator-legend-title">INDICATORS</span>
        {indicatorLegendItems.map((item) => {
          const hidden = Boolean(hiddenIndicatorLines[item.key]);
          return <button type="button" key={item.key} className={'mevo-chart-indicator-legend-item' + (hidden ? ' is-hidden' : '')} aria-pressed={!hidden} title={(hidden ? 'Show ' : 'Hide ') + item.label} onClick={() => onToggleIndicatorLine(item.key)}>
            <i style={{ background: item.color, opacity: hidden ? 0.35 : 1 }} /><span>{item.label}</span>{hidden ? <EyeOff size={11} /> : <Eye size={11} />}
          </button>;
        })}
      </div>}
      <div className="mevo-chart-svg-wrap">
        {loading ? <div className="mevo-chart-state"><RefreshCw size={17} className="mevo-chart-spin" />Loading simulated series</div> : error || !plot ? <div className="mevo-chart-state is-error">{error || 'No chart data.'}</div> : (
          <svg className={'mevo-chart-svg ' + (drawingTool !== 'select' ? 'is-drawing' : '') + (panGesture ? ' is-panning' : '')} style={{ cursor: panGesture ? 'grabbing' : drawingTool !== 'select' ? 'crosshair' : 'grab', touchAction: 'none' }} viewBox={'0 0 ' + plot.width + ' ' + plot.height} role="group" aria-label={symbol + ' simulated ' + timeframe + ' chart. Interactive drawing controls are available when a drawing is selected.'} onPointerDown={(event) => { if (drawingTool !== 'select' || drawingDrag || panGesture) return; if (event.target === event.currentTarget) setSelectedDrawingId(null); setPanGesture({ pointerId: event.pointerId, clientX: event.clientX, start: plot.start, end: plot.end }); event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { const svg = event.currentTarget; const matrix = svg.getScreenCTM(); if (!matrix) return; const point = svg.createSVGPoint(); point.x = event.clientX; point.y = event.clientY; const local = point.matrixTransform(matrix.inverse()); setCrosshair({ x: local.x, y: local.y }); const syncIndex = Math.max(0, Math.min(bars.length - 1, Math.floor((local.x - plot.left) / plot.xStep + plot.start))); onSyncTimeChange(bars[syncIndex]?.time ?? null); if (drawingDrag && event.pointerId === drawingDrag.pointerId && plot) { const dx=local.x-drawingDrag.originX; const dy=local.y-drawingDrag.originY; const shift=Math.round(dx/plot.xStep); const priceDelta=-(dy/(plot.height-plot.top-plot.bottom))*(plot.high-plot.low); const original=drawingDrag.original; const next=drawings.map(item=>{if(item.id!==drawingDrag.id)return item;if(original.kind==='level')return {...original,price:(original.price??plot.high-((original.y-plot.top)/(plot.height-plot.top-plot.bottom))*(plot.high-plot.low))+priceDelta};const updatePoint=(which:'start'|'end')=>{const isStart=which==='start';const oldTime=isStart?original.time1:original.time2;const oldPrice=isStart?original.price1:original.price2;const oldX=isStart?original.x1:original.x2;const oldY=isStart?original.y1:original.y2;let oldIndex=oldTime===undefined?Math.round((oldX-plot.left)/plot.xStep+plot.start-.5):0;if(oldTime!==undefined){for(let j=1;j<bars.length;j++)if(Math.abs(bars[j].time-oldTime)<Math.abs(bars[oldIndex].time-oldTime))oldIndex=j;}const nextIndex=Math.max(0,Math.min(bars.length-1,oldIndex+(drawingDrag.mode==='move'?shift:shift)));const nextTime=bars[nextIndex]?.time??oldTime;const basePrice=oldPrice??plot.high-((oldY-plot.top)/(plot.height-plot.top-plot.bottom))*(plot.high-plot.low);const nextPrice=basePrice+priceDelta;return isStart?{time1:nextTime,price1:nextPrice,x1:plot.x(nextIndex),y1:plot.y(nextPrice)}:{time2:nextTime,price2:nextPrice,x2:plot.x(nextIndex),y2:plot.y(nextPrice)};};if(drawingDrag.mode==='move')return {...original,...updatePoint('start'),...updatePoint('end')};return {...original,...updatePoint(drawingDrag.mode)};});onDrawingsChange(next);return;} if (panGesture && event.pointerId === panGesture.pointerId) { const pixels = Math.max(1, svg.getBoundingClientRect().width * (plot.width - plot.left - plot.right) / plot.width); const shift = Math.round((panGesture.clientX - event.clientX) / pixels * plot.count); const start = Math.max(0, Math.min(bars.length - plot.count, panGesture.start + shift)); setVisibleRange({ start, end: start + plot.count }); } }} onPointerUp={(event) => { if(drawingDrag && event.pointerId === drawingDrag.pointerId){setDrawingHistory(history=>({...history,past:[...history.past.slice(-39),drawingDrag.originalDrawings],future:[]}));setDrawingDrag(null);} if(panGesture && event.pointerId === panGesture.pointerId) setPanGesture(null); if(event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={(event) => { if(drawingDrag && event.pointerId === drawingDrag.pointerId){onDrawingsChange(drawingDrag.originalDrawings);setDrawingDrag(null);} if(panGesture && event.pointerId === panGesture.pointerId) setPanGesture(null); }} onPointerLeave={() => { setCrosshair(null); onSyncTimeChange(null); }} onWheel={(event) => { event.preventDefault(); const svg = event.currentTarget; const matrix = svg.getScreenCTM(); if (!matrix) return; const point = svg.createSVGPoint(); point.x = event.clientX; point.y = event.clientY; const local = point.matrixTransform(matrix.inverse()); const count = Math.max(20, Math.min(bars.length, Math.round(plot.count * (event.deltaY < 0 ? .8 : 1.25)))); const ratio = Math.max(0, Math.min(1, (local.x - plot.left) / (plot.width - plot.left - plot.right))); const anchor = plot.start + ratio * plot.count; const start = Math.max(0, Math.min(bars.length - count, Math.round(anchor - ratio * count))); setVisibleRange({ start, end: start + count }); }} onClick={(event) => { if (drawingTool === 'select') return; const svg = event.currentTarget; const matrix = svg.getScreenCTM(); if (!matrix) return; const screenPoint = svg.createSVGPoint(); screenPoint.x = event.clientX; screenPoint.y = event.clientY; const local = screenPoint.matrixTransform(matrix.inverse()); const point = { x: Math.max(plot.left, Math.min(plot.width - plot.right, local.x)), y: Math.max(plot.top, Math.min(plot.height - plot.bottom, local.y)) }; const barIndex = Math.max(plot.start, Math.min(plot.end - 1, Math.floor((point.x - plot.left) / plot.xStep) + plot.start)); const dataPoint = { ...point, time: bars[barIndex].time, price: plot.high - ((point.y - plot.top) / (plot.height - plot.top - plot.bottom)) * (plot.high - plot.low) }; const id = Date.now().toString() + Math.random().toString(36).slice(2); const color = ["#38bdf8","#f59e0b","#a78bfa","#34d399","#fb7185","#facc15","#60a5fa","#e879f9"][drawings.length % 8]; if (drawingTool === 'vertical') { commitDrawings([...drawings,{id,kind:'vertical',x1:point.x,x2:point.x,y1:plot.top,y2:plot.height-plot.bottom,time1:dataPoint.time,time2:dataPoint.time,price1:plot.high,price2:plot.low,color,label:'Marker '+(drawings.length+1)}]); setDrawingTool('select'); } else if (drawingTool === 'text') { commitDrawings([...drawings,{id,kind:'text',x1:point.x,y1:point.y,x2:point.x,y2:point.y,time1:dataPoint.time,time2:dataPoint.time,price1:dataPoint.price,price2:dataPoint.price,color,label:'Note '+(drawings.length+1)}]); setSelectedDrawingId(id); setDrawingManagerOpen(true); setDrawingTool('select'); } else if (drawingTool === 'level') { commitDrawings([...drawings, { id, kind: 'level', y: point.y, price: dataPoint.price, color, label: 'Line ' + (drawings.length + 1) }]); } else if (!pendingTrendPoint) { setPendingTrendPoint(dataPoint); } else { commitDrawings([...drawings, { id, kind: drawingTool, x1: pendingTrendPoint.x, y1: pendingTrendPoint.y, x2: point.x, y2: point.y, time1: pendingTrendPoint.time, price1: pendingTrendPoint.price, time2: dataPoint.time, price2: dataPoint.price, color, label: (drawingTool === 'fib' ? 'Fibonacci ' : 'Line ') + (drawings.length + 1) }]); setPendingTrendPoint(null); setDrawingTool('select'); } }}>
            {Array.from({ length: 6 }, (_, i) => { const value = plot.high - (plot.high - plot.low) * i / 5; const y = plot.y(value); return <g key={i}><line x1={plot.left} x2={plot.width - plot.right + 4} y1={y} y2={y} className="mevo-chart-gridline" /><text x={plot.width - plot.right + 12} y={y + 4} className="mevo-chart-axis-label">{formatPrice(value, symbol)}</text></g>; })}
            {sessionPreferences.showSessions && SESSION_DEFINITIONS.filter((s) => sessionPreferences.sessions[s.id]).flatMap((session) => {
              const active = bars.slice(plot?.start ?? 0,plot?.end ?? 0).map((bar) => sessionActive(new Date(bar.time), session, sessionPreferences).active);
              return active.flatMap((inside,offset) => { const i=plot.start+offset; return inside ? [<rect key={session.id+'-shade-'+i} x={plot.x(i)-plot.xStep/2} y={plot.top} width={plot.xStep} height={plot.height-plot.top-plot.bottom} className="mevo-chart-session-shade" style={{fill:session.color}} />] : []; }).concat(active.flatMap((inside,offset)=>{const i=plot.start+offset;return inside&&(offset===0||!active[offset-1])?[<g key={session.id+'-line-'+i}><line x1={plot.x(i)-plot.xStep/2} x2={plot.x(i)-plot.xStep/2} y1={plot.top} y2={plot.height-plot.bottom} className="mevo-chart-session-boundary" style={{stroke:session.color}}/><text x={plot.x(i)+3} y={plot.top+12+SESSION_DEFINITIONS.findIndex(s=>s.id===session.id)*11} className="mevo-chart-session-label" style={{fill:session.color}}>{session.label}</text></g>]:[];}));
            })}
            {sessionPreferences.showNewsMarkers && newsEvents.filter((event) => sessionPreferences.newsImpacts[event.impact]).flatMap((event) => {
              const t=Date.parse(event.time); const i=bars.findIndex((bar)=>Math.abs(bar.time-t)<=60*60*1000); if(i<plot.start||i>=plot.end)return [];
              const x=plot.x(i); return [<g key={event.id} className={'mevo-chart-news-marker impact-'+event.impact}><line x1={x} x2={x} y1={plot.top} y2={plot.height-plot.bottom}/><circle cx={x} cy={plot.top+8} r="5"/><text x={x+7} y={plot.top+11}>{event.title}</text></g>];
            })}

            {displayBars.slice(plot?.start ?? 0,plot?.end ?? 0).map((bar,offset) => { const i=plot.start+offset; const x = plot.x(i); const bodyTop = plot.y(Math.max(bar.open, bar.close)); const bodyBottom = plot.y(Math.min(bar.open, bar.close)); const bullish = bar.close >= bar.open; const candleWidth = Math.max(1.4, plot.xStep * 0.62); if(chartStyle === 'line') return null; if(chartStyle === 'ohlc') return <g key={bar.time}><line x1={x} x2={x} y1={plot.y(bar.high)} y2={plot.y(bar.low)} className={bullish ? 'mevo-chart-wick up' : 'mevo-chart-wick down'} /><line x1={x-candleWidth*.55} x2={x} y1={plot.y(bar.open)} y2={plot.y(bar.open)} className={bullish ? 'mevo-chart-wick up' : 'mevo-chart-wick down'} /><line x1={x} x2={x+candleWidth*.55} y1={plot.y(bar.close)} y2={plot.y(bar.close)} className={bullish ? 'mevo-chart-wick up' : 'mevo-chart-wick down'} /></g>; return <g key={bar.time}><line x1={x} x2={x} y1={plot.y(bar.high)} y2={plot.y(bar.low)} className={bullish ? 'mevo-chart-wick up' : 'mevo-chart-wick down'} /><rect x={x - candleWidth / 2} y={bodyTop} width={candleWidth} height={Math.max(1.2, bodyBottom - bodyTop)} rx=".7" className={bullish ? 'mevo-chart-candle up' : 'mevo-chart-candle down'} /></g>; })}
            {chartStyle === 'line' && <polyline points={bars.slice(plot?.start ?? 0,plot?.end ?? 0).map((bar,offset) => plot.x(plot.start+offset) + ',' + plot.y(bar.close)).join(' ')} className="mevo-chart-close-line" />}
            {panelStudies.includes('ema') && !hiddenIndicatorLines['study:ema:value'] && (() => { const style = { ...DEFAULT_INDICATOR_STYLE, ...(indicatorStyles.ema ?? {}), color: indicatorStyles.ema?.color ?? '#46c6ff' }; return <polyline points={plot.points(metrics.ema)} className="mevo-chart-study ema" style={{ stroke: style.color, strokeWidth: style.lineWidth, strokeDasharray: style.lineStyle === 'dashed' ? '7 4' : style.lineStyle === 'dotted' ? '2 4' : 'none', opacity: style.opacity }} />; })()}
            {panelStudies.includes('sma') && !hiddenIndicatorLines['study:sma:value'] && (() => { const style = { ...DEFAULT_INDICATOR_STYLE, ...(indicatorStyles.sma ?? {}), color: indicatorStyles.sma?.color ?? '#f3bd72' }; return <polyline points={plot.points(metrics.sma)} className="mevo-chart-study sma" style={{ stroke: style.color, strokeWidth: style.lineWidth, strokeDasharray: style.lineStyle === 'dashed' ? '7 4' : style.lineStyle === 'dotted' ? '2 4' : 'none', opacity: style.opacity }} />; })()}
            {panelStudies.includes('vwap') && !hiddenIndicatorLines['study:vwap:value'] && (() => { const style = { ...DEFAULT_INDICATOR_STYLE, ...(indicatorStyles.vwap ?? {}), color: indicatorStyles.vwap?.color ?? '#42d9b0' }; return <polyline points={plot.points(metrics.vwap)} className="mevo-chart-study vwap" style={{ stroke: style.color, strokeWidth: style.lineWidth, strokeDasharray: style.lineStyle === 'dashed' ? '7 4' : style.lineStyle === 'dotted' ? '2 4' : 'none', opacity: style.opacity }} />; })()}
            {panelStudies.filter((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id); return def?.overlay && def.status === 'available' && id !== 'ema' && id !== 'sma'; }).map((id) => {
              const output = metrics.indicatorOutputs[id] ?? {};
              const series = getIndicatorSeries(output);
              const style = { ...DEFAULT_INDICATOR_STYLE, ...(indicatorStyles[id] ?? {}), color: indicatorStyles[id]?.color ?? STUDIES.find((item) => item.id === id)?.color ?? '#c49aff' };
              const dash = style.lineStyle === 'dashed' ? '7 4' : style.lineStyle === 'dotted' ? '2 4' : 'none';
              const bandPaths = output.upper && output.lower ? buildIndicatorBandPaths(output.upper, output.lower, plot.start, plot.end, plot.x, plot.y) : [];
              return <g key={'overlay-' + id} className="mevo-chart-indicator-overlay">
                {bandPaths.map((path, pathIndex) => <path key={'band-' + pathIndex} d={path} fill={style.color} fillOpacity={style.fillOpacity} stroke="none" className="mevo-chart-indicator-band" />)}
                {series.filter(([seriesKey]) => !hiddenIndicatorLines['study:' + id + ':' + seriesKey]).map(([seriesKey, values], seriesIndex) => <polyline key={seriesKey} points={plot.points(values)} className={'mevo-chart-study mevo-chart-dynamic-study series-' + seriesIndex} style={{ stroke: style.seriesColors?.[seriesKey] ?? style.color, strokeDasharray: style.lineStyle === 'solid' && (seriesKey === 'upper' || seriesKey === 'lower') ? '4 3' : dash, strokeWidth: style.lineWidth, opacity: style.opacity }} />)}
              </g>;
            })}
            {indicatorInstances.filter((instance) => instance.visible && INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId)?.overlay).map((instance) => {
              const output = metrics.instanceOutputs[instance.id] ?? {};
              const series = getIndicatorSeries(output);
              const style = { ...DEFAULT_INDICATOR_STYLE, ...(instance.style ?? {}), color: instance.style?.color ?? instance.color };
              const dash = style.lineStyle === 'dashed' ? '7 4' : style.lineStyle === 'dotted' ? '2 4' : 'none';
              const bandPaths = output.upper && output.lower ? buildIndicatorBandPaths(output.upper, output.lower, plot.start, plot.end, plot.x, plot.y) : [];
              return <g key={instance.id} className="mevo-chart-indicator-overlay">
                {bandPaths.map((path, pathIndex) => <path key={'instance-band-' + pathIndex} d={path} fill={style.color} fillOpacity={style.fillOpacity} stroke="none" className="mevo-chart-indicator-band" />)}
                {series.filter(([seriesKey]) => !hiddenIndicatorLines['instance:' + instance.id + ':' + seriesKey]).map(([seriesKey, values], seriesIndex) => <polyline key={seriesKey} points={plot.points(values)} className={'mevo-chart-study mevo-chart-dynamic-study series-' + seriesIndex} style={{ stroke: style.seriesColors?.[seriesKey] ?? style.color, strokeDasharray: style.lineStyle === 'solid' && (seriesKey === 'upper' || seriesKey === 'lower') ? '4 3' : dash, strokeWidth: style.lineWidth, opacity: style.opacity }} />)}
              </g>;
            })}
            {panelStudies.includes('volume') && bars.slice(plot?.start ?? 0,plot?.end ?? 0).map((bar,offset) => { const i=plot.start+offset; const maxVolume = Math.max(...bars.map((b) => b.volume ?? 0)) || 1; const h = (bar.volume ?? 0) / maxVolume * 36; return <rect key={'v' + bar.time} x={plot.x(i) - plot.xStep * .3} y={plot.height - 42 - h} width={plot.xStep * .6} height={h} className={bar.close >= bar.open ? 'mevo-chart-volume up' : 'mevo-chart-volume down'} />; })}
            {Array.from({ length: 5 }, (_, i) => { const index = Math.min(plot.end-1,plot.start+Math.round(i * (plot.count - 1) / 4)); const date = new Date(bars[index].time); return <text key={i} x={plot.x(index)} y={plot.height - 12} textAnchor="middle" className="mevo-chart-axis-label">{date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</text>; })}
            {drawings.map((drawing) => {
              if (drawing.hidden) return null;
              const beginDrawingDrag=(event:React.PointerEvent<SVGElement>,mode:'move'|'start'|'end')=>{if(drawing.locked)return;event.stopPropagation();const svg=event.currentTarget.ownerSVGElement;if(!svg||!plot)return;const matrix=svg.getScreenCTM();if(!matrix)return;const pt=svg.createSVGPoint();pt.x=event.clientX;pt.y=event.clientY;const local=pt.matrixTransform(matrix.inverse());setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);setDrawingDrag({id:drawing.id,mode,pointerId:event.pointerId,originX:local.x,originY:local.y,original:drawing,originalDrawings:drawings});svg.setPointerCapture(event.pointerId);};
              if (drawing.kind === 'level') { const y = drawing.price === undefined ? drawing.y : plot.y(drawing.price); return <g key={drawing.id}><line x1={plot.left} x2={plot.width-plot.right} y1={y} y2={y} className={'mevo-chart-drawing-level '+(selectedDrawingId===drawing.id?'is-selected':'')} style={{stroke:drawing.color || '#b58cff'}}/><line x1={plot.left} x2={plot.width-plot.right} y1={y} y2={y} className="mevo-chart-drawing-hitarea" stroke="transparent" strokeWidth="14" style={{pointerEvents:'stroke',cursor:drawing.locked?'pointer':'move'}} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}}/><text x={plot.width-plot.right-6} y={y-5} textAnchor="end" className="mevo-chart-drawing-label" fill={drawing.color || '#b58cff'}>{drawing.label || 'LEVEL'}</text></g>; }
              const nearestIndex=(time:number|undefined,fallback:number)=>{if(time===undefined)return fallback;let best=0;for(let i=1;i<bars.length;i++)if(Math.abs(bars[i].time-time)<Math.abs(bars[best].time-time))best=i;return best;};
              const nearestBarIndex=(time:number,items:Bar[])=>{let best=0;for(let i=1;i<items.length;i++)if(Math.abs(items[i].time-time)<Math.abs(items[best].time-time))best=i;return best;};
              const x1=drawing.time1===undefined?drawing.x1:plot.x(nearestIndex(drawing.time1,drawing.x1)); const x2=drawing.time2===undefined?drawing.x2:plot.x(nearestIndex(drawing.time2,drawing.x2));
              const y1=drawing.price1===undefined?drawing.y1:plot.y(drawing.price1); const y2=drawing.price2===undefined?drawing.y2:plot.y(drawing.price2);
              if(drawing.kind==='fib'){const high=Math.max(drawing.price1??0,drawing.price2??0);const low=Math.min(drawing.price1??0,drawing.price2??0);const levels=[{v:0,l:'0.000'},{v:.236,l:'0.236'},{v:.382,l:'0.382'},{v:.5,l:'0.500'},{v:.618,l:'0.618'},{v:.786,l:'0.786'},{v:1,l:'1.000'}];return <g key={drawing.id} className={'mevo-chart-fib-levels '+(selectedDrawingId===drawing.id?'is-selected':'')}>{levels.map((level)=>{const price=high-(high-low)*level.v;const y=plot.y(price);return <g key={level.l}><line x1={Math.min(x1,x2)} x2={plot.width-plot.right} y1={y} y2={y} className="mevo-chart-drawing-hitarea" stroke="transparent" strokeWidth="14" style={{pointerEvents:'stroke',cursor:drawing.locked?'default':'move'}} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}}/><line x1={Math.min(x1,x2)} x2={plot.width-plot.right} y1={y} y2={y} className="mevo-chart-fib-line" pointerEvents="none" style={{stroke:drawing.color || '#b58cff'}}/><text x={plot.width-plot.right-4} y={y-3} textAnchor="end" className="mevo-chart-fib-label" pointerEvents="none" fill={drawing.color || '#b58cff'}>{level.l} · {formatPrice(price,symbol)}</text></g>;})}</g>;}
              if(drawing.kind==='vertical')return <g key={drawing.id}><line x1={x1} x2={x1} y1={plot.top} y2={plot.height-plot.bottom} stroke="transparent" strokeWidth="14" style={{pointerEvents:'stroke',cursor:drawing.locked?'default':'move'}} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}}/><line x1={x1} x2={x1} y1={plot.top} y2={plot.height-plot.bottom} className={'mevo-chart-drawing-vertical '+(selectedDrawingId===drawing.id?'is-selected':'')} pointerEvents="none" style={{stroke:drawing.color || '#55c8ff'}}/></g>;
              if(drawing.kind==='text')return <text key={drawing.id} x={x1} y={y1} className={'mevo-chart-drawing-hitarea mevo-chart-drawing-annotation '+(selectedDrawingId===drawing.id?'is-selected':'')} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}} style={{fill:drawing.color || '#f3bd72',cursor:'move',pointerEvents:'all'}}>{drawing.label || 'Note'}</text>;
              if(drawing.kind==='rectangle')return <rect key={drawing.id} className="mevo-chart-drawing-hitarea" x={Math.min(x1,x2)} y={Math.min(y1,y2)} width={Math.abs(x2-x1)} height={Math.abs(y2-y1)} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}} style={{fill:'rgba(181,140,255,.08)',stroke:drawing.color || '#b58cff',strokeWidth:selectedDrawingId===drawing.id?2.5:1.5,strokeDasharray:'5 3',cursor:'pointer',pointerEvents:'all'}}/>;
              if(drawing.kind==='ray'){const dx=x2-x1;const endX=plot.width-plot.right;const endY=dx===0?y2:y1+((y2-y1)/dx)*(endX-x1);return <g key={drawing.id}><line x1={x1} y1={y1} x2={endX} y2={endY} stroke="transparent" strokeWidth="14" style={{pointerEvents:'stroke',cursor:drawing.locked?'default':'move'}} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}}/><line x1={x1} y1={y1} x2={endX} y2={endY} className={'mevo-chart-drawing-trend '+(selectedDrawingId===drawing.id?'is-selected':'')} pointerEvents="none" style={{stroke:drawing.color || '#b58cff'}}/></g>;}
              return <g key={drawing.id}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="14" style={{pointerEvents:'stroke',cursor:drawing.locked?'default':'move'}} onPointerDown={(event)=>beginDrawingDrag(event,'move')} onClick={(event)=>{event.stopPropagation();setSelectedDrawingId(drawing.id);setDrawingManagerOpen(true);}}/><line x1={x1} y1={y1} x2={x2} y2={y2} className={'mevo-chart-drawing-trend '+(selectedDrawingId===drawing.id?'is-selected':'')} pointerEvents="none" style={{stroke:drawing.color || '#b58cff'}}/></g>;
            })}
            {selectedDrawingId && plot && drawings.filter((drawing): drawing is Exclude<Drawing, { kind: 'level' }> => drawing.id===selectedDrawingId && !drawing.hidden && drawing.kind!=='level').map((drawing)=>{
              const nearest=(time:number|undefined,fallback:number)=>{if(time===undefined)return Math.max(0,Math.min(bars.length-1,Math.round((fallback-plot.left)/plot.xStep+plot.start-.5)));let best=0;for(let i=1;i<bars.length;i++)if(Math.abs(bars[i].time-time)<Math.abs(bars[best].time-time))best=i;return best;};
              const ax=drawing.time1===undefined?drawing.x1:plot.x(nearest(drawing.time1,drawing.x1));
              const bx=drawing.time2===undefined?drawing.x2:plot.x(nearest(drawing.time2,drawing.x2));
              const ay=drawing.price1===undefined?drawing.y1:plot.y(drawing.price1);
              const by=drawing.price2===undefined?drawing.y2:plot.y(drawing.price2);
              const handle = (x:number,y:number,which:'start'|'end',label:string) => <g key={which}>
                <circle cx={x} cy={y} r="13" fill="transparent" className="mevo-chart-anchor-hitarea" role="button" tabIndex={drawing.locked ? -1 : 0} aria-label={label + '. Use arrow keys to adjust one bar or one price step'} aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" onPointerDown={(event)=>beginAnchorDrag(event,drawing,which)} onKeyDown={(event)=>nudgeDrawingAnchor(event,drawing,which)}/>
                <circle cx={x} cy={y} r="5" className="mevo-chart-anchor-handle-visual" pointerEvents="none"/>
              </g>;
              return <g key={'handles-'+drawing.id} className="mevo-chart-anchor-handles">
                {drawing.kind==='vertical' ? handle(ax,(plot.top+plot.height-plot.bottom)/2,'start','Adjust vertical marker position') : <>
                  {handle(ax,ay,'start','Adjust first drawing anchor')}
                  {drawing.kind!=='text' && handle(bx,by,'end','Adjust second drawing anchor')}
                </>}
              </g>;
            })}
            {pendingTrendPoint && <circle cx={pendingTrendPoint.x} cy={pendingTrendPoint.y} r="4" className="mevo-chart-drawing-point" />}
            {synchronizedBarVisible && <g className="mevo-chart-synced-crosshair"><line x1={plot.x(synchronizedBarIndex)} x2={plot.x(synchronizedBarIndex)} y1={plot.top} y2={plot.height - plot.bottom}/><circle cx={plot.x(synchronizedBarIndex)} cy={plot.y(bars[synchronizedBarIndex].close)} r="4"/></g>}
            {crosshair && <g><line x1={crosshair.x} x2={crosshair.x} y1={plot.top} y2={plot.height - plot.bottom} className="mevo-chart-crosshair" /><line x1={plot.left} x2={plot.width - plot.right} y1={crosshair.y} y2={crosshair.y} className="mevo-chart-crosshair" /></g>}
            {hoveredBar && <g className="mevo-chart-data-window" pointerEvents="none">
              <rect x={plot.left+8} y={plot.top+8} width="226" height="91" rx="7" className="mevo-chart-data-window-bg"/>
              <text x={plot.left+18} y={plot.top+25} className="mevo-chart-data-window-title">{symbol} · {timeframe} · {hoveredBarTime}</text>
              <text x={plot.left+18} y={plot.top+43} className="mevo-chart-data-window-row">O {formatPrice(hoveredBar.open,symbol)}   H {formatPrice(hoveredBar.high,symbol)}</text>
              <text x={plot.left+18} y={plot.top+60} className="mevo-chart-data-window-row">L {formatPrice(hoveredBar.low,symbol)}   C {formatPrice(hoveredBar.close,symbol)}</text>
              <text x={plot.left+18} y={plot.top+79} className="mevo-chart-data-window-row">Volume {Math.round(hoveredBar.volume ?? 0).toLocaleString()}</text>
            </g>}
          </svg>
        )}
      </div>
      {showVolumeProfile && !loading && plot && <div className="mevo-chart-volume-profile"><div className="mevo-chart-volume-profile-head"><strong>Illustrative Volume-at-Price</strong><span>Visible bars · candle volume allocated to typical price · synthetic demo only</span></div><div className="mevo-chart-volume-profile-rows">{volumeProfile.map((bin) => <div className={'mevo-chart-volume-profile-row' + (bin.isPointOfControl ? ' is-poc' : '')} key={bin.index}><span>{formatPrice(bin.price,symbol)}</span><div><i style={{width:(bin.volume / Math.max(1,...volumeProfile.map((entry)=>entry.volume))*100)+'%'}}/></div><b>{Math.round(bin.volume).toLocaleString()}</b></div>)}</div></div>}
      <div className="mevo-chart-inspector">
        <div className="mevo-chart-inspector-head">
          <div><strong>Bar inspector</strong><span>{inspectedBar ? new Date(inspectedBar.time * 1000).toLocaleString() : 'No candle selected'}</span></div>
          <div className="mevo-chart-inspector-controls">
            <button type="button" onClick={() => setInspectedBarIndex(null)} className={inspectedBarIndex === null ? 'active' : ''}>Follow crosshair</button>
            <button type="button" disabled={!bars.length || activeInspectorIndex <= 0} onClick={() => setInspectedBarIndex(Math.max(0, activeInspectorIndex - 1))}>← Older</button>
            <button type="button" disabled={!bars.length || activeInspectorIndex >= bars.length - 1} onClick={() => setInspectedBarIndex(Math.min(bars.length - 1, activeInspectorIndex + 1))}>Newer →</button>
            {hoveredBarIndex >= 0 && <button type="button" onClick={() => setInspectedBarIndex(hoveredBarIndex)}>Pin hovered candle</button>}
          </div>
        </div>
        {inspectedBar && <div className="mevo-chart-inspector-grid">
          <span><small>OPEN</small><b>{formatPrice(inspectedBar.open,symbol)}</b></span>
          <span><small>HIGH</small><b>{formatPrice(inspectedBar.high,symbol)}</b></span>
          <span><small>LOW</small><b>{formatPrice(inspectedBar.low,symbol)}</b></span>
          <span><small>CLOSE</small><b>{formatPrice(inspectedBar.close,symbol)}</b></span>
          <span><small>VOLUME</small><b>{Math.round(inspectedBar.volume ?? 0).toLocaleString()}</b></span>
          {inspectorIndicatorValues.map((item) => <span key={item.name}><small>{item.name}</small><b>{typeof item.value === 'number' && Number.isFinite(item.value) ? formatPrice(item.value,symbol) : '—'}</b></span>)}
        </div>}
        <div className="mevo-chart-inspector-note">Values are calculated from the currently loaded demonstration bars. They are not live market data.</div>
      </div>
      {panelStudies.includes('rsi') && <div className="mevo-chart-indicator-panel">
        <div className="mevo-chart-indicator-heading"><strong>RSI</strong><span>{indicatorSettings.rsiPeriod} · Wilder smoothing</span><b>{metrics.rsi.filter((value) => value !== null).slice(-1)[0]?.toFixed(1) ?? '—'}</b></div>
        <svg viewBox="0 0 1000 112" role="img" aria-label={symbol + ' RSI ' + indicatorSettings.rsiPeriod + ' indicator panel'} className="mevo-chart-indicator-svg">
          {[30, 50, 70].map((level) => <g key={level}><line x1="12" x2="922" y1={12 + (100 - level) * .82} y2={12 + (100 - level) * .82} className={level === 50 ? 'mevo-chart-indicator-midline' : 'mevo-chart-indicator-guide'} /><text x="935" y={16 + (100 - level) * .82} className="mevo-chart-indicator-axis">{level}</text></g>)}
          {!hiddenIndicatorLines['study:rsi:value'] && <polyline points={metrics.rsi.slice(plot?.start ?? 0,plot?.end ?? 0).map((value,offset) => value === null || !plot ? '' : plot.x(plot.start+offset) + ',' + (12 + (100 - value) * .82)).filter(Boolean).join(' ')} className="mevo-chart-rsi-line" style={{ stroke: indicatorStyles.rsi?.color ?? '#46c6ff' }} />}
        </svg>
      </div>}
      {panelStudies.includes('macd') && <div className="mevo-chart-indicator-panel">
        <div className="mevo-chart-indicator-heading"><strong>MACD</strong><span>{indicatorSettings.macdFast} / {indicatorSettings.macdSlow} / {indicatorSettings.macdSignal}</span><b>Histogram · {metrics.histogram.filter((value) => value !== null).slice(-1)[0]?.toFixed(4) ?? '—'}</b></div>
        <svg viewBox="0 0 1000 126" role="img" aria-label={symbol + ' MACD ' + indicatorSettings.macdFast + ' ' + indicatorSettings.macdSlow + ' ' + indicatorSettings.macdSignal + ' indicator panel'} className="mevo-chart-indicator-svg">
          <line x1="12" x2="922" y1="59" y2="59" className="mevo-chart-indicator-midline" />
          {!hiddenIndicatorLines['study:macd:histogram'] && metrics.histogram.slice(plot?.start ?? 0,plot?.end ?? 0).map((value,offset) => { const i=(plot?.start ?? 0)+offset; return value === null || !plot ? null : <rect key={'mh' + i} x={plot.x(i) - Math.max(1, plot.xStep * .28)} y={value >= 0 ? 59 - Math.abs(value) / metrics.macdScale * 46 : 59} width={Math.max(1, plot.xStep * .56)} height={Math.max(1, Math.abs(value) / metrics.macdScale * 46)} className={value >= 0 ? 'mevo-chart-macd-positive' : 'mevo-chart-macd-negative'} style={{ fill: indicatorStyles.macd?.seriesColors?.histogram ?? '#42d9b0' }} />; })}
          {!hiddenIndicatorLines['study:macd:line'] && <polyline points={metrics.macd.slice(plot?.start ?? 0,plot?.end ?? 0).map((value,offset) => value === null || !plot ? '' : plot.x(plot.start+offset) + ',' + (59 - value / metrics.macdScale * 46)).filter(Boolean).join(' ')} className="mevo-chart-macd-line" style={{ stroke: indicatorStyles.macd?.seriesColors?.line ?? indicatorStyles.macd?.color ?? '#46c6ff' }} />}
          {!hiddenIndicatorLines['study:macd:signal'] && <polyline points={metrics.signal.slice(plot?.start ?? 0,plot?.end ?? 0).map((value,offset) => value === null || !plot ? '' : plot.x(plot.start+offset) + ',' + (59 - value / metrics.macdScale * 46)).filter(Boolean).join(' ')} className="mevo-chart-macd-signal" style={{ stroke: indicatorStyles.macd?.seriesColors?.signal ?? '#f3bd72' }} />}
        </svg>
      </div>}
      {panelStudies.filter((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id); return def && !def.overlay && !['rsi', 'macd'].includes(id) && def.status === 'available'; }).map((id) => {
        const output = metrics.indicatorOutputs[id] ?? {};
        const series = getIndicatorSeries(output);
        const numbers = series.flatMap(([, values]) => values.filter((value): value is number => value !== null));
        const minValue = numbers.length ? Math.min(...numbers) : 0; const maxValue = numbers.length ? Math.max(...numbers) : 1; const range = maxValue - minValue || Math.max(1, Math.abs(maxValue) * 0.02);
        const lastValue = series[0]?.[1].filter((value): value is number => value !== null).slice(-1)[0];
        return <div className="mevo-chart-indicator-panel" key={id}><div className="mevo-chart-indicator-heading"><strong>{STUDIES.find((item) => item.id === id)?.label ?? id}</strong><span>Indicator</span><b>{lastValue === undefined ? '—' : lastValue.toFixed(3)}</b></div><svg viewBox="0 0 1000 112" role="img" aria-label={id + ' indicator panel'} className="mevo-chart-indicator-svg"><line x1="12" x2="922" y1={12 + ((maxValue - (minValue + maxValue) / 2) / range) * 82} y2={12 + ((maxValue - (minValue + maxValue) / 2) / range) * 82} className="mevo-chart-indicator-midline" />{series.map(([key, values], seriesIndex) => hiddenIndicatorLines['study:' + id + ':' + key] ? null : <polyline key={key} points={values.slice(plot?.start ?? 0,plot?.end ?? 0).map((value, offset) => value === null || !plot ? '' : plot.x(plot.start+offset) + ',' + (94 - ((value - minValue) / range) * 82)).filter(Boolean).join(' ')} className={seriesIndex % 2 ? 'mevo-chart-dynamic-line secondary' : 'mevo-chart-dynamic-line'} style={{ stroke: indicatorStyles[id]?.seriesColors?.[key] ?? indicatorStyles[id]?.color ?? STUDIES.find((item) => item.id === id)?.color }} />)}</svg></div>;
      })}
      <div className="mevo-chart-panel-footer"><span className="mevo-chart-tool-hint" role="status" aria-live="polite">{drawingInstruction}</span><span>{drawings.length} drawing{drawings.length === 1 ? '' : 's'} · Chart {index + 1} · Synthetic data</span></div>
    </article>
  );
}

export function ChartingTerminal({ initialSymbol, initialAssetClass }: { initialSymbol?: string; initialAssetClass?: AssetClass } = {}) {
  const [symbols, setSymbols] = useState([initialSymbol || 'EURUSD', 'BTCUSD', 'XAUUSD', 'AAPL']);
  const [timeframe, setTimeframe] = useState('1h');
  const [timeframeByChart, setTimeframeByChart] = useState<Record<string, string>>({});
  const [studiesByChart, setStudiesByChart] = useState<Record<string, Study[]>>({});
  const [studyScope, setStudyScope] = useState<'all' | 'active'>('all');
  const [layout, setLayout] = useState<'1' | '2' | '3' | '4'>('1');
  const [studies, setStudies] = useState<Study[]>(['volume']);
  const [indicatorSettings, setIndicatorSettings] = useState<IndicatorSettings>(DEFAULT_INDICATOR_SETTINGS);
  const [indicatorParameters, setIndicatorParameters] = useState<Record<string, Record<string, number>>>({});
  const [indicatorInstances, setIndicatorInstances] = useState<IndicatorInstance[]>([]);
  const [indicatorStyles, setIndicatorStyles] = useState<Record<string, IndicatorStyle>>({});
  const [indicatorSearch, setIndicatorSearch] = useState('');
  const [indicatorCategory, setIndicatorCategory] = useState('all');
  const [drawingsByChart, setDrawingsByChart] = useState<Record<string, Drawing[]>>({});
  const [hiddenIndicatorLinesByChart, setHiddenIndicatorLinesByChart] = useState<Record<string, Record<string, boolean>>>({});
  const [studyOpen, setStudyOpen] = useState(false);
  const [quickStudiesOpen, setQuickStudiesOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [workspaceNameDraft, setWorkspaceNameDraft] = useState('');
  const [saved, setSaved] = useState<SavedWorkspace[]>([]);
  const [watchlists, setWatchlists] = useState<Watchlist[]>(DEFAULT_WATCHLISTS);
  const [activeWatchlistId, setActiveWatchlistId] = useState('default');
  const [watchlistOpen, setWatchlistOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [watchlistSymbol, setWatchlistSymbol] = useState('');
  const [activeChartIndex, setActiveChartIndex] = useState(0);
  const [workspaceLoadVersion, setWorkspaceLoadVersion] = useState(0);
  useEffect(() => {
    if (!initialSymbol) return;
    setSymbols((current) => current.map((value, index) => index === 0 ? initialSymbol : value));
    setActiveChartIndex(0);
  }, [initialSymbol, initialAssetClass]);
  const [status, setStatus] = useState('Synthetic demonstration feed · not connected to a market data provider');
  const [sessionPreferences, setSessionPreferences] = useState<SessionPreferences>(DEFAULT_SESSION_PREFERENCES);
  const [newsEvents, setNewsEvents] = useState<NewsEvent[]>([]);
  const [sessionSettingsOpen, setSessionSettingsOpen] = useState(false);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsTime, setNewsTime] = useState('');
  const [newsImpact, setNewsImpact] = useState<NewsEvent['impact']>('high');
  const [newsImportMessage, setNewsImportMessage] = useState('');
  const [clock, setClock] = useState(() => new Date());
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(1);
  const [synchronizedTime, setSynchronizedTime] = useState<number | null>(null);
  const [syncCrosshair, setSyncCrosshair] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        const restored = parseSavedWorkspaces(raw);
        setSaved(restored);
        if (!Array.isArray(parsed) || restored.length === 0) setStatus('No valid saved workspaces were found; invalid entries were skipped.');
        else if (restored.length < parsed.length) setStatus('Saved workspaces restored; invalid or duplicate entries were skipped.');
      }
    } catch { setStatus('Saved workspaces could not be read. Your browser storage was left unchanged.'); }
  }, []);

  useEffect(() => {
    if (window.location.hash === '#saved-workspaces') setSavedOpen(true);
  }, []);

  useEffect(() => {
    try { const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY); if (raw) { const parsed = JSON.parse(raw) as Watchlist[]; if (Array.isArray(parsed) && parsed.length) { setWatchlists(parsed.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && Array.isArray(item.symbols)).map((item) => ({ ...item, symbols: item.symbols.filter((symbol) => SYMBOLS.some((entry) => entry.symbol === symbol)) }))); } } } catch { /* invalid watchlist data is ignored */ }
  }, []);

  useEffect(() => {
    try {
      const p=localStorage.getItem(CHART_PREFERENCES_KEY); if(p){const parsed=JSON.parse(p) as Partial<SessionPreferences>;setSessionPreferences({...DEFAULT_SESSION_PREFERENCES,...parsed,sessions:{...DEFAULT_SESSION_PREFERENCES.sessions,...(parsed.sessions??{})},newsImpacts:{...DEFAULT_SESSION_PREFERENCES.newsImpacts,...(parsed.newsImpacts??{})},sessionConfig:{...DEFAULT_SESSION_PREFERENCES.sessionConfig,...(parsed.sessionConfig??{})}});}
      const e=localStorage.getItem(NEWS_EVENTS_KEY); if(e){const parsed=JSON.parse(e) as NewsEvent[];if(Array.isArray(parsed))setNewsEvents(parsed.filter(v=>v&&typeof v.id==='string'&&typeof v.title==='string'&&!Number.isNaN(Date.parse(v.time))));}
    } catch { /* ignore invalid saved display preferences */ }
  }, []);
  useEffect(() => { const timer=window.setInterval(()=>setClock(new Date()),1000);return ()=>window.clearInterval(timer); }, []);
  useEffect(() => {
    if (!replayPlaying || replayIndex === null) return;
    if (replayIndex >= 179) { setReplayPlaying(false); return; }
    const timer = window.setInterval(() => setReplayIndex((current) => current === null ? 0 : advanceReplayIndex(current, 180)), 1000 / replaySpeed);
    return () => window.clearInterval(timer);
  }, [replayPlaying, replayIndex, replaySpeed]);
  const updateSessionPreferences=(next:SessionPreferences)=>{setSessionPreferences(next);try{localStorage.setItem(CHART_PREFERENCES_KEY,JSON.stringify(next));}catch{setStatus('Browser storage is unavailable; preferences were not saved.');}};
  const persistNewsEvents=(next:NewsEvent[])=>{setNewsEvents(next);try{localStorage.setItem(NEWS_EVENTS_KEY,JSON.stringify(next));}catch{setStatus('Browser storage is unavailable; calendar events were not saved.');}};
  const addNewsEvent=()=>{if(!newsTitle.trim()||!newsTime||Number.isNaN(Date.parse(newsTime)))return;persistNewsEvents([...newsEvents,{id:Date.now().toString(),title:newsTitle.trim(),time:new Date(newsTime).toISOString(),impact:newsImpact}].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)));setNewsTitle('');setNewsTime('');};
  const activeWatchlist = watchlists.find((item) => item.id === activeWatchlistId) ?? watchlists[0];
  const persistWatchlists = (items: Watchlist[]) => { setWatchlists(items); try { localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(items)); setStatus('Watchlists saved in this browser.'); } catch { setStatus('Browser storage is unavailable; watchlist changes were not saved.'); } };
  const addSymbolToWatchlist = () => { if (!activeWatchlist || !watchlistSymbol || activeWatchlist.symbols.includes(watchlistSymbol)) return; persistWatchlists(watchlists.map((item) => item.id === activeWatchlist.id ? { ...item, symbols: [...item.symbols, watchlistSymbol] } : item)); setWatchlistSymbol(''); };
  const createWatchlist = () => { const name = newWatchlistName.trim(); if (!name) return; const item = { id: Date.now().toString(), name, symbols: [] }; persistWatchlists([...watchlists, item]); setActiveWatchlistId(item.id); setNewWatchlistName(''); };
  const visibleSymbols = symbols.slice(0, Number(layout));
  const toggleStudy = (study: Study) => { const update = (current: Study[]) => current.includes(study) ? current.filter((item) => item !== study) : [...current, study]; if (studyScope === 'active') setStudiesByChart((current) => ({ ...current, [String(activeChartIndex)]: update(current[String(activeChartIndex)] ?? studies) })); else { setStudies(update); setStudiesByChart({}); } };
  const applyQuickStudy = (name: string, selected: Study[]) => {
    const supported = selected.filter((id) => id === 'volume' || id === 'vwap' || INDICATOR_CATALOG.some((item) => item.id === id && item.status === 'available'));
    setStudies((current) => [...new Set([...current, ...supported])]);
    setQuickStudiesOpen(false);
    setStatus('Quick Studies added: ' + name + '. Existing studies were kept.');
  };
  const addIndicatorInstance = (indicatorId: IndicatorId) => {
    const definition = INDICATOR_CATALOG.find((item) => item.id === indicatorId);
    if (!definition || definition.status !== 'available') return;
    const palette = ['#b58cff', '#46c6ff', '#f3bd72', '#42d9b0', '#fb7185', '#facc15', '#60a5fa', '#e879f9'];
    setIndicatorInstances((current) => [...current, { id: 'instance-' + Date.now().toString(36) + '-' + current.length, indicatorId, params: { ...definition.defaults }, color: palette[current.length % palette.length], visible: true }]);
  };
  const updateIndicatorInstance = (id: string, patch: Partial<Pick<IndicatorInstance, 'params' | 'color' | 'visible'>>) => setIndicatorInstances((current) => current.map((item) => item.id === id ? { ...item, ...patch, params: patch.params ? { ...item.params, ...patch.params } : item.params } : item));
  const removeIndicatorInstance = (id: string) => setIndicatorInstances((current) => current.filter((item) => item.id !== id));
  const renderStyleControls = (style: IndicatorStyle, onChange: (patch: Partial<IndicatorStyle>) => void, seriesKeys: string[] = []) => <div className="mevo-chart-style-controls">
    <label><span>Line colour</span><input type="color" aria-label="Indicator line colour" value={style.color} onChange={(event) => onChange({ color: event.target.value })} /></label>
    <label><span>Thickness · {style.lineWidth.toFixed(1)}px</span><input type="range" min="0.5" max="4" step="0.1" value={style.lineWidth} onChange={(event) => onChange({ lineWidth: Number(event.target.value) })} /></label>
    <label><span>Line pattern</span><select value={style.lineStyle} onChange={(event) => onChange({ lineStyle: event.target.value as IndicatorStyle['lineStyle'] })}><option value="solid">Solid</option><option value="dashed">Dashed</option><option value="dotted">Dotted</option></select></label>
    <label><span>Line opacity · {Math.round(style.opacity * 100)}%</span><input type="range" min="0.1" max="1" step="0.05" value={style.opacity} onChange={(event) => onChange({ opacity: Number(event.target.value) })} /></label>
    <label><span>Band fill · {Math.round(style.fillOpacity * 100)}%</span><input type="range" min="0" max="0.4" step="0.01" value={style.fillOpacity} onChange={(event) => onChange({ fillOpacity: Number(event.target.value) })} /></label>
    {seriesKeys.map((key) => <label key={key}><span>{key} line</span><input type="color" aria-label={key + ' series colour'} value={style.seriesColors?.[key] ?? style.color} onChange={(event) => onChange({ seriesColors: { [key]: event.target.value } })} /></label>)}
  </div>;
  const indicatorStyleColor = (id: string) => STUDIES.find((item) => item.id === id)?.color ?? '#b58cff';
  const styleSeriesKeys = (id: string) => ['bollinger', 'envelopes'].includes(id) ? ['upper', 'middle', 'lower'] : [];
  const updateIndicatorStyle = (key: string, patch: Partial<IndicatorStyle>) => setIndicatorStyles((current) => ({ ...current, [key]: { ...DEFAULT_INDICATOR_STYLE, ...(current[key] ?? {}), color: current[key]?.color ?? STUDIES.find((item) => item.id === key)?.color ?? DEFAULT_INDICATOR_STYLE.color, ...patch, seriesColors: patch.seriesColors ? { ...(current[key]?.seriesColors ?? {}), ...patch.seriesColors } : current[key]?.seriesColors } }));
  const updateInstanceStyle = (id: string, patch: Partial<IndicatorStyle>) => setIndicatorInstances((current) => current.map((item) => item.id === id ? { ...item, style: { ...DEFAULT_INDICATOR_STYLE, ...(item.style ?? {}), color: item.style?.color ?? item.color, ...patch, seriesColors: patch.seriesColors ? { ...(item.style?.seriesColors ?? {}), ...patch.seriesColors } : item.style?.seriesColors } } : item));
  const persist = (items: SavedWorkspace[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      setSaved(items);
    } catch { setStatus('Browser storage is unavailable; workspace changes were not saved.'); }
  };
  const duplicateWorkspace = (item: SavedWorkspace) => {
    if (saved.length >= 20) { setStatus('Workspace limit reached. Delete one before duplicating.'); return; }
    const copy: SavedWorkspace = { ...cloneWorkspaceSnapshot(item), id: Date.now().toString() + Math.random().toString(36).slice(2), name: (item.name + ' copy').slice(0, 40), savedAt: new Date().toISOString() };
    persist([copy, ...saved]); setStatus('Workspace duplicated.');
  };
  const renameWorkspace = (item: SavedWorkspace) => {
    const name = workspaceNameDraft.trim();
    if (!name) return;
    persist(saved.map((entry) => entry.id === item.id ? { ...entry, name: name.slice(0, 40) } : entry));
    setEditingWorkspaceId(null); setWorkspaceNameDraft(''); setStatus('Workspace renamed.');
  };
  const saveWorkspace = () => {
    if (!saveName.trim()) return;
    if (saved.length >= 20) { setStatus('Workspace limit reached. Delete a saved workspace before saving another.'); return; }
    const item: SavedWorkspace = { id: Date.now().toString(), name: saveName.trim(), symbols, timeframe, timeframeByChart, studiesByChart, studies, layout, indicatorSettings, indicatorParameters, indicatorInstances, indicatorStyles, drawingsByChart, hiddenIndicatorLinesByChart, savedAt: new Date().toISOString() };
    persist([item, ...saved]); setSaveName(''); setStatus('Workspace saved in this browser.');
  };
  const loadWorkspace = (item: SavedWorkspace) => { const restored = cloneWorkspaceSnapshot(item); setWorkspaceLoadVersion((version) => version + 1); setActiveChartIndex(0); setSymbols(restored.symbols); setTimeframe(restored.timeframe); setTimeframeByChart(restored.timeframeByChart ?? {}); setStudiesByChart(restored.studiesByChart ?? {}); setStudies(restored.studies); setLayout(restored.layout); setIndicatorSettings({ ...DEFAULT_INDICATOR_SETTINGS, ...restored.indicatorSettings }); setIndicatorParameters(restored.indicatorParameters ?? {}); setIndicatorInstances(restored.indicatorInstances ?? []); setIndicatorStyles(restored.indicatorStyles ?? {}); setDrawingsByChart(restored.drawingsByChart ?? {}); setHiddenIndicatorLinesByChart(restored.hiddenIndicatorLinesByChart ?? {}); setSavedOpen(false); setStatus('Workspace \"' + restored.name + '\" loaded.'); };

  return (
    <section className="mevo-chart-terminal" aria-label="MEVO chart workspace">
      <div className="mevo-chart-terminal-meta"><span className="mevo-chart-terminal-source"><Activity size={12} /> SIMULATED DATA</span><span>Stocks · Forex · Crypto · Commodities</span><span className="mevo-chart-terminal-meta-status">No live feed · No trading or order execution</span></div>
      <div className="mevo-chart-main-toolbar">
        <div className="mevo-chart-toolbar-group"><span className="mevo-chart-toolbar-label">TIMEFRAME</span>{TIMEFRAMES.map((item) => <button key={item.value} type="button" className={'mevo-chart-tool-button ' + (timeframe === item.value ? 'active' : '')} onClick={() => { setTimeframe(item.value); setTimeframeByChart(Object.fromEntries(symbols.map((_, index) => [String(index), item.value]))); }}>{item.label}</button>)}</div>
        <div className="mevo-chart-toolbar-group">
          <span className="mevo-chart-toolbar-label">LAYOUT</span>
          {(['1', '2', '3', '4'] as const).map((item) => <button key={item} type="button" className={'mevo-chart-tool-button ' + (layout === item ? 'active' : '')} onClick={() => { setLayout(item); setActiveChartIndex(0); }}>{({ '1': 'Focus', '2': 'Compare', '3': 'Triple', '4': 'Quad' } as const)[item]}</button>)}
        </div>
        <div className="mevo-chart-toolbar-actions">
          <button type="button" className="mevo-chart-action-button" onClick={() => { if (replayIndex === null) { setReplayIndex(59); setReplayPlaying(false); } else { setReplayIndex(null); setReplayPlaying(false); } }}>{replayIndex === null ? 'Start replay' : 'Exit replay'}</button>
          {replayIndex !== null && <>
            <button type="button" className="mevo-chart-action-button" aria-label="Replay step backward" onClick={() => { setReplayPlaying(false); setReplayIndex((value) => Math.max(0, (value ?? 0) - 1)); }}>◀</button>
            <button type="button" className="mevo-chart-action-button" aria-label={replayPlaying ? 'Pause replay' : 'Play replay'} onClick={() => setReplayPlaying((value) => !value)}>{replayPlaying ? 'Ⅱ Pause' : '▶ Play'}</button>
            <button type="button" className="mevo-chart-action-button" aria-label="Replay step forward" onClick={() => { setReplayPlaying(false); setReplayIndex((value) => advanceReplayIndex(value ?? 0, 180)); }}>▶</button>
            <label className="mevo-chart-replay-speed">Speed<select aria-label="Replay speed" value={replaySpeed} onChange={(event) => setReplaySpeed(Number(event.target.value))}><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option></select></label>
            <label className="mevo-chart-replay-position">BAR {replayIndex + 1}/180<input aria-label="Replay position" type="range" min="0" max="179" value={replayIndex} onChange={(event) => { setReplayPlaying(false); setReplayIndex(Number(event.target.value)); }} /></label>
          </>}
          <button type="button" className={'mevo-chart-action-button ' + (syncCrosshair ? 'active' : '')} aria-pressed={syncCrosshair} onClick={() => { setSyncCrosshair((value) => !value); setSynchronizedTime(null); }}><Activity size={13} /> Crosshair sync {syncCrosshair ? 'On' : 'Off'}</button>
          <button type="button" className="mevo-chart-action-button" onClick={() => setComparisonOpen(!comparisonOpen)}><TrendingUp size={13} /> Compare</button>
          <button type="button" className="mevo-chart-action-button" onClick={() => setWatchlistOpen(!watchlistOpen)}><Activity size={13} /> Watchlists</button>
          <button type="button" className="mevo-chart-action-button" onClick={() => setQuickStudiesOpen(!quickStudiesOpen)}><Sparkles size={13} /> Quick Studies</button>
          <button type="button" className="mevo-chart-action-button" onClick={() => setStudyOpen(!studyOpen)}><SlidersHorizontal size={13} /> Studies</button>
          
          <button type="button" className="mevo-chart-action-button" onClick={() => setSavedOpen(!savedOpen)}><Layers3 size={13} /> Workspaces</button><button type="button" className="mevo-chart-action-button" onClick={() => setSessionSettingsOpen(!sessionSettingsOpen)}><Activity size={13} /> Sessions & news</button>
        </div>
      </div>
      {quickStudiesOpen && <div className="mevo-chart-study-drawer mevo-chart-quick-studies" aria-label="Quick Studies presets">
        <div className="mevo-chart-drawer-title"><div><strong>Quick Studies</strong><span>Add a curated set of supported chart studies. Existing studies stay enabled.</span></div><button type="button" onClick={() => setQuickStudiesOpen(false)} aria-label="Close Quick Studies"><X size={15} /></button></div>
        <div className="mevo-chart-quick-grid">
          <button type="button" onClick={() => applyQuickStudy('Trend', ['ema', 'sma', 'vwap'])}><strong>Trend</strong><span>EMA 20 · SMA 50 · VWAP</span><small>Moving averages and session value reference</small></button>
          <button type="button" onClick={() => applyQuickStudy('Momentum', ['rsi', 'macd'])}><strong>Momentum</strong><span>RSI · MACD</span><small>Momentum and directional strength panels</small></button>
          <button type="button" onClick={() => applyQuickStudy('Volatility', ['bollinger', 'atr'])}><strong>Volatility</strong><span>Bollinger Bands · ATR</span><small>Price dispersion and average true range</small></button>
          <button type="button" onClick={() => applyQuickStudy('Volume', ['volume', 'obv', 'mfi'])}><strong>Volume</strong><span>Volume · OBV · MFI</span><small>Volume activity and flow measures</small></button>
        </div>
        <div className="mevo-chart-quick-footer"><span>{studies.length} studies currently enabled</span><button type="button" onClick={() => { setStudies([]); setStatus('All chart studies cleared.'); }}>Clear studies</button></div>
      </div>}
      {watchlistOpen && <div className="mevo-chart-study-drawer mevo-chart-watchlist-drawer"><div className="mevo-chart-drawer-title"><div><strong>Symbol watchlists</strong><span>Organise symbols and load one into a selected chart. Lists are saved in this browser.</span></div><button type="button" onClick={() => setWatchlistOpen(false)} aria-label="Close watchlists"><X size={15} /></button></div><div className="mevo-chart-watchlist-controls"><select aria-label="Select watchlist" value={activeWatchlist?.id ?? ''} onChange={(event) => setActiveWatchlistId(event.target.value)}>{watchlists.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><select aria-label="Chart to update" value={String(Math.min(activeChartIndex, Number(layout) - 1))} onChange={(event) => setActiveChartIndex(Number(event.target.value))}>{visibleSymbols.map((symbol, index) => <option key={index} value={index}>Chart {index + 1} · {symbol}</option>)}</select></div><form className="mevo-chart-watchlist-create" onSubmit={(event) => { event.preventDefault(); createWatchlist(); }}><input value={newWatchlistName} onChange={(event) => setNewWatchlistName(event.target.value)} placeholder="New watchlist name" maxLength={32} /><button type="submit" disabled={!newWatchlistName.trim()}>Create list</button></form>{activeWatchlist && <><div className="mevo-chart-watchlist-add"><select aria-label="Add symbol" value={watchlistSymbol} onChange={(event) => setWatchlistSymbol(event.target.value)}><option value="">Choose a symbol to add</option>{SYMBOLS.filter((item) => !activeWatchlist.symbols.includes(item.symbol)).map((item) => <option key={item.symbol} value={item.symbol}>{item.symbol} · {item.label}</option>)}</select><button type="button" onClick={addSymbolToWatchlist} disabled={!watchlistSymbol}>Add symbol</button></div>{activeWatchlist.symbols.length === 0 ? <p className="mevo-chart-empty">This watchlist is empty. Add a symbol above.</p> : <div className="mevo-chart-watchlist-items">{activeWatchlist.symbols.map((symbol) => { const info = SYMBOLS.find((item) => item.symbol === symbol); return <div key={symbol}><button type="button" className="mevo-chart-watchlist-symbol" onClick={() => setSymbols((current) => current.map((value, index) => index === Math.min(activeChartIndex, Number(layout) - 1) ? symbol : value))}><strong>{symbol}</strong><span>{info?.label ?? ''}</span></button><button type="button" className="mevo-chart-watchlist-remove" aria-label={'Remove ' + symbol} onClick={() => persistWatchlists(watchlists.map((item) => item.id === activeWatchlist.id ? { ...item, symbols: item.symbols.filter((entry) => entry !== symbol) } : item))}><Trash2 size={13} /></button></div>})}</div>}</>}</div>}
      {sessionSettingsOpen && <div className="mevo-chart-study-drawer mevo-chart-session-drawer">
        <div className="mevo-chart-drawer-title"><div><strong>Chart display preferences</strong><span>Choose session overlays, countdown and calendar markers. Saved in this browser.</span></div><button type="button" onClick={()=>setSessionSettingsOpen(false)} aria-label="Close chart preferences"><X size={15}/></button></div>
        <div className="mevo-chart-session-preference-grid">
          <label><input type="checkbox" checked={sessionPreferences.showSessions} onChange={e=>updateSessionPreferences({...sessionPreferences,showSessions:e.target.checked})}/> Session lines and shading</label>
          <label><input type="checkbox" checked={sessionPreferences.showCountdown} onChange={e=>updateSessionPreferences({...sessionPreferences,showCountdown:e.target.checked})}/> Session countdown</label>
          <label><input type="checkbox" checked={sessionPreferences.showNewsMarkers} onChange={e=>updateSessionPreferences({...sessionPreferences,showNewsMarkers:e.target.checked})}/> Calendar markers</label>
        </div>
        <div className="mevo-chart-session-list">{SESSION_DEFINITIONS.map(s=>{const c=sessionConfig(sessionPreferences,s);return <div className="mevo-chart-session-config" key={s.id}><label className="mevo-chart-session-enable"><input type="checkbox" checked={sessionPreferences.sessions[s.id]} onChange={e=>updateSessionPreferences({...sessionPreferences,sessions:{...sessionPreferences.sessions,[s.id]:e.target.checked}})}/><i style={{background:s.color}}/><strong>{s.label}</strong></label><label>Open<input type="time" value={c.openText} onChange={e=>updateSessionPreferences({...sessionPreferences,sessionConfig:{...sessionPreferences.sessionConfig,[s.id]:{...sessionPreferences.sessionConfig[s.id],open:e.target.value}}})}/></label><label>Close<input type="time" value={c.closeText} onChange={e=>updateSessionPreferences({...sessionPreferences,sessionConfig:{...sessionPreferences.sessionConfig,[s.id]:{...sessionPreferences.sessionConfig[s.id],close:e.target.value}}})}/></label><label>Time zone<select value={c.timeZone} onChange={e=>updateSessionPreferences({...sessionPreferences,sessionConfig:{...sessionPreferences.sessionConfig,[s.id]:{...sessionPreferences.sessionConfig[s.id],timeZone:e.target.value}}})}>{['Africa/Johannesburg','Europe/London','America/New_York','America/Chicago','America/Los_Angeles','Asia/Tokyo','Asia/Singapore','Australia/Sydney','UTC'].map(z=><option key={z} value={z}>{z}</option>)}</select></label></div>})}</div>
        <div className="mevo-chart-news-impact-filters">{(['high','medium','low'] as const).map(level=><label key={level}><input type="checkbox" checked={sessionPreferences.newsImpacts[level]} onChange={e=>updateSessionPreferences({...sessionPreferences,newsImpacts:{...sessionPreferences.newsImpacts,[level]:e.target.checked}})}/>{level} impact</label>)}</div>
        <div className="mevo-chart-session-countdown-preview">{sessionCountdown(sessionPreferences,clock)}</div>
        <div className="mevo-chart-indicator-settings"><div className="mevo-chart-indicator-settings-title"><strong>Calendar events</strong><span>Manual events only; no live calendar source is connected.</span></div>
          <div className="mevo-chart-news-form"><input aria-label="Event title" value={newsTitle} onChange={e=>setNewsTitle(e.target.value)} placeholder="Event title" maxLength={48}/><input aria-label="Event date and time" type="datetime-local" value={newsTime} onChange={e=>setNewsTime(e.target.value)}/><select aria-label="Event impact" value={newsImpact} onChange={e=>setNewsImpact(e.target.value as NewsEvent['impact'])}><option value="high">High impact</option><option value="medium">Medium impact</option><option value="low">Low impact</option></select><button type="button" disabled={!newsTitle.trim()||!newsTime} onClick={addNewsEvent}>Add event</button></div>
          <div className="mevo-chart-news-import"><label>Import calendar CSV<input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file){const reader=new FileReader();reader.onload=()=>{const rows=String(reader.result??'').split(/\r?\n/).filter(Boolean);const events=rows.slice(1).map((row,i)=>{const [time,title,impactRaw]=row.split(',').map(v=>v.trim().replace(/^"|"$/g,''));const impact=(impactRaw??'').toLowerCase();if(!time||!title||Number.isNaN(Date.parse(time))||!['high','medium','low'].includes(impact))return null;return{id:'csv-'+Date.now()+'-'+i,title,time:new Date(time).toISOString(),impact:impact as NewsEvent['impact']};}).filter((v):v is NewsEvent=>v!==null);if(events.length){persistNewsEvents([...newsEvents,...events].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)));setNewsImportMessage(events.length+' events imported.');}else setNewsImportMessage('No valid rows. Required columns: time,title,impact.');};reader.readAsText(file);}e.currentTarget.value='';}}/></label><small>CSV columns: time,title,impact. Include timezone or UTC offset in time.</small>{newsImportMessage&&<span>{newsImportMessage}</span>}</div>
          {newsEvents.length===0?<p className="mevo-chart-empty">No calendar events added.</p>:<div className="mevo-chart-news-list">{newsEvents.map(e=><div key={e.id}><span><strong>{e.title}</strong><small>{new Date(e.time).toLocaleString()} · {e.impact} impact</small></span><button type="button" aria-label={'Remove '+e.title} onClick={()=>persistNewsEvents(newsEvents.filter(v=>v.id!==e.id))}><Trash2 size={13}/></button></div>)}</div>}
        </div>
      </div>}
      {studyOpen && <div className="mevo-chart-study-drawer">
        <div className="mevo-chart-drawer-title"><div><strong>Indicator library</strong><span>Search and filter available studies. Development entries are visible but not selectable yet.</span></div><button type="button" onClick={() => setStudyOpen(false)} aria-label="Close indicator library"><X size={15} /></button></div>
        <div className="mevo-chart-library-controls"><label>Apply studies to <select aria-label="Study visibility scope" value={studyScope} onChange={(event) => setStudyScope(event.target.value as 'all' | 'active')}><option value="all">All charts</option><option value="active">Active chart only</option></select></label><input aria-label="Search indicators" value={indicatorSearch} onChange={(event) => setIndicatorSearch(event.target.value)} placeholder="Search indicators…" /><select aria-label="Filter indicator category" value={indicatorCategory} onChange={(event) => setIndicatorCategory(event.target.value)}><option value="all">All categories</option>{['trend','momentum','volatility','volume','bill-williams','cloud'].map((category) => <option key={category} value={category}>{category.replace('-', ' ')}</option>)}</select></div>
        <div className="mevo-chart-library-summary"><span>{studies.length} active tools</span><span>{STUDIES.filter((item) => item.status === 'available').length} available · {STUDIES.filter((item) => item.status !== 'available').length} in development</span></div>
        <div className="mevo-chart-study-options">{STUDIES.filter((study) => (study.label + ' ' + study.description + ' ' + study.id).toLowerCase().includes(indicatorSearch.toLowerCase()) && (indicatorCategory === 'all' || study.category === indicatorCategory)).map((study) => <div className="mevo-chart-study-option-row" key={study.id}><label className={study.status !== 'available' ? 'is-unavailable' : ''}><input type="checkbox" checked={(studyScope === 'active' ? studiesByChart[String(activeChartIndex)] ?? studies : studies).includes(study.id)} disabled={study.status !== 'available'} onChange={() => toggleStudy(study.id)} /><i style={{ background: study.color }} /><span><strong>{study.label}</strong><small>{study.description}</small><em>{study.status === 'available' ? (study.overlay ? 'Chart overlay' : 'Separate panel') : 'In development'}</em></span></label>{study.status === 'available' && study.overlay && INDICATOR_CATALOG.some((item) => item.id === study.id && item.defaults.period) && <button type="button" onClick={() => addIndicatorInstance(study.id as IndicatorId)}>+ Instance</button>}</div>)}</div>
        <div className="mevo-chart-indicator-settings"><div className="mevo-chart-indicator-settings-title"><strong>Indicator parameters</strong><span>Each available study exposes its own supported calculation settings. Changes update the chart immediately and are saved with the workspace.</span></div><div className="mevo-chart-indicator-config-list">{studies.filter((id) => INDICATOR_CATALOG.some((item) => item.id === id && item.status === 'available')).map((id) => { const def = INDICATOR_CATALOG.find((item) => item.id === id)!; const keys = Object.keys(def.defaults).filter((key) => !(id === 'rsi' && key === 'period') && !(id === 'macd' && ['fast','slow','signal'].includes(key))); if (!keys.length) return null; return <div className="mevo-chart-indicator-config" key={id}><strong>{def.name}</strong><div className="mevo-chart-indicator-settings-grid">{keys.map((key) => { const meta = indicatorParameterMeta(key); const value = indicatorParameters[id]?.[key] ?? def.defaults[key]; return <label key={key}><span>{meta.label}</span><input aria-label={def.name + ' ' + meta.label} type="number" min={meta.min} max={meta.max} step={meta.step} value={value} onChange={(event) => { const next = Number(event.target.value); if (Number.isFinite(next) && next >= meta.min && next <= meta.max) setIndicatorParameters((current) => ({ ...current, [id]: { ...(current[id] ?? {}), [key]: next } })); }} /></label>; })}</div></div>; })}</div></div>
        <div className="mevo-chart-indicator-settings">
          <div className="mevo-chart-indicator-settings-title"><strong>Indicator appearance</strong><span>Control overlay colours, line weight, pattern, opacity and band shading. These settings are saved with the workspace.</span></div>
          <div className="mevo-chart-indicator-style-list">
            {studies.filter((id) => ['ema','sma','vwap'].includes(id) || INDICATOR_CATALOG.some((item) => item.id === id && item.status === 'available' && item.overlay)).map((id) => {
              const def = INDICATOR_CATALOG.find((item) => item.id === id);
              const style = { ...DEFAULT_INDICATOR_STYLE, ...(indicatorStyles[id] ?? {}), color: indicatorStyles[id]?.color ?? indicatorStyleColor(id) };
              return <section className="mevo-chart-indicator-style-card" key={id}><strong>{def?.name ?? id.toUpperCase()}</strong>{renderStyleControls(style, (patch) => updateIndicatorStyle(id, patch), styleSeriesKeys(id))}</section>;
            })}
          </div>
        </div>
        <div className="mevo-chart-indicator-settings mevo-chart-instance-settings">
          <div className="mevo-chart-indicator-settings-title"><strong>Independent indicator instances</strong><span>Add the same overlay more than once and configure each period, colour and visibility independently. Saved with this workspace.</span></div>
          {indicatorInstances.length === 0 ? <p className="mevo-chart-empty">No extra instances yet. Use “+ Instance” beside a supported indicator above.</p> : <div className="mevo-chart-instance-list">{indicatorInstances.map((instance) => {
            const def = INDICATOR_CATALOG.find((item) => item.id === instance.indicatorId);
            return <div className="mevo-chart-instance-row" key={instance.id}>
              <label className="mevo-chart-instance-visible"><input type="checkbox" checked={instance.visible} onChange={(event) => updateIndicatorInstance(instance.id, { visible: event.target.checked })} /><span>Show</span></label>
              <span className="mevo-chart-instance-name"><i style={{ background: instance.color }} />{def?.name ?? instance.indicatorId}</span>
              {Object.keys(def?.defaults ?? {}).map((key) => { const meta = indicatorParameterMeta(key); const value = instance.params[key] ?? def?.defaults[key] ?? 14; return <label key={key}><span>{meta.label}</span><input aria-label={(def?.name ?? instance.indicatorId) + ' instance ' + meta.label} type="number" min={meta.min} max={meta.max} step={meta.step} value={value} onChange={(event) => { const next = Number(event.target.value); if (Number.isFinite(next) && next >= meta.min && next <= meta.max) updateIndicatorInstance(instance.id, { params: { [key]: next } }); }} /></label>; })}
              <label className="mevo-chart-instance-color"><span>Colour</span><input aria-label={def?.name + ' instance colour'} type="color" value={instance.color} onChange={(event) => updateIndicatorInstance(instance.id, { color: event.target.value })} /></label>
              <button type="button" aria-label={'Remove ' + (def?.name ?? 'indicator') + ' instance'} onClick={() => removeIndicatorInstance(instance.id)}>Remove</button>
              <div className="mevo-chart-instance-style"><strong>Appearance</strong>{renderStyleControls({ ...DEFAULT_INDICATOR_STYLE, color: instance.color, ...(instance.style ?? {}) }, (patch) => updateInstanceStyle(instance.id, patch), styleSeriesKeys(instance.indicatorId))}</div>
            </div>;
          })}</div>}
        </div>
        <div className="mevo-chart-indicator-settings"><div className="mevo-chart-indicator-settings-title"><strong>MACD parameters</strong><span>Fast / slow / signal periods.</span></div><div className="mevo-chart-indicator-settings-grid"><label><span>Fast</span><input type="number" min="2" max="50" value={indicatorSettings.macdFast} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 2 && value < indicatorSettings.macdSlow) setIndicatorSettings((current) => ({ ...current, macdFast: value })); }} /></label><label><span>Slow</span><input type="number" min="3" max="100" value={indicatorSettings.macdSlow} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value > indicatorSettings.macdFast && value <= 100) setIndicatorSettings((current) => ({ ...current, macdSlow: value })); }} /></label><label><span>Signal</span><input type="number" min="2" max="50" value={indicatorSettings.macdSignal} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 2 && value <= 50) setIndicatorSettings((current) => ({ ...current, macdSignal: value })); }} /></label></div></div>
      </div>}
      {savedOpen && <div id="saved-workspaces" className="mevo-chart-study-drawer"><div className="mevo-chart-drawer-title"><div><strong>Saved workspaces</strong><span>Stored locally in this browser · up to 20 workspaces.</span></div><button type="button" onClick={() => setSavedOpen(false)} aria-label="Close workspaces"><X size={15} /></button></div><form className="mevo-chart-save-form" onSubmit={(event) => { event.preventDefault(); saveWorkspace(); }}><input value={saveName} onChange={(event) => setSaveName(event.target.value)} placeholder="Workspace name" maxLength={40} /><button type="submit" disabled={!saveName.trim()}><Save size={13} /> Save current</button></form>{saved.length === 0 ? <p className="mevo-chart-empty">No saved workspaces yet.</p> : <div className="mevo-chart-saved-list">{saved.map((item) => <div key={item.id} className="mevo-chart-saved-item"><span>{editingWorkspaceId === item.id ? <input className="mevo-chart-workspace-rename" aria-label="Workspace name" value={workspaceNameDraft} maxLength={40} autoFocus onChange={(event) => setWorkspaceNameDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') renameWorkspace(item); if (event.key === 'Escape') setEditingWorkspaceId(null); }} /> : <strong>{item.name}</strong>}<small>{item.layout} chart · {item.timeframe} · {new Date(item.savedAt).toLocaleDateString()}</small></span><button type="button" onClick={() => loadWorkspace(item)}>Load</button>{editingWorkspaceId === item.id ? <><button type="button" disabled={!workspaceNameDraft.trim()} onClick={() => renameWorkspace(item)}>Save</button><button type="button" aria-label="Cancel rename" onClick={() => setEditingWorkspaceId(null)}><X size={13} /></button></> : <button type="button" aria-label={'Rename ' + item.name} title="Rename workspace" onClick={() => { setEditingWorkspaceId(item.id); setWorkspaceNameDraft(item.name); }}>Rename</button>}<button type="button" aria-label={'Duplicate ' + item.name} title="Duplicate workspace" disabled={saved.length >= 20} onClick={() => duplicateWorkspace(item)}><Copy size={13} /></button><button type="button" aria-label={'Delete ' + item.name} title="Delete workspace" onClick={() => persist(saved.filter((entry) => entry.id !== item.id))}><Trash2 size={13} /></button></div>)}</div>}</div>}
      {comparisonOpen && <ComparativePerformancePanel timeframe={timeframe} />}
      <ChartStudyTemplates
        availableStudies={AVAILABLE_STUDY_IDS}
        snapshot={{ studies, indicatorSettings, indicatorParameters, indicatorStyles }}
        onApply={(template: ChartStudySnapshot) => { setStudies(template.studies as Study[]); setIndicatorSettings({ ...DEFAULT_INDICATOR_SETTINGS, ...template.indicatorSettings }); setIndicatorParameters(template.indicatorParameters); setIndicatorStyles(template.indicatorStyles); setStatus('Study template applied.'); }}
      />
      <div className={'mevo-chart-panels layout-' + layout}>{visibleSymbols.map((symbol, index) => <ChartPanel key={index + '-' + workspaceLoadVersion} initialAssetClass={initialAssetClass} symbol={symbol} timeframe={timeframeByChart[String(index)] ?? timeframe} studies={studiesByChart[String(index)] ?? studies} indicatorSettings={indicatorSettings} indicatorParameters={indicatorParameters} indicatorInstances={indicatorInstances} indicatorStyles={indicatorStyles} sessionPreferences={sessionPreferences} newsEvents={newsEvents} clock={clock} hiddenIndicatorLines={hiddenIndicatorLinesByChart[chartDrawingKey(index, symbol, timeframeByChart[String(index)] ?? timeframe)] ?? {}} onToggleIndicatorLine={(key) => setHiddenIndicatorLinesByChart((current) => ({ ...current, [chartDrawingKey(index, symbol, timeframeByChart[String(index)] ?? timeframe)]: toggleIndicatorVisibility(current[chartDrawingKey(index, symbol, timeframeByChart[String(index)] ?? timeframe)] ?? {}, key) }))} drawings={drawingsByChart[chartDrawingKey(index, symbol, timeframeByChart[String(index)] ?? timeframe)] ?? []} onDrawingsChange={(next) => setDrawingsByChart((current) => ({ ...current, [chartDrawingKey(index, symbol, timeframeByChart[String(index)] ?? timeframe)]: next }))} index={index} onSymbolChange={(next) => setSymbols((current) => current.map((value, i) => i === index ? next : value))} onTimeframeChange={(next) => setTimeframeByChart((current) => ({ ...current, [String(index)]: next }))} replayIndex={replayIndex} synchronizedTime={syncCrosshair ? synchronizedTime : null} onSyncTimeChange={syncCrosshair ? setSynchronizedTime : () => undefined} />)}</div>
      <div className="mevo-chart-terminal-foot"><span>{status}</span><span>OHLCV values are generated demonstration fixtures, not live or historical market prices.</span></div>
    </section>
  );
}
