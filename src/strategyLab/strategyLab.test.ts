import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultExampleStrategySpec,
  buildDefaultIndicatorSpec,
  buildDefaultStrategySpec,
  createStarterProjectData,
} from './defaults';
import {
  autoLayoutVisualGraph,
  duplicateVisualNodes,
  isValidNodeConnection,
  specToVisualGraph,
  visualGraphToSpec,
} from './graphSync';
import { generateMql5FromSpec } from './mql5Generator';
import { buildQuantLabExportPackage, validateQuantLabPackage } from './quantLabPackage';
import {
  computeSpecHash,
  migrateStrategySpecification,
  STRATEGY_SPEC_JSON_SCHEMA_2020_12,
  validateSpecAgainstSchema,
} from './schema';
import { ComponentCatalogItem, getNodeParameterSummary, normalizeComponentParamValue, searchComponentCatalog } from './componentCatalog';
import { SourceFileRecord, StrategySpecification, VisualGraphState } from './types';
import {
  isMql5SourceInSync,
  markMql5SourceManualEdit,
  syncGeneratedMql5Source,
} from './sourceSync';
import { validateProject } from './validationEngine';

function cloneSpec<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

// --- Positive & Structural Tests (Tests 1-5) ---

test('1. Valid starter EA specification passes AJV Draft 2020-12 and semantic validation', () => {
  assert.equal(STRATEGY_SPEC_JSON_SCHEMA_2020_12.$schema, 'https://json-schema.org/draft/2020-12/schema');
  const eaSpec = buildDefaultExampleStrategySpec();
  const check = validateSpecAgainstSchema(eaSpec);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
  assert.equal(check.errors.length, 0);
});

test('2. Valid starter Strategy specification passes validation', () => {
  const stratSpec = buildDefaultStrategySpec();
  assert.equal(stratSpec.projectType, 'strategy');
  assert.equal(stratSpec.direction, 'BOTH');
  const check = validateSpecAgainstSchema(stratSpec);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
});

test('3. Valid starter Custom Indicator specification passes validation', () => {
  const indSpec = buildDefaultIndicatorSpec();
  assert.equal(indSpec.projectType, 'indicator');
  const check = validateSpecAgainstSchema(indSpec);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
});

test('4. Multi-timeframe and multi-symbol valid specification passes validation', () => {
  const spec = cloneSpec(buildDefaultStrategySpec());
  spec.symbols = ['EURUSD', 'GBPUSD', 'USDJPY'];
  spec.timeframes = ['M15', 'H1', 'H4', 'D1'];
  spec.primaryTimeframe = 'H1';
  spec.eaConfig.filters.multiTimeframeEnabled = true;
  spec.eaConfig.filters.higherTimeframe = 'D1';
  spec.eaConfig.filters.multiSymbolList = ['EURUSD', 'GBPUSD', 'USDJPY'];
  spec.indicators.push({
    id: 'ind-atr-d1',
    kind: 'ATR',
    label: 'Daily ATR (14)',
    timeframe: 'D1',
    symbol: 'GBPUSD',
    params: { period: 14 },
    outputBuffers: ['Main'],
  });
  const check = validateSpecAgainstSchema(spec);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
});

test('5. Nested AND / OR / NOT rule trees with mixed operand types pass validation', () => {
  const spec = cloneSpec(buildDefaultExampleStrategySpec());
  spec.buyEntryRules = {
    id: 'buy-nested-root',
    nodeType: 'group',
    operator: 'AND',
    label: 'Complex Nested Buy Entry',
    children: [
      {
        id: 'buy-or-branch',
        nodeType: 'group',
        operator: 'OR',
        children: [
          {
            id: 'cond-price-above-ema',
            nodeType: 'comparison',
            operator: 'GT',
            label: 'Close > EMA 50',
            left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
            right: { kind: 'indicator', indicatorId: 'ind-ema-fast', buffer: 'Main', shift: 1 },
          },
          {
            id: 'cond-rsi-between-inputs',
            nodeType: 'comparison',
            operator: 'BETWEEN',
            label: 'RSI between input trigger & 70',
            left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
            right: { kind: 'input', inputName: 'InpRsiCrossLevel' },
            upperBound: { kind: 'constant', constantValue: 70 },
          },
        ],
      },
      {
        id: 'buy-not-branch',
        nodeType: 'group',
        operator: 'NOT',
        children: [
          {
            id: 'cond-not-falling',
            nodeType: 'comparison',
            operator: 'FALLING',
            label: 'EMA 200 Not Falling',
            left: { kind: 'indicator', indicatorId: 'ind-ema-slow', buffer: 'Main', shift: 1 },
          },
        ],
      },
    ],
  };

  const check = validateSpecAgainstSchema(spec);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
});

// --- Negative Schema & Semantic Tests (Tests 6-14, 21-22) ---

test('6. Missing required fields fail validation cleanly with field paths', () => {
  const broken = cloneSpec(buildDefaultExampleStrategySpec()) as unknown as Record<string, unknown>;
  delete broken.symbols;
  delete broken.primaryTimeframe;
  const check = validateSpecAgainstSchema(broken);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path.includes('symbols')));
  assert.ok(check.errors.some((e) => e.path.includes('primaryTimeframe')));
});

test('7. Invalid projectType, targetPlatform, and languageTarget fail validation', () => {
  const broken = cloneSpec(buildDefaultExampleStrategySpec()) as unknown as Record<string, unknown>;
  broken.projectType = 'portfolio-bot';
  broken.targetPlatform = 'cTrader';
  broken.languageTarget = 'MQL4';
  const check = validateSpecAgainstSchema(broken);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path === '$.projectType'));
  assert.ok(check.errors.some((e) => e.path === '$.targetPlatform'));
  assert.ok(check.errors.some((e) => e.path === '$.languageTarget'));
});

test('8. Invalid timeframes and primaryTimeframe outside supported timeframes fail validation', () => {
  const badTf = cloneSpec(buildDefaultExampleStrategySpec()) as unknown as Record<string, unknown>;
  badTf.timeframes = ['H2'];
  badTf.primaryTimeframe = 'H2';
  const res1 = validateSpecAgainstSchema(badTf);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some((e) => e.path.includes('timeframes')));

  const mismatch = cloneSpec(buildDefaultExampleStrategySpec());
  mismatch.timeframes = ['M15', 'H1'];
  mismatch.primaryTimeframe = 'D1';
  const res2 = validateSpecAgainstSchema(mismatch);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some((e) => e.path === '$.primaryTimeframe'));
});

test('9. Duplicate indicator IDs and duplicate input parameter names fail validation', () => {
  const dupInd = cloneSpec(buildDefaultExampleStrategySpec());
  dupInd.indicators.push({ ...dupInd.indicators[0] });
  const res1 = validateSpecAgainstSchema(dupInd);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some((e) => e.path.includes('indicators') && /Duplicate/i.test(e.message)));

  const dupParam = cloneSpec(buildDefaultExampleStrategySpec());
  dupParam.inputParameters.push({ ...dupParam.inputParameters[0], id: 'param-dup-id' });
  const res2 = validateSpecAgainstSchema(dupParam);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some((e) => e.path.includes('inputParameters') && /Duplicate/i.test(e.message)));
});

test('10. Missing indicator reference, invalid buffer, and unknown input reference fail validation', () => {
  const missingInd = cloneSpec(buildDefaultExampleStrategySpec());
  const firstCond = missingInd.buyEntryRules.children[0];
  if (firstCond.nodeType === 'comparison') {
    firstCond.left.indicatorId = 'ind-does-not-exist';
  }
  const res1 = validateSpecAgainstSchema(missingInd);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some((e) => /non-existent indicator/i.test(e.message)));

  const badBuffer = cloneSpec(buildDefaultExampleStrategySpec());
  const c2 = badBuffer.buyEntryRules.children[0];
  if (c2.nodeType === 'comparison') {
    c2.left.buffer = 'SignalLineMissing';
  }
  const res2 = validateSpecAgainstSchema(badBuffer);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some((e) => /Buffer .* does not exist/i.test(e.message)));

  const badInput = cloneSpec(buildDefaultExampleStrategySpec());
  const c3 = badInput.buyEntryRules.children[1];
  if (c3.nodeType === 'comparison') {
    c3.right = { kind: 'input', inputName: 'InpUndefinedParam' };
  }
  const res3 = validateSpecAgainstSchema(badInput);
  assert.equal(res3.valid, false);
  assert.ok(res3.errors.some((e) => /undefined input parameter/i.test(e.message)));
});

