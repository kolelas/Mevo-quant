import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDefaultIndicatorSpec, createStarterProjectData } from './defaults';
import { generateMql5FromSpec } from './mql5Generator';
import { validateProject } from './validationEngine';
import { validateSpecAgainstSchema } from './schema';
import {
  getMql5SourceStatus,
  getPrimaryMql5File,
  isMql5SourceInSync,
  markMql5SourceManualEdit,
  summarizeMql5SourceChange,
  syncGeneratedMql5Source,
} from './sourceSync';

function makeProject() {
  return createStarterProjectData({
    id: 'source-sync-test',
    ownerId: 'test-user',
    name: 'Source Sync Test',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
}

test('manual MQL5 edits are retained when the specification changes', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  const manualContent = `${source.content}\n// preserved manual note\n`;
  const manual = markMql5SourceManualEdit(project.spec, project.files, source.path, manualContent);
  const changedSpec = { ...manual.spec, name: 'Changed Strategy Name' };
  const generated = generateMql5FromSpec(changedSpec);
  const result = syncGeneratedMql5Source(changedSpec, manual.files, generated);

  assert.equal(result.manualOverrideProtected, true);
  assert.equal(result.sourceUpdated, false);
  assert.equal(getPrimaryMql5File(result.files)?.content, manualContent);
  assert.equal(getPrimaryMql5File(result.files)?.manualOverride, true);
  assert.equal(result.spec.sourceAssociations.syncState, 'DRIFT_DETECTED');
  assert.equal(isMql5SourceInSync(result.spec, result.files), false);
});

test('regeneration explicitly replaces manual source and restores sync metadata', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  const manual = markMql5SourceManualEdit(project.spec, project.files, source.path, `${source.content}\n// custom edit\n`);
  const generated = generateMql5FromSpec(manual.spec);
  const result = syncGeneratedMql5Source(manual.spec, manual.files, generated, '2026-12-13T12:00:00.000Z', true);

  assert.equal(result.sourceUpdated, true);
  assert.equal(result.manualOverrideProtected, false);
  assert.equal(getPrimaryMql5File(result.files)?.content, generated);
  assert.equal(getPrimaryMql5File(result.files)?.manualOverride, false);
  assert.equal(result.spec.sourceAssociations.syncState, 'IN_SYNC');
  assert.equal(isMql5SourceInSync(result.spec, result.files), true);
});

test('source diff summary reports added, removed and changed lines', () => {
  assert.deepEqual(summarizeMql5SourceChange('one\ntwo', 'one\ntwo'), {
    hasChanges: false, changedLines: 0, addedLines: 0, removedLines: 0,
  });
  assert.deepEqual(summarizeMql5SourceChange('one\ntwo', 'one\nthree\nfour'), {
    hasChanges: true, changedLines: 1, addedLines: 1, removedLines: 0,
  });
});

test('validation flags manual edits even when the old spec hash comment remains', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  const manual = markMql5SourceManualEdit(project.spec, project.files, source.path, `${source.content}\n// manual edit\n`);
  const report = validateProject({ ...project, spec: manual.spec, files: manual.files });
  assert.equal(report.staticCode.specSourceInSync, false);
  assert.ok(report.staticCode.issues.some((issue) => issue.code === 'SPEC_SOURCE_DRIFT'));
});

test('source status distinguishes missing, manual, stale and synchronised files', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  assert.equal(getMql5SourceStatus(project.spec, []), 'NOT_GENERATED');
  assert.equal(getMql5SourceStatus(project.spec, project.files), 'SYNCED');

  const manual = markMql5SourceManualEdit(project.spec, project.files, source.path, `${source.content}\n// manual\n`);
  assert.equal(getMql5SourceStatus(manual.spec, manual.files), 'MANUAL_EDITS');

  const changedSpec = { ...project.spec, direction: project.spec.direction === 'BOTH' ? 'LONG_ONLY' as const : 'BOTH' as const };
  assert.equal(getMql5SourceStatus(changedSpec, project.files), 'OUT_OF_SYNC');
});

