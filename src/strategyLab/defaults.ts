import { computeSpecHash } from './schema';
import {
  CURRENT_SPEC_SCHEMA_VERSION,
  ProjectKind,
  StrategyLabProject,
  StrategySpecification,
  VisualGraphState,
} from './types';

export function buildDefaultExampleStrategySpec(id = 'proj-ema-rsi-example', name = 'EMA Cross + RSI Reversal EA'): StrategySpecification {
  const spec: StrategySpecification = {
    schemaVersion: CURRENT_SPEC_SCHEMA_VERSION,
    id,
    projectType: 'expert-advisor',
    name,
    description:
      'Trend-aligned pullback strategy: triggers BUY when EMA(50) exceeds EMA(200) AND RSI(14) crosses above 30, gated by configurable confirmation with SL/TP protection.',
    targetPlatform: 'MetaTrader 5',
    languageTarget: 'MQL5',
    metadata: {
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      author: 'MEVO Strategy Lab',
      tags: ['expert-advisor', 'trend-pullback', 'mt5'],
    },
    symbols: ['EURUSD'],
    timeframes: ['M15', 'H1', 'H4'],
    primaryTimeframe: 'H1',
    direction: 'LONG_ONLY',
    inputParameters: [
      {
        id: 'param-fast-ema',
        name: 'InpFastEmaPeriod',
        label: 'Fast EMA Period',
        type: 'int',
        value: 50,
        range: { min: 10, max: 150, step: 5, optimizable: true },
      },
      {
        id: 'param-slow-ema',
        name: 'InpSlowEmaPeriod',
        label: 'Slow EMA Period',
        type: 'int',
        value: 200,
        range: { min: 100, max: 400, step: 10, optimizable: true },
      },
      {
        id: 'param-rsi-period',
        name: 'InpRsiPeriod',
        label: 'RSI Period',
        type: 'int',
        value: 14,
        range: { min: 7, max: 28, step: 1, optimizable: true },
      },
      {
        id: 'param-rsi-trigger',
        name: 'InpRsiCrossLevel',
        label: 'RSI Cross Above Level',
        type: 'double',
        value: 30,
        range: { min: 20, max: 45, step: 2.5, optimizable: true },
      },
      {
        id: 'param-sl-pips',
        name: 'InpStopLossPips',
        label: 'Stop Loss (Pips)',
        type: 'double',
        value: 35,
        range: { min: 10, max: 120, step: 5, optimizable: true },
      },
      {
        id: 'param-tp-pips',
        name: 'InpTakeProfitPips',
        label: 'Take Profit (Pips)',
        type: 'double',
        value: 70,
        range: { min: 20, max: 300, step: 10, optimizable: true },
      },
    ],
    indicators: [
      {
        id: 'ind-ema-fast',
        kind: 'EMA',
        label: 'EMA (50)',
        timeframe: 'CURRENT',
        params: { period: 50, shift: 0, appliedPrice: 'PRICE_CLOSE' },
        outputBuffers: ['Main'],
      },
      {
        id: 'ind-ema-slow',
        kind: 'EMA',
        label: 'EMA (200)',
        timeframe: 'CURRENT',
        params: { period: 200, shift: 0, appliedPrice: 'PRICE_CLOSE' },
        outputBuffers: ['Main'],
      },
      {
        id: 'ind-rsi-14',
        kind: 'RSI',
        label: 'RSI (14)',
        timeframe: 'CURRENT',
        params: { period: 14, appliedPrice: 'PRICE_CLOSE' },
        outputBuffers: ['Main'],
      },
    ],
    buyEntryRules: {
      id: 'buy-root-and',
      nodeType: 'group',
      operator: 'AND',
      label: 'Trend + Momentum Entry',
      children: [
        {
          id: 'cond-ema-gt',
          nodeType: 'comparison',
          operator: 'GT',
          label: 'EMA 50 > EMA 200',
          left: { kind: 'indicator', indicatorId: 'ind-ema-fast', buffer: 'Main', shift: 1 },
          right: { kind: 'indicator', indicatorId: 'ind-ema-slow', buffer: 'Main', shift: 1 },
        },
        {
          id: 'cond-rsi-cross',
          nodeType: 'comparison',
          operator: 'CROSS_ABOVE',
          label: 'RSI(14) Crosses Above 30',
          left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
          right: { kind: 'constant', constantValue: 30 },
        },
      ],
    },
    sellEntryRules: {
      id: 'sell-root',
      nodeType: 'group',
      operator: 'AND',
      label: 'Sell Entry Rules',
      children: [],
    },
    confirmationRules: {
      id: 'confirm-root',
      nodeType: 'group',
      operator: 'AND',
      label: 'Configurable Confirmation',
      children: [
        {
          id: 'cond-confirm-rsi-rising',
          nodeType: 'comparison',
          operator: 'RISING',
          label: 'RSI Momentum Rising',
          left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
        },
      ],
    },
    exitRules: {
      id: 'exit-root',
      nodeType: 'group',
      operator: 'OR',
      label: 'Exit Rules',
      children: [
        {
          id: 'cond-exit-rsi-ob',
          nodeType: 'comparison',
          operator: 'CROSS_BELOW',
          label: 'RSI Crosses Below 75',
          left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
          right: { kind: 'constant', constantValue: 75 },
        },
      ],
    },
    eaConfig: {
      strategyMode: 'directional',
      magicNumber: 20260410,
      comment: 'MEVO Strategy Lab EA',
      allowMultipleEntries: false,
      requireEntryConfirmation: true,
      positionManagement: {
        stopLossMode: 'FIXED_PIPS',
        stopLossValue: 35,
        swingLookbackBars: 5,
        takeProfitMode: 'FIXED_PIPS',
        takeProfitValue: 70,
        trailingStopEnabled: false,
        trailingStartPips: 25,
        trailingStepPips: 10,
        breakEvenEnabled: true,
        breakEvenTriggerPips: 25,
        breakEvenOffsetPips: 3,
        partialCloseEnabled: false,
        partialClosePercent: 50,
        partialCloseTriggerPips: 40,
        maxOpenPositions: 1,
      },
      riskManagement: {
        sizingMode: 'PERCENT_RISK',
        fixedLots: 0.1,
        riskPercentPerTrade: 1.0,
        equityPerLotUnit: 10000,
        maxTotalExposureLots: 2.0,
        maxDailyLossPercent: 3.0,
        maxOverallDrawdownPercent: 8.0,
      },
      filters: {
        sessionEnabled: true,
        sessionStartHourUtc: 7,
        sessionEndHourUtc: 20,
        maxSpreadPoints: 25,
        volatilityFilterEnabled: false,
        minAtrValue: 0.0003,
        maxAtrValue: 0.004,
        newsFilterEnabled: false,
        newsWindowMinutesBefore: 30,
        newsWindowMinutesAfter: 30,
        trendFilterEnabled: false,
        trendFilterPeriod: 200,
        multiTimeframeEnabled: false,
        higherTimeframe: 'H4',
        multiSymbolList: ['EURUSD'],
      },
      gridConfig: {
        enabled: false,
        gridStepPoints: 200,
        maxGridLevels: 5,
        lotMultiplier: 1.3,
        equityCircuitBreakerPercent: 10,
      },
    },
    indicatorBuilder: {
      separateWindow: true,
      formulaExpression: 'iRSI_Val - 50.0',
      baseSourceKind: 'RSI',
      buffers: [
        {
          index: 0,
          name: 'MomentumDelta',
          plotType: 'LINE',
          colorHex: '#8755E8',
          lineWidth: 2,
          style: 'SOLID',
        },
      ],
      alerts: {
        enabled: true,
        triggerCondition: 'CROSS_ZERO',
        thresholdValue: 0,
        message: 'Momentum Delta crossed zero line',
      },
      mtfEnabled: false,
      mtfTimeframe: 'H4',
    },
    executionConstraints: {
      slippagePoints: 15,
      checkVolumeStep: true,
      checkStopsLevel: true,
      barCloseOnly: true,
    },
    sourceAssociations: {
      entryFilePath: 'src/Main.mq5',
      lastSyncedSpecHash: '',
      syncState: 'IN_SYNC',
    },
  };

  spec.sourceAssociations.lastSyncedSpecHash = computeSpecHash(spec);
  return spec;
}