test('11. Invalid condition operator and missing right or upperBound operands fail validation', () => {
  const missingRight = cloneSpec(buildDefaultExampleStrategySpec());
  const c1 = missingRight.buyEntryRules.children[0];
  if (c1.nodeType === 'comparison') {
    delete c1.right;
  }
  const res1 = validateSpecAgainstSchema(missingRight);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some((e) => e.path.endsWith('.right')));

  const missingUpper = cloneSpec(buildDefaultExampleStrategySpec());
  const c2 = missingUpper.buyEntryRules.children[1];
  if (c2.nodeType === 'comparison') {
    c2.operator = 'BETWEEN';
    c2.right = { kind: 'constant', constantValue: 30 };
    delete c2.upperBound;
  }
  const res2 = validateSpecAgainstSchema(missingUpper);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some((e) => e.path.endsWith('.upperBound')));

  const badOp = cloneSpec(buildDefaultExampleStrategySpec()) as unknown as Record<string, unknown>;
  ((badOp.buyEntryRules as { children: Array<Record<string, unknown>> }).children[0]).operator = 'XOR_MAGIC';
  const res3 = validateSpecAgainstSchema(badOp);
  assert.equal(res3.valid, false);
});

test('12. Empty condition groups and invalid NOT arity fail validation cleanly', () => {
  const emptyNested = cloneSpec(buildDefaultExampleStrategySpec());
  emptyNested.buyEntryRules.children.push({
    id: 'empty-sub-or',
    nodeType: 'group',
    operator: 'OR',
    children: [],
  });
  const res1 = validateSpecAgainstSchema(emptyNested);
  assert.equal(res1.valid, false);
  assert.ok(res1.errors.some((e) => /cannot be empty/i.test(e.message)));

  const invalidNot = cloneSpec(buildDefaultExampleStrategySpec());
  invalidNot.buyEntryRules.children.push({
    id: 'bad-not',
    nodeType: 'group',
    operator: 'NOT',
    children: [
      {
        id: 'n1',
        nodeType: 'comparison',
        operator: 'RISING',
        label: 'A',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
      },
      {
        id: 'n2',
        nodeType: 'comparison',
        operator: 'FALLING',
        label: 'B',
        left: { kind: 'indicator', indicatorId: 'ind-rsi-14', buffer: 'Main', shift: 1 },
      },
    ],
  });
  const res2 = validateSpecAgainstSchema(invalidNot);
  assert.equal(res2.valid, false);
  assert.ok(res2.errors.some((e) => /NOT group must wrap exactly 1/i.test(e.message)));

  const emptyActiveBuy = cloneSpec(buildDefaultExampleStrategySpec());
  emptyActiveBuy.direction = 'LONG_ONLY';
  emptyActiveBuy.buyEntryRules.children = [];
  const res3 = validateSpecAgainstSchema(emptyActiveBuy);
  assert.equal(res3.valid, false);
  assert.ok(res3.errors.some((e) => e.path === '$.buyEntryRules.children'));
});

test('13. Invalid EA risk, SL/TP, session, and grid settings fail validation cleanly', () => {
  const badEa = cloneSpec(buildDefaultExampleStrategySpec());
  badEa.eaConfig.positionManagement.stopLossMode = 'FIXED_PIPS';
  badEa.eaConfig.positionManagement.stopLossValue = 0;
  badEa.eaConfig.riskManagement.fixedLots = 5.0;
  badEa.eaConfig.riskManagement.maxTotalExposureLots = 1.0;
  badEa.eaConfig.riskManagement.maxDailyLossPercent = 12;
  badEa.eaConfig.riskManagement.maxOverallDrawdownPercent = 5;
  badEa.eaConfig.strategyMode = 'grid';
  badEa.eaConfig.gridConfig.enabled = false;

  const check = validateSpecAgainstSchema(badEa);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path.endsWith('stopLossValue')));
  assert.ok(check.errors.some((e) => e.path.endsWith('fixedLots')));
  assert.ok(check.errors.some((e) => e.path.endsWith('maxDailyLossPercent')));
  assert.ok(check.errors.some((e) => e.path.endsWith('gridConfig.enabled')));
});

test('14. Invalid custom indicator formula, hex color, or duplicate buffer setup fails validation cleanly', () => {
  const badInd = cloneSpec(buildDefaultIndicatorSpec());
  badInd.indicatorBuilder.formulaExpression = '(FastValue - SlowValue *';
  badInd.indicatorBuilder.buffers[1].index = 0;
  badInd.indicatorBuilder.buffers[1].colorHex = 'not-hex';
  badInd.indicatorBuilder.buffers[1].lineWidth = 9;

  const check = validateSpecAgainstSchema(badInd);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path === '$.indicatorBuilder.formulaExpression'));
  assert.ok(check.errors.some((e) => e.path.includes('buffers[1].index')));
});

// --- Migration Tests (Tests 15-17) ---

test('14b. Custom indicator formulas accept documented variables and reject unsupported code', () => {
  const valid = cloneSpec(buildDefaultIndicatorSpec());
  valid.indicatorBuilder.formulaExpression = 'MathMax(MathAbs(FastValue - SlowValue), iRSI_Val / 2.0)';
  assert.equal(validateSpecAgainstSchema(valid).valid, true);
  for (const formula of ['AccountInfoDouble(ACCOUNT_EQUITY)', 'FastValue; Alert("x")', 'UnknownSeries + 1']) {
    const invalid = cloneSpec(buildDefaultIndicatorSpec());
    invalid.indicatorBuilder.formulaExpression = formula;
    const result = validateSpecAgainstSchema(invalid);
    assert.equal(result.valid, false, 'Expected formula to be rejected: ' + formula);
    assert.ok(result.errors.some((error) => error.path === '$.indicatorBuilder.formulaExpression'));
  }
});
test('15. Valid migration from v0.8 and v0.9 to v1.0.0 preserves user settings and logic', () => {
  const base = buildDefaultExampleStrategySpec('proj-legacy', 'Legacy EMA Reversal');

  const legacyV08: Record<string, unknown> = {
    schemaVersion: '0.8.0',
    id: base.id,
    projectType: 'expert-advisor',
    name: 'Legacy v0.8 EA',
    description: 'Migrated from v0.8',
    symbols: ['GBPUSD'],
    primaryTimeframe: 'H4',
    inputParameters: base.inputParameters,
    indicators: base.indicators,
    buyEntryRules: base.buyEntryRules,
    sellEntryRules: {
      id: 'sell-v08',
      nodeType: 'group',
      operator: 'AND',
      children: [
        {
          id: 'cond-v08-sell',
          nodeType: 'comparison',
          operator: 'LT',
          label: 'EMA 50 < EMA 200',
          left: { kind: 'indicator', indicatorId: 'ind-ema-fast', buffer: 'Main', shift: 1 },
          right: { kind: 'indicator', indicatorId: 'ind-ema-slow', buffer: 'Main', shift: 1 },
        },
      ],
    },
    eaConfig: {
      magicNumber: 778899,
      comment: 'Legacy v0.8 comment',
      allowMultipleEntries: true,
      positionManagement: base.eaConfig.positionManagement,
      riskManagement: base.eaConfig.riskManagement,
      filters: {
        sessionEnabled: false,
        sessionStartHourUtc: 8,
        sessionEndHourUtc: 17,
        maxSpreadPoints: 30,
        volatilityFilterEnabled: false,
        minAtrValue: 0.0002,
        maxAtrValue: 0.005,
        newsFilterEnabled: false,
        newsWindowMinutesBefore: 15,
        newsWindowMinutesAfter: 15,
        trendFilterEnabled: false,
        trendFilterPeriod: 200,
      },
    },
  };

  const migrated08 = migrateStrategySpecification(legacyV08);
  assert.equal(migrated08.schemaVersion, '1.0.0');
  assert.equal(migrated08.name, 'Legacy v0.8 EA');
  assert.deepEqual(migrated08.symbols, ['GBPUSD']);
  assert.deepEqual(migrated08.timeframes, ['H4']);
  assert.equal(migrated08.eaConfig.magicNumber, 778899);
  assert.equal(migrated08.eaConfig.allowMultipleEntries, true);
  assert.ok(migrated08.confirmationRules);
  assert.ok(migrated08.executionConstraints);
  assert.ok(migrated08.eaConfig.gridConfig);
  assert.equal(validateSpecAgainstSchema(migrated08).valid, true);

  const legacyV09 = {
    ...cloneSpec(base),
    schemaVersion: '0.9.0',
    confirmationRules: undefined,
    executionConstraints: undefined,
  };
  const migrated09 = migrateStrategySpecification(legacyV09);
  assert.equal(migrated09.schemaVersion, '1.0.0');
  assert.equal(migrated09.eaConfig.positionManagement.stopLossValue, base.eaConfig.positionManagement.stopLossValue);
  assert.equal(validateSpecAgainstSchema(migrated09).valid, true);
});

