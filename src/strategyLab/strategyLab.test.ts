import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultExampleStrategySpec,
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
  validateSpecAgainstSchema,
} from './schema';
import { searchComponentCatalog } from './componentCatalog';
import { validateProject } from './validationEngine';

test('Strategy Specification validates against JSON Schema and supports v0.9 -> v1.0 migration', () => {
  const validSpec = buildDefaultExampleStrategySpec();
  const check = validateSpecAgainstSchema(validSpec);
  assert.equal(check.valid, true);
  assert.equal(check.errors.length, 0);

  const legacyV0 = {
    ...validSpec,
    schemaVersion: '0.9.0',
    confirmationRules: undefined,
    executionConstraints: undefined,
  };
  const migrated = migrateStrategySpecification(legacyV0);
  assert.equal(migrated.schemaVersion, '1.0.0');
  assert.ok(migrated.confirmationRules);
  assert.ok(migrated.executionConstraints);
});

test('Component library covers all 7 categories and supports keyword search', () => {
  const emaMatches = searchComponentCatalog('EMA', 'Trend Indicators');
  assert.ok(emaMatches.some((c) => c.type === 'EMA'));

  const categories = new Set(searchComponentCatalog('').map((c) => c.category));
  assert.equal(categories.size, 7);
});

test('Visual builder enforces typed port compatibility and blocks cycles', () => {
  const project = createStarterProjectData({
    id: 'test-conn',
    ownerId: 'u-1',
    name: 'Test Conn',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });

  // Invalid: connecting series output directly into boolean BUY_SIGNAL input
  const badPort = isValidNodeConnection(project.visualGraph.nodes, project.visualGraph.edges, {
    source: 'ind-ema-fast',
    sourceHandle: 'out-series',
    target: 'action-buy',
    targetHandle: 'in-trigger',
  });
  assert.equal(badPort.valid, false);
  assert.match(badPort.reason ?? '', /Incompatible ports/i);

  // Invalid: creating cycle from downstream BUY gate back upstream
  const cycleAttempt = isValidNodeConnection(project.visualGraph.nodes, project.visualGraph.edges, {
    source: 'buy-root-and',
    sourceHandle: 'out-bool',
    target: 'cond-ema-gt',
    targetHandle: 'in-a',
  });
  assert.equal(cycleAttempt.valid, false);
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

  const rebuiltGraph = specToVisualGraph(roundTrippedSpec);
  assert.ok(rebuiltGraph.nodes.some((n) => n.data.componentType === 'BUY_SIGNAL'));
  assert.ok(rebuiltGraph.nodes.some((n) => n.data.componentType === 'STOP_LOSS_RULE'));

  // Auto-layout and duplication work deterministically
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

  // Parameter change without regenerating code must trigger spec-source drift warning
  const modifiedProject = {
    ...project,
    spec: {
      ...project.spec,
      eaConfig: {
        ...project.spec.eaConfig,
        positionManagement: {
          ...project.spec.eaConfig.positionManagement,
          stopLossValue: 99,
        },
      },
    },
  };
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
  assert.equal(check.valid, true);
  assert.equal(pkg.targetApplication, 'MEVO Quant Lab');
  assert.equal(pkg.transportState, 'fixture-validated-awaiting-quant-lab-repo');
});