export function buildExampleVisualGraph(): VisualGraphState {
  return {
    nodes: [
      {
        id: 'ind-ema-fast',
        type: 'strategyNode',
        position: { x: 60, y: 60 },
        data: {
          componentType: 'EMA',
          category: 'Trend Indicators',
          label: 'EMA (50)',
          timeframe: 'CURRENT',
          linkedIndicatorId: 'ind-ema-fast',
          params: { period: 50, shift: 0, appliedPrice: 'PRICE_CLOSE', timeframe: 'CURRENT' },
        },
      },
      {
        id: 'ind-ema-slow',
        type: 'strategyNode',
        position: { x: 60, y: 210 },
        data: {
          componentType: 'EMA',
          category: 'Trend Indicators',
          label: 'EMA (200)',
          timeframe: 'CURRENT',
          linkedIndicatorId: 'ind-ema-slow',
          params: { period: 200, shift: 0, appliedPrice: 'PRICE_CLOSE', timeframe: 'CURRENT' },
        },
      },
      {
        id: 'ind-rsi-14',
        type: 'strategyNode',
        position: { x: 60, y: 370 },
        data: {
          componentType: 'RSI',
          category: 'Momentum Indicators',
          label: 'RSI (14)',
          timeframe: 'CURRENT',
          linkedIndicatorId: 'ind-rsi-14',
          params: { period: 14, appliedPrice: 'PRICE_CLOSE', timeframe: 'CURRENT' },
        },
      },
      {
        id: 'cond-ema-gt',
        type: 'strategyNode',
        position: { x: 350, y: 120 },
        data: {
          componentType: 'GT',
          category: 'Logical Components',
          label: 'EMA 50 > EMA 200',
          params: { threshold: 0 },
        },
      },
      {
        id: 'cond-rsi-cross',
        type: 'strategyNode',
        position: { x: 350, y: 310 },
        data: {
          componentType: 'CROSS_ABOVE',
          category: 'Logical Components',
          label: 'RSI Crosses Above 30',
          params: { threshold: 30 },
        },
      },
      {
        id: 'cond-confirm-rsi-rising',
        type: 'strategyNode',
        position: { x: 350, y: 470 },
        data: {
          componentType: 'RISING',
          category: 'Logical Components',
          label: 'RSI Rising Confirmation',
          params: { bars: 1 },
        },
      },
      {
        id: 'buy-root-and',
        type: 'strategyNode',
        position: { x: 650, y: 210 },
        data: {
          componentType: 'AND',
          category: 'Logical Components',
          label: 'Entry AND Gate',
          params: {},
        },
      },
      {
        id: 'gate-entry-confirm',
        type: 'strategyNode',
        position: { x: 650, y: 430 },
        data: {
          componentType: 'ENTRY_CONFIRMATION',
          category: 'Trading Conditions',
          label: 'Entry Confirmation',
          params: { required: true },
        },
      },
      {
        id: 'action-buy',
        type: 'strategyNode',
        position: { x: 940, y: 270 },
        data: {
          componentType: 'BUY_SIGNAL',
          category: 'Trading Conditions',
          label: 'BUY Order Execution',
          params: { riskLots: 0.1 },
        },
      },
      {
        id: 'risk-sl',
        type: 'strategyNode',
        position: { x: 1220, y: 190 },
        data: {
          componentType: 'STOP_LOSS_RULE',
          category: 'Trading Conditions',
          label: 'Stop Loss (35 pips)',
          params: { mode: 'FIXED_PIPS', value: 35 },
        },
      },
      {
        id: 'risk-tp',
        type: 'strategyNode',
        position: { x: 1220, y: 350 },
        data: {
          componentType: 'TAKE_PROFIT_RULE',
          category: 'Trading Conditions',
          label: 'Take Profit (70 pips)',
          params: { mode: 'FIXED_PIPS', value: 70 },
        },
      },
    ],
    edges: [
      { id: 'e-ema50-gt', source: 'ind-ema-fast', sourceHandle: 'out-series', target: 'cond-ema-gt', targetHandle: 'in-a', animated: true },
      { id: 'e-ema200-gt', source: 'ind-ema-slow', sourceHandle: 'out-series', target: 'cond-ema-gt', targetHandle: 'in-b', animated: true },
      { id: 'e-rsi-cross', source: 'ind-rsi-14', sourceHandle: 'out-series', target: 'cond-rsi-cross', targetHandle: 'in-a', animated: true },
      { id: 'e-rsi-rising', source: 'ind-rsi-14', sourceHandle: 'out-series', target: 'cond-confirm-rsi-rising', targetHandle: 'in-a' },
      { id: 'e-gt-and', source: 'cond-ema-gt', sourceHandle: 'out-bool', target: 'buy-root-and', targetHandle: 'in-1', animated: true },
      { id: 'e-cross-and', source: 'cond-rsi-cross', sourceHandle: 'out-bool', target: 'buy-root-and', targetHandle: 'in-2', animated: true },
      { id: 'e-rising-confirm', source: 'cond-confirm-rsi-rising', sourceHandle: 'out-bool', target: 'gate-entry-confirm', targetHandle: 'in-cond' },
      { id: 'e-and-buy', source: 'buy-root-and', sourceHandle: 'out-bool', target: 'action-buy', targetHandle: 'in-trigger', animated: true },
      { id: 'e-confirm-buy', source: 'gate-entry-confirm', sourceHandle: 'out-bool', target: 'action-buy', targetHandle: 'in-confirm' },
      { id: 'e-buy-sl', source: 'action-buy', sourceHandle: 'out-signal', target: 'risk-sl', targetHandle: 'in-signal' },
      { id: 'e-buy-tp', source: 'action-buy', sourceHandle: 'out-signal', target: 'risk-tp', targetHandle: 'in-signal' },
    ],
    viewport: { x: 20, y: 20, zoom: 0.85 },
  };
}