test('line diff counts additions and removals when edits shift subsequent lines', () => {
  assert.deepEqual(summarizeMql5SourceChange('alpha\nbeta\ngamma', 'alpha\ngamma'), {
    hasChanges: true, changedLines: 0, addedLines: 0, removedLines: 1,
  });
  assert.deepEqual(summarizeMql5SourceChange('alpha\ngamma', 'alpha\nbeta\ngamma'), {
    hasChanges: true, changedLines: 0, addedLines: 1, removedLines: 0,
  });
});


test('static validator ignores braces and parentheses inside MQL5 comments and literals', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  const content = [
    'int OnInit() {',
    '  string message = "text with } ) { (";',
    '  // ignored closing tokens } ) (',
    '  /* ignored opening tokens { ( */',
    '  return(INIT_SUCCEEDED);',
    '}',
    'void OnTick() { Print("ready"); }',
  ].join('\n');
  const files = project.files.map((file) =>
    file.path === source.path ? { ...file, content } : file
  );
  const report = validateProject({ ...project, files });
  const codes = report.staticCode.issues.map((issue) => issue.code);
  assert.equal(codes.includes('MQL5_UNCLOSED_BLOCK'), false);
  assert.equal(codes.includes('MQL5_UNBALANCED_PARENS'), false);
  assert.equal(codes.includes('MQL5_UNBALANCED_BRACES'), false);
});

test('static validator reports unterminated block comments and string literals', () => {
  const project = makeProject();
  const source = getPrimaryMql5File(project.files);
  assert.ok(source);
  const withComment = project.files.map((file) =>
    file.path === source.path
      ? { ...file, content: 'int OnInit() { /* unfinished comment' }
      : file
  );
  const commentReport = validateProject({ ...project, files: withComment });
  assert.ok(commentReport.staticCode.issues.some((issue) => issue.code === 'MQL5_UNTERMINATED_COMMENT'));

  const withString = project.files.map((file) =>
    file.path === source.path
      ? { ...file, content: 'int OnInit() { string value = "unfinished; }' }
      : file
  );
  const stringReport = validateProject({ ...project, files: withString });
  assert.ok(stringReport.staticCode.issues.some((issue) => issue.code === 'MQL5_UNTERMINATED_LITERAL'));
});

test('static validator does not treat a JSON project file as the MQL5 entry source', () => {
  const project = makeProject();
  const jsonOnly = {
    ...project,
    files: [{ path: 'project.json', language: 'json' as const, content: '{}', updatedAt: new Date().toISOString() }],
  };
  const report = validateProject(jsonOnly);
  assert.ok(report.staticCode.issues.some((issue) => issue.code === 'MISSING_MQL5_FILE'));
});

test('indicator generator safely escapes labels, strings and comments and de-duplicates input names', () => {
  const spec = buildDefaultIndicatorSpec('indicator-escaping', 'Oscillator "quoted"\n// injected line');
  spec.inputParameters = [
    { id: 'a', name: 'Fast Period', label: 'Fast\nperiod', type: 'string', value: 'say "hello"\\next' },
    { id: 'b', name: 'Fast-Period', label: 'Duplicate name', type: 'int', value: 14 },
  ];
  spec.indicatorBuilder.buffers[0].name = 'Main "line"';
  spec.indicatorBuilder.alerts.message = 'Alert "quoted"\nsecond line';
  const source = generateMql5FromSpec(spec);

  assert.ok(source.includes('input string Fast_Period = "say \\"hello\\"\\\\next"; // Fast period'));
  assert.ok(source.includes('input int Fast_Period_2 = 14;'));
  assert.ok(source.includes('indicator_label1  "Main \\"line\\""'));
  assert.ok(source.includes('IndicatorSetString(INDICATOR_SHORTNAME, "Oscillator \\"quoted\\"\\n// injected line");'));
  assert.equal(source.includes('\n// injected line (Custom Indicator)'), false);
  assert.ok(source.includes('Alert("Oscillator \\"quoted\\"\\n// injected line: Alert \\"quoted\\"\\nsecond line");'));
});

