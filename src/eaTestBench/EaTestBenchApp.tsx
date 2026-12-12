import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSection,
  AuthUserProfile,
  BacktestConfig,
  BacktestResult,
  DatasetInfo,
  MarketArchiveSummary,
  OptimisationSearchSummary,
  StrategyDefinition,
  StrategyParamValue,
  TickRecord,
  UserDatasetCloudManifest,
} from './types/quant';
import { PRESET_DATASETS, PRESET_STRATEGIES } from './engine/presets';
import {
  buildDataQualitySummary,
  generateHistoricalTicks,
  TickValidationSummary,
} from './engine/marketData';
import { runBacktest } from './engine/backtestEngine';
import { validateBacktestInputs } from './engine/reportExports';
import { sanitizeParamsToStrategy } from './engine/genericOptimiser';
import {
  buildDefaultParamsRecord,
  generateMt5SetFile,
  parseImportedStrategyFile,
  resetStrategyParamsToDefaults,
} from './engine/strategyImport';
import {
  buildMt5FailedResult,
  buildMt5NotPerformedResult,
  buildMt5ResultFromNativeReport,
  executeMt5ViaAdapter,
  parseMt5ReportViaServer,
  sha256Hex,
} from './engine/mt5Adapter';
import { validateMt5BridgeResponseEnvelope } from './engine/mt5BridgeContract';
import { modellingToSimulationMode, resolveModellingMode } from './engine/mt5Bridge';
import { resolveAuthorizedSection } from './engine/accessControl';
import { readSectionFromSearch, syncBrowserSectionHistory } from './engine/navigation';
import { filterTicksByDateWindow, validateDateWindow } from './engine/archiveManagement';
import {
  fetchMarketArchiveTicksWindow,
  sanitizeUserDatasetSymbol,
} from './firebase';
import {
  deleteUserDatasetEntry,
  loadUserDatasetEntries,
  mergeDatasetsWithUserOverrides,
  saveUserDatasetEntry,
  type UserDatasetEntry,
} from './utils/userDatasetStore';
import { TopHeader, ShellTheme } from './components/TopHeader';
import { buildCentralAuthHeaders } from '../utils/centralSession';

export interface EaTestBenchSessionUser {
  id: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
}

export interface EaTestBenchAppProps {
  sessionUser?: EaTestBenchSessionUser;
  moduleSlug?: 'quant-lab' | 'strategy-lab';
}

const AdminArchiveView = lazy(() =>
  import('./components/AdminArchiveView').then((m) => ({ default: m.AdminArchiveView }))
);
const AdminEvaluationView = lazy(() =>
  import('./components/AdminEvaluationView').then((m) => ({ default: m.AdminEvaluationView }))
);
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const StrategyLabView = lazy(() =>
  import('./components/StrategyLabView').then((m) => ({ default: m.StrategyLabView }))
);
const WorkspaceView = lazy(() =>
  import('./components/WorkspaceView').then((m) => ({ default: m.WorkspaceView }))
);
const MarketDataView = lazy(() =>
  import('./components/MarketDataView').then((m) => ({ default: m.MarketDataView }))
);
const InteractiveWorkspaceView = lazy(() =>
  import('./components/InteractiveWorkspaceView').then((m) => ({ default: m.InteractiveWorkspaceView }))
);
const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const SupervisorView = lazy(() =>
  import('./components/SupervisorView').then((m) => ({ default: m.SupervisorView }))
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);

function archiveSummaryToDatasetInfo(arc: MarketArchiveSummary): DatasetInfo {
  const dateFrom = arc.fromUtc ? new Date(arc.fromUtc).toISOString().slice(0, 10) : '2025-01-01';
  const dateTo = arc.toUtc ? new Date(arc.toUtc).toISOString().slice(0, 10) : '2025-01-01';
  const quoteProvenance =
    arc.quoteProvenance ||
    (arc.archiveSource === 'binance_vision'
      ? 'executed_trade_estimated_spread'
      : 'authentic_bid_ask');
  return {
    symbol: arc.symbol,
    name: `${arc.symbol} (${arc.provider})`,
    assetClass: arc.assetClass,
    provenanceType: arc.provenanceType || 'downloaded',
    quoteProvenance,
    storageScope: 'shared_archive',
    isSynthetic: false,
    isIncomplete: false,
    provider: arc.provider,
    licenseNote: arc.description || `Shared ${arc.archiveSource} multi-year tick archive.`,
    tickCount: arc.totalTicks,
    dateFrom,
    dateTo,
    qualityScore: 100,
    gapsDetected: 0,
    duplicatesRemoved: arc.dataQuality?.rejectionReasons?.duplicate ?? 0,
    dataQualityReport: arc.dataQuality,
    avgSpreadPips: arc.avgSpreadPips,
    pipSize: arc.pipSize,
    contractSize: arc.contractSize,
    basePrice: arc.symbol.includes('JPY') ? 150 : arc.symbol.includes('BTC') ? 85000 : arc.symbol.includes('XAU') ? 2650 : 1.08,
    volatility: 0.85,
    instrumentSpec: arc.instrumentSpec,
  };
}

function parseUtcRangeBounds(dateFrom: string, dateTo: string): { fromUtc: number; toUtc: number } {
  const fromMs = Date.parse(`${dateFrom}T00:00:00.000Z`);
  const toMs = Date.parse(`${dateTo}T23:59:59.999Z`);
  return {
    fromUtc: Number.isFinite(fromMs) ? fromMs : 0,
    toUtc: Number.isFinite(toMs) ? toMs : Date.now(),
  };
}

function readSectionFromLocation(): AppSection {
  if (typeof window === 'undefined') return 'dashboard';
  return readSectionFromSearch(window.location.search);
}