export function buildDefaultStrategySpec(
  id = 'proj-strategy-starter',
  name = 'Dual-Direction Trend Momentum Strategy'
): StrategySpecification {
  const base = buildDefaultExampleStrategySpec(id, name);
  base.projectType = 'strategy';
  base.direction = 'BOTH';
  base.description =
    'Symmetric directional trading strategy combining EMA(50)/EMA(200) regime alignment with RSI(14) mean-reversion triggers on both long and short sides.';
  base.metadata = {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    author: 'MEVO Strategy Lab',
    tags: ['strategy', 'bidirectional', 'mt5'],
  };
  base.sellEntryRules = {
    id: 'sell-root-and',
    nodeType: 'group',
    operator: 'AND',
    label: 'Bearish Trend + Momentum Entry',
    children: [
      {
        id: 'cond-ema-lt',
        nodeType: 'comparison',
        operator: 'LT',
        label: 'EMA 50 < EMA 200',
        left: { kind: 'indicator', indicatorId: 'ind-ema-fast', buffer: 'Main', shift: 1 },
        right: { kind: 'indicator', indicatorId: 'ind-ema-slow', buffer: 'Main', shift: 1 },
      },
      {
        id: 'cond-rsi-cross-sell',
        nodeType: 'comparison',
        operator: 'CROSS_BELOW',
        label: 'RSI(14) Crosses Below 70',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
        right: { kind: 'constant', constantValue: 70 },
      },
    ],
  };
  base.sourceAssociations.syncState = 'IN_SYNC';
  base.sourceAssociations.lastSyncedSpecHash = computeSpecHash(base);
  return base;
}