test('indicator specification rejects unsupported base sources and mismatched buffer indexes', () => {
  const unsupported = buildDefaultIndicatorSpec('unsupported-base');
  unsupported.indicatorBuilder.baseSourceKind = 'VWAP';
  const unsupportedResult = validateProject({
    ...createStarterProjectData({
      id: 'unsupported-base',
      ownerId: 'test-user',
      name: 'Unsupported Base',
      projectType: 'indicator',
      mql5Generator: generateMql5FromSpec,
    }),
    spec: unsupported,
  });
  assert.ok(unsupportedResult.specification.issues.some((issue) =>
    issue.message.includes('not yet supported by the generated native indicator-handle path')
  ));

  const mismatched = buildDefaultIndicatorSpec('mismatched-buffer-index');
  mismatched.indicatorBuilder.buffers[0].index = 3;
  const project = createStarterProjectData({
    id: 'mismatched-buffer-index',
    ownerId: 'test-user',
    name: 'Mismatched Buffer Index',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const mismatchResult = validateProject({ ...project, spec: mismatched });
  assert.ok(mismatchResult.specification.issues.some((issue) =>
    issue.message.includes('must use index 0')
  ));
});

test('indicator input values must align with declared optimization range steps', () => {
  const spec = buildDefaultIndicatorSpec('input-range-step');
  spec.inputParameters = [{
    id: 'period',
    name: 'InpPeriod',
    label: 'Period',
    type: 'int',
    value: 15,
    range: { min: 10, max: 30, step: 4, optimizable: true },
  }];
  const project = createStarterProjectData({
    id: 'input-range-step',
    ownerId: 'test-user',
    name: 'Input Range Step',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const result = validateProject({ ...project, spec });
  assert.ok(result.specification.issues.some((issue) =>
    issue.message.includes('must align with range step 4')
  ));
});


test('generated custom indicators use explicit series indexing and closed-bar alert semantics', () => {
  const spec = buildDefaultIndicatorSpec('series-indexing', 'Series Indexing');
  spec.indicatorBuilder.alerts.enabled = true;
  const source = generateMql5FromSpec(spec);
  assert.match(source, /ArraySetAsSeries\(time, true\);/);
  assert.match(source, /ArraySetAsSeries\(close, true\);/);
  assert.match(source, /ArraySetAsSeries\(baseSeries, true\);/);
  assert.match(source, /ArraySetAsSeries\(ExtBuffer0, true\);/);
  assert.match(source, /CopyBuffer\(ExtBaseHandle, 0, 0, rates_total, baseSeries\) < rates_total/);
  assert.match(source, /for\(int i = start; i >= 0; i--\)/);
  assert.match(source, /time\[1\] != ExtLastAlertBar/);
  assert.match(source, /double curr = ExtBuffer0\[1\];/);
  assert.match(source, /double prev = ExtBuffer0\[2\];/);
  assert.match(source, /ExtLastAlertBar = time\[1\];/);
});

test('custom indicator generation is deterministic for an unchanged specification', () => {
  const spec = buildDefaultIndicatorSpec('deterministic-indicator', 'Deterministic Indicator');
  assert.equal(generateMql5FromSpec(spec), generateMql5FromSpec(structuredClone(spec)));
});


test('indicator operands must name an existing output buffer', () => {
  const project = makeProject();
  const spec = structuredClone(project.spec);
  const indicator = spec.indicators[0];
  assert.ok(indicator);
  spec.buyEntryRules.children = [{
    id: 'missing-buffer-rule',
    nodeType: 'comparison',
    operator: 'GT',
    label: 'Missing buffer',
    left: { kind: 'indicator', indicatorId: indicator.id },
    right: { kind: 'constant', constantValue: 0 },
  }];
  const missing = validateProject({ ...project, spec });
  assert.ok(missing.specification.issues.some((issue) => issue.message.includes('must specify an output buffer')));

  const invalidSpec = structuredClone(spec);
  const left = invalidSpec.buyEntryRules.children[0];
  assert.equal(left.nodeType, 'comparison');
  if (left.nodeType === 'comparison') left.left.buffer = 'NotARealBuffer';
  const invalid = validateProject({ ...project, spec: invalidSpec });
  assert.ok(invalid.specification.issues.some((issue) => issue.message.includes('does not exist on indicator')));
});

test('indicator IDs that collapse to the same generated MQL5 identifier are rejected', () => {
  const project = makeProject();
  const spec = structuredClone(project.spec);
  const first = spec.indicators[0];
  assert.ok(first);
  spec.indicators = [
    { ...first, id: 'fast-id' },
    { ...first, id: 'fast_id', label: 'Second indicator' },
  ];
  const result = validateProject({ ...project, spec });
  assert.ok(result.specification.issues.some((issue) => issue.message.includes('collides with "fast-id" after MQL5 identifier sanitization')));
});

test('indicator output buffer names reject whitespace-only and case-insensitive duplicates', () => {
  const project = makeProject();
  const spec = structuredClone(project.spec);
  const indicator = spec.indicators[0];
  assert.ok(indicator);
  indicator.outputBuffers = ['Main', ' main ', '   '];
  const result = validateProject({ ...project, spec });
  assert.ok(result.specification.issues.some((issue) => issue.message.includes('Duplicate output buffer')));
  assert.ok(result.specification.issues.some((issue) => issue.message.includes('cannot be blank')));
});


test('indicator applied-price values are allowlisted and safely defaulted in generated source', () => {
  const spec = buildDefaultIndicatorSpec('applied-price-guard', 'Applied Price Guard');
  spec.indicators[0].params.appliedPrice = 'PRICE_CLOSE); EventSetTimer(1); //';
  const project = createStarterProjectData({
    id: 'applied-price-guard',
    ownerId: 'test-user',
    name: 'Applied Price Guard',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const validation = validateProject({ ...project, spec });
  assert.ok(validation.specification.issues.some((issue) => issue.message.includes('appliedPrice must be one of')));
  const source = generateMql5FromSpec(spec);
  assert.ok(source.includes('iRSI(_Symbol, _Period, 14, PRICE_CLOSE)'));
  assert.equal(source.includes('EventSetTimer(1)'), false);
});

test('indicator applied-price accepts documented MQL5 applied-price constants', () => {
  const spec = buildDefaultIndicatorSpec('applied-price-valid', 'Applied Price Valid');
  spec.indicators[0].params.appliedPrice = 'PRICE_TYPICAL';
  const project = createStarterProjectData({
    id: 'applied-price-valid',
    ownerId: 'test-user',
    name: 'Applied Price Valid',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const validation = validateProject({ ...project, spec });
  assert.equal(validation.specification.valid, true);
  assert.ok(generateMql5FromSpec(spec).includes('PRICE_TYPICAL'));
});


test('custom indicator CROSS_ZERO alerts detect crossings in either direction', () => {
  const spec = buildDefaultIndicatorSpec('cross-zero-alert', 'Cross Zero Alert');
  spec.indicatorBuilder.alerts.enabled = true;
  spec.indicatorBuilder.alerts.triggerCondition = 'CROSS_ZERO';
  spec.indicatorBuilder.alerts.thresholdValue = 37;
  const source = generateMql5FromSpec(spec);
  assert.ok(source.includes('if(((curr > 0.0 && prev <= 0.0) || (curr < 0.0 && prev >= 0.0)))'));
  assert.equal(source.includes('curr > 37'), false);
  assert.equal(source.includes('curr < 37'), false);
});

test('custom indicator threshold alerts retain directional crossing semantics', () => {
  const above = buildDefaultIndicatorSpec('threshold-above-alert', 'Threshold Above Alert');
  above.indicatorBuilder.alerts.enabled = true;
  above.indicatorBuilder.alerts.triggerCondition = 'THRESHOLD_ABOVE';
  above.indicatorBuilder.alerts.thresholdValue = 25.5;
  const aboveSource = generateMql5FromSpec(above);
  assert.ok(aboveSource.includes('if(curr > 25.5 && prev <= 25.5)'));

  const below = buildDefaultIndicatorSpec('threshold-below-alert', 'Threshold Below Alert');
  below.indicatorBuilder.alerts.enabled = true;
  below.indicatorBuilder.alerts.triggerCondition = 'THRESHOLD_BELOW';
  below.indicatorBuilder.alerts.thresholdValue = -12;
  const belowSource = generateMql5FromSpec(below);
  assert.ok(belowSource.includes('if(curr < -12 && prev >= -12)'));
});


test('custom indicator generates independent formulas for each output buffer', () => {
  const spec = buildDefaultIndicatorSpec('buffer-formulas', 'Buffer Formulas');
  spec.indicatorBuilder.buffers[1].formulaExpression = 'FastValue - SlowValue';
  const source = generateMql5FromSpec(spec);
  assert.ok(source.includes('double computed = (FastValue - SlowValue) * 100.0 + (RsiValue - 50.0);'));
  assert.ok(source.includes('double computedBuffer1 = FastValue - SlowValue;'));
  assert.ok(source.includes('ExtBuffer1[i] = computedBuffer1;'));
  assert.equal(source.includes('(ExtBuffer0[i] + ExtBuffer0[i - 1]) * 0.5'), false);
});

test('custom indicator BUFFER_CROSS alerts compare the two configured output buffers', () => {
  const spec = buildDefaultIndicatorSpec('buffer-cross-alert', 'Buffer Cross Alert');
  spec.indicatorBuilder.alerts.enabled = true;
  spec.indicatorBuilder.alerts.triggerCondition = 'BUFFER_CROSS';
  const source = generateMql5FromSpec(spec);
  assert.ok(source.includes('double currCompare = ExtBuffer1[1];'));
  assert.ok(source.includes('double prevCompare = ExtBuffer1[2];'));
  assert.ok(source.includes('if(((curr > currCompare && prev <= prevCompare) || (curr < currCompare && prev >= prevCompare)))'));
});

test('custom indicator rejects buffer-cross alerts without a comparison buffer', () => {
  const spec = buildDefaultIndicatorSpec('buffer-cross-invalid', 'Buffer Cross Invalid');
  spec.indicatorBuilder.buffers = [spec.indicatorBuilder.buffers[0]];
  spec.indicatorBuilder.alerts.enabled = true;
  spec.indicatorBuilder.alerts.triggerCondition = 'BUFFER_CROSS';
  const result = validateSpecAgainstSchema(spec);
  assert.ok(result.errors.some((error) => error.path === '$.indicatorBuilder.alerts.triggerCondition'));
});

test('custom indicator validates formulas configured on secondary output buffers', () => {
  const spec = buildDefaultIndicatorSpec('buffer-formula-invalid', 'Buffer Formula Invalid');
  spec.indicatorBuilder.buffers[1].formulaExpression = 'FastValue; EventSetTimer(1)';
  const result = validateSpecAgainstSchema(spec);
  assert.ok(result.errors.some((error) => error.path === '$.indicatorBuilder.buffers[1].formulaExpression'));
});

test('generated MQL5 input identifiers reject case collisions and reserved names', () => {
  const spec = structuredClone(makeProject().spec); //'input-id-collisions', 'Input Identifier Collisions'));
  spec.inputParameters = [
    { id: 'param-a', name: 'SignalPeriod', label: 'Signal Period', type: 'int', value: 14 },
    { id: 'param-b', name: 'signalperiod', label: 'Other Signal Period', type: 'int', value: 21 },
  ];
  let validation = validateSpecAgainstSchema(spec);
  assert.ok(validation.errors.some((error) => error.message.includes('collides with "SignalPeriod"')));

  spec.inputParameters = [
    { id: 'param-alert', name: 'InpEnableAlerts', label: 'Alerts Override', type: 'bool', value: false },
  ];
  validation = validateSpecAgainstSchema(spec);
  assert.ok(validation.errors.some((error) => error.message.includes('reserved by the generated indicator alert control')));
});

test('generated numeric input parameters reject non-finite values', () => {
  const spec = structuredClone(makeProject().spec); //'non-finite-input', 'Non-finite Input'));
  spec.inputParameters = [
    { id: 'param-double', name: 'Multiplier', label: 'Multiplier', type: 'double', value: Number.NaN },
  ];
  const validation = validateSpecAgainstSchema(spec);
  assert.ok(validation.errors.some((error) => error.path === '$.inputParameters[0].value' && error.message.includes('finite numeric value')));
});

test('custom indicator MTF generation copies and timestamp-aligns completed higher-timeframe values', () => {
  const spec = buildDefaultIndicatorSpec('mtf-alignment', 'MTF Alignment');
  spec.indicatorBuilder.mtfEnabled = true;
  spec.indicatorBuilder.mtfTimeframe = 'H4';
  spec.indicatorBuilder.formulaExpression = 'MtfValue';
  const source = generateMql5FromSpec(spec);
  assert.match(source, /CopyBuffer\(ExtMtfHandle, 0, 0, mtfBars, mtfSeries\) < mtfBars/);
  assert.match(source, /iBarShift\(_Symbol, PERIOD_H4, time\[i\], false\)/);
  assert.match(source, /int closedMtfShift = mtfShift \+ 1/);
  assert.match(source, /double MtfValue = mtfSeries\[closedMtfShift\]/);
  assert.match(source, /double computed = MtfValue;/);
  assert.match(source, /ExtBuffer0\[i\] = EMPTY_VALUE;/);
});

test('custom indicator without MTF uses the base series for MtfValue', () => {
  const spec = buildDefaultIndicatorSpec('mtf-disabled', 'MTF Disabled');
  spec.indicatorBuilder.mtfEnabled = false;
  spec.indicatorBuilder.formulaExpression = 'MtfValue';
  const source = generateMql5FromSpec(spec);
  assert.match(source, /double MtfValue = baseSeries\[i\]/);
  assert.equal(source.includes('ExtMtfHandle'), false);
});

test('custom indicator rejects MTF timeframe that is not higher than primary timeframe', () => {
  const spec = buildDefaultIndicatorSpec('mtf-timeframe-validation', 'MTF Timeframe Validation');
  spec.primaryTimeframe = 'H1';
  spec.indicatorBuilder.mtfEnabled = true;
  spec.indicatorBuilder.mtfTimeframe = 'M15';
  const project = createStarterProjectData({
    id: 'mtf-timeframe-validation',
    ownerId: 'test-user',
    name: 'MTF Timeframe Validation',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const result = validateProject({ ...project, spec });
  assert.ok(result.specification.issues.some((issue) => issue.message.includes('must be higher than primary timeframe')));
});

test('static validation detects declared MTF handles that are not copied or time-aligned', () => {
  const project = createStarterProjectData({
    id: 'mtf-static-validation',
    ownerId: 'test-user',
    name: 'MTF Static Validation',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const validSource = generateMql5FromSpec({
    ...project.spec,
    indicatorBuilder: { ...project.spec.indicatorBuilder, mtfEnabled: true, mtfTimeframe: 'H4' },
  });
  const valid = validateProject({ ...project, files: project.files.map((file) =>
    file.language === 'mql5' ? { ...file, content: validSource } : file
  ) });
  assert.equal(valid.staticCode.issues.some((issue) => issue.code.startsWith('MQL5_MTF_')), false);

  const invalidSource = validSource.replace(/CopyBuffer\(ExtMtfHandle, 0, 0, mtfBars, mtfSeries\)/, 'CopyBuffer(ExtBaseHandle, 0, 0, mtfBars, mtfSeries)')
    .replace(/iBarShift\(_Symbol, PERIOD_H4, time\[i\], false\)/, 'Bars(_Symbol, PERIOD_H4)')
    .replace('mtfShift + 1', 'mtfShift');
  const invalid = validateProject({ ...project, files: project.files.map((file) =>
    file.language === 'mql5' ? { ...file, content: invalidSource } : file
  ) });
  assert.ok(invalid.staticCode.issues.some((issue) => issue.code === 'MQL5_MTF_BUFFER_NOT_COPIED'));
  assert.ok(invalid.staticCode.issues.some((issue) => issue.code === 'MQL5_MTF_TIME_ALIGNMENT_MISSING'));
  assert.ok(invalid.staticCode.issues.some((issue) => issue.code === 'MQL5_MTF_CLOSED_BAR_OFFSET_MISSING'));
});

test('native indicator named output buffers map to MetaTrader native buffer slots', () => {
  const cases: Array<{ id: string; kind: 'ADX' | 'MACD' | 'Ichimoku' | 'BollingerBands'; params: Record<string, number | string | boolean>; buffers: string[]; selected: string; expected: RegExp }> = [
    { id: 'ind-adx-map', kind: 'ADX' as const, params: { period: 14 }, buffers: ['Main', 'PlusDI', 'MinusDI'], selected: 'PlusDI', expected: /ind_adx_map_Buf1\[1\]/ },
    { id: 'ind-macd-map', kind: 'MACD' as const, params: { fastEma: 12, slowEma: 26, signalPeriod: 9 }, buffers: ['Main', 'Signal'], selected: 'Signal', expected: /ind_macd_map_Buf1\[1\]/ },
    { id: 'ind-ichi-map', kind: 'Ichimoku' as const, params: { tenkan: 9, kijun: 26, senkou: 52 }, buffers: ['Tenkan', 'Kijun', 'SenkouA', 'SenkouB', 'Chikou'], selected: 'Chikou', expected: /ind_ichi_map_Buf4\[1\]/ },
    { id: 'ind-bands-map', kind: 'BollingerBands' as const, params: { period: 20, deviation: 2 }, buffers: ['Main', 'UpperBand', 'LowerBand'], selected: 'LowerBand', expected: /ind_bands_map_Buf2\[1\]/ },
  ];
  for (const item of cases) {
    const spec = structuredClone(makeProject().spec);
    spec.indicators = [{
      id: item.id,
      kind: item.kind,
      label: item.kind,
      timeframe: 'CURRENT',
      params: item.params,
      outputBuffers: item.buffers,
    }];
    spec.buyEntryRules = {
      id: 'buffer-map-root',
      nodeType: 'group',
      operator: 'AND',
      children: [{
        id: 'buffer-map-condition',
        nodeType: 'comparison',
        operator: 'GT',
        label: 'Named buffer check',
        left: { kind: 'indicator', indicatorId: item.id, buffer: item.selected, shift: 1 },
        right: { kind: 'constant', constantValue: 0 },
      }],
    };
    assert.match(generateMql5FromSpec(spec), item.expected, item.kind);
  }
});

test('custom indicator initializes plot empty values and releases base handle when MTF initialization fails', () => {
  const spec = buildDefaultIndicatorSpec('indicator-lifecycle', 'Indicator Lifecycle');
  spec.indicatorBuilder.mtfEnabled = true;
  const source = generateMql5FromSpec(spec);
  assert.match(source, /PlotIndexSetDouble\(0, PLOT_EMPTY_VALUE, EMPTY_VALUE\)/);
  assert.match(source, /IndicatorRelease\(ExtBaseHandle\);[\s\S]*ExtBaseHandle = INVALID_HANDLE;[\s\S]*return\(INIT_FAILED\)/);
});

test('static validation detects indicator plot count and buffer binding mismatches', () => {
  const project = createStarterProjectData({
    id: 'indicator-buffer-validation',
    ownerId: 'test-user',
    name: 'Indicator Buffer Validation',
    projectType: 'indicator',
    mql5Generator: generateMql5FromSpec,
  });
  const validSource = generateMql5FromSpec(project.spec);
  const invalidSource = validSource
    .replace('#property indicator_plots   2', '#property indicator_plots   1')
    .replace('SetIndexBuffer(1, ExtBuffer1, INDICATOR_DATA);', 'SetIndexBuffer(2, ExtBuffer1, INDICATOR_DATA);');
  const report = validateProject({ ...project, files: project.files.map((file) =>
    file.language === 'mql5' ? { ...file, content: invalidSource } : file
  ) });
  assert.ok(report.staticCode.issues.some((issue) => issue.code === 'MQL5_BUFFER_PLOT_COUNT_MISMATCH'));
  assert.ok(report.staticCode.issues.some((issue) => issue.code === 'MQL5_BUFFER_BINDING_INVALID'));
  assert.ok(report.staticCode.issues.some((issue) => issue.code === 'MQL5_BUFFER_BINDING_INCOMPLETE'));
});