test('16. Unsupported future schema versions are rejected cleanly during migration and validation', () => {
  const futureV2 = {
    ...cloneSpec(buildDefaultExampleStrategySpec()),
    schemaVersion: '2.0.0',
  };
  assert.throws(() => migrateStrategySpecification(futureV2), /Unsupported Strategy Specification version/i);
  const schemaCheck = validateSpecAgainstSchema(futureV2);
  assert.equal(schemaCheck.valid, false);
  assert.ok(schemaCheck.errors.some((e) => e.path === '$.schemaVersion'));

  const futureMinor = {
    ...cloneSpec(buildDefaultExampleStrategySpec()),
    schemaVersion: '1.2.0',
  };
  assert.throws(() => migrateStrategySpecification(futureMinor), /Unsupported Strategy Specification version/i);
});

test('17. Corrupted or unrecoverable specification is rejected without silent fallback repair', () => {
  assert.throws(() => migrateStrategySpecification(null), /non-object/i);
  assert.throws(() => migrateStrategySpecification({ name: 'No Version' }), /without schemaVersion/i);

  const corrupted = cloneSpec(buildDefaultExampleStrategySpec()) as unknown as Record<string, unknown>;
  corrupted.schemaVersion = '0.9.0';
  corrupted.symbols = [];
  corrupted.buyEntryRules = { id: 'bad', nodeType: 'group', operator: 'AND', children: [] };
  assert.throws(() => migrateStrategySpecification(corrupted), /failed schema validation/i);
});

// --- Canonical Deterministic Hash Tests (Tests 18-19) ---

test('18. Canonical hash produces identical result regardless of property key insertion order', () => {
  const specA = buildDefaultExampleStrategySpec();
  const specB: StrategySpecification = {
    sourceAssociations: {
      lastSyncedSpecHash: 'different-sync-hash',
      entryFilePath: specA.sourceAssociations.entryFilePath,
    },
    executionConstraints: {
      barCloseOnly: specA.executionConstraints.barCloseOnly,
      checkStopsLevel: specA.executionConstraints.checkStopsLevel,
      checkVolumeStep: specA.executionConstraints.checkVolumeStep,
      slippagePoints: specA.executionConstraints.slippagePoints,
    },
    indicatorBuilder: specA.indicatorBuilder,
    eaConfig: {
      gridConfig: specA.eaConfig.gridConfig,
      filters: specA.eaConfig.filters,
      riskManagement: specA.eaConfig.riskManagement,
      positionManagement: specA.eaConfig.positionManagement,
      requireEntryConfirmation: specA.eaConfig.requireEntryConfirmation,
      allowMultipleEntries: specA.eaConfig.allowMultipleEntries,
      comment: specA.eaConfig.comment,
      magicNumber: specA.eaConfig.magicNumber,
      strategyMode: specA.eaConfig.strategyMode,
    },
    exitRules: specA.exitRules,
    confirmationRules: specA.confirmationRules,
    sellEntryRules: specA.sellEntryRules,
    buyEntryRules: specA.buyEntryRules,
    indicators: specA.indicators.map((ind) => ({
      outputBuffers: ind.outputBuffers,
      params: Object.keys(ind.params)
        .reverse()
        .reduce<Record<string, number | string | boolean>>((acc, key) => {
          acc[key] = ind.params[key];
          return acc;
        }, {}),
      timeframe: ind.timeframe,
      label: ind.label,
      kind: ind.kind,
      id: ind.id,
    })),
    inputParameters: specA.inputParameters,
    direction: specA.direction,
    primaryTimeframe: specA.primaryTimeframe,
    timeframes: specA.timeframes,
    symbols: specA.symbols,
    languageTarget: specA.languageTarget,
    targetPlatform: specA.targetPlatform,
    description: specA.description,
    name: specA.name,
    projectType: specA.projectType,
    id: specA.id,
    schemaVersion: specA.schemaVersion,
  };

  assert.equal(computeSpecHash(specA), computeSpecHash(specB));
});

test('19. Canonical hash updates on behavioral changes and ignores non-behavioral metadata updates', () => {
  const base = buildDefaultExampleStrategySpec();
  const baseHash = computeSpecHash(base);

  // Non-behavioral metadata changes must NOT invalidate hash
  const metadataUpdated = cloneSpec(base);
  metadataUpdated.id = 'proj-renamed-id';
  metadataUpdated.name = 'Renamed Strategy Display Title';
  metadataUpdated.description = 'Edited human description only';
  metadataUpdated.metadata = {
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-12-12T10:00:00.000Z',
    author: 'Quant Lead',
    tags: ['edited-tag'],
  };
  metadataUpdated.sourceAssociations.lastSyncedSpecHash = 'stale-hash-placeholder';
  assert.equal(computeSpecHash(metadataUpdated), baseHash);

  // Behavioral changes MUST change hash
  const symbolChanged = cloneSpec(base);
  symbolChanged.symbols = ['EURUSD', 'USDJPY'];
  assert.notEqual(computeSpecHash(symbolChanged), baseHash);

  const timeframeChanged = cloneSpec(base);
  timeframeChanged.primaryTimeframe = 'H4';
  assert.notEqual(computeSpecHash(timeframeChanged), baseHash);

  const constraintChanged = cloneSpec(base);
  constraintChanged.executionConstraints.barCloseOnly = false;
  assert.notEqual(computeSpecHash(constraintChanged), baseHash);
});

// --- Default Starters & Validation Engine Integration Tests (Tests 20-22) ---

test('20. Every default starter project (EA, Strategy, Custom Indicator) passes schema, logic, and static MQL5 validation', () => {
  for (const projectType of ['expert-advisor', 'strategy', 'indicator'] as const) {
    const project = createStarterProjectData({
      id: `starter-${projectType}`,
      ownerId: 'usr-qa',
      name: `Starter ${projectType}`,
      projectType,
      mql5Generator: generateMql5FromSpec,
    });
    const report = validateProject(project);
    assert.equal(report.specification.valid, true, `${projectType} spec errors: ${JSON.stringify(report.specification.issues)}`);
    assert.equal(report.logical.valid, true, `${projectType} logical errors: ${JSON.stringify(report.logical.issues)}`);
    assert.equal(report.staticCode.valid, true, `${projectType} static errors: ${JSON.stringify(report.staticCode.issues)}`);
    assert.equal(report.staticCode.specSourceInSync, true);
  }
});

test('21. Input parameter type mismatches and range bounds fail validation cleanly', () => {
  const badParam = cloneSpec(buildDefaultExampleStrategySpec());
  badParam.inputParameters[0].value = 50.5; // declared 'int'
  badParam.inputParameters[1].value = 999; // outside range [100, 400]
  badParam.inputParameters[2].range = { min: 30, max: 10, step: 1, optimizable: true };

  const check = validateSpecAgainstSchema(badParam);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path === '$.inputParameters[0].value'));
  assert.ok(check.errors.some((e) => e.path === '$.inputParameters[1].value'));
  assert.ok(check.errors.some((e) => e.path === '$.inputParameters[2].range'));
});

test('22. Indicator parameter bounds (MACD fast >= slow, Ichimoku tenkan > kijun, period < 1) fail validation', () => {
  const badIndSpec = cloneSpec(buildDefaultExampleStrategySpec());
  badIndSpec.indicators[0].params.period = 0;
  badIndSpec.indicators.push({
    id: 'ind-macd-bad',
    kind: 'MACD',
    label: 'Invalid MACD',
    timeframe: 'H1',
    params: { fastEma: 26, slowEma: 12, signalPeriod: 9 },
    outputBuffers: ['Main', 'Signal'],
  });
  badIndSpec.indicators.push({
    id: 'ind-ichimoku-bad',
    kind: 'Ichimoku',
    label: 'Invalid Ichimoku',
    timeframe: 'H1',
    params: { tenkan: 30, kijun: 26, senkou: 52 },
    outputBuffers: ['Tenkan', 'Kijun', 'SenkouA', 'SenkouB'],
  });

  const check = validateSpecAgainstSchema(badIndSpec);
  assert.equal(check.valid, false);
  assert.ok(check.errors.some((e) => e.path === '$.indicators[0].params.period'));
  assert.ok(check.errors.some((e) => e.path === '$.indicators[3].params'));
  assert.ok(check.errors.some((e) => e.path === '$.indicators[4].params'));
});

// --- Existing Strategy Lab Integration Tests Preserved ---