export function buildDefaultIndicatorSpec(id = 'proj-indicator-starter', name = 'MEVO Dual Momentum Oscillator'): StrategySpecification {
  const base = buildDefaultExampleStrategySpec(id, name);
  base.projectType = 'indicator';
  base.description =
    'Custom MQL5 oscillator combining normalized EMA spread and RSI impulse across dual plotted buffers with threshold alert.';
  base.metadata = {
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    author: 'MEVO Strategy Lab',
    tags: ['indicator', 'oscillator', 'mt5'],
  };
  base.indicators = [
    {
      id: 'ind-rsi-14',
      kind: 'RSI',
      label: 'Base RSI (14)',
      timeframe: 'CURRENT',
      params: { period: 14, appliedPrice: 'PRICE_CLOSE' },
      outputBuffers: ['Main'],
    },
  ];
  base.buyEntryRules = {
    id: 'ind-buy-root',
    nodeType: 'group',
    operator: 'AND',
    label: 'Bullish Oscillator Threshold',
    children: [
      {
        id: 'ind-cond-rsi-bull',
        nodeType: 'comparison',
        operator: 'CROSS_ABOVE',
        label: 'RSI(14) Crosses Above 50',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
        right: { kind: 'constant', constantValue: 50 },
      },
    ],
  };
  base.sellEntryRules = {
    id: 'ind-sell-root',
    nodeType: 'group',
    operator: 'AND',
    label: 'Bearish Oscillator Threshold',
    children: [],
  };
  base.confirmationRules = {
    id: 'ind-confirm-root',
    nodeType: 'group',
    operator: 'AND',
    label: 'Oscillator Slope Confirmation',
    children: [
      {
        id: 'ind-cond-rsi-rising',
        nodeType: 'comparison',
        operator: 'RISING',
        label: 'RSI Momentum Rising',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
      },
    ],
  };
  base.exitRules = {
    id: 'ind-exit-root',
    nodeType: 'group',
    operator: 'OR',
    label: 'Neutral Reset Rules',
    children: [
      {
        id: 'ind-cond-rsi-reset',
        nodeType: 'comparison',
        operator: 'CROSS_BELOW',
        label: 'RSI Crosses Below 75',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
        right: { kind: 'constant', constantValue: 75 },
      },
    ],
  };
  base.indicatorBuilder = {
    separateWindow: true,
    formulaExpression: '(FastValue - SlowValue) * 100.0 + (RsiValue - 50.0)',
    baseSourceKind: 'RSI',
    buffers: [
      {
        index: 0,
        name: 'ImpulseHistogram',
        plotType: 'HISTOGRAM',
        colorHex: '#55D8F2',
        lineWidth: 2,
        style: 'SOLID',
      },
      {
        index: 1,
        name: 'SignalSmooth',
        plotType: 'LINE',
        colorHex: '#AD78FF',
        lineWidth: 2,
        style: 'SOLID',
        formulaExpression: '(FastValue - SlowValue) * 100.0',
      },
    ],
    alerts: {
      enabled: true,
      triggerCondition: 'CROSS_ZERO',
      thresholdValue: 0,
      message: 'MEVO Dual Momentum crossed zero equilibrium',
    },
    mtfEnabled: true,
    mtfTimeframe: 'H4',
  };
  base.sourceAssociations.syncState = 'IN_SYNC';
  base.sourceAssociations.lastSyncedSpecHash = computeSpecHash(base);
  return base;
}