export default function EaTestBenchApp({
  sessionUser,
  moduleSlug = 'quant-lab',
}: EaTestBenchAppProps) {
  const initialSection: AppSection = useMemo(() => readSectionFromLocation(), []);

  const currentUser: EaTestBenchSessionUser = useMemo(
    () =>
      sessionUser || {
        id: 'central-session',
        email: 'trader@mevoquant.io',
        displayName: 'Trader',
        isAdmin: false,
      },
    [sessionUser]
  );

  const [authReady, setAuthReady] = useState(false);
  const isAdmin = Boolean(currentUser.isAdmin);
  const userProfile: AuthUserProfile = useMemo(
    () => ({
      uid: currentUser.id,
      email: currentUser.email,
      displayName: currentUser.displayName,
      role: isAdmin ? 'admin' : 'user',
      createdAtUtc: new Date().toISOString(),
      lastSeenUtc: new Date().toISOString(),
    }),
    [currentUser, isAdmin]
  );

  const [activeSection, setActiveSection] = useState<AppSection>(() =>
    resolveAuthorizedSection(initialSection, Boolean(sessionUser?.isAdmin))
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Strictly ONE active EA in the workbench; no other active scripts exist alongside it
  const initialEa = useMemo(() => resetStrategyParamsToDefaults(PRESET_STRATEGIES[0]), []);
  const [activeStrategy, setActiveStrategy] = useState<StrategyDefinition>(initialEa);
  const [importedMode, setImportedMode] = useState(false);

  const [datasets, setDatasets] = useState<DatasetInfo[]>(PRESET_DATASETS);
  const [archiveSummaries, setArchiveSummaries] = useState<Record<string, MarketArchiveSummary>>({});
  const [cloudUserManifests, setCloudUserManifests] = useState<Record<string, UserDatasetCloudManifest>>({});
  const [customTicksMap, setCustomTicksMap] = useState<Record<string, TickRecord[]>>({});
  const userDatasetEntriesRef = useRef<Record<string, UserDatasetEntry>>({});
  const cloudUserDatasetsRef = useRef<DatasetInfo[]>([]);
  const cloudUserManifestsRef = useRef<Record<string, UserDatasetCloudManifest>>({});
  const hydratedArchiveWindowsRef = useRef<Record<string, { fromUtc: number; toUtc: number }>>({});
  const didApplyInitialRouteRef = useRef(false);
  const projectHydratedRef = useRef(false);

  const defaultDataset = PRESET_DATASETS[0];

  const defaultConfig: BacktestConfig = useMemo(
    () => ({
      strategyId: initialEa.id,
      strategyName: initialEa.name,
      engine: initialEa.engine,
      symbol: defaultDataset.symbol,
      provider: defaultDataset.provider,
      timeframe: 'H1',
      dateFrom: '2026-09-01',
      dateTo: '2026-10-10',
      initialCapital: 10_000,
      lotSize: 0.1,
      commissionPerLot: 3.5,
      spreadPips: defaultDataset.avgSpreadPips,
      slippagePips: 0.2,
      simulationMode: 'precision_tick',
      modellingMode: 'real_ticks',
      allowApproximateMt5Research: false,
      params: buildDefaultParamsRecord(initialEa),
    }),
    [initialEa, defaultDataset]
  );

  const [config, setConfig] = useState<BacktestConfig>(defaultConfig);

  const [recentResults, setRecentResults] = useState<BacktestResult[]>([]);
  const [activeResult, setActiveResult] = useState<BacktestResult | null>(null);
  const [savedStrategies, setSavedStrategies] = useState<StrategyDefinition[]>([]);
  const [userOptimisationsMap, setUserOptimisationsMap] = useState<Record<string, OptimisationSearchSummary>>({});
  const [storageNotice, setStorageNotice] = useState<{
    tone: 'error' | 'warn';
    text: string;
  } | null>(null);
  const [optimisationSummary, setOptimisationSummary] =
    useState<OptimisationSearchSummary | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const navigateSection = useCallback(
    (requested: AppSection) => {
      const authorized = resolveAuthorizedSection(requested, isAdmin);
      setActiveSection((prev) => {
        if (prev === authorized) {
          syncBrowserSectionHistory(authorized, isAdmin, 'replace');
          return prev;
        }
        syncBrowserSectionHistory(authorized, isAdmin, 'push');
        return authorized;
      });
    },
    [isAdmin]
  );

  useEffect(() => {
    setActiveSection((prev) => {
      const resolved = resolveAuthorizedSection(prev, isAdmin);
      if (authReady) {
        syncBrowserSectionHistory(resolved, isAdmin, 'replace');
      }
      return resolved;
    });
  }, [isAdmin, authReady]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const requested = readSectionFromSearch(window.location.search);
      const authorized = resolveAuthorizedSection(requested, isAdmin);
      if (requested !== authorized) {
        syncBrowserSectionHistory(authorized, isAdmin, 'replace');
      }
      setActiveSection(authorized);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAdmin]);

  const reportPersistenceFailure = useCallback((actionLabel: string, detail?: string) => {
    setStorageNotice({
      tone: 'error',
      text: `${actionLabel} failed to persist (${detail || 'storage write error'}). Changes remain active only in this browser session.`,
    });
  }, []);

  const persistRequest = useCallback(
    async (
      url: string,
      options: RequestInit,
      actionLabel: string
    ): Promise<Record<string, unknown> | null> => {
      try {
        const extraHeaders =
          options.headers && !Array.isArray(options.headers) && !(options.headers instanceof Headers)
            ? (options.headers as Record<string, string>)
            : undefined;
        const resp = await fetch(url, {
          ...options,
          credentials: 'include',
          headers: buildCentralAuthHeaders(extraHeaders, moduleSlug),
        });
        const payload = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
        if (!resp.ok) {
          const errMsg = typeof payload.error === 'string' ? payload.error : `HTTP ${resp.status}`;
          reportPersistenceFailure(actionLabel, errMsg);
          return null;
        }
        return payload;
      } catch (err) {
        reportPersistenceFailure(
          actionLabel,
          err instanceof Error ? err.message : 'network unreachable'
        );
        return null;
      }
    },
    [reportPersistenceFailure, moduleSlug]
  );

  const activeDataset = useMemo(
    () => datasets.find((d) => d.symbol === config.symbol) || datasets[0],
    [datasets, config.symbol]
  );

  const activeTicks = useMemo(() => {
    if (!validateDateWindow(config.dateFrom, config.dateTo).valid) {
      return [];
    }
    const custom = customTicksMap[activeDataset.symbol];
    if (custom && custom.length > 0) {
      return filterTicksByDateWindow(custom, config.dateFrom, config.dateTo);
    }
    if (activeDataset.isSynthetic) {
      return generateHistoricalTicks(activeDataset, config.dateFrom, config.dateTo);
    }
    return [];
  }, [customTicksMap, activeDataset, config.dateFrom, config.dateTo]);

  const ensureArchiveTicksForRange = useCallback(
    async (symbol: string, dateFrom: string, dateTo: string): Promise<TickRecord[]> => {
      const upper = symbol.trim().toUpperCase();
      const dateCheck = validateDateWindow(dateFrom, dateTo);
      if (!dateCheck.valid) {
        setStorageNotice({
          tone: 'warn',
          text: dateCheck.error || 'Invalid date range.',
        });
        return [];
      }
      const { fromUtc, toUtc } = dateCheck;
      const cloudManifest = cloudUserManifestsRef.current[upper];
      const archive = archiveSummaries[upper];
      const cachedRange = hydratedArchiveWindowsRef.current[upper];
      const existingTicks = customTicksMap[upper];

      if (
        cachedRange &&
        existingTicks &&
        existingTicks.length > 0 &&
        cachedRange.fromUtc <= fromUtc &&
        cachedRange.toUtc >= toUtc
      ) {
        return existingTicks.filter(
          (t) => t.timestampUtc >= fromUtc && t.timestampUtc <= toUtc
        );
      }

      if (!archive) {
        return existingTicks ? filterTicksByDateWindow(existingTicks, dateFrom, dateTo) : [];
      }

      const windowRes = await fetchMarketArchiveTicksWindow({
        archive,
        dateFromUtc: fromUtc,
        dateToUtc: toUtc,
        adminAccess: isAdmin,
      });

      if (windowRes.missingChunks.length > 0) {
        setStorageNotice({
          tone: 'warn',
          text: `Shared archive ${upper} is missing ${windowRes.missingChunks.length} of ${windowRes.requestedChunks} requested chunk(s) (${windowRes.missingChunks.slice(0, 3).join(', ')}).`,
        });
      }

      if (windowRes.ticks.length > 0) {
        hydratedArchiveWindowsRef.current[upper] = { fromUtc, toUtc };
        setCustomTicksMap((prev) => ({ ...prev, [upper]: windowRes.ticks }));
      }
      return windowRes.ticks;
    },
    [archiveSummaries, customTicksMap, isAdmin]
  );

  const handleHydrateArchiveWindow = useCallback(
    async (
      symbol: string,
      dateFrom: string,
      dateTo: string
    ): Promise<{ ok: boolean; message: string }> => {
      const dateCheck = validateDateWindow(dateFrom, dateTo);
      if (!dateCheck.valid) {
        return {
          ok: false,
          message: dateCheck.error || 'Invalid date range.',
        };
      }
      const { fromUtc, toUtc } = dateCheck;
      const upper = symbol.trim().toUpperCase();
      try {
        const archive = archiveSummaries[upper];
        if (!archive) {
          return {
            ok: false,
            message: `No cloud archive manifest found for ${upper}.`,
          };
        }
        const windowRes = await fetchMarketArchiveTicksWindow({
          archive,
          dateFromUtc: fromUtc,
          dateToUtc: toUtc,
          adminAccess: isAdmin,
        });
        if (windowRes.ticks.length === 0) {
          return {
            ok: false,
            message:
              windowRes.missingChunks.length > 0
                ? `Missing ${windowRes.missingChunks.length} archive chunk(s) in ${upper} inside ${dateFrom} → ${dateTo}.`
                : `No archived ticks found for ${upper} inside ${dateFrom} → ${dateTo}.`,
          };
        }
        hydratedArchiveWindowsRef.current[archive.symbol] = { fromUtc, toUtc };
        setCustomTicksMap((prev) => ({ ...prev, [archive.symbol]: windowRes.ticks }));
        setConfig((prev) =>
          prev.symbol === archive.symbol ? { ...prev, dateFrom, dateTo } : prev
        );
        return {
          ok: true,
          message:
            windowRes.missingChunks.length > 0
              ? `Streamed ${windowRes.ticks.length.toLocaleString()} ticks for ${upper} (${dateFrom} → ${dateTo}), with ${windowRes.missingChunks.length} missing chunk warning(s).`
              : `Streamed ${windowRes.ticks.length.toLocaleString()} archived ticks for ${upper} (${dateFrom} → ${dateTo}).`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : `Failed to stream archive for ${upper}.`,
        };
      }
    },
    [archiveSummaries, isAdmin]
  );

  const executeBacktest = useCallback(
    async (
      overrideConfig?: BacktestConfig,
      overrideStrategy?: StrategyDefinition,
      navigateToWorkspace = false
    ) => {
      const targetStrat = overrideStrategy || activeStrategy;
      const baseCfg = overrideConfig || config;
      const dateCheck = validateDateWindow(baseCfg.dateFrom, baseCfg.dateTo);
      if (!dateCheck.valid) {
        setStorageNotice({
          tone: 'error',
          text: dateCheck.error || 'Invalid backtest date window.',
        });
        return;
      }
      const targetConfig: BacktestConfig = {
        ...baseCfg,
        strategyId: targetStrat.id,
        strategyName: targetStrat.name,
        engine: targetStrat.engine,
        params: sanitizeParamsToStrategy(targetStrat, baseCfg.params),
      };
      const targetDataset =
        datasets.find((d) => d.symbol === targetConfig.symbol) || activeDataset;

      setIsRunning(true);
      try {
        const localCustom = customTicksMap[targetDataset.symbol];
        let targetTicks =
          localCustom && localCustom.length > 0
            ? filterTicksByDateWindow(localCustom, targetConfig.dateFrom, targetConfig.dateTo)
            : [];
        if (
          cloudUserManifestsRef.current[targetDataset.symbol] ||
          archiveSummaries[targetDataset.symbol]
        ) {
          const streamed = await ensureArchiveTicksForRange(
            targetDataset.symbol,
            targetConfig.dateFrom,
            targetConfig.dateTo
          ).catch((err) => {
            setStorageNotice({
              tone: 'warn',
              text: `Could not stream cloud ticks for ${targetDataset.symbol} (${err instanceof Error ? err.message : 'network error'}). Using active local/session data.`,
            });
            return [] as TickRecord[];
          });
          if (streamed.length > 0) {
            targetTicks = streamed;
          }
        }
        if (targetTicks.length === 0 && targetDataset.isSynthetic) {
          targetTicks = generateHistoricalTicks(
            targetDataset,
            targetConfig.dateFrom,
            targetConfig.dateTo
          );
        }

        const validation = validateBacktestInputs(
          targetStrat,
          targetDataset,
          targetTicks,
          targetConfig
        );
        if (!validation.valid) {
          setStorageNotice({
            tone: 'error',
            text: validation.error || 'Backtest configuration is invalid.',
          });
          return;
        }

        let res: BacktestResult;

        if (targetStrat.engine === 'mt5') {
          const setText = generateMt5SetFile(targetStrat, targetConfig, null);
          const adapterResp = await executeMt5ViaAdapter(targetStrat, targetConfig, setText);

          if (adapterResp.status === 'executed') {
            const check = validateMt5BridgeResponseEnvelope(adapterResp);
            if (check.valid) {
              res = buildMt5ResultFromNativeReport(
                targetStrat,
                targetDataset,
                targetTicks,
                targetConfig,
                adapterResp
              );
            } else {
              res = buildMt5FailedResult(
                targetStrat,
                targetDataset,
                targetTicks,
                targetConfig,
                `MT5 execution response failed verification: ${check.errors.join(' ')}`,
                adapterResp
              );
            }
          } else if (adapterResp.status === 'failed') {
            // Real compile/execution failure must always surface as TEST FAILED, never silently hidden
            res = buildMt5FailedResult(
              targetStrat,
              targetDataset,
              targetTicks,
              targetConfig,
              adapterResp.reason,
              adapterResp
            );
          } else if (!targetConfig.allowApproximateMt5Research) {
            res = buildMt5NotPerformedResult(
              targetStrat,
              targetDataset,
              targetTicks,
              targetConfig,
              adapterResp.reason
            );
            setActiveResult(res);
            setRecentResults((prev) => [res, ...prev.filter((r) => r.id !== res.id)].slice(0, 15));
            if (navigateToWorkspace) {
              navigateSection('workspace');
            }
            return;
          } else {
            const approx = runBacktest(targetStrat, targetDataset, targetTicks, targetConfig);
            res = {
              ...approx,
              executionBackend: 'ts_research_approximation',
              engineVersion: `${approx.engineVersion} (TS Research Approximation — NOT Native MT5)`,
              logs: [
                {
                  timestamp: approx.createdAt,
                  level: 'warn',
                  message: `Native MT5 terminal not executed (${adapterResp.reason}). Executed via explicitly opted-in TypeScript Research Approximation.`,
                },
                ...approx.logs,
              ],
            };
          }
        } else {
          res = runBacktest(targetStrat, targetDataset, targetTicks, targetConfig);
        }

        setActiveResult(res);
        setRecentResults((prev) => [res, ...prev.filter((r) => r.id !== res.id)].slice(0, 15));
        if (navigateToWorkspace) {
          navigateSection('workspace');
        }
        const persistPayload: BacktestResult =
          res.bars.length > 1500
            ? {
                ...res,
                bars: res.bars.slice(-1500),
                equityCurve: res.equityCurve.slice(-1500),
                indicators: res.indicators.map((ind) => ({
                  ...ind,
                  values: ind.values.slice(-1500),
                })),
              }
            : res;
        void persistRequest(
          '/api/backtests',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(persistPayload),
          },
          'Backtest result'
        );
      } finally {
        setIsRunning(false);
      }
    },
    [
      config,
      activeStrategy,
      datasets,
      activeDataset,
      customTicksMap,
      archiveSummaries,
      ensureArchiveTicksForRange,
      navigateSection,
      persistRequest,
    ]
  );

  const applyCloudArchiveList = useCallback((archivesList: MarketArchiveSummary[]) => {
    const bySymbol: Record<string, MarketArchiveSummary> = {};
    for (const arc of archivesList) {
      bySymbol[arc.symbol] = arc;
    }
    setArchiveSummaries(bySymbol);
    const merged = mergeDatasetsWithUserOverrides({
      presets: PRESET_DATASETS,
      cloudArchives: archivesList,
      userEntries: Object.values(userDatasetEntriesRef.current),
      cloudUserDatasets: cloudUserDatasetsRef.current,
      archiveToDataset: archiveSummaryToDatasetInfo,
    });
    setDatasets(merged.datasets);
    return merged;
  }, []);

  const refreshCloudArchives = useCallback(async () => {
    applyCloudArchiveList([]);
  }, [applyCloudArchiveList]);

  useEffect(() => {
    let cancelled = false;
    projectHydratedRef.current = false;
    userDatasetEntriesRef.current = {};
    cloudUserDatasetsRef.current = [];
    cloudUserManifestsRef.current = {};

    (async () => {
      try {
        if (!didApplyInitialRouteRef.current) {
          didApplyInitialRouteRef.current = true;
          const resolvedInit = resolveAuthorizedSection(initialSection, isAdmin);
          setActiveSection(resolvedInit);
          syncBrowserSectionHistory(resolvedInit, isAdmin, 'replace');
        }

        const headers = buildCentralAuthHeaders(undefined, moduleSlug);
        const fetchJsonSafe = async <T,>(url: string, fallback: T): Promise<T> => {
          try {
            const resp = await fetch(url, { headers, credentials: 'include' });
            if (!resp.ok) return fallback;
            return (await resp.json()) as T;
          } catch {
            return fallback;
          }
        };

        const [
          strategiesPayload,
          backtestsPayload,
          optimisationsPayload,
          projectPayload,
          datasetsPayload,
          localDatasetCacheRes,
        ] = await Promise.all([
          fetchJsonSafe<{ activeStrategyId: string | null; items: StrategyDefinition[] }>(
            '/api/strategies',
            { activeStrategyId: null, items: [] }
          ),
          fetchJsonSafe<{ items: BacktestResult[] }>('/api/backtests', { items: [] }),
          fetchJsonSafe<{ byStrategy: Record<string, OptimisationSearchSummary> }>(
            '/api/optimisations',
            { byStrategy: {} }
          ),
          fetchJsonSafe<{ project: { activeStrategyId?: string | null; config?: Partial<BacktestConfig> | null } | null }>(
            '/api/project-config',
            { project: null }
          ),
          fetchJsonSafe<{ items: Array<{ dataset: DatasetInfo; ticks: TickRecord[] }> }>(
            '/api/market/datasets',
            { items: [] }
          ),
          loadUserDatasetEntries(currentUser.id),
        ]);
        const archivesList: MarketArchiveSummary[] = [];

        if (cancelled) return;

        const entryMap: Record<string, UserDatasetEntry> = {};
        for (const entry of localDatasetCacheRes.entries) {
          entryMap[entry.symbol.toUpperCase()] = entry;
        }
        for (const srvEntry of datasetsPayload.items || []) {
          const sym = srvEntry.dataset?.symbol?.toUpperCase();
          if (sym && !entryMap[sym]) {
            entryMap[sym] = {
              symbol: sym,
              dataset: srvEntry.dataset,
              ticks: Array.isArray(srvEntry.ticks) ? srvEntry.ticks : [],
              updatedAt: Date.now(),
            };
          }
        }
        userDatasetEntriesRef.current = entryMap;

        const mergedMarket = applyCloudArchiveList(archivesList);
        const restoredTicksMap: Record<string, TickRecord[]> = { ...mergedMarket.ticksBySymbol };
        setCustomTicksMap(restoredTicksMap);

        const serverStrategies = Array.isArray(strategiesPayload.items) ? strategiesPayload.items : [];
        const savedProject = projectPayload?.project ?? null;
        let resolvedEa = initialEa;
        if (serverStrategies.length > 0) {
          setSavedStrategies(serverStrategies);
          const requestedId = savedProject?.activeStrategyId || strategiesPayload.activeStrategyId;
          const requestedStrategy = requestedId
            ? serverStrategies.find((s) => s.id === requestedId)
            : undefined;
          resolvedEa = requestedStrategy || serverStrategies[0];
        } else {
          setSavedStrategies([]);
          const presetMatch = savedProject?.activeStrategyId
            ? PRESET_STRATEGIES.find((p) => p.id === savedProject.activeStrategyId)
            : undefined;
          resolvedEa = presetMatch ? resetStrategyParamsToDefaults(presetMatch) : initialEa;
        }
        const isPreset = PRESET_STRATEGIES.some((p) => p.id === resolvedEa.id);
        setActiveStrategy(resolvedEa);
        setImportedMode(!isPreset);

        const serverOpts = optimisationsPayload?.byStrategy || {};
        setUserOptimisationsMap(serverOpts);
        setOptimisationSummary(serverOpts[resolvedEa.id] ?? null);

        const savedSym = savedProject?.config?.symbol;
        const savedUserDataset = savedSym ? entryMap[savedSym.toUpperCase()] : undefined;
        const targetDataset = savedUserDataset
          ? savedUserDataset.dataset
          : mergedMarket.datasets.find((d) => d.symbol === savedSym) || defaultDataset;

        const initialFrom = savedProject?.config?.dateFrom || targetDataset.dateFrom || '2026-09-01';
        const initialTo = savedProject?.config?.dateTo || targetDataset.dateTo || '2026-10-10';

        const restoredConfig: BacktestConfig = {
          strategyId: resolvedEa.id,
          strategyName: resolvedEa.name,
          engine: resolvedEa.engine,
          symbol: targetDataset.symbol,
          provider: targetDataset.provider,
          timeframe: savedProject?.config?.timeframe || 'H1',
          dateFrom: initialFrom,
          dateTo: initialTo,
          initialCapital: savedProject?.config?.initialCapital ?? 10_000,
          lotSize: savedProject?.config?.lotSize ?? 0.1,
          commissionPerLot: savedProject?.config?.commissionPerLot ?? 3.5,
          spreadPips: savedProject?.config?.spreadPips ?? targetDataset.avgSpreadPips,
          slippagePips: savedProject?.config?.slippagePips ?? 0.2,
          simulationMode: savedProject?.config?.simulationMode || 'precision_tick',
          modellingMode: savedProject?.config?.modellingMode || 'real_ticks',
          allowApproximateMt5Research: Boolean(savedProject?.config?.allowApproximateMt5Research),
          params: sanitizeParamsToStrategy(
            resolvedEa,
            savedProject?.config?.params ||
              Object.fromEntries((resolvedEa.params || []).map((p) => [p.key, p.value]))
          ),
        };
        setConfig(restoredConfig);
        projectHydratedRef.current = true;

        const serverBacktests = Array.isArray(backtestsPayload.items) ? backtestsPayload.items : [];
        const matchingBacktests = serverBacktests.filter(
          (item) => item.config?.strategyId === resolvedEa.id
        );
        if (matchingBacktests.length > 0) {
          setRecentResults(matchingBacktests);
          setActiveResult(matchingBacktests[0]);
        } else {
          setRecentResults([]);
          setActiveResult(null);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyCloudArchiveList, currentUser.id, defaultDataset, initialEa, initialSection, isAdmin, moduleSlug]);

  // Persist active user project settings automatically across reloads
  useEffect(() => {
    if (!projectHydratedRef.current) return;
    const timer = setTimeout(() => {
      void persistRequest(
        '/api/project-config',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            activeStrategyId: activeStrategy.id,
            config,
          }),
        },
        'Workspace project settings'
      );
    }, 650);
    return () => clearTimeout(timer);
  }, [activeStrategy.id, config, persistRequest]);

  const handleUpdateConfig = (partial: Partial<BacktestConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      if (partial.params) {
        next.params = sanitizeParamsToStrategy(activeStrategy, partial.params);
      }
      if (partial.modellingMode) {
        next.simulationMode = modellingToSimulationMode(partial.modellingMode);
      } else if (partial.simulationMode && !partial.modellingMode) {
        next.modellingMode = resolveModellingMode({ simulationMode: partial.simulationMode });
      }
      return next;
    });
  };

  const handleUpdateParam = (key: string, value: StrategyParamValue) => {
    const allowed = activeStrategy.params.some((p) => p.key === key);
    if (!allowed) return;
    setConfig((prev) => ({
      ...prev,
      params: sanitizeParamsToStrategy(activeStrategy, { ...prev.params, [key]: value }),
    }));
    setActiveStrategy((prev) => ({
      ...prev,
      params: prev.params.map((p) => (p.key === key ? { ...p, value } : p)),
    }));
  };

  const handleResetParamsToDefaults = () => {
    const cleanStrat = resetStrategyParamsToDefaults(activeStrategy);
    setActiveStrategy(cleanStrat);
    setConfig((prev) => ({
      ...prev,
      params: buildDefaultParamsRecord(cleanStrat),
    }));
  };

  const persistStrategy = useCallback(
    (strat: StrategyDefinition) => {
      setSavedStrategies((prev) => [strat, ...prev.filter((s) => s.id !== strat.id)].slice(0, 30));
      void persistRequest(
        '/api/strategies',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ strategy: strat, setActive: true }),
        },
        `Strategy "${strat.name}"`
      );
    },
    [persistRequest]
  );

  const hydrateStrategyArtifacts = useCallback(
    async (strategyId: string) => {
      try {
        const headers = buildCentralAuthHeaders(undefined, moduleSlug);
        const [btResp, optResp] = await Promise.all([
          fetch('/api/backtests', { headers, credentials: 'include' }),
          fetch('/api/optimisations', { headers, credentials: 'include' }),
        ]);
        const btJson = btResp.ok ? ((await btResp.json()) as { items?: BacktestResult[] }) : { items: [] };
        const optJson = optResp.ok
          ? ((await optResp.json()) as { byStrategy?: Record<string, OptimisationSearchSummary> })
          : { byStrategy: {} };
        const allBt = Array.isArray(btJson.items) ? btJson.items : [];
        const allOpt = optJson.byStrategy || {};
        const matching = allBt.filter((item) => item.config?.strategyId === strategyId);
        setRecentResults(matching);
        setActiveResult(matching[0] ?? null);
        setUserOptimisationsMap(allOpt);
        setOptimisationSummary(allOpt[strategyId] ?? null);
      } catch (err) {
        setStorageNotice({
          tone: 'warn',
          text: `Failed to load saved results for strategy "${strategyId}" (${err instanceof Error ? err.message : 'read error'}).`,
        });
      }
    },
    [moduleSlug]
  );

  const activateSingleStrategy = useCallback(
    (nextStrategy: StrategyDefinition, isImported: boolean, navigateTo?: AppSection) => {
      const cleanStrat = resetStrategyParamsToDefaults(nextStrategy);
      setActiveStrategy(cleanStrat);
      setImportedMode(isImported);
      setActiveResult(null);
      setRecentResults([]);
      setOptimisationSummary(null);
      persistStrategy(cleanStrat);

      setConfig((prev) => ({
        ...prev,
        strategyId: cleanStrat.id,
        strategyName: cleanStrat.name,
        engine: cleanStrat.engine,
        params: buildDefaultParamsRecord(cleanStrat),
      }));

      if (navigateTo) {
        navigateSection(navigateTo);
      }
      return cleanStrat;
    },
    [persistStrategy, navigateSection]
  );

  const handleSelectSavedStrategy = useCallback(
    (strategyId: string) => {
      const found = savedStrategies.find((s) => s.id === strategyId);
      if (!found) return;
      const isPreset = PRESET_STRATEGIES.some((p) => p.id === found.id);
      setActiveStrategy(found);
      setImportedMode(!isPreset);
      setConfig((prev) => ({
        ...prev,
        strategyId: found.id,
        strategyName: found.name,
        engine: found.engine,
        params: sanitizeParamsToStrategy(
          found,
          Object.fromEntries((found.params || []).map((p) => [p.key, p.value]))
        ),
      }));
      void hydrateStrategyArtifacts(found.id);
    },
    [savedStrategies, hydrateStrategyArtifacts]
  );

  const handleDeleteSavedStrategy = useCallback(
    (strategyId: string) => {
      const prevStrategies = savedStrategies;
      const prevActive = activeStrategy;
      const prevImported = importedMode;
      const prevConfig = config;
      const remaining = prevStrategies.filter((s) => s.id !== strategyId);
      setSavedStrategies(remaining);
      void persistRequest(
        `/api/strategies/${encodeURIComponent(strategyId)}`,
        { method: 'DELETE' },
        `Delete strategy "${strategyId}"`
      ).then((res) => {
        if (!res) {
          setSavedStrategies(prevStrategies);
          if (prevActive.id === strategyId) {
            setActiveStrategy(prevActive);
            setImportedMode(prevImported);
            setConfig(prevConfig);
          }
        }
      });

      if (activeStrategy.id === strategyId) {
        const fallback = remaining[0] || resetStrategyParamsToDefaults(PRESET_STRATEGIES[0]);
        const isPreset = PRESET_STRATEGIES.some((p) => p.id === fallback.id);
        setActiveStrategy(fallback);
        setImportedMode(!isPreset);
        setConfig((prev) => ({
          ...prev,
          strategyId: fallback.id,
          strategyName: fallback.name,
          engine: fallback.engine,
          params: sanitizeParamsToStrategy(
            fallback,
            Object.fromEntries((fallback.params || []).map((p) => [p.key, p.value]))
          ),
        }));
        void hydrateStrategyArtifacts(fallback.id);
      }
    },
    [activeStrategy, importedMode, config, savedStrategies, persistRequest, hydrateStrategyArtifacts]
  );

  const handleImportStrategyFile = useCallback(
    (fileName: string, code: string, navigateTo?: AppSection) => {
      const created = parseImportedStrategyFile(fileName, code);
      return activateSingleStrategy(created, true, navigateTo);
    },
    [activateSingleStrategy]
  );

  const handleLoadTemplateStrategy = useCallback(
    (templateId: string, navigateTo?: AppSection) => {
      const found = PRESET_STRATEGIES.find((s) => s.id === templateId);
      if (!found) return;
      const loaded = activateSingleStrategy({ ...found }, false, navigateTo);
      void hydrateStrategyArtifacts(loaded.id);
    },
    [activateSingleStrategy, hydrateStrategyArtifacts]
  );

  const handleDeleteResult = (id: string) => {
    const prevResults = recentResults;
    const prevActive = activeResult;
    const remaining = prevResults.filter((r) => r.id !== id);
    setRecentResults(remaining);
    if (activeResult?.id === id) {
      setActiveResult(remaining[0] ?? null);
    }
    void persistRequest(
      `/api/backtests/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      `Delete backtest "${id}"`
    ).then((res) => {
      if (!res) {
        setRecentResults(prevResults);
        setActiveResult(prevActive);
      }
    });
  };

  const handleSyncLiveMarket = async (
    _symbol: string
  ): Promise<{ ok: boolean; message: string }> => ({
    ok: false,
    message:
      'Live market feeds are disconnected in Research Lab mode. Use Synthetic Sandbox presets or upload a historical Broker Tick CSV.',
  });

  const handleSelectMarketSymbol = useCallback(
    (symbol: string) => {
      const ds = datasets.find((d) => d.symbol === symbol);
      const arc = archiveSummaries[symbol];
      const cloudMan = cloudUserManifestsRef.current[symbol];
      const nextFrom = arc
        ? new Date(Math.max(arc.fromUtc, arc.toUtc - 30 * 86_400_000)).toISOString().slice(0, 10)
        : ds?.dateFrom || config.dateFrom;
      const nextTo = arc ? new Date(arc.toUtc).toISOString().slice(0, 10) : ds?.dateTo || config.dateTo;

      setConfig((prev) => ({
        ...prev,
        symbol,
        provider: ds?.provider || prev.provider,
        spreadPips: ds?.avgSpreadPips ?? prev.spreadPips,
        dateFrom: nextFrom,
        dateTo: nextTo,
      }));

      if ((cloudMan || arc) && (!customTicksMap[symbol] || customTicksMap[symbol].length === 0)) {
        void ensureArchiveTicksForRange(symbol, nextFrom, nextTo);
      }
    },
    [datasets, archiveSummaries, config.dateFrom, config.dateTo, customTicksMap, ensureArchiveTicksForRange]
  );

  const handleImportMt5Report = async (
    html: string
  ): Promise<{ ok: boolean; message: string }> => {
    try {
      const parsed = await parseMt5ReportViaServer(html);
      if (!parsed.ok) {
        return {
          ok: false,
          message: parsed.error || 'Imported MT5 HTML report failed deal pairing or reconciliation.',
        };
      }
      const setText = generateMt5SetFile(activeStrategy, config, null);
      const [eaSha256, setSha256] = await Promise.all([
        sha256Hex(activeStrategy.code),
        sha256Hex(setText),
      ]);
      const importedRes = buildMt5ResultFromNativeReport(
        activeStrategy,
        activeDataset,
        activeTicks,
        config,
        {
          status: 'executed',
          reason: 'Imported authentic MetaTrader 5 Strategy Tester HTML report.',
          terminalVersion: parsed.summary['Build'] || 'MetaTrader 5 Native Report Import',
          brokerServer: parsed.summary['Company'] || parsed.summary['Broker'] || null,
          eaSha256,
          setSha256,
          verifiedParity: Boolean(parsed.validation?.valid),
          compilation: {
            status: 'compiled',
            ex5Path: 'imported_mt5_report',
            ex5Exists: true,
            mq5Sha256: eaSha256,
            ex5Sha256: null,
            logExcerpt: 'Parsed from uploaded MT5 Strategy Tester HTML report.',
            errors: 0,
            warnings: 0,
          },
          execution: {
            status: 'executed',
            exitCode: 0,
            reportGenerated: true,
          },
          reportValidation: parsed.validation,
          trades: parsed.trades,
          summary: parsed.summary,
        }
      );
      setActiveResult(importedRes);
      setRecentResults((prev) =>
        [importedRes, ...prev.filter((r) => r.id !== importedRes.id)].slice(0, 15)
      );
      void persistRequest(
        '/api/backtests',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(importedRes),
        },
        'Imported MT5 report'
      );
      return {
        ok: true,
        message: `Imported authentic MT5 report (${parsed.trades.length} paired trades, net=$${importedRes.analytics.netProfit.toFixed(2)}).`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to parse MT5 HTML report.',
      };
    }
  };

  const handleLoadCustomTicks = (
    rawSymbol: string,
    summary: TickValidationSummary,
    provider: string
  ) => {
    const symbol = sanitizeUserDatasetSymbol(rawSymbol);
    if (!symbol) return;

    setCustomTicksMap((prev) => ({ ...prev, [symbol]: summary.ticks }));
    const firstTick = summary.ticks[0];
    const defaultPipSize =
      /JPY/i.test(symbol) || /XAU|BTC|ETH|NAS|US30|SP500/i.test(symbol) ? 0.01 : 0.0001;
    const defaultContractSize = /BTC|ETH|NAS|US30|SP500/i.test(symbol)
      ? 1
      : /XAU/i.test(symbol)
        ? 100
        : 100_000;
    const basePrice = firstTick ? Number(((firstTick.bid + firstTick.ask) / 2).toFixed(5)) : 1.0;

    const existing = datasets.find((d) => d.symbol === symbol);
    const pip = existing?.pipSize || defaultPipSize;
    const avgSpreadPips = Number((summary.spreadAvgPrice / pip).toFixed(2));
    const spreadMinPips = Number((summary.spreadMinPrice / pip).toFixed(2));
    const spreadMaxPips = Number((summary.spreadMaxPrice / pip).toFixed(2));
    const baseDataset: DatasetInfo = existing || {
      symbol,
      name: `${symbol} Uploaded Broker Tick Feed`,
      assetClass: /BTC|ETH|USDT/i.test(symbol)
        ? 'Crypto'
        : /XAU|XAG/i.test(symbol)
          ? 'Commodities'
          : /NAS|US30|SP500|GER/i.test(symbol)
            ? 'Indices'
            : 'Forex',
      provenanceType: 'uploaded',
      quoteProvenance: summary.quoteProvenance || 'authentic_bid_ask',
      storageScope: 'cloud_persisted',
      isSynthetic: false,
      isIncomplete: summary.isIncomplete,
      provider,
      licenseNote: 'User-uploaded historical Bid/Ask CSV tick archive.',
      tickCount: summary.ticks.length,
      dateFrom: summary.firstTimestampUtc
        ? new Date(summary.firstTimestampUtc).toISOString().slice(0, 10)
        : '2026-09-01',
      dateTo: summary.lastTimestampUtc
        ? new Date(summary.lastTimestampUtc).toISOString().slice(0, 10)
        : '2026-10-15',
      qualityScore: summary.qualityScore,
      gapsDetected: summary.gapsDetected,
      duplicatesRemoved: summary.duplicatesRemoved,
      avgSpreadPips: Number.isFinite(avgSpreadPips) && avgSpreadPips > 0 ? avgSpreadPips : 1.0,
      pipSize: pip,
      contractSize: defaultContractSize,
      basePrice,
      volatility: 0.85,
      instrumentSpec: {
        contractSize: defaultContractSize,
        tickSize: pip / 10,
        tickValue: 1.0,
        pipSize: pip,
        marginLeverage: /BTC|ETH/i.test(symbol) ? 10 : 100,
        stopOutLevelPct: 50,
        swapLongPerLot: -3.5,
        swapShortPerLot: -1.5,
        accountCurrency: 'USD',
        baseCurrency: symbol.slice(0, 3),
        quoteCurrency: symbol.slice(3, 6) || 'USD',
        tripleSwapDay: /BTC|ETH|USDT/i.test(symbol) ? null : 3,
        rolloverHourUtc: 0,
        swapType: 'usd_per_lot',
      },
    };
    const updatedDataset: DatasetInfo = {
      ...baseDataset,
      symbol,
      provider,
      provenanceType: 'uploaded',
      quoteProvenance: summary.quoteProvenance || 'authentic_bid_ask',
      storageScope: 'cloud_persisted',
      isSynthetic: false,
      isIncomplete: summary.isIncomplete,
      tickCount: summary.ticks.length,
      qualityScore: summary.qualityScore,
      gapsDetected: summary.gapsDetected,
      duplicatesRemoved: summary.duplicatesRemoved,
      missingPeriods: summary.missingPeriods,
      dataQualityReport: buildDataQualitySummary(summary),
      avgSpreadPips:
        Number.isFinite(avgSpreadPips) && avgSpreadPips > 0
          ? avgSpreadPips
          : baseDataset.avgSpreadPips,
      spreadMinPips: Number.isFinite(spreadMinPips) ? spreadMinPips : undefined,
      spreadMaxPips: Number.isFinite(spreadMaxPips) ? spreadMaxPips : undefined,
      dateFrom: summary.firstTimestampUtc
        ? new Date(summary.firstTimestampUtc).toISOString().slice(0, 10)
        : baseDataset.dateFrom,
      dateTo: summary.lastTimestampUtc
        ? new Date(summary.lastTimestampUtc).toISOString().slice(0, 10)
        : baseDataset.dateTo,
    };

    hydratedArchiveWindowsRef.current[symbol] = {
      fromUtc: summary.firstTimestampUtc || 0,
      toUtc: summary.lastTimestampUtc || Date.now(),
    };

    setDatasets((prev) =>
      prev.some((d) => d.symbol === symbol)
        ? prev.map((d) => (d.symbol === symbol ? updatedDataset : d))
        : [...prev, updatedDataset]
    );

    setConfig((prev) => ({
      ...prev,
      symbol,
      provider,
      spreadPips: updatedDataset.avgSpreadPips,
      dateFrom: updatedDataset.dateFrom,
      dateTo: updatedDataset.dateTo,
    }));

    void persistRequest(
      '/api/market/datasets',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset: updatedDataset,
          ticks: summary.ticks.slice(0, 5000),
        }),
      },
      `Market dataset "${symbol}"`
    );
    const cacheEntry: UserDatasetEntry = {
      symbol,
      dataset: updatedDataset,
      ticks: summary.ticks,
      updatedAt: Date.now(),
    };
    userDatasetEntriesRef.current[symbol] = cacheEntry;
    void saveUserDatasetEntry(currentUser.id, cacheEntry);
  };

  const handleDeleteDatasetOverride = async (
    rawSymbol: string
  ): Promise<{ ok: boolean; message: string }> => {
    const symbol = rawSymbol.trim().toUpperCase();
    const prevEntry = userDatasetEntriesRef.current[symbol];
    const prevManifest = cloudUserManifestsRef.current[symbol];

    await Promise.all([
      persistRequest(
        `/api/market/datasets/${encodeURIComponent(symbol)}`,
        { method: 'DELETE' },
        `Reset dataset "${symbol}"`
      ),
      deleteUserDatasetEntry(currentUser.id, symbol),
    ]);

    delete userDatasetEntriesRef.current[symbol];
    delete cloudUserManifestsRef.current[symbol];
    delete hydratedArchiveWindowsRef.current[symbol];
    cloudUserDatasetsRef.current = cloudUserDatasetsRef.current.filter(
      (d) => d.symbol.toUpperCase() !== symbol
    );
    setCloudUserManifests({ ...cloudUserManifestsRef.current });

    setCustomTicksMap((prev) => {
      const next = { ...prev };
      delete next[symbol];
      return next;
    });

    const arc = archiveSummaries[symbol];
    const restoreTarget = arc
      ? archiveSummaryToDatasetInfo(arc)
      : PRESET_DATASETS.find((p) => p.symbol === symbol);
    setDatasets((prev) => {
      if (restoreTarget) {
        return prev.map((d) => (d.symbol === symbol ? restoreTarget : d));
      }
      return prev.filter((d) => d.symbol !== symbol);
    });
    if (config.symbol === symbol) {
      const fallback = restoreTarget || PRESET_DATASETS[0];
      setConfig((prev) => ({
        ...prev,
        symbol: fallback.symbol,
        provider: fallback.provider,
        spreadPips: fallback.avgSpreadPips,
        dateFrom: fallback.dateFrom,
        dateTo: fallback.dateTo,
      }));
    }

    return {
      ok: true,
      message: restoreTarget
        ? `Removed private override for ${symbol} and restored baseline feed (${restoreTarget.provider}).`
        : `Deleted private dataset ${symbol}${prevManifest ? ` and all ${prevManifest.chunkCount} cloud chunk(s)` : prevEntry ? ' from local cache' : ''}.`,
    };
  };

  // Map the 3 visual panels from the design system:
  // Panel 1 (Midnight Dark): Dashboard & Optimisation
  // Panel 2 (Slate-Frost Hybrid): Workspace
  // Panel 3 (Clean Icy-White Light): Strategy Lab, Market Data, Analytics, Admin Archive, Supervisor, Roadmap
  const shellTheme: ShellTheme =
    activeSection === 'dashboard' || activeSection === 'optimisation'
      ? 'midnight'
      : activeSection === 'workspace'
        ? 'frost'
        : 'light';

  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#061322] text-slate-200 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="text-sm font-bold tracking-wider text-cyan-300">MEVO QUANT LAB</div>
          <div className="text-xs font-mono text-slate-400">Loading your entitled workspace...</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-[calc(100vh-80px)] p-2 sm:p-4 lg:p-5 transition-colors ${
        shellTheme === 'midnight'
          ? 'bg-shell-midnight text-slate-100'
          : shellTheme === 'frost'
            ? 'bg-shell-frost text-slate-900'
            : 'bg-shell-light text-slate-900'
      }`}
    >
      <div
        className={`max-w-[1480px] mx-auto min-h-[calc(100vh-2.5rem)] rounded-2xl overflow-hidden flex flex-col border transition-colors ${
          shellTheme === 'midnight'
            ? 'bg-[#081627]/95 border-cyan-400/20 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)]'
            : shellTheme === 'frost'
              ? 'bg-[#EAF1F8] border-white/50 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.4)]'
              : 'bg-[#F5F9FE] border-white shadow-[0_20px_55px_-22px_rgba(15,23,42,0.16)]'
        }`}
      >
        <TopHeader
          theme={shellTheme}
          activeSection={activeSection}
          activeStrategyName={activeStrategy.name}
          activeSymbol={config.symbol}
          activeTimeframe={config.timeframe}
          simulationMode={config.simulationMode}
          modellingMode={config.modellingMode}
          isRunning={isRunning}
          mobileMenuOpen={mobileMenuOpen}
          userProfile={userProfile}
          isAdmin={isAdmin}
          onSelectSection={navigateSection}
          onRunBacktest={() => executeBacktest(undefined, undefined, true)}
          onToggleMobileMenu={() => setMobileMenuOpen((o) => !o)}
        />

        {storageNotice && (
          <div
            role="status"
            data-testid="storage-notice-banner"
            className={`px-4 py-2 text-xs flex items-center justify-between gap-3 border-b ${
              storageNotice.tone === 'error'
                ? 'bg-rose-950/90 text-rose-100 border-rose-500/40'
                : 'bg-amber-950/90 text-amber-100 border-amber-500/40'
            }`}
          >
            <span>{storageNotice.text}</span>
            <button
              type="button"
              onClick={() => setStorageNotice(null)}
              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 overflow-y-auto">
          <Suspense
            fallback={
              <div className="p-8 text-center text-xs font-mono opacity-70">
                Loading workspace module...
              </div>
            }
          >
          {activeSection === 'dashboard' && (
            <DashboardView
              recentResults={recentResults}
              activeStrategy={activeStrategy}
              importedMode={importedMode}
              config={config}
              datasets={datasets}
              activeResult={activeResult}
              optimisationSummary={optimisationSummary}
              onOpenSection={navigateSection}
              onOpenTestingLoop={() => {
                navigateSection('optimisation');
              }}
              onSelectResult={(res) => {
                let targetStrat = activeStrategy;
                if (res.config.strategyId !== activeStrategy.id) {
                  const matchedSaved = savedStrategies.find((s) => s.id === res.config.strategyId);
                  const matchedPreset = PRESET_STRATEGIES.find((p) => p.id === res.config.strategyId);
                  const found = matchedSaved || (matchedPreset ? resetStrategyParamsToDefaults(matchedPreset) : null);
                  if (found) {
                    targetStrat = found;
                    setActiveStrategy(found);
                    setImportedMode(Boolean(matchedSaved && !matchedPreset));
                    setOptimisationSummary(userOptimisationsMap[found.id] ?? null);
                  }
                }
                setActiveResult(res);
                setConfig({
                  ...res.config,
                  params: sanitizeParamsToStrategy(targetStrat, res.config.params),
                });
                navigateSection('workspace');
              }}
              onDeleteResult={handleDeleteResult}
              onImportStrategyFile={(name, code) => handleImportStrategyFile(name, code)}
              onLoadTemplate={(templateId) => handleLoadTemplateStrategy(templateId)}
              onSelectDatasetForMarketData={(symbol) => {
                handleSelectMarketSymbol(symbol);
                navigateSection('market-data');
              }}
              onQuickLaunchActiveEa={() => {
                const cleanStrat = resetStrategyParamsToDefaults(activeStrategy);
                setActiveStrategy(cleanStrat);
                const nextCfg: BacktestConfig = {
                  ...config,
                  strategyId: cleanStrat.id,
                  strategyName: cleanStrat.name,
                  engine: cleanStrat.engine,
                  params: buildDefaultParamsRecord(cleanStrat),
                };
                setConfig(nextCfg);
                executeBacktest(nextCfg, cleanStrat, true);
              }}
            />
          )}

          {activeSection === 'strategy-lab' && (
            <StrategyLabView
              activeStrategy={activeStrategy}
              savedStrategies={savedStrategies}
              importedMode={importedMode}
              config={config}
              onUpdateStrategy={(updated) => {
                setActiveStrategy(updated);
                persistStrategy(updated);
                setConfig((prev) => ({
                  ...prev,
                  strategyId: updated.id,
                  strategyName: updated.name,
                  engine: updated.engine,
                  params: sanitizeParamsToStrategy(
                    updated,
                    Object.fromEntries(updated.params.map((p) => [p.key, p.value]))
                  ),
                }));
              }}
              onReplaceWithNewStrategy={(created) => activateSingleStrategy(created, true)}
              onImportStrategyFile={(name, code) => handleImportStrategyFile(name, code)}
              onLoadTemplate={(templateId) => handleLoadTemplateStrategy(templateId)}
              onSelectSavedStrategy={handleSelectSavedStrategy}
              onDeleteSavedStrategy={handleDeleteSavedStrategy}
              onImportMt5Report={handleImportMt5Report}
              onLoadAndRunInWorkspace={(updatedStrat) => {
                const target = updatedStrat || activeStrategy;
                setActiveStrategy(target);
                persistStrategy(target);
                const nextCfg: BacktestConfig = {
                  ...config,
                  strategyId: target.id,
                  strategyName: target.name,
                  engine: target.engine,
                  params: sanitizeParamsToStrategy(
                    target,
                    Object.fromEntries(target.params.map((p) => [p.key, p.value]))
                  ),
                };
                setConfig(nextCfg);
                executeBacktest(nextCfg, target, true);
              }}
            />
          )}

          {activeSection === 'workspace' && (
            <WorkspaceView
              activeStrategy={activeStrategy}
              savedStrategies={savedStrategies}
              datasets={datasets}
              activeTicks={activeTicks}
              config={config}
              result={activeResult}
              isRunning={isRunning}
              onUpdateConfig={handleUpdateConfig}
              onUpdateParam={handleUpdateParam}
              onResetParamsToDefaults={handleResetParamsToDefaults}
              onImportStrategyFile={(name, code) =>
                handleImportStrategyFile(name, code, 'workspace')
              }
              onSelectSavedStrategy={handleSelectSavedStrategy}
              onLoadTemplate={(templateId) => handleLoadTemplateStrategy(templateId)}
              onImportMt5Report={handleImportMt5Report}
              onOpenOptimisation={() => {
                navigateSection('optimisation');
              }}
              onRunBacktest={() => executeBacktest()}
            />
          )}

          {activeSection === 'market-data' && (
            <MarketDataView
              datasets={datasets}
              selectedSymbol={config.symbol}
              activeTicks={activeTicks}
              totalLoadedTicks={(customTicksMap[config.symbol] || activeTicks).length}
              activeDateFrom={config.dateFrom}
              activeDateTo={config.dateTo}
              activeTimeframe={config.timeframe}
              archiveSummaries={archiveSummaries}
              cloudUserManifests={cloudUserManifests}
              onSelectSymbol={handleSelectMarketSymbol}
              onUpdateDateWindow={(dateFrom, dateTo) => {
                setConfig((prev) => ({ ...prev, dateFrom, dateTo }));
              }}
              onSyncLiveMarket={handleSyncLiveMarket}
              onHydrateArchiveWindow={handleHydrateArchiveWindow}
              onLoadCustomTicks={handleLoadCustomTicks}
              onDeleteDatasetOverride={handleDeleteDatasetOverride}
              onOpenSection={navigateSection}
            />
          )}

          {activeSection === 'optimisation' && (
            <InteractiveWorkspaceView
              strategy={activeStrategy}
              datasets={datasets}
              customTicksMap={customTicksMap}
              config={config}
              savedSummary={optimisationSummary}
              persistenceUserKey={currentUser.id}
              userEmail={currentUser.email}
              userDisplayName={currentUser.displayName}
              isAdmin={isAdmin}
              isE2eFixture={false}
              onEnsureTicksForRange={ensureArchiveTicksForRange}
              onOptimisationComplete={async (optRes) => {
                setOptimisationSummary(optRes);
                setUserOptimisationsMap((prev) => ({ ...prev, [activeStrategy.id]: optRes }));
                await persistRequest(
                  '/api/optimisations',
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      strategyId: activeStrategy.id,
                      summary: optRes,
                    }),
                  },
                  'Optimisation summary'
                );
              }}
              onResetCheckpoint={() => {
                setOptimisationSummary(null);
                setUserOptimisationsMap((prev) => {
                  const next = { ...prev };
                  delete next[activeStrategy.id];
                  return next;
                });
              }}
              onUpdateConfig={handleUpdateConfig}
              onApplyParamsToWorkspace={(params, periodOverride) => {
                const ds = periodOverride
                  ? datasets.find((d) => d.symbol === periodOverride.symbol) || activeDataset
                  : activeDataset;
                const cleanParams = sanitizeParamsToStrategy(activeStrategy, params);
                const nextCfg: BacktestConfig = {
                  ...config,
                  ...(periodOverride || {}),
                  provider: ds.provider,
                  spreadPips: ds.avgSpreadPips,
                  params: cleanParams,
                };
                setConfig(nextCfg);
                executeBacktest(nextCfg, activeStrategy, true);
              }}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              result={activeResult}
              recentResults={recentResults}
              strategy={activeStrategy}
              dataset={activeDataset}
              activeTicks={activeTicks}
              onSelectResult={(selected) => setActiveResult(selected)}
              onImportMt5Report={handleImportMt5Report}
              onGoToWorkspace={() => navigateSection('workspace')}
            />
          )}

          {activeSection === 'admin-archive' && isAdmin && (
            <AdminArchiveView
              adminUid={currentUser.id}
              archives={Object.values(archiveSummaries)}
              onRefreshArchives={refreshCloudArchives}
            />
          )}

          {activeSection === 'admin-evaluation' && isAdmin && (
            <AdminEvaluationView
              adminUid={currentUser.id}
              adminEmail={currentUser.email}
              adminDisplayName={currentUser.displayName}
              isE2eFixture={false}
            />
          )}

          {activeSection === 'supervisor' && isAdmin && (
            <SupervisorView
              activeStrategy={activeStrategy}
              latestBacktest={activeResult}
              optimisationSummary={optimisationSummary}
            />
          )}

          {activeSection === 'roadmap' && isAdmin && (
            <RoadmapView adminUid={currentUser.id} />
          )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