test('Component library includes the new data, machine-learning and execution groups', () => {
  const emaMatches = searchComponentCatalog('EMA', 'Trend Indicators');
  assert.ok(emaMatches.some((c) => c.type === 'EMA'));
  assert.ok(searchComponentCatalog('Market Feed', 'Input & Data').some((c) => c.type === 'MarketFeed'));
  assert.ok(searchComponentCatalog('Neural Signal', 'Machine Learning').some((c) => c.type === 'NeuralSignalPredictor'));
  assert.ok(searchComponentCatalog('Volume Profile', 'Indicators').some((c) => c.type === 'VolumeProfile'));
  assert.ok(searchComponentCatalog('Dynamic Lot', 'Execution & Risk').some((c) => c.type === 'DynamicLotSizing'));

  const categories = new Set(searchComponentCatalog('').map((c) => c.category));
  assert.equal(categories.size, 11);
});

test('Native visual risk nodes map into the shared EA specification and generated MQL5', () => {
  const project = createStarterProjectData({
    id: 'native-risk-blocks',
    ownerId: 'u-1',
    name: 'Native Risk Blocks',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const addedNodes: VisualGraphState['nodes'] = [
    {
      id: 'risk-smart',
      type: 'strategyNode',
      position: { x: 1100, y: 100 },
      data: {
        componentType: 'SmartTakeProfitStopLoss',
        category: 'Execution & Risk',
        label: 'Smart TP / SL',
        params: { stopLossMode: 'ATR_MULTIPLE', stopLossValue: 2.5, takeProfitMode: 'RISK_REWARD', takeProfitValue: 2.2 },
      },
    },
    {
      id: 'risk-sizing',
      type: 'strategyNode',
      position: { x: 1100, y: 260 },
      data: {
        componentType: 'DynamicLotSizing',
        category: 'Execution & Risk',
        label: 'Dynamic Lot Sizing',
        params: { sizingMode: 'PERCENT_RISK', fixedLots: 0.15, riskPercent: 0.75, equityPerLotUnit: 1500 },
      },
    },
    {
      id: 'risk-breakeven',
      type: 'strategyNode',
      position: { x: 1100, y: 420 },
      data: {
        componentType: 'BreakevenTrigger',
        category: 'Execution & Risk',
        label: 'Breakeven Trigger',
        params: { enabled: true, triggerPips: 28, offsetPips: 3 },
      },
    },
  ];
  const graph = { ...project.visualGraph, nodes: [...project.visualGraph.nodes, ...addedNodes] };
  const mapped = visualGraphToSpec(project.spec, graph);

  assert.equal(mapped.eaConfig.positionManagement.stopLossMode, 'ATR_MULTIPLE');
  assert.equal(mapped.eaConfig.positionManagement.stopLossValue, 2.5);
  assert.equal(mapped.eaConfig.positionManagement.takeProfitMode, 'RISK_REWARD');
  assert.equal(mapped.eaConfig.positionManagement.takeProfitValue, 2.2);
  assert.equal(mapped.eaConfig.riskManagement.sizingMode, 'PERCENT_RISK');
  assert.equal(mapped.eaConfig.riskManagement.riskPercentPerTrade, 0.75);
  assert.equal(mapped.eaConfig.riskManagement.equityPerLotUnit, 1500);
  assert.equal(mapped.eaConfig.positionManagement.breakEvenEnabled, true);
  assert.equal(mapped.eaConfig.positionManagement.breakEvenTriggerPips, 28);
  assert.equal(mapped.eaConfig.positionManagement.breakEvenOffsetPips, 3);

  const mql5 = generateMql5FromSpec(mapped);
  assert.match(mql5, /InpRiskPercent\s+= 0\.75/);
  assert.match(mql5, /InpStopLossValue\s+= 2\.5; \/\/ Mode: ATR_MULTIPLE/);
  assert.match(mql5, /if\(posType == POSITION_TYPE_BUY && \(curPrice - openPrice\) >= beTrigger/);
});

test('Design-stage data and ML blocks prevent a false compile-ready validation state', () => {
  const project = createStarterProjectData({
    id: 'integration-required-block',
    ownerId: 'u-1',
    name: 'Integration Required Block',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const marketFeed: VisualGraphState['nodes'][number] = {
    id: 'market-feed-node',
    type: 'strategyNode',
    position: { x: 30, y: 30 },
    data: {
      componentType: 'MarketFeed',
      category: 'Input & Data',
      label: 'Market Feed (Tick / M1-D1)',
      params: { feedType: 'OHLC', timeframe: 'H1', symbol: '' },
    },
  };
  const report = validateProject({
    ...project,
    visualGraph: { ...project.visualGraph, nodes: [...project.visualGraph.nodes, marketFeed] },
  });

  assert.equal(report.logical.valid, false);
  assert.ok(report.logical.issues.some((issue) => issue.code === 'NODE_REQUIRES_INTEGRATION'));
});

test('Visual builder enforces typed port compatibility and blocks cycles', () => {
  const project = createStarterProjectData({
    id: 'test-conn',
    ownerId: 'u-1',
    name: 'Test Conn',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });

  const badPort = isValidNodeConnection(project.visualGraph.nodes, project.visualGraph.edges, {
    source: 'ind-ema-fast',
    sourceHandle: 'out-series',
    target: 'action-buy',
    targetHandle: 'in-trigger',
  });
  assert.equal(badPort.valid, false);
  assert.match(badPort.reason ?? '', /Incompatible ports/i);

  const cycleAttempt = isValidNodeConnection(project.visualGraph.nodes, project.visualGraph.edges, {
    source: 'buy-root-and',
    sourceHandle: 'out-bool',
    target: 'cond-ema-gt',
    targetHandle: 'in-a',
  });
  assert.equal(cycleAttempt.valid, false);
});

test('Visual builder rejects a second connection to an occupied input port', () => {
  const project = createStarterProjectData({
    id: 'test-single-input-slot',
    ownerId: 'u-1',
    name: 'Single Input Slot',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const existing = project.visualGraph.edges[0];
  assert.ok(existing);

  const duplicate = isValidNodeConnection(project.visualGraph.nodes, project.visualGraph.edges, {
    source: existing.source,
    sourceHandle: existing.sourceHandle,
    target: existing.target,
    targetHandle: existing.targetHandle,
  });
  assert.equal(duplicate.valid, false);
  assert.match(duplicate.reason ?? '', /already connected/i);

  const extraSource = {
    ...project.visualGraph.nodes.find((node) => node.id === existing.source)!,
    id: 'extra-source-for-occupied-input',
  };
  const occupiedSlot = isValidNodeConnection(
    [...project.visualGraph.nodes, extraSource],
    project.visualGraph.edges,
    {
      source: extraSource.id,
      sourceHandle: existing.sourceHandle,
      target: existing.target,
      targetHandle: existing.targetHandle,
    }
  );
  assert.equal(occupiedSlot.valid, false);
  assert.match(occupiedSlot.reason ?? '', /already connected/i);
});

test('Visual graph removals clear stale sell and confirmation rules', () => {
  const project = createStarterProjectData({
    id: 'graph-removal-sync',
    ownerId: 'u-1',
    name: 'Graph Removal Sync',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const graphWithoutSell = {
    ...project.visualGraph,
    nodes: project.visualGraph.nodes.filter((node) => node.data.componentType !== 'SELL_SIGNAL'),
    edges: project.visualGraph.edges.filter((edge) => edge.target !== 'action-sell' && edge.source !== 'action-sell'),
  };
  const longOnly = visualGraphToSpec(project.spec, graphWithoutSell);
  assert.equal(longOnly.direction, 'LONG_ONLY');
  assert.equal(longOnly.sellEntryRules.children.length, 0);

  const graphWithoutBuyTrigger = {
    ...project.visualGraph,
    edges: project.visualGraph.edges.filter((edge) => edge.target !== 'action-buy' || edge.targetHandle !== 'in-trigger'),
  };
  const noBuyRule = visualGraphToSpec(project.spec, graphWithoutBuyTrigger);
  assert.equal(noBuyRule.buyEntryRules.children.length, 0);

  const graphWithoutConfirmation = {
    ...project.visualGraph,
    nodes: project.visualGraph.nodes.filter((node) => node.data.componentType !== 'ENTRY_CONFIRMATION'),
    edges: project.visualGraph.edges.filter((edge) => edge.target !== 'action-buy' || edge.targetHandle !== 'in-confirm'),
  };
  const noConfirmation = visualGraphToSpec(project.spec, graphWithoutConfirmation);
  assert.equal(noConfirmation.confirmationRules.children.length, 0);
  assert.equal(noConfirmation.eaConfig.requireEntryConfirmation, false);
});

test('Removing action and risk nodes clears the corresponding specification rules', () => {
  const project = createStarterProjectData({
    id: 'graph-action-removal-sync',
    ownerId: 'u-1',
    name: 'Graph Action Removal Sync',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const removedGraph = {
    ...project.visualGraph,
    nodes: project.visualGraph.nodes.filter((node) =>
      !['BUY_SIGNAL', 'SELL_SIGNAL', 'EXIT_CONDITION', 'STOP_LOSS_RULE', 'TAKE_PROFIT_RULE'].includes(node.data.componentType)
    ),
    edges: project.visualGraph.edges.filter((edge) => {
      const removedIds = new Set(project.visualGraph.nodes
        .filter((node) => ['BUY_SIGNAL', 'SELL_SIGNAL', 'EXIT_CONDITION', 'STOP_LOSS_RULE', 'TAKE_PROFIT_RULE'].includes(node.data.componentType))
        .map((node) => node.id));
      return !removedIds.has(edge.source) && !removedIds.has(edge.target);
    }),
  };
  const mapped = visualGraphToSpec(project.spec, removedGraph);
  assert.equal(mapped.buyEntryRules.children.length, 0);
  assert.equal(mapped.sellEntryRules.children.length, 0);
  assert.equal(mapped.exitRules.children.length, 0);
  assert.equal(mapped.eaConfig.positionManagement.stopLossMode, 'NONE');
  assert.equal(mapped.eaConfig.positionManagement.takeProfitMode, 'NONE');
});

test('Example strategy EMA 50 > EMA 200 + RSI crosses above 30 round-trips graph <-> spec and generates valid MQL5 EA', () => {
  const project = createStarterProjectData({
    id: 'example-ema-rsi',
    ownerId: 'u-1',
    name: 'Example EMA RSI',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });

  const roundTrippedSpec = visualGraphToSpec(project.spec, project.visualGraph);
  assert.equal(roundTrippedSpec.indicators.length, 3);
  assert.equal(roundTrippedSpec.buyEntryRules.operator, 'AND');
  assert.equal(roundTrippedSpec.buyEntryRules.children.length, 2);
  assert.equal(validateSpecAgainstSchema(roundTrippedSpec).valid, true);

  const rebuiltGraph = specToVisualGraph(roundTrippedSpec);
  assert.ok(rebuiltGraph.nodes.some((n) => n.data.componentType === 'BUY_SIGNAL'));
  assert.ok(rebuiltGraph.nodes.some((n) => n.data.componentType === 'STOP_LOSS_RULE'));

  const laidOut = autoLayoutVisualGraph(rebuiltGraph);
  assert.equal(laidOut.nodes.length, rebuiltGraph.nodes.length);
  const duped = duplicateVisualNodes(laidOut, ['ind-rsi-14']);
  assert.equal(duped.newNodeIds.length, 1);
  assert.equal(duped.nextGraph.nodes.length, laidOut.nodes.length + 1);

  const mql5 = project.files[0].content;
  assert.match(mql5, /#property copyright "2026 mevoAi"/);
  assert.match(mql5, /iMA\(_Symbol, _Period, 50, 0, MODE_EMA/);
  assert.match(mql5, /iMA\(_Symbol, _Period, 200, 0, MODE_EMA/);
  assert.match(mql5, /iRSI\(_Symbol, _Period, 14/);
  assert.match(mql5, /NormalizeVolume/);
  assert.match(mql5, /SYMBOL_VOLUME_STEP/);
  assert.match(mql5, /SYMBOL_TRADE_STOPS_LEVEL/);
});

test('Indicator Builder generates MQL5 indicator lifecycle (SetIndexBuffer + OnCalculate)', () => {
  const indicatorProject = createStarterProjectData({
    id: 'ind-test',
    ownerId: 'u-1',
    name: 'Custom Oscillator',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });

  const source = indicatorProject.files[0].content;
  assert.match(source, /#property indicator_separate_window/);
  assert.match(source, /SetIndexBuffer\(/);
  assert.match(source, /int OnCalculate\(/);
  assert.match(source, /DRAW_HISTOGRAM/);
  assert.doesNotMatch(source, /void OnTick\(/);
});

test('5-Layer Validation Engine validates EA accurately, detects spec-source drift, and never fakes compiler pass', () => {
  const project = createStarterProjectData({
    id: 'val-test',
    ownerId: 'u-1',
    name: 'Validation Check',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });

  const cleanReport = validateProject(project);
  assert.equal(cleanReport.specification.valid, true);
  assert.equal(cleanReport.logical.valid, true);
  assert.equal(cleanReport.staticCode.valid, true);
  assert.equal(cleanReport.staticCode.specSourceInSync, true);
  assert.equal(cleanReport.compiler.connected, false);
  assert.equal(cleanReport.compiler.status, 'not_executed');
  assert.equal(cleanReport.runtimeSimulation.status, 'deferred_to_quant_lab');

  const modifiedProject = cloneSpec(project);
  modifiedProject.spec.eaConfig.positionManagement.stopLossValue = 99;
  assert.notEqual(computeSpecHash(modifiedProject.spec), project.spec.sourceAssociations.lastSyncedSpecHash);
  const driftReport = validateProject(modifiedProject);
  assert.equal(driftReport.staticCode.specSourceInSync, false);
  assert.ok(driftReport.staticCode.issues.some((i) => i.code === 'SPEC_SOURCE_DRIFT'));
});

test('Quant Lab Export Package builds and validates contract fixture cleanly', () => {
  const project = createStarterProjectData({
    id: 'ql-export-test',
    ownerId: 'u-1',
    name: 'Quant Lab Export Strategy',
    projectType: 'strategy',
    mql5Generator: generateMql5FromSpec,
  });

  const pkg = buildQuantLabExportPackage(project);
  const check = validateQuantLabPackage(pkg);
  assert.equal(check.valid, true, JSON.stringify(check.errors));
  assert.equal(pkg.targetApplication, 'MEVO Quant Lab');
  assert.equal(pkg.transportState, 'fixture-validated-awaiting-quant-lab-repo');
  assert.equal(pkg.integrityStatus, 'local-preview');
  assert.ok(pkg.projectVersionId);
  assert.ok(pkg.sourceFiles.some((file) => file.path.endsWith('.mq5')));
  assert.equal(pkg.validationMetadata.status, 'client_precheck_only');
});


test('MQL5 source synchronisation records the specification hash', () => {
  const spec = buildDefaultExampleStrategySpec();
  const files: SourceFileRecord[] = [
    {
      path: 'src/Main.mq5',
      language: 'mql5',
      content: '// old source',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const result = syncGeneratedMql5Source(
    spec,
    files,
    '// generated source',
    '2026-12-12T12:00:00.000Z'
  );

  assert.equal(result.sourceUpdated, true);
  assert.equal(result.manualOverrideProtected, false);
  assert.equal(result.files[0].content, '// generated source');
  assert.equal(result.files[0].manualOverride, false);
  assert.equal(result.spec.sourceAssociations.syncState, 'IN_SYNC');
  assert.equal(
    result.spec.sourceAssociations.lastSyncedSpecHash,
    computeSpecHash(spec)
  );
  assert.equal(isMql5SourceInSync(result.spec, result.files), true);
});

test('manual MQL5 edits remain protected from automatic regeneration', () => {
  const spec = buildDefaultExampleStrategySpec();
  const files: SourceFileRecord[] = [
    {
      path: 'src/Main.mq5',
      language: 'mql5',
      content: '// generated source',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ];

  const manual = markMql5SourceManualEdit(
    spec,
    files,
    'src/Main.mq5',
    '// user-authored MQL5'
  );
  assert.equal(manual.files[0].manualOverride, true);
  assert.equal(manual.spec.sourceAssociations.syncState, 'DRIFT_DETECTED');
  assert.equal(isMql5SourceInSync(manual.spec, manual.files), false);

  const protectedResult = syncGeneratedMql5Source(
    manual.spec,
    manual.files,
    '// regenerated source'
  );
  assert.equal(protectedResult.manualOverrideProtected, true);
  assert.equal(protectedResult.sourceUpdated, false);
  assert.equal(protectedResult.files[0].content, '// user-authored MQL5');

  const explicitlyRegenerated = syncGeneratedMql5Source(
    manual.spec,
    manual.files,
    '// regenerated source',
    new Date().toISOString(),
    true
  );
  assert.equal(explicitlyRegenerated.files[0].content, '// regenerated source');
  assert.equal(explicitlyRegenerated.files[0].manualOverride, false);
  assert.equal(explicitlyRegenerated.spec.sourceAssociations.syncState, 'IN_SYNC');
  assert.equal(
    isMql5SourceInSync(explicitlyRegenerated.spec, explicitlyRegenerated.files),
    true
  );
});


test('Visual Builder preserves native candlestick pattern and Donchian breakout semantics', () => {
  const baseSpec = buildDefaultExampleStrategySpec('native-conditions', 'Native Conditions');
  const graph: VisualGraphState = {
    nodes: [
      {
        id: 'ind-rsi-14',
        type: 'strategyNode',
        position: { x: 60, y: 360 },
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
        id: 'candle-condition',
        type: 'strategyNode',
        position: { x: 250, y: 80 },
        data: {
          componentType: 'CandleCondition',
          category: 'Price Analysis',
          label: 'Bearish Engulfing',
          params: { pattern: 'BEARISH_ENGULFING' },
        },
      },
      {
        id: 'breakout-condition',
        type: 'strategyNode',
        position: { x: 250, y: 240 },
        data: {
          componentType: 'BreakoutCondition',
          category: 'Price Analysis',
          label: '35-bar Lower Breakout',
          params: { lookbackBars: 35, direction: 'LOW_BREAK' },
        },
      },
      {
        id: 'conditions-and',
        type: 'strategyNode',
        position: { x: 520, y: 160 },
        data: {
          componentType: 'AND',
          category: 'Logical Components',
          label: 'Pattern and Breakout',
          params: {},
        },
      },
      {
        id: 'action-buy',
        type: 'strategyNode',
        position: { x: 800, y: 160 },
        data: {
          componentType: 'BUY_SIGNAL',
          category: 'Trading Conditions',
          label: 'BUY Entry',
          params: { riskLots: 0.1 },
        },
      },
    ],
    edges: [
      {
        id: 'candle-to-and',
        source: 'candle-condition',
        sourceHandle: 'out-bool',
        target: 'conditions-and',
        targetHandle: 'in-1',
      },
      {
        id: 'breakout-to-and',
        source: 'breakout-condition',
        sourceHandle: 'out-bool',
        target: 'conditions-and',
        targetHandle: 'in-2',
      },
      {
        id: 'and-to-buy',
        source: 'conditions-and',
        sourceHandle: 'out-bool',
        target: 'action-buy',
        targetHandle: 'in-trigger',
      },
    ],
  };

  const spec = visualGraphToSpec(baseSpec, graph);
  assert.equal(spec.buyEntryRules.children.length, 2);
  const candle = spec.buyEntryRules.children.find(
    (rule) => rule.nodeType === 'comparison' && rule.conditionKind === 'CANDLE_PATTERN'
  );
  const breakout = spec.buyEntryRules.children.find(
    (rule) => rule.nodeType === 'comparison' && rule.conditionKind === 'DONCHIAN_BREAKOUT'
  );
  assert.ok(candle && candle.nodeType === 'comparison');
  assert.ok(breakout && breakout.nodeType === 'comparison');
  assert.equal(candle.conditionParams?.pattern, 'BEARISH_ENGULFING');
  assert.equal(breakout.conditionParams?.lookbackBars, 35);
  assert.equal(breakout.conditionParams?.direction, 'LOW_BREAK');
  const schemaResult = validateSpecAgainstSchema(spec);
  assert.equal(schemaResult.valid, true, JSON.stringify(schemaResult.errors, null, 2));

  const rebuilt = specToVisualGraph(spec);
  const rebuiltCandle = rebuilt.nodes.find((node) => node.id === 'candle-condition');
  const rebuiltBreakout = rebuilt.nodes.find((node) => node.id === 'breakout-condition');
  assert.equal(rebuiltCandle?.data.componentType, 'CandleCondition');
  assert.equal(rebuiltCandle?.data.params.pattern, 'BEARISH_ENGULFING');
  assert.equal(rebuiltBreakout?.data.componentType, 'BreakoutCondition');
  assert.equal(rebuiltBreakout?.data.params.lookbackBars, 35);
  assert.equal(rebuiltBreakout?.data.params.direction, 'LOW_BREAK');

  const source = generateMql5FromSpec(spec);
  assert.match(source, /iClose\(_Symbol, _Period, 1\) < iOpen\(_Symbol, _Period, 1\)/);
  assert.match(source, /MevoDonchianBreakout\(false, 35\)/);
  assert.match(source, /iLowest\(_Symbol, _Period, MODE_LOW, lookbackBars, 2\)/);
});

test('Specification validation rejects unsupported native candle and breakout parameters', () => {
  const baseSpec = buildDefaultExampleStrategySpec();
  const invalidCandle = cloneSpec(baseSpec);
  invalidCandle.buyEntryRules.children = [
    {
      id: 'invalid-pattern',
      nodeType: 'comparison',
      operator: 'GT',
      label: 'Invalid candle pattern',
      left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
      right: { kind: 'price', priceField: 'OPEN', shift: 1 },
      conditionKind: 'CANDLE_PATTERN',
      conditionParams: { pattern: 'DOJI_THAT_DOES_NOT_EXIST' },
    },
  ];
  assert.equal(validateSpecAgainstSchema(invalidCandle).valid, false);

  const invalidBreakout = cloneSpec(baseSpec);
  invalidBreakout.buyEntryRules.children = [
    {
      id: 'invalid-breakout',
      nodeType: 'comparison',
      operator: 'GT',
      label: 'Invalid breakout lookback',
      left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
      right: { kind: 'price', priceField: 'OPEN', shift: 1 },
      conditionKind: 'DONCHIAN_BREAKOUT',
      conditionParams: { lookbackBars: 0, direction: 'SIDEWAYS' },
    },
  ];
  assert.equal(validateSpecAgainstSchema(invalidBreakout).valid, false);
});


test('Visual Builder round-trips price sources and exact multi-buffer indicator outputs', () => {
  const spec = cloneSpec(buildDefaultExampleStrategySpec('buffer-round-trip', 'Buffer Round Trip'));
  spec.indicators = [
    {
      id: 'ind-macd-custom',
      kind: 'MACD',
      label: 'MACD',
      timeframe: 'CURRENT',
      params: { fastEma: 12, slowEma: 26, signalPeriod: 9 },
      outputBuffers: ['Main', 'Signal'],
    },
    {
      id: 'ind-adx-custom',
      kind: 'ADX',
      label: 'ADX',
      timeframe: 'H1',
      params: { period: 14 },
      outputBuffers: ['Main', 'PlusDI', 'MinusDI'],
    },
  ];
  spec.buyEntryRules = {
    id: 'buy-buffer-root',
    nodeType: 'group',
    operator: 'AND',
    label: 'Price and indicator conditions',
    children: [
      {
        id: 'price-above-macd-signal',
        nodeType: 'comparison',
        operator: 'GT',
        label: 'Close above MACD signal',
        left: { kind: 'price', priceField: 'CLOSE', shift: 1 },
        right: { kind: 'indicator', indicatorId: 'ind-macd-custom', buffer: 'Signal', shift: 1 },
      },
      {
        id: 'adx-minus-di-low',
        nodeType: 'comparison',
        operator: 'LT',
        label: 'Minus DI below 20',
        left: { kind: 'indicator', indicatorId: 'ind-adx-custom', buffer: 'MinusDI', shift: 1 },
        right: { kind: 'constant', constantValue: 20 },
      },
    ],
  };

  const graph = specToVisualGraph(spec);
  const priceNode = graph.nodes.find(
    (node) => node.data.componentType === 'PriceAction' && node.data.params.priceField === 'CLOSE'
  );
  assert.ok(priceNode);

  const signalEdge = graph.edges.find(
    (edge) => edge.source === 'ind-macd-custom' && edge.target === 'price-above-macd-signal'
  );
  const minusDiEdge = graph.edges.find(
    (edge) => edge.source === 'ind-adx-custom' && edge.target === 'adx-minus-di-low'
  );
  const priceEdge = graph.edges.find(
    (edge) => edge.source === priceNode?.id && edge.target === 'price-above-macd-signal'
  );
  assert.equal(signalEdge?.sourceHandle, 'out-signal');
  assert.equal(minusDiEdge?.sourceHandle, 'out-minus');
  assert.equal(priceEdge?.targetHandle, 'in-a');

  const restored = visualGraphToSpec(spec, graph);
  const priceCondition = restored.buyEntryRules.children.find(
    (rule) => rule.nodeType === 'comparison' && rule.id === 'price-above-macd-signal'
  );
  const minusDiCondition = restored.buyEntryRules.children.find(
    (rule) => rule.nodeType === 'comparison' && rule.id === 'adx-minus-di-low'
  );
  assert.ok(priceCondition && priceCondition.nodeType === 'comparison');
  assert.equal(priceCondition.left.kind, 'price');
  assert.equal(priceCondition.left.priceField, 'CLOSE');
  assert.equal(priceCondition.right?.kind, 'indicator');
  assert.equal(priceCondition.right?.buffer, 'Signal');
  assert.ok(minusDiCondition && minusDiCondition.nodeType === 'comparison');
  assert.equal(minusDiCondition.left.kind, 'indicator');
  assert.equal(minusDiCondition.left.indicatorId, 'ind-adx-custom');
  assert.equal(minusDiCondition.left.buffer, 'MinusDI');

  const source = generateMql5FromSpec(restored);
  assert.match(source, /ind_macd_custom_Buf1\[1\]/);
  assert.match(source, /ind_adx_custom_Buf2\[1\]/);
  assert.match(source, /CopyBuffer\(h_ind_macd_custom, 1, 0, 4, ind_macd_custom_Buf1\)/);
  assert.match(source, /CopyBuffer\(h_ind_adx_custom, 2, 0, 4, ind_adx_custom_Buf2\)/);
});


test('EA Builder execution settings map to generated MQL5 controls and fail-safe guards', () => {
  const spec = cloneSpec(buildDefaultExampleStrategySpec('ea-builder-grid', 'EA Builder Grid'));
  spec.eaConfig.strategyMode = 'grid';
  spec.eaConfig.gridConfig = {
    enabled: true,
    gridStepPoints: 125,
    maxGridLevels: 4,
    lotMultiplier: 1.5,
    equityCircuitBreakerPercent: 9,
  };
  spec.eaConfig.allowMultipleEntries = false; // Grid mode must explicitly enable the additional levels it needs.
  spec.eaConfig.positionManagement.stopLossMode = 'SWING';
  spec.eaConfig.positionManagement.swingLookbackBars = 12;
  spec.eaConfig.positionManagement.partialCloseEnabled = true;
  spec.eaConfig.filters.newsFilterEnabled = true;
  spec.eaConfig.filters.newsWindowMinutesBefore = 45;
  spec.eaConfig.filters.newsWindowMinutesAfter = 25;
  spec.executionConstraints.checkStopsLevel = false;

  const source = generateMql5FromSpec(spec);

  assert.match(source, /InpAllowMultipleEntries = true/);
  assert.match(source, /InpGridStepPoints\s+= 125/);
  assert.match(source, /InpGridMaxLevels\s+= 4/);
  assert.match(source, /InpGridLotMultiplier\s+= 1\.5/);
  assert.match(source, /InpGridCircuitBreakerPct\s+= 9/);
  assert.match(source, /InpSwingLookbackBars\s+= 12/);
  assert.match(source, /GridSpacingSatisfied\(true, ask\)/);
  assert.match(source, /GridSpacingSatisfied\(false, bid\)/);
  assert.match(source, /buySignal = GridSpacingSatisfied\(true, SymbolInfoDouble\(_Symbol, SYMBOL_ASK\)\)/);
  assert.match(source, /sellSignal = GridSpacingSatisfied\(false, SymbolInfoDouble\(_Symbol, SYMBOL_BID\)\)/);
  assert.match(source, /InpGridCircuitBreakerPct > 0\.0/);
  assert.match(source, /iLowest\(_Symbol, _Period, MODE_LOW, InpSwingLookbackBars, 1\)/);
  assert.match(source, /GlobalVariableCheck\(partialKey\)/);
  assert.match(source, /openLots \+ lots > InpMaxExposureLots/);
  assert.match(source, /InpNewsFilterEnabled\) return false/);
  assert.match(source, /InpNewsMinutesBefore\s+= 45/);
  assert.match(source, /InpNewsMinutesAfter\s+= 25/);
  assert.match(source, /InpCheckStopsLevel\s+= false/);
});

test('EA Builder directional mode enforces the no-additional-entry setting', () => {
  const spec = cloneSpec(buildDefaultExampleStrategySpec('ea-builder-single-entry', 'EA Builder Single Entry'));
  spec.eaConfig.strategyMode = 'directional';
  spec.eaConfig.gridConfig.enabled = false;
  spec.eaConfig.allowMultipleEntries = false;

  const source = generateMql5FromSpec(spec);
  assert.match(source, /InpAllowMultipleEntries = false/);
  assert.match(source, /if\(!InpAllowMultipleEntries && openCount > 0\) return/);
});

test('Percentage-risk EA generation skips entries when stop distance is unavailable', () => {
  const spec = cloneSpec(buildDefaultExampleStrategySpec('ea-builder-no-stop', 'EA Builder No Stop'));
  spec.eaConfig.riskManagement.sizingMode = 'PERCENT_RISK';
  spec.eaConfig.positionManagement.stopLossMode = 'NONE';

  const source = generateMql5FromSpec(spec);
  assert.match(source, /if\(slDistancePoints <= 0\.0 \|\| tickVal <= 0\.0 \|\| tickSize <= 0\.0\) return 0\.0/);
  assert.match(source, /double lots = CalculatePositionLots\(slPoints\);\n\s+if\(lots <= 0\.0\).*valid stop-loss/);
  assert.doesNotMatch(source, /NormalizeVolume\(lots \* MathPow/);
});


test('Visual Builder parameter values respect catalog types, options and numeric bounds', () => {
  const numberParam = { key: 'period', label: 'Period', type: 'number' as const, defaultValue: 14, min: 2, max: 200 };
  const textParam = { key: 'symbol', label: 'Symbol', type: 'text' as const, defaultValue: 'EURUSD' };
  const boolParam = { key: 'enabled', label: 'Enabled', type: 'boolean' as const, defaultValue: true };
  const selectParam = {
    key: 'timeframe',
    label: 'Timeframe',
    type: 'select' as const,
    defaultValue: 'CURRENT',
    options: [{ label: 'Current', value: 'CURRENT' }, { label: 'H1', value: 'H1' }],
  };

  assert.equal(normalizeComponentParamValue(numberParam, 20), 20);
  assert.equal(normalizeComponentParamValue(numberParam, 1), null);
  assert.equal(normalizeComponentParamValue(numberParam, 201), null);
  assert.equal(normalizeComponentParamValue(numberParam, Number.NaN), null);
  assert.equal(normalizeComponentParamValue(textParam, 'XAUUSD'), 'XAUUSD');
  assert.equal(normalizeComponentParamValue(textParam, 12), null);
  assert.equal(normalizeComponentParamValue(boolParam, false), false);
  assert.equal(normalizeComponentParamValue(boolParam, 'false'), null);
  assert.equal(normalizeComponentParamValue(selectParam, 'H1'), 'H1');
  assert.equal(normalizeComponentParamValue(selectParam, 'M2'), null);
});


test('Visual Builder node summaries prioritize timeframe and render catalog option labels', () => {
  const catalog: ComponentCatalogItem = {
    type: 'EMA',
    category: 'Trend Indicators',
    name: 'EMA',
    shortTag: 'TREND',
    description: 'EMA',
    inputs: [],
    outputs: [],
    params: [
      { key: 'period', label: 'Period', type: 'number' as const, defaultValue: 50 },
      { key: 'appliedPrice', label: 'Applied Price', type: 'select' as const, defaultValue: 'PRICE_CLOSE', options: [{ label: 'Close', value: 'PRICE_CLOSE' }, { label: 'Open', value: 'PRICE_OPEN' }] },
      { key: 'timeframe', label: 'Timeframe', type: 'select' as const, defaultValue: 'CURRENT', options: [{ label: 'Chart Current', value: 'CURRENT' }, { label: 'H1', value: 'H1' }] },
      { key: 'enabled', label: 'Enabled', type: 'boolean' as const, defaultValue: true },
    ],
    defaultOutputBuffers: ['Main'],
  };
  const summary = getNodeParameterSummary(catalog, {
    period: 34,
    appliedPrice: 'PRICE_OPEN',
    timeframe: 'H1',
    enabled: false,
  });
  assert.deepEqual(summary.items, [
    { key: 'timeframe', label: 'Timeframe', value: 'H1' },
    { key: 'period', label: 'Period', value: '34' },
    { key: 'appliedPrice', label: 'Applied Price', value: 'Open' },
  ]);
  assert.equal(summary.remaining, 1);
  assert.deepEqual(getNodeParameterSummary(catalog, { enabled: false }, 0), {
    items: [],
    remaining: 0,
  });
});

test('Quant Lab package validation detects stale hashes and mismatched duplicated export fields', () => {
  const project = createStarterProjectData({
    id: 'ql-export-integrity',
    ownerId: 'u-1',
    name: 'Quant Lab Integrity Strategy',
    projectType: 'strategy',
    mql5Generator: generateMql5FromSpec,
  });
  const validPackage = buildQuantLabExportPackage(project);
  assert.equal(validateQuantLabPackage(validPackage).valid, true);

  const staleHash = cloneSpec(validPackage);
  staleHash.sourceCodeReference.specHash = 'stale-spec-hash';
  const hashCheck = validateQuantLabPackage(staleHash);
  assert.equal(hashCheck.valid, false);
  assert.ok(hashCheck.errors.some((error) => error.includes('hash does not match')));

  const mismatchedIndicator = cloneSpec(validPackage);
  mismatchedIndicator.indicators[0].params.period = 99;
  const indicatorCheck = validateQuantLabPackage(mismatchedIndicator);
  assert.ok(indicatorCheck.errors.some((error) => error.includes('indicators do not match')));

  const mismatchedLogic = cloneSpec(validPackage);
  mismatchedLogic.entryAndExitLogic.buyEntryRules.children = [];
  const logicCheck = validateQuantLabPackage(mismatchedLogic);
  assert.ok(logicCheck.errors.some((error) => error.includes('entry/exit logic does not match')));

  const badLength = cloneSpec(validPackage);
  badLength.sourceCodeReference.mql5ByteLength = -1;
  const lengthCheck = validateQuantLabPackage(badLength);
  assert.ok(lengthCheck.errors.some((error) => error.includes('mql5ByteLength')));

  const missingIdentity = cloneSpec(validPackage);
  missingIdentity.projectVersionId = '';
  assert.ok(validateQuantLabPackage(missingIdentity).errors.some((error) => error.includes('projectVersionId')));

  const missingSource = cloneSpec(validPackage);
  missingSource.sourceFiles = [];
  assert.ok(validateQuantLabPackage(missingSource).errors.some((error) => error.includes('Entry source file')));
});

test('Strategy Lab project files round-trip the spec, graph and source files', async () => {
  const { buildStrategyProjectFile, parseStrategyProjectFile } = await import('./projectFile');
  const project = createStarterProjectData({
    id: 'project-file-roundtrip',
    ownerId: 'user-1',
    name: 'Portable Strategy',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const parsed = parseStrategyProjectFile(buildStrategyProjectFile(project));
  assert.equal(parsed.valid, true);
  if (!parsed.valid) return;
  assert.equal(parsed.project.name, project.name);
  assert.deepEqual(parsed.project.spec, project.spec);
  assert.deepEqual(parsed.project.visualGraph, project.visualGraph);
  assert.deepEqual(parsed.project.files, project.files);
});

test('Strategy Lab project file import rejects unsupported, malformed and unsafe payloads', async () => {
  const { buildStrategyProjectFile, parseStrategyProjectFile } = await import('./projectFile');
  const project = createStarterProjectData({
    id: 'project-file-invalid',
    ownerId: 'user-1',
    name: 'Portable Strategy',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const valid = JSON.parse(buildStrategyProjectFile(project)) as Record<string, any>;

  assert.equal(parseStrategyProjectFile('{bad json').valid, false);
  assert.equal(parseStrategyProjectFile(JSON.stringify({ format: 'other', formatVersion: 1 })).valid, false);
  assert.equal(parseStrategyProjectFile(JSON.stringify({ ...valid, formatVersion: 99 })).valid, false);

  const brokenEdge = structuredClone(valid);
  brokenEdge.project.visualGraph.edges.push({
    id: 'orphan-edge', source: 'missing-node', target: brokenEdge.project.visualGraph.nodes[0].id,
  });
  const brokenGraph = parseStrategyProjectFile(JSON.stringify(brokenEdge));
  assert.equal(brokenGraph.valid, false);

  const unsafeFile = structuredClone(valid);
  unsafeFile.project.files[0].path = '../outside.mq5';
  const unsafeResult = parseStrategyProjectFile(JSON.stringify(unsafeFile));
  assert.equal(unsafeResult.valid, false);

  const mismatchedType = structuredClone(valid);
  mismatchedType.project.projectType = 'indicator';
  assert.equal(parseStrategyProjectFile(JSON.stringify(mismatchedType)).valid, false);
});

test('Strategy Lab recovery drafts survive storage round trips and can be cleared', async () => {
  const {
    clearStrategyProjectRecoveryDraft,
    readStrategyProjectRecoveryDraft,
    saveStrategyProjectRecoveryDraft,
  } = await import('./projectRecovery');
  const project = createStarterProjectData({
    id: 'recovery-roundtrip',
    ownerId: 'user-1',
    name: 'Recovery Test',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  assert.equal(saveStrategyProjectRecoveryDraft(project, storage, '2026-12-13T10:00:00.000Z'), true);
  const recovered = readStrategyProjectRecoveryDraft(project.id, storage);
  assert.equal(recovered?.savedAt, '2026-12-13T10:00:00.000Z');
  assert.deepEqual(recovered?.project, project);
  clearStrategyProjectRecoveryDraft(project.id, storage);
  assert.equal(readStrategyProjectRecoveryDraft(project.id, storage), null);
});

test('Strategy Lab recovery drafts reject corrupt and mismatched records', async () => {
  const { readStrategyProjectRecoveryDraft, STRATEGY_RECOVERY_STORAGE_PREFIX } = await import('./projectRecovery');
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  const key = (id: string) => `${STRATEGY_RECOVERY_STORAGE_PREFIX}${encodeURIComponent(id)}`;
  values.set(key('corrupt'), '{bad json');
  assert.equal(readStrategyProjectRecoveryDraft('corrupt', storage), null);
  values.set(key('wrong-id'), JSON.stringify({
    formatVersion: 1,
    savedAt: '2026-12-13T10:00:00.000Z',
    project: { id: 'different-project' },
  }));
  assert.equal(readStrategyProjectRecoveryDraft('wrong-id', storage), null);
});


test('Strategy Lab end-to-end offline workflow preserves graph, generated source, import/export and Quant Lab package', async () => {
  const { buildStrategyProjectFile, parseStrategyProjectFile } = await import('./projectFile');
  const { syncGeneratedMql5Source, isMql5SourceInSync } = await import('./sourceSync');

  const project = createStarterProjectData({
    id: 'workflow-e2e-project',
    ownerId: 'workflow-test-user',
    name: 'Workflow Integration Strategy',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });

  // Edit a real indicator node, then synchronize the graph back into the strategy specification.
  const graph = structuredClone(project.visualGraph);
  const indicatorNode = graph.nodes.find((node) => node.id === project.spec.indicators[0]?.id);
  assert.ok(indicatorNode, 'starter graph should contain the starter indicator node');
  indicatorNode.data.params.period = 34;
  const editedSpec = visualGraphToSpec(project.spec, graph);
  assert.equal(editedSpec.indicators[0].params.period, 34);
  assert.equal(validateSpecAgainstSchema(editedSpec).valid, true);

  // Generate MQL5 from the edited spec and synchronize the source file.
  const generatedSource = generateMql5FromSpec(editedSpec);
  assert.match(generatedSource, /OnInit\s*\(/);
  assert.match(generatedSource, /OnTick\s*\(/);
  const synced = syncGeneratedMql5Source(editedSpec, project.files, generatedSource);
  assert.equal(synced.manualOverrideProtected, false);
  assert.equal(synced.sourceUpdated, true);
  assert.equal(isMql5SourceInSync(synced.spec, synced.files), true);

  const editedProject = {
    ...project,
    spec: synced.spec,
    visualGraph: graph,
    files: synced.files,
    updatedAt: new Date().toISOString(),
  };
  const validation = validateProject(editedProject);
  assert.equal(validation.specification.valid, true, JSON.stringify(validation.specification.issues));
  assert.equal(validation.logical.valid, true, JSON.stringify(validation.logical.issues));
  assert.equal(validation.staticCode.valid, true, JSON.stringify(validation.staticCode.issues));
  assert.equal(validation.compiler.connected, false, 'MetaEditor compilation must remain explicitly unclaimed in this environment');

  // Save a snapshot, make another change, and restore the snapshot data.
  const snapshot = structuredClone({
    spec: editedProject.spec,
    visualGraph: editedProject.visualGraph,
    files: editedProject.files,
  });
  const changedAgain = {
    ...editedProject,
    spec: { ...editedProject.spec, name: 'Temporary Follow-up Edit' },
  };
  const restored = { ...changedAgain, ...snapshot };
  assert.equal(restored.spec.name, 'Workflow Integration Strategy');
  assert.equal(restored.spec.indicators[0].params.period, 34);

  // Export/import round-trip must preserve the actual graph and generated source.
  const portable = buildStrategyProjectFile(restored);
  const imported = parseStrategyProjectFile(portable);
  assert.equal(imported.valid, true);
  if (!imported.valid) return;
  // JSON export intentionally omits undefined optional fields; compare the portable form.
  assert.deepEqual(imported.project.spec, JSON.parse(JSON.stringify(restored.spec)));
  assert.deepEqual(imported.project.visualGraph, JSON.parse(JSON.stringify(restored.visualGraph)));
  assert.deepEqual(imported.project.files, JSON.parse(JSON.stringify(restored.files)));

  // Quant Lab package is built from the same restored project and must validate.
  const packageResult = buildQuantLabExportPackage(restored);
  assert.equal(validateQuantLabPackage(packageResult).valid, true);
  assert.equal(packageResult.sourceCodeReference.specHash, computeSpecHash(restored.spec));
});