export function createStarterProjectData(params: {
  id: string;
  ownerId: string;
  name: string;
  projectType: ProjectKind;
  mql5Generator: (spec: StrategySpecification) => string;
}): StrategyLabProject {
  const now = new Date().toISOString();
  const spec =
    params.projectType === 'indicator'
      ? buildDefaultIndicatorSpec(params.id, params.name)
      : params.projectType === 'strategy'
        ? buildDefaultStrategySpec(params.id, params.name)
        : buildDefaultExampleStrategySpec(params.id, params.name);
  spec.projectType = params.projectType;
  spec.name = params.name;
  spec.metadata = {
    createdAt: now,
    updatedAt: now,
    author: params.ownerId,
    tags: [params.projectType],
  };
  spec.sourceAssociations.syncState = 'IN_SYNC';
  spec.sourceAssociations.lastSyncedAt = now;
  spec.sourceAssociations.lastSyncedSpecHash = computeSpecHash(spec);

  const visualGraph =
    params.projectType === 'indicator'
      ? {
          nodes: [
            {
              id: 'ind-rsi-14',
              type: 'strategyNode' as const,
              position: { x: 120, y: 180 },
              data: {
                componentType: 'RSI' as const,
                category: 'Momentum Indicators' as const,
                label: 'Base RSI (14)',
                timeframe: 'CURRENT' as const,
                linkedIndicatorId: 'ind-rsi-14',
                params: { period: 14, appliedPrice: 'PRICE_CLOSE', timeframe: 'CURRENT' },
              },
            },
          ],
          edges: [],
          viewport: { x: 40, y: 40, zoom: 1 },
        }
      : buildExampleVisualGraph();

  const mql5Content = params.mql5Generator(spec);
  const files = [
    {
      path: 'src/Main.mq5',
      language: 'mql5' as const,
      content: mql5Content,
      updatedAt: now,
    },
    {
      path: 'config/strategy.spec.json',
      language: 'json' as const,
      content: JSON.stringify(spec, null, 2),
      readOnly: true,
      updatedAt: now,
    },
  ];

  return {
    id: params.id,
    ownerId: params.ownerId,
    name: params.name,
    description: spec.description,
    projectType: params.projectType,
    currentVersionNumber: 1,
    createdAt: now,
    updatedAt: now,
    spec,
    visualGraph,
    files,
    versions: [
      {
        versionId: `${params.id}-v1`,
        versionNumber: 1,
        label: 'Initial project snapshot',
        createdAt: now,
        spec: JSON.parse(JSON.stringify(spec)),
        visualGraph: JSON.parse(JSON.stringify(visualGraph)),
        files: JSON.parse(JSON.stringify(files)),
      },
    ],
    aiProposals: [],
    auditLog: [
      {
        id: `audit-${Date.now()}`,
        timestamp: now,
        actorId: params.ownerId,
        action: 'PROJECT_CREATED',
        summary: `Created ${params.projectType} project "${params.name}"`,
      },
    ],
  };
}
