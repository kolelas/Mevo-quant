import { computeSpecHash } from './schema';
import {
  ConditionExpression,
  IndicatorDefinitionSpec,
  LogicGroupNode,
  OperandRef,
  StrategySpecification,
} from './types';

function sanitizeIdentifier(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, '_');
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `id_${cleaned}`;
}

function mql5StringLiteral(value: unknown): string {
  const escaped = String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t');
  return `"${escaped}"`;
}

function safeMql5Comment(value: unknown): string {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/\*\//g, '* /');
}

function uniqueInputIdentifiers(parameters: StrategySpecification['inputParameters']): string[] {
  const used = new Set<string>(['InpEnableAlerts']);
  return parameters.map((parameter, index) => {
    const base = sanitizeIdentifier(parameter.name || parameter.label || `Input_${index + 1}`);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    return candidate;
  });
}

function toMql5AppliedPrice(value: unknown): string {
  const allowed = new Set([
    'PRICE_CLOSE', 'PRICE_OPEN', 'PRICE_HIGH', 'PRICE_LOW',
    'PRICE_MEDIAN', 'PRICE_TYPICAL', 'PRICE_WEIGHTED',
  ]);
  return typeof value === 'string' && allowed.has(value) ? value : 'PRICE_CLOSE';
}

function toMql5Timeframe(tf: string): string {
  switch (tf) {
    case 'M1':
      return 'PERIOD_M1';
    case 'M5':
      return 'PERIOD_M5';
    case 'M15':
      return 'PERIOD_M15';
    case 'M30':
      return 'PERIOD_M30';
    case 'H1':
      return 'PERIOD_H1';
    case 'H4':
      return 'PERIOD_H4';
    case 'D1':
      return 'PERIOD_D1';
    case 'W1':
      return 'PERIOD_W1';
    default:
      return '_Period';
  }
}

function hexToMql5Color(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return 'clrMediumPurple';
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `C'0x${r},0x${g},0x${b}'`;
}

function buildIndicatorHandleCall(ind: IndicatorDefinitionSpec): string {
  const tf = toMql5Timeframe(ind.timeframe);
  const sym = ind.symbol ? mql5StringLiteral(ind.symbol) : '_Symbol';
  const period = Number(ind.params.period ?? 14);
  const shift = Number(ind.params.shift ?? 0);
  const applied = toMql5AppliedPrice(ind.params.appliedPrice);

  switch (ind.kind) {
    case 'EMA':
      return `iMA(${sym}, ${tf}, ${period}, ${shift}, MODE_EMA, ${applied})`;
    case 'SMA':
      return `iMA(${sym}, ${tf}, ${period}, ${shift}, MODE_SMA, ${applied})`;
    case 'WMA':
      return `iMA(${sym}, ${tf}, ${period}, ${shift}, MODE_LWMA, ${applied})`;
    case 'ADX':
      return `iADX(${sym}, ${tf}, ${period})`;
    case 'Ichimoku':
      return `iIchimoku(${sym}, ${tf}, ${Number(ind.params.tenkan ?? 9)}, ${Number(ind.params.kijun ?? 26)}, ${Number(ind.params.senkou ?? 52)})`;
    case 'RSI':
      return `iRSI(${sym}, ${tf}, ${period}, ${applied})`;
    case 'CCI':
      return `iCCI(${sym}, ${tf}, ${period}, ${applied})`;
    case 'MACD':
      return `iMACD(${sym}, ${tf}, ${Number(ind.params.fastEma ?? 12)}, ${Number(ind.params.slowEma ?? 26)}, ${Number(ind.params.signalPeriod ?? 9)}, ${applied})`;
    case 'Stochastic':
      return `iStochastic(${sym}, ${tf}, ${Number(ind.params.kPeriod ?? 5)}, ${Number(ind.params.dPeriod ?? 3)}, ${Number(ind.params.slowing ?? 3)}, MODE_SMA, STO_LOWHIGH)`;
    case 'ATR':
      return `iATR(${sym}, ${tf}, ${period})`;
    case 'BollingerBands':
      return `iBands(${sym}, ${tf}, ${period}, ${shift}, ${Number(ind.params.deviation ?? 2.0)}, ${applied})`;
    default:
      return `INVALID_HANDLE /* ${ind.kind} computed via series/price helper */`;
  }
}

function usesHandle(ind: IndicatorDefinitionSpec): boolean {
  return !['VWAP', 'TickVolume', 'SupportResistance', 'PivotLevels', 'Fibonacci', 'PriceAction'].includes(ind.kind);
}

function nativeIndicatorBufferIndex(ind: IndicatorDefinitionSpec, bufferName: string, fallbackIndex: number): number {
  const name = bufferName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const maps: Partial<Record<IndicatorDefinitionSpec['kind'], Record<string, number>>> = {
    ADX: { main: 0, adx: 0, plusdi: 1, minusdi: 2 },
    Ichimoku: { tenkan: 0, tenkansen: 0, kijun: 1, kijunsen: 1, senkoua: 2, senkouspana: 2, senkoub: 3, senkouspanb: 3, chikou: 4, chikouspan: 4 },
    MACD: { main: 0, macd: 0, signal: 1 },
    Stochastic: { main: 0, k: 0, signal: 1, d: 1 },
    BollingerBands: { main: 0, middle: 0, baseline: 0, upper: 1, upperband: 1, lower: 2, lowerband: 2 },
  };
  return maps[ind.kind]?.[name] ?? fallbackIndex;
}

function operandExpr(
  op: OperandRef | undefined,
  shiftOverride?: number,
  indicatorIdMap?: Map<string, IndicatorDefinitionSpec>
): string {
  if (!op) return '0.0';
  const shift = shiftOverride ?? op.shift ?? 1;
  if (op.kind === 'constant') {
    return Number(op.constantValue ?? 0).toFixed(4).replace(/\.?0+$/, (m) => (m.startsWith('.') ? '.0' : m));
  }
  if (op.kind === 'price') {
    switch (op.priceField) {
      case 'OPEN':
        return `iOpen(_Symbol, _Period, ${shift})`;
      case 'HIGH':
        return `iHigh(_Symbol, _Period, ${shift})`;
      case 'LOW':
        return `iLow(_Symbol, _Period, ${shift})`;
      default:
        return `iClose(_Symbol, _Period, ${shift})`;
    }
  }
  if (op.kind === 'input' && op.inputName) {
    return sanitizeIdentifier(op.inputName);
  }
  if (op.kind === 'indicator' && op.indicatorId) {
    const varBase = sanitizeIdentifier(op.indicatorId);
    const ind = indicatorIdMap?.get(op.indicatorId);
    if (ind && !usesHandle(ind)) {
      return `Compute_${varBase}(${shift})`;
    }
    const declaredBufferIndex = ind
      ? ind.outputBuffers.findIndex((buffer) => buffer.trim().toLowerCase() === op.buffer?.trim().toLowerCase())
      : -1;
    const fallbackBufferIndex = Math.max(0, declaredBufferIndex);
    const bufferIndex = ind
      ? nativeIndicatorBufferIndex(ind, op.buffer ?? '', fallbackBufferIndex)
      : op.buffer === 'Signal' || op.buffer === 'PlusDI'
        ? 1
        : op.buffer === 'MinusDI'
          ? 2
          : op.buffer === 'SenkouA'
            ? 2
            : op.buffer === 'SenkouB'
              ? 3
              : 0;
    return `${varBase}_Buf${bufferIndex}[${shift}]`;
  }
  return '0.0';
}

function compileCandlePattern(pattern: string): string {
  const open1 = 'iOpen(_Symbol, _Period, 1)';
  const close1 = 'iClose(_Symbol, _Period, 1)';
  const high1 = 'iHigh(_Symbol, _Period, 1)';
  const low1 = 'iLow(_Symbol, _Period, 1)';
  const open2 = 'iOpen(_Symbol, _Period, 2)';
  const close2 = 'iClose(_Symbol, _Period, 2)';

  switch (pattern) {
    case 'BULLISH_ENGULFING':
      return `(${close1} > ${open1} && ${close2} < ${open2} && ${open1} <= ${close2} && ${close1} >= ${open2})`;
    case 'BEARISH_ENGULFING':
      return `(${close1} < ${open1} && ${close2} > ${open2} && ${open1} >= ${close2} && ${close1} <= ${open2})`;
    case 'BULLISH_PIN':
      return `(${close1} > ${open1} && (${high1} - ${low1}) > 0.0 && (MathMin(${open1}, ${close1}) - ${low1}) >= MathMax(MathAbs(${close1} - ${open1}) * 2.0, (${high1} - ${low1}) * 0.45) && (${high1} - MathMax(${open1}, ${close1})) <= (${high1} - ${low1}) * 0.20)`;
    case 'BULLISH_BODY':
      return `(${close1} > ${open1} && (${high1} - ${low1}) > 0.0 && (${close1} - ${open1}) / (${high1} - ${low1}) >= 0.65)`;
    default:
      return 'false';
  }
}

function compileConditionExpr(
  node: LogicGroupNode | ConditionExpression,
  indicatorIdMap: Map<string, IndicatorDefinitionSpec>
): string {
  if (node.nodeType === 'group') {
    if (node.children.length === 0) return 'true';
    const compiled = node.children.map((c) => `(${compileConditionExpr(c, indicatorIdMap)})`);
    if (node.operator === 'NOT') {
      return `!(${compiled[0]})`;
    }
    const joiner = node.operator === 'OR' ? ' || ' : ' && ';
    return compiled.join(joiner);
  }

  if (node.conditionKind === 'CANDLE_PATTERN') {
    return compileCandlePattern(String(node.conditionParams?.pattern ?? ''));
  }
  if (node.conditionKind === 'DONCHIAN_BREAKOUT') {
    const lookback = Math.max(2, Math.min(500, Math.trunc(Number(node.conditionParams?.lookbackBars ?? 20))));
    const upper = node.conditionParams?.direction === 'HIGH_BREAK';
    return `MevoDonchianBreakout(${upper ? 'true' : 'false'}, ${lookback})`;
  }

  const l1 = operandExpr(node.left, 1, indicatorIdMap);
  const r1 = operandExpr(node.right, 1, indicatorIdMap);
  const l2 = operandExpr(node.left, 2, indicatorIdMap);
  const r2 = operandExpr(node.right, 2, indicatorIdMap);

  switch (node.operator) {
    case 'GT':
      return `(${l1} > ${r1})`;
    case 'LT':
      return `(${l1} < ${r1})`;
    case 'EQ':
      return `(MathAbs(${l1} - ${r1}) <= _Point * 2.0)`;
    case 'CROSS_ABOVE':
      return `(${l1} > ${r1} && ${l2} <= ${r2})`;
    case 'CROSS_BELOW':
      return `(${l1} < ${r1} && ${l2} >= ${r2})`;
    case 'RISING':
      return `(${l1} > ${l2})`;
    case 'FALLING':
      return `(${l1} < ${l2})`;
    case 'BETWEEN': {
      const upper = operandExpr(node.upperBound, 1, indicatorIdMap);
      return `(${l1} >= ${r1} && ${l1} <= ${upper})`;
    }
    case 'VALUE_COMPARE':
      return `(MathAbs(${l1} - ${r1}) > 0.0)`;
    default:
      return `(${l1} > ${r1})`;
  }
}

export function generateIndicatorMql5(spec: StrategySpecification): string {
  const specHash = computeSpecHash(spec);
  const ib = spec.indicatorBuilder;
  const buffers = ib.buffers.length
    ? ib.buffers
    : [{ index: 0, name: 'MainBuffer', plotType: 'LINE' as const, colorHex: '#8755E8', lineWidth: 2, style: 'SOLID' as const }];

  const lines: string[] = [
    `//+------------------------------------------------------------------+`,
    `//| ${safeMql5Comment(spec.name)} (Custom Indicator)                                  |`,
    `//| Generated by MEVO Strategy Lab                                   |`,
    `//| MEVO_SPEC_HASH: ${specHash}                                      |`,
    `//+------------------------------------------------------------------+`,
    `#property copyright "2026 mevoAi"`,
    `#property link      "https://mevoquant.io"`,
    `#property version   "1.00"`,
    ib.separateWindow ? `#property indicator_separate_window` : `#property indicator_chart_window`,
    `#property indicator_buffers ${buffers.length}`,
    `#property indicator_plots   ${buffers.length}`,
    ``,
  ];

  buffers.forEach((buf, idx) => {
    const plotNum = idx + 1;
    const drawType =
      buf.plotType === 'HISTOGRAM' ? 'DRAW_HISTOGRAM' : buf.plotType === 'ARROW' ? 'DRAW_ARROW' : 'DRAW_LINE';
    const lineStyle =
      buf.style === 'DASH' ? 'STYLE_DASH' : buf.style === 'DOT' ? 'STYLE_DOT' : 'STYLE_SOLID';
    lines.push(`#property indicator_label${plotNum}  ${mql5StringLiteral(buf.name)}`);
    lines.push(`#property indicator_type${plotNum}   ${drawType}`);
    lines.push(`#property indicator_color${plotNum}  ${hexToMql5Color(buf.colorHex)}`);
    lines.push(`#property indicator_style${plotNum}  ${lineStyle}`);
    lines.push(`#property indicator_width${plotNum}  ${Math.max(1, Math.min(5, buf.lineWidth))}`);
    lines.push(``);
  });

  lines.push(`//--- Input Parameters`);
  const inputIdentifiers = uniqueInputIdentifiers(spec.inputParameters);
  for (const [paramIndex, param] of spec.inputParameters.entries()) {
    const mqlType =
      param.type === 'int'
        ? 'int'
        : param.type === 'double'
          ? 'double'
          : param.type === 'bool'
            ? 'bool'
            : param.type === 'timeframe'
              ? 'ENUM_TIMEFRAMES'
              : 'string';
    const valStr =
      param.type === 'string'
        ? mql5StringLiteral(param.value)
        : param.type === 'timeframe'
          ? toMql5Timeframe(String(param.value))
          : String(param.value);
    lines.push(`input ${mqlType} ${inputIdentifiers[paramIndex]} = ${valStr}; // ${safeMql5Comment(param.label)}`);
  }
  lines.push(`input bool InpEnableAlerts = ${ib.alerts.enabled ? 'true' : 'false'};`);
  lines.push(``);

  lines.push(`//--- Indicator Buffers`);
  buffers.forEach((buf, idx) => {
    lines.push(`double ExtBuffer${idx}[]; // ${safeMql5Comment(buf.name)}`);
  });
  lines.push(`int ExtBaseHandle = INVALID_HANDLE;`);
  if (ib.mtfEnabled) {
    lines.push(`int ExtMtfHandle = INVALID_HANDLE;`);
  }
  lines.push(`datetime ExtLastAlertBar = 0;`);
  lines.push(``);

  const primaryInd = spec.indicators[0] ?? {
    id: 'base',
    kind: ib.baseSourceKind,
    label: ib.baseSourceKind,
    timeframe: 'CURRENT' as const,
    params: { period: 14, appliedPrice: 'PRICE_CLOSE' },
    outputBuffers: ['Main'],
  };

  lines.push(`int OnInit()`);
  lines.push(`{`);
  buffers.forEach((buf, idx) => {
    lines.push(`   SetIndexBuffer(${idx}, ExtBuffer${idx}, INDICATOR_DATA);`);
    lines.push(`   ArraySetAsSeries(ExtBuffer${idx}, true);`);
    lines.push(`   PlotIndexSetString(${idx}, PLOT_LABEL, ${mql5StringLiteral(buf.name)});`);
    lines.push(`   PlotIndexSetDouble(${idx}, PLOT_EMPTY_VALUE, EMPTY_VALUE);`);
    if (buf.plotType === 'ARROW') {
      lines.push(`   PlotIndexSetInteger(${idx}, PLOT_ARROW, 159);`);
    }
  });
  lines.push(`   IndicatorSetString(INDICATOR_SHORTNAME, ${mql5StringLiteral(spec.name)});`);
  lines.push(`   ExtBaseHandle = ${buildIndicatorHandleCall({ ...primaryInd, timeframe: 'CURRENT' })};`);
  lines.push(`   if(ExtBaseHandle == INVALID_HANDLE) return(INIT_FAILED);`);
  if (ib.mtfEnabled) {
    lines.push(`   ExtMtfHandle = ${buildIndicatorHandleCall({ ...primaryInd, timeframe: ib.mtfTimeframe })};`);
    lines.push(`   if(ExtMtfHandle == INVALID_HANDLE)`);
    lines.push(`   {`);
    lines.push(`      IndicatorRelease(ExtBaseHandle);`);
    lines.push(`      ExtBaseHandle = INVALID_HANDLE;`);
    lines.push(`      return(INIT_FAILED);`);
    lines.push(`   }`);
  }
  lines.push(`   return(INIT_SUCCEEDED);`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void OnDeinit(const int reason)`);
  lines.push(`{`);
  lines.push(`   if(ExtBaseHandle != INVALID_HANDLE) IndicatorRelease(ExtBaseHandle);`);
  if (ib.mtfEnabled) {
    lines.push(`   if(ExtMtfHandle != INVALID_HANDLE) IndicatorRelease(ExtMtfHandle);`);
  }
  lines.push(`}`);
  lines.push(``);

  lines.push(`int OnCalculate(const int rates_total,`);
  lines.push(`                const int prev_calculated,`);
  lines.push(`                const datetime &time[],`);
  lines.push(`                const double &open[],`);
  lines.push(`                const double &high[],`);
  lines.push(`                const double &low[],`);
  lines.push(`                const double &close[],`);
  lines.push(`                const long &tick_volume[],`);
  lines.push(`                const long &volume[],`);
  lines.push(`                const int &spread[])`);
  lines.push(`{`);
  lines.push(`   if(rates_total < 20) return(0);`);
  lines.push(`   ArraySetAsSeries(time, true);`);
  lines.push(`   ArraySetAsSeries(open, true);`);
  lines.push(`   ArraySetAsSeries(high, true);`);
  lines.push(`   ArraySetAsSeries(low, true);`);
  lines.push(`   ArraySetAsSeries(close, true);`);
  lines.push(`   ArraySetAsSeries(tick_volume, true);`);
  lines.push(`   ArraySetAsSeries(volume, true);`);
  lines.push(`   ArraySetAsSeries(spread, true);`);
  lines.push(`   double baseSeries[];`);
  lines.push(`   ArraySetAsSeries(baseSeries, true);`);
  lines.push(`   if(CopyBuffer(ExtBaseHandle, 0, 0, rates_total, baseSeries) < rates_total) return(prev_calculated);`);
  if (ib.mtfEnabled) {
    const mtfTf = toMql5Timeframe(ib.mtfTimeframe);
    lines.push(`   double mtfSeries[];`);
    lines.push(`   ArraySetAsSeries(mtfSeries, true);`);
    lines.push(`   int mtfBars = Bars(_Symbol, ${mtfTf});`);
    lines.push(`   if(mtfBars <= 1) return(prev_calculated);`);
    lines.push(`   if(CopyBuffer(ExtMtfHandle, 0, 0, mtfBars, mtfSeries) < mtfBars) return(prev_calculated);`);
  }
  lines.push(``);
  lines.push(`   int start = (prev_calculated > 0) ? rates_total - prev_calculated + 1 : rates_total - 1;`);
  lines.push(`   if(start >= rates_total) start = rates_total - 1;`);
  lines.push(`   for(int i = start; i >= 0; i--)`);
  lines.push(`   {`);
  if (ib.mtfEnabled) {
    const mtfTf = toMql5Timeframe(ib.mtfTimeframe);
    lines.push(`      int mtfShift = iBarShift(_Symbol, ${mtfTf}, time[i], false);`);
    lines.push(`      int closedMtfShift = mtfShift + 1; // Use only a fully closed higher-timeframe bar.`);
    lines.push(`      if(mtfShift < 0 || closedMtfShift >= ArraySize(mtfSeries))`);
    lines.push(`      {`);
    buffers.forEach((_, idx) => lines.push(`         ExtBuffer${idx}[i] = EMPTY_VALUE;`));
    lines.push(`         continue;`);
    lines.push(`      }`);
    lines.push(`      double MtfValue = mtfSeries[closedMtfShift];`);
  } else {
    lines.push(`      double MtfValue = baseSeries[i];`);
  }
  lines.push(`      double RsiValue = baseSeries[i];`);
  lines.push(`      double FastValue = close[i];`);
  lines.push(`      double SlowValue = (i > 0) ? close[i - 1] : close[i];`);
  lines.push(`      double iRSI_Val = baseSeries[i];`);
  buffers.forEach((buf, idx) => {
    const formula = (idx === 0 ? ib.formulaExpression : buf.formulaExpression || ib.formulaExpression).trim() || 'baseSeries[i]';
    const variable = idx === 0 ? 'computed' : `computedBuffer${idx}`;
    lines.push(`      // Buffer ${idx} formula: ${safeMql5Comment(formula)}`);
    lines.push(`      double ${variable} = ${formula};`);
    lines.push(`      ExtBuffer${idx}[i] = ${variable};`);
  });
  lines.push(`   }`);
  lines.push(``);

  if (ib.alerts.enabled) {
    lines.push(`   if(InpEnableAlerts && rates_total > 3 && time[1] != ExtLastAlertBar)`);
    lines.push(`   {`);
    lines.push(`      double curr = ExtBuffer0[1];`);
    lines.push(`      double prev = ExtBuffer0[2];`);
    const thr = Number(ib.alerts.thresholdValue ?? 0);
    if (ib.alerts.triggerCondition === 'BUFFER_CROSS' && buffers.length > 1) {
      lines.push(`      double currCompare = ExtBuffer1[1];`);
      lines.push(`      double prevCompare = ExtBuffer1[2];`);
    }
    const alertCond =
      ib.alerts.triggerCondition === 'CROSS_ZERO'
        ? '((curr > 0.0 && prev <= 0.0) || (curr < 0.0 && prev >= 0.0))'
        : ib.alerts.triggerCondition === 'BUFFER_CROSS'
          ? buffers.length > 1
            ? '((curr > currCompare && prev <= prevCompare) || (curr < currCompare && prev >= prevCompare))'
            : 'false'
          : ib.alerts.triggerCondition === 'THRESHOLD_BELOW'
            ? `curr < ${thr} && prev >= ${thr}`
            : `curr > ${thr} && prev <= ${thr}`;
    lines.push(`      if(${alertCond})`);
    lines.push(`      {`);
    lines.push(`         Alert(${mql5StringLiteral(spec.name + `: ${ib.alerts.message}`)});`);
    lines.push(`         ExtLastAlertBar = time[1];`);
    lines.push(`      }`);
    lines.push(`   }`);
  }
  lines.push(`   return(rates_total);`);
  lines.push(`}`);
  lines.push(``);

  return lines.join('\n');
}

export function generateEaOrStrategyMql5(spec: StrategySpecification): string {
  const specHash = computeSpecHash(spec);
  const ea = spec.eaConfig;
  const pm = ea.positionManagement;
  const rm = ea.riskManagement;
  const flt = ea.filters;
  const indicatorMap = new Map(spec.indicators.map((ind) => [ind.id, ind]));
  const handleIndicators = spec.indicators.filter(usesHandle);
  const helperIndicators = spec.indicators.filter((i) => !usesHandle(i));

  const buyConditionCode =
    spec.direction !== 'SHORT_ONLY' && spec.buyEntryRules.children.length > 0
      ? compileConditionExpr(spec.buyEntryRules, indicatorMap)
      : 'false';
  const sellConditionCode =
    spec.direction !== 'LONG_ONLY' && spec.sellEntryRules.children.length > 0
      ? compileConditionExpr(spec.sellEntryRules, indicatorMap)
      : 'false';
  const confirmConditionCode =
    ea.requireEntryConfirmation && spec.confirmationRules.children.length > 0
      ? compileConditionExpr(spec.confirmationRules, indicatorMap)
      : 'true';
  const exitConditionCode =
    spec.exitRules.children.length > 0
      ? compileConditionExpr(spec.exitRules, indicatorMap)
      : 'false';

  const lines: string[] = [
    `//+------------------------------------------------------------------+`,
    `//| ${spec.name} (${spec.projectType.toUpperCase()})`,
    `//| Generated by MEVO Strategy Lab from shared Strategy Specification`,
    `//| MEVO_SPEC_HASH: ${specHash}`,
    `//+------------------------------------------------------------------+`,
    `#property copyright "2026 mevoAi"`,
    `#property link      "https://mevoquant.io"`,
    `#property version   "1.00"`,
    ``,
    `#include <Trade\\Trade.mqh>`,
    `CTrade trade;`,
    ``,
    `//--- Strategy Input Parameters`,
    `input ulong  InpMagicNumber         = ${ea.magicNumber};`,
    `input string InpTradeComment        = "${ea.comment}";`,
    `input int    InpSlippagePoints      = ${spec.executionConstraints.slippagePoints};`,
    `input double InpFixedLots           = ${rm.fixedLots};`,
    `input double InpRiskPercent         = ${rm.riskPercentPerTrade};`,
    `input double InpMaxExposureLots     = ${rm.maxTotalExposureLots};`,
    `input double InpMaxDailyLossPct     = ${rm.maxDailyLossPercent};`,
    `input double InpMaxDrawdownPct      = ${rm.maxOverallDrawdownPercent};`,
    `input int    InpMaxOpenPositions    = ${pm.maxOpenPositions};`,
    `input double InpStopLossValue       = ${pm.stopLossValue}; // Mode: ${pm.stopLossMode}`,
    `input double InpTakeProfitValue     = ${pm.takeProfitValue}; // Mode: ${pm.takeProfitMode}`,
    `input bool   InpBarCloseOnly        = ${spec.executionConstraints.barCloseOnly ? 'true' : 'false'};`,
    `input bool   InpUseSessionFilter    = ${flt.sessionEnabled ? 'true' : 'false'};`,
    `input int    InpSessionStartUtc     = ${flt.sessionStartHourUtc};`,
    `input int    InpSessionEndUtc       = ${flt.sessionEndHourUtc};`,
    `input int    InpMaxSpreadPoints     = ${flt.maxSpreadPoints};`,
    `input bool   InpNewsFilterEnabled    = ${flt.newsFilterEnabled ? 'true' : 'false'};`,
    `input int    InpNewsMinutesBefore    = ${flt.newsWindowMinutesBefore};`,
    `input int    InpNewsMinutesAfter     = ${flt.newsWindowMinutesAfter};`,
    `input bool   InpAllowMultipleEntries = ${ea.allowMultipleEntries || (ea.strategyMode === 'grid' && ea.gridConfig.enabled) ? 'true' : 'false'};`,
    `input bool   InpCheckStopsLevel      = ${spec.executionConstraints.checkStopsLevel ? 'true' : 'false'};`,
    `input double InpGridStepPoints       = ${ea.gridConfig.gridStepPoints};`,
    `input int    InpGridMaxLevels        = ${ea.gridConfig.maxGridLevels};`,
    `input double InpGridLotMultiplier    = ${ea.gridConfig.lotMultiplier};`,
    `input double InpGridCircuitBreakerPct = ${ea.gridConfig.equityCircuitBreakerPercent};`,
    `input int    InpSwingLookbackBars     = ${Math.max(2, Math.min(500, Math.trunc(pm.swingLookbackBars ?? 5)))};`,
  ];

  for (const param of spec.inputParameters) {
    const mqlType =
      param.type === 'int'
        ? 'int'
        : param.type === 'double'
          ? 'double'
          : param.type === 'bool'
            ? 'bool'
            : param.type === 'timeframe'
              ? 'ENUM_TIMEFRAMES'
              : 'string';
    const valStr =
      param.type === 'string'
        ? `"${String(param.value)}"`
        : param.type === 'timeframe'
          ? toMql5Timeframe(String(param.value))
          : String(param.value);
    lines.push(`input ${mqlType} ${sanitizeIdentifier(param.name)} = ${valStr}; // ${param.label}`);
  }

  lines.push(``);
  lines.push(`//--- Indicator Handles & Series Buffers`);
  for (const ind of handleIndicators) {
    const varName = sanitizeIdentifier(ind.id);
    lines.push(`int    h_${varName} = INVALID_HANDLE; // ${ind.label}`);
    for (let bufferIndex = 0; bufferIndex < Math.max(1, ind.outputBuffers.length); bufferIndex += 1) {
      lines.push(`double ${varName}_Buf${bufferIndex}[];`);
    }
  }
  if (flt.trendFilterEnabled) {
    lines.push(`int    h_TrendFilter = INVALID_HANDLE;`);
    lines.push(`double TrendFilter_Buf0[];`);
  }
  if (flt.volatilityFilterEnabled || pm.stopLossMode === 'ATR_MULTIPLE' || pm.takeProfitMode === 'ATR_MULTIPLE') {
    lines.push(`int    h_ExecAtr = INVALID_HANDLE;`);
    lines.push(`double ExecAtr_Buf0[];`);
  }
  lines.push(`datetime ExtLastBarTime = 0;`);
  lines.push(`double   ExtPeakEquity  = 0.0;`);
  lines.push(`double   ExtInitialEquity = 0.0;`);
  lines.push(`double   ExtDayStartBalance = 0.0;`);
  lines.push(`int      ExtCurrentDayOfYear = -1;`);
  lines.push(`bool     ExtGridCircuitBreakerTripped = false;`);
  lines.push(``);

  for (const ind of helperIndicators) {
    const fn = `Compute_${sanitizeIdentifier(ind.id)}`;
    lines.push(`double ${fn}(const int shift)`);
    lines.push(`{`);
    if (ind.kind === 'TickVolume') {
      lines.push(`   long vol0 = iVolume(_Symbol, _Period, shift);`);
      lines.push(`   long vol1 = iVolume(_Symbol, _Period, shift + 1);`);
      lines.push(`   return (vol1 > 0) ? ((double)vol0 / (double)vol1) : 1.0;`);
    } else if (ind.kind === 'PivotLevels') {
      lines.push(`   double h = iHigh(_Symbol, PERIOD_D1, 1);`);
      lines.push(`   double l = iLow(_Symbol, PERIOD_D1, 1);`);
      lines.push(`   double c = iClose(_Symbol, PERIOD_D1, 1);`);
      lines.push(`   return (h + l + c) / 3.0;`);
    } else {
      lines.push(`   return iClose(_Symbol, _Period, shift);`);
    }
    lines.push(`}`);
    lines.push(``);
  }

  lines.push(`bool MevoDonchianBreakout(const bool upperBreak, const int lookbackBars)`);
  lines.push(`{`);
  lines.push(`   if(lookbackBars < 2 || Bars(_Symbol, _Period) < lookbackBars + 3) return false;`);
  lines.push(`   const int extremeShift = upperBreak ? iHighest(_Symbol, _Period, MODE_HIGH, lookbackBars, 2) : iLowest(_Symbol, _Period, MODE_LOW, lookbackBars, 2);`);
  lines.push(`   if(extremeShift < 2) return false;`);
  lines.push(`   const double lastClosedPrice = iClose(_Symbol, _Period, 1);`);
  lines.push(`   const double rangeBoundary = upperBreak ? iHigh(_Symbol, _Period, extremeShift) : iLow(_Symbol, _Period, extremeShift);`);
  lines.push(`   return upperBreak ? (lastClosedPrice > rangeBoundary) : (lastClosedPrice < rangeBoundary);`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`int OnInit()`);
  lines.push(`{`);
  lines.push(`   trade.SetExpertMagicNumber(InpMagicNumber);`);
  lines.push(`   trade.SetDeviationInPoints(InpSlippagePoints);`);
  lines.push(`   ExtPeakEquity = AccountInfoDouble(ACCOUNT_EQUITY);`);
  lines.push(`   ExtInitialEquity = ExtPeakEquity;`);
  lines.push(`   ExtDayStartBalance = AccountInfoDouble(ACCOUNT_BALANCE);`);
  for (const ind of handleIndicators) {
    const varName = sanitizeIdentifier(ind.id);
    lines.push(`   h_${varName} = ${buildIndicatorHandleCall(ind)};`);
    lines.push(`   if(h_${varName} == INVALID_HANDLE) { Print("Failed to create handle for ${ind.label}"); return(INIT_FAILED); }`);
    for (let bufferIndex = 0; bufferIndex < Math.max(1, ind.outputBuffers.length); bufferIndex += 1) {
      lines.push(`   ArraySetAsSeries(${varName}_Buf${bufferIndex}, true);`);
    }
  }
  if (flt.trendFilterEnabled) {
    lines.push(`   h_TrendFilter = iMA(_Symbol, ${flt.multiTimeframeEnabled ? toMql5Timeframe(flt.higherTimeframe) : '_Period'}, ${flt.trendFilterPeriod}, 0, MODE_EMA, PRICE_CLOSE);`);
    lines.push(`   if(h_TrendFilter == INVALID_HANDLE) return(INIT_FAILED);`);
    lines.push(`   ArraySetAsSeries(TrendFilter_Buf0, true);`);
  }
  if (flt.volatilityFilterEnabled || pm.stopLossMode === 'ATR_MULTIPLE' || pm.takeProfitMode === 'ATR_MULTIPLE') {
    lines.push(`   h_ExecAtr = iATR(_Symbol, _Period, 14);`);
    lines.push(`   if(h_ExecAtr == INVALID_HANDLE) return(INIT_FAILED);`);
    lines.push(`   ArraySetAsSeries(ExecAtr_Buf0, true);`);
  }
  lines.push(`   return(INIT_SUCCEEDED);`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void OnDeinit(const int reason)`);
  lines.push(`{`);
  for (const ind of handleIndicators) {
    const varName = sanitizeIdentifier(ind.id);
    lines.push(`   if(h_${varName} != INVALID_HANDLE) IndicatorRelease(h_${varName});`);
  }
  if (flt.trendFilterEnabled) {
    lines.push(`   if(h_TrendFilter != INVALID_HANDLE) IndicatorRelease(h_TrendFilter);`);
  }
  if (flt.volatilityFilterEnabled || pm.stopLossMode === 'ATR_MULTIPLE' || pm.takeProfitMode === 'ATR_MULTIPLE') {
    lines.push(`   if(h_ExecAtr != INVALID_HANDLE) IndicatorRelease(h_ExecAtr);`);
  }
  lines.push(`}`);
  lines.push(``);

  lines.push(`double NormalizeVolume(const double rawLots)`);
  lines.push(`{`);
  lines.push(`   double minVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);`);
  lines.push(`   double maxVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);`);
  lines.push(`   double stepVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);`);
  lines.push(`   if(stepVol <= 0.0) stepVol = 0.01;`);
  lines.push(`   double stepped = MathFloor(rawLots / stepVol) * stepVol;`);
  lines.push(`   stepped = MathMax(minVol, MathMin(maxVol, stepped));`);
  lines.push(`   return NormalizeDouble(stepped, 2);`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`double CalculatePositionLots(const double slDistancePoints)`);
  lines.push(`{`);
  if (rm.sizingMode === 'FIXED_LOTS') {
    lines.push(`   return NormalizeVolume(InpFixedLots);`);
  } else if (rm.sizingMode === 'EQUITY_RATIO') {
    lines.push(`   double eq = AccountInfoDouble(ACCOUNT_EQUITY);`);
    lines.push(`   double raw = (eq / ${Math.max(100, rm.equityPerLotUnit).toFixed(1)}) * 0.1;`);
    lines.push(`   return NormalizeVolume(raw);`);
  } else {
    lines.push(`   double equity = AccountInfoDouble(ACCOUNT_EQUITY);`);
    lines.push(`   double riskMoney = equity * (InpRiskPercent / 100.0);`);
    lines.push(`   double tickVal = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);`);
    lines.push(`   double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);`);
    lines.push(`   if(slDistancePoints <= 0.0 || tickVal <= 0.0 || tickSize <= 0.0) return 0.0; // Risk sizing requires a valid stop distance`);
    lines.push(`   double pointCostPerLot = (tickVal / tickSize) * _Point;`);
    lines.push(`   double raw = riskMoney / (slDistancePoints * pointCostPerLot);`);
    lines.push(`   return NormalizeVolume(raw);`);
  }
  lines.push(`}`);
  lines.push(``);

  lines.push(`bool CheckStopsLevel(const double entryPrice, double &slPrice, double &tpPrice, const bool isBuy)`);
  lines.push(`{`);
  lines.push(`   if(InpCheckStopsLevel)`);
  lines.push(`   {`);
  lines.push(`      long stopsLevel = SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL);`);
  lines.push(`      double minDist = (double)stopsLevel * _Point;`);
  lines.push(`      if(slPrice > 0.0 && MathAbs(entryPrice - slPrice) < minDist)`);
  lines.push(`         slPrice = isBuy ? (entryPrice - minDist) : (entryPrice + minDist);`);
  lines.push(`      if(tpPrice > 0.0 && MathAbs(tpPrice - entryPrice) < minDist)`);
  lines.push(`         tpPrice = isBuy ? (entryPrice + minDist) : (entryPrice - minDist);`);
  lines.push(`   }`);
  lines.push(`   slPrice = (slPrice > 0.0) ? NormalizeDouble(slPrice, _Digits) : 0.0;`);
  lines.push(`   tpPrice = (tpPrice > 0.0) ? NormalizeDouble(tpPrice, _Digits) : 0.0;`);
  lines.push(`   return true;`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void CountStrategyPositions(int &countOut, double &lotsOut)`);
  lines.push(`{`);
  lines.push(`   countOut = 0; lotsOut = 0.0;`);
  lines.push(`   for(int i = PositionsTotal() - 1; i >= 0; i--)`);
  lines.push(`   {`);
  lines.push(`      ulong ticket = PositionGetTicket(i);`);
  lines.push(`      if(!PositionSelectByTicket(ticket)) continue;`);
  lines.push(`      if(PositionGetString(POSITION_SYMBOL) == _Symbol && PositionGetInteger(POSITION_MAGIC) == (long)InpMagicNumber)`);
  lines.push(`      {`);
  lines.push(`         countOut++;`);
  lines.push(`         lotsOut += PositionGetDouble(POSITION_VOLUME);`);
  lines.push(`      }`);
  lines.push(`   }`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void CloseAllStrategyPositions()`);
  lines.push(`{`);
  lines.push(`   for(int i = PositionsTotal() - 1; i >= 0; i--)`);
  lines.push(`   {`);
  lines.push(`      ulong ticket = PositionGetTicket(i);`);
  lines.push(`      if(!PositionSelectByTicket(ticket)) continue;`);
  lines.push(`      if(PositionGetString(POSITION_SYMBOL) == _Symbol && PositionGetInteger(POSITION_MAGIC) == (long)InpMagicNumber)`);
  lines.push(`         trade.PositionClose(ticket);`);
  lines.push(`   }`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`bool HasGridPositionSide(const bool isBuy)`);
  lines.push(`{`);
  lines.push(`   for(int i = PositionsTotal() - 1; i >= 0; i--)`);
  lines.push(`   {`);
  lines.push(`      ulong ticket = PositionGetTicket(i);`);
  lines.push(`      if(!PositionSelectByTicket(ticket)) continue;`);
  lines.push(`      if(PositionGetString(POSITION_SYMBOL) != _Symbol || PositionGetInteger(POSITION_MAGIC) != (long)InpMagicNumber) continue;`);
  lines.push(`      long type = PositionGetInteger(POSITION_TYPE);`);
  lines.push(`      if(isBuy && type == POSITION_TYPE_BUY) return true;`);
  lines.push(`      if(!isBuy && type == POSITION_TYPE_SELL) return true;`);
  lines.push(`   }`);
  lines.push(`   return false;`);
  lines.push(`}`);
  lines.push(``);
  lines.push(`bool GridSpacingSatisfied(const bool isBuy, const double currentPrice)`);
  lines.push(`{`);
  lines.push(`   if(!${ea.strategyMode === 'grid' && ea.gridConfig.enabled ? 'true' : 'false'}) return true;`);
  lines.push(`   double referencePrice = isBuy ? DBL_MAX : -DBL_MAX;`);
  lines.push(`   bool foundPosition = false;`);
  lines.push(`   for(int i = PositionsTotal() - 1; i >= 0; i--)`);
  lines.push(`   {`);
  lines.push(`      ulong ticket = PositionGetTicket(i);`);
  lines.push(`      if(!PositionSelectByTicket(ticket)) continue;`);
  lines.push(`      if(PositionGetString(POSITION_SYMBOL) != _Symbol || PositionGetInteger(POSITION_MAGIC) != (long)InpMagicNumber) continue;`);
  lines.push(`      long type = PositionGetInteger(POSITION_TYPE);`);
  lines.push(`      if(isBuy && type == POSITION_TYPE_BUY)`);
  lines.push(`      {`);
  lines.push(`         referencePrice = MathMin(referencePrice, PositionGetDouble(POSITION_PRICE_OPEN));`);
  lines.push(`         foundPosition = true;`);
  lines.push(`      }`);
  lines.push(`      if(!isBuy && type == POSITION_TYPE_SELL)`);
  lines.push(`      {`);
  lines.push(`         referencePrice = MathMax(referencePrice, PositionGetDouble(POSITION_PRICE_OPEN));`);
  lines.push(`         foundPosition = true;`);
  lines.push(`      }`);
  lines.push(`   }`);
  lines.push(`   if(!foundPosition) return true;`);
  lines.push(`   double requiredDistance = InpGridStepPoints * _Point;`);
  lines.push(`   return isBuy ? (currentPrice <= referencePrice - requiredDistance) : (currentPrice >= referencePrice + requiredDistance);`);
  lines.push(`}`);
  lines.push(``);
  lines.push(`double CalculateStopLossPrice(const bool isBuy, const double entryPrice, const double pipPoint)`);
  lines.push(`{`);
  if (pm.stopLossMode === 'NONE') {
    lines.push(`   return 0.0;`);
  } else if (pm.stopLossMode === 'ATR_MULTIPLE') {
    lines.push(`   double distance = ExecAtr_Buf0[1] * InpStopLossValue;`);
    lines.push(`   return NormalizeDouble(isBuy ? entryPrice - distance : entryPrice + distance, _Digits);`);
  } else if (pm.stopLossMode === 'SWING') {
    lines.push(`   int swingShift = isBuy ? iLowest(_Symbol, _Period, MODE_LOW, InpSwingLookbackBars, 1) : iHighest(_Symbol, _Period, MODE_HIGH, InpSwingLookbackBars, 1);`);
    lines.push(`   if(swingShift < 1) return 0.0;`);
    lines.push(`   double swingPrice = isBuy ? iLow(_Symbol, _Period, swingShift) : iHigh(_Symbol, _Period, swingShift);`);
    lines.push(`   return NormalizeDouble(swingPrice, _Digits);`);
  } else {
    lines.push(`   double distance = InpStopLossValue * pipPoint;`);
    lines.push(`   return NormalizeDouble(isBuy ? entryPrice - distance : entryPrice + distance, _Digits);`);
  }
  lines.push(`}`);
  lines.push(``);
  lines.push(`void ManageOpenPositions()`);
  lines.push(`{`);
  lines.push(`   double pipPoint = (_Digits == 3 || _Digits == 5) ? (_Point * 10.0) : _Point;`);
  lines.push(`   for(int i = PositionsTotal() - 1; i >= 0; i--)`);
  lines.push(`   {`);
  lines.push(`      ulong ticket = PositionGetTicket(i);`);
  lines.push(`      if(!PositionSelectByTicket(ticket)) continue;`);
  lines.push(`      if(PositionGetString(POSITION_SYMBOL) != _Symbol || PositionGetInteger(POSITION_MAGIC) != (long)InpMagicNumber) continue;`);
  lines.push(`      long posType = PositionGetInteger(POSITION_TYPE);`);
  lines.push(`      double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);`);
  lines.push(`      double curSl = PositionGetDouble(POSITION_SL);`);
  lines.push(`      double curTp = PositionGetDouble(POSITION_TP);`);
  lines.push(`      double curPrice = (posType == POSITION_TYPE_BUY) ? SymbolInfoDouble(_Symbol, SYMBOL_BID) : SymbolInfoDouble(_Symbol, SYMBOL_ASK);`);
  if (pm.breakEvenEnabled) {
    lines.push(`      // Break-Even Protection (${pm.breakEvenTriggerPips} pips -> +${pm.breakEvenOffsetPips} pips)`);
    lines.push(`      double beTrigger = ${pm.breakEvenTriggerPips}.0 * pipPoint;`);
    lines.push(`      double beOffset  = ${pm.breakEvenOffsetPips}.0 * pipPoint;`);
    lines.push(`      if(posType == POSITION_TYPE_BUY && (curPrice - openPrice) >= beTrigger && (curSl < openPrice || curSl == 0.0))`);
    lines.push(`         trade.PositionModify(ticket, NormalizeDouble(openPrice + beOffset, _Digits), curTp);`);
    lines.push(`      if(posType == POSITION_TYPE_SELL && (openPrice - curPrice) >= beTrigger && (curSl > openPrice || curSl == 0.0))`);
    lines.push(`         trade.PositionModify(ticket, NormalizeDouble(openPrice - beOffset, _Digits), curTp);`);
  }
  if (pm.trailingStopEnabled) {
    lines.push(`      // Trailing Stop (${pm.trailingStartPips} pips start, ${pm.trailingStepPips} pips step)`);
    lines.push(`      double trailStart = ${pm.trailingStartPips}.0 * pipPoint;`);
    lines.push(`      double trailStep  = ${pm.trailingStepPips}.0 * pipPoint;`);
    lines.push(`      if(posType == POSITION_TYPE_BUY && (curPrice - openPrice) >= trailStart && (curPrice - trailStart) > curSl + trailStep)`);
    lines.push(`         trade.PositionModify(ticket, NormalizeDouble(curPrice - trailStart, _Digits), curTp);`);
    lines.push(`      if(posType == POSITION_TYPE_SELL && (openPrice - curPrice) >= trailStart && (curSl == 0.0 || (curPrice + trailStart) < curSl - trailStep))`);
    lines.push(`         trade.PositionModify(ticket, NormalizeDouble(curPrice + trailStart, _Digits), curTp);`);
  }
  if (pm.partialCloseEnabled) {
    lines.push(`      // Partial Profit Take (${pm.partialClosePercent}% at ${pm.partialCloseTriggerPips} pips)`);
    lines.push(`      double pcTrigger = ${pm.partialCloseTriggerPips}.0 * pipPoint;`);
    lines.push(`      double curVol = PositionGetDouble(POSITION_VOLUME);`);
    lines.push(`      double minVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);`);
    lines.push(`      double profitDist = (posType == POSITION_TYPE_BUY) ? (curPrice - openPrice) : (openPrice - curPrice);`);
    lines.push(`      string partialKey = StringFormat("MEVO_PC_%I64u_%I64u", InpMagicNumber, ticket);`);
    lines.push(`      if(!GlobalVariableCheck(partialKey) && profitDist >= pcTrigger && curVol > minVol * 1.5)`);
    lines.push(`      {`);
    lines.push(`         double closeVol = NormalizeVolume(curVol * (${pm.partialClosePercent}.0 / 100.0));`);
    lines.push(`         if(closeVol >= minVol && (curVol - closeVol) >= minVol && trade.PositionClosePartial(ticket, closeVol))`);
    lines.push(`            GlobalVariableSet(partialKey, 1.0);`);
    lines.push(`      }`);
  }
  lines.push(`   }`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`bool PassesExecutionFilters()`);
  lines.push(`{`);
  lines.push(`   MqlDateTime dt;`);
  lines.push(`   TimeToStruct(TimeGMT(), dt);`);
  lines.push(`   if(dt.day_of_year != ExtCurrentDayOfYear) { ExtCurrentDayOfYear = dt.day_of_year; ExtDayStartBalance = AccountInfoDouble(ACCOUNT_BALANCE); }`);
  lines.push(`   double eq = AccountInfoDouble(ACCOUNT_EQUITY);`);
  lines.push(`   if(eq > ExtPeakEquity) ExtPeakEquity = eq;`);
  lines.push(`   if(ExtDayStartBalance > 0.0 && ((ExtDayStartBalance - eq) / ExtDayStartBalance) * 100.0 >= InpMaxDailyLossPct) return false;`);
  lines.push(`   if(ExtPeakEquity > 0.0 && ((ExtPeakEquity - eq) / ExtPeakEquity) * 100.0 >= InpMaxDrawdownPct) return false;`);
  lines.push(`   if(InpUseSessionFilter)`);
  lines.push(`   {`);
  lines.push(`      bool inSession = (InpSessionStartUtc < InpSessionEndUtc)`);
  lines.push(`         ? (dt.hour >= InpSessionStartUtc && dt.hour < InpSessionEndUtc)`);
  lines.push(`         : (dt.hour >= InpSessionStartUtc || dt.hour < InpSessionEndUtc);`);
  lines.push(`      if(!inSession) return false;`);
  lines.push(`   }`);
  lines.push(`   if(SymbolInfoInteger(_Symbol, SYMBOL_SPREAD) > InpMaxSpreadPoints) return false;`);
  if (flt.volatilityFilterEnabled) {
    lines.push(`   if(CopyBuffer(h_ExecAtr, 0, 0, 3, ExecAtr_Buf0) < 3) return false;`);
    lines.push(`   if(ExecAtr_Buf0[1] < ${flt.minAtrValue} || ExecAtr_Buf0[1] > ${flt.maxAtrValue}) return false;`);
  }
  if (flt.newsFilterEnabled) {
    lines.push(`   // FAIL-CLOSED: Economic Calendar provider is not connected in this build.`);
    lines.push(`   // No entries are permitted while InpNewsFilterEnabled is true; minute settings are retained for the calendar adapter.`);
    lines.push(`   if(InpNewsFilterEnabled) return false;`);
  }
  lines.push(`   return true;`);
  lines.push(`}`);
  lines.push(``);

  lines.push(`void OnTick()`);
  lines.push(`{`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`   if(ExtGridCircuitBreakerTripped) return;`);
    lines.push(`   double gridEquity = AccountInfoDouble(ACCOUNT_EQUITY);`);
    lines.push(`   if(ExtInitialEquity > 0.0 && InpGridCircuitBreakerPct > 0.0 && ((ExtInitialEquity - gridEquity) / ExtInitialEquity) * 100.0 >= InpGridCircuitBreakerPct)`);
    lines.push(`   {`);
    lines.push(`      ExtGridCircuitBreakerTripped = true;`);
    lines.push(`      Print("MEVO grid equity circuit breaker reached; closing strategy positions and disabling new entries.");`);
    lines.push(`      CloseAllStrategyPositions();`);
    lines.push(`      return;`);
    lines.push(`   }`);
  }
  lines.push(`   ManageOpenPositions();`);
  lines.push(``);
  lines.push(`   datetime barTime = iTime(_Symbol, _Period, 0);`);
  lines.push(`   if(InpBarCloseOnly)`);
  lines.push(`   {`);
  lines.push(`      if(barTime == ExtLastBarTime) return;`);
  lines.push(`      ExtLastBarTime = barTime;`);
  lines.push(`   }`);
  lines.push(``);

  for (const ind of handleIndicators) {
    const varName = sanitizeIdentifier(ind.id);
    for (let bufferIndex = 0; bufferIndex < Math.max(1, ind.outputBuffers.length); bufferIndex += 1) {
      lines.push(`   if(CopyBuffer(h_${varName}, ${bufferIndex}, 0, 4, ${varName}_Buf${bufferIndex}) < 4) return;`);
    }
  }
  if (flt.trendFilterEnabled) {
    lines.push(`   if(CopyBuffer(h_TrendFilter, 0, 0, 3, TrendFilter_Buf0) < 3) return;`);
  }
  if (!flt.volatilityFilterEnabled && (pm.stopLossMode === 'ATR_MULTIPLE' || pm.takeProfitMode === 'ATR_MULTIPLE')) {
    lines.push(`   if(CopyBuffer(h_ExecAtr, 0, 0, 3, ExecAtr_Buf0) < 3) return;`);
  }

  lines.push(``);
  lines.push(`   int openCount = 0; double openLots = 0.0;`);
  lines.push(`   CountStrategyPositions(openCount, openLots);`);
  lines.push(``);
  lines.push(`   bool exitSignal = (${exitConditionCode});`);
  lines.push(`   if(exitSignal && openCount > 0) { CloseAllStrategyPositions(); return; }`);
  lines.push(``);
  lines.push(`   if(!PassesExecutionFilters()) return;`);
  lines.push(`   int maxAllowedPositions = InpMaxOpenPositions;`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`   maxAllowedPositions = MathMin(maxAllowedPositions, InpGridMaxLevels);`);
  }
  lines.push(`   if(openCount >= maxAllowedPositions || openLots >= InpMaxExposureLots) return;`);
  lines.push(`   if(!InpAllowMultipleEntries && openCount > 0) return;`);
  lines.push(``);
  lines.push(`   bool confirmOk = (${confirmConditionCode});`);
  lines.push(`   bool buySignal  = confirmOk && (${buyConditionCode});`);
  lines.push(`   bool sellSignal = confirmOk && (${sellConditionCode});`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`   if(openCount > 0)`);
    lines.push(`   {`);
    lines.push(`      bool hasBuyGridPosition = HasGridPositionSide(true);`);
    lines.push(`      bool hasSellGridPosition = HasGridPositionSide(false);`);
    lines.push(`      if(hasBuyGridPosition && !hasSellGridPosition)`);
    lines.push(`      {`);
    lines.push(`         buySignal = GridSpacingSatisfied(true, SymbolInfoDouble(_Symbol, SYMBOL_ASK));`);
    lines.push(`         sellSignal = false;`);
    lines.push(`      }`);
    lines.push(`      else if(hasSellGridPosition && !hasBuyGridPosition)`);
    lines.push(`      {`);
    lines.push(`         sellSignal = GridSpacingSatisfied(false, SymbolInfoDouble(_Symbol, SYMBOL_BID));`);
    lines.push(`         buySignal = false;`);
    lines.push(`      }`);
    lines.push(`      else`);
    lines.push(`      {`);
    lines.push(`         buySignal = false;`);
    lines.push(`         sellSignal = false;`);
    lines.push(`      }`);
    lines.push(`   }`);
  }
  if (flt.trendFilterEnabled) {
    const trendPriceTimeframe = flt.multiTimeframeEnabled ? toMql5Timeframe(flt.higherTimeframe) : '_Period';
    lines.push(`   buySignal  = buySignal && (iClose(_Symbol, ${trendPriceTimeframe}, 1) > TrendFilter_Buf0[1]);`);
    lines.push(`   sellSignal = sellSignal && (iClose(_Symbol, ${trendPriceTimeframe}, 1) < TrendFilter_Buf0[1]);`);
  }

  lines.push(``);
  lines.push(`   double pipPoint = (_Digits == 3 || _Digits == 5) ? (_Point * 10.0) : _Point;`);
  lines.push(`   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);`);
  lines.push(`   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);`);
  lines.push(`   double buySl = CalculateStopLossPrice(true, ask, pipPoint);`);
  lines.push(`   double sellSl = CalculateStopLossPrice(false, bid, pipPoint);`);
  lines.push(`   double buySlDistance = (buySl > 0.0) ? (ask - buySl) : 0.0;`);
  lines.push(`   double sellSlDistance = (sellSl > 0.0) ? (sellSl - bid) : 0.0;`);
  lines.push(`   double buyTpDistance = 0.0;`);
  lines.push(`   double sellTpDistance = 0.0;`);
  if (pm.takeProfitMode === 'RISK_REWARD') {
    lines.push(`   buyTpDistance = buySlDistance * InpTakeProfitValue;`);
    lines.push(`   sellTpDistance = sellSlDistance * InpTakeProfitValue;`);
  } else if (pm.takeProfitMode === 'ATR_MULTIPLE') {
    lines.push(`   buyTpDistance = ExecAtr_Buf0[1] * InpTakeProfitValue;`);
    lines.push(`   sellTpDistance = ExecAtr_Buf0[1] * InpTakeProfitValue;`);
  } else if (pm.takeProfitMode === 'FIXED_PIPS') {
    lines.push(`   buyTpDistance = InpTakeProfitValue * pipPoint;`);
    lines.push(`   sellTpDistance = InpTakeProfitValue * pipPoint;`);
  }
  lines.push(`   if(buySignal)`);
  lines.push(`   {`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`      if(!GridSpacingSatisfied(true, ask)) return;`);
  }
  lines.push(`      double slPoints = (buySlDistance > 0.0) ? (buySlDistance / _Point) : 0.0;`);
  lines.push(`      double lots = CalculatePositionLots(slPoints);`);
  lines.push(`      if(lots <= 0.0) { Print("Entry skipped: configured risk sizing requires a valid stop-loss."); return; }`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`      lots = lots * MathPow(InpGridLotMultiplier, MathMin(openCount, InpGridMaxLevels - 1));`);
  }
  lines.push(`      double remainingExposure = MathMax(0.0, InpMaxExposureLots - openLots);`);
  lines.push(`      double cappedLots = MathMin(lots, remainingExposure);`);
  lines.push(`      if(cappedLots < SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN)) return;`);
  lines.push(`      lots = NormalizeVolume(cappedLots);`);
  lines.push(`      if(lots <= 0.0 || openLots + lots > InpMaxExposureLots) return;`);
  lines.push(`      double tp = (buyTpDistance > 0.0) ? (ask + buyTpDistance) : 0.0;`);
  lines.push(`      CheckStopsLevel(ask, buySl, tp, true);`);
  lines.push(`      trade.Buy(lots, _Symbol, ask, buySl, tp, InpTradeComment);`);
  lines.push(`   }`);
  lines.push(`   else if(sellSignal)`);
  lines.push(`   {`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`      if(!GridSpacingSatisfied(false, bid)) return;`);
  }
  lines.push(`      double slPoints = (sellSlDistance > 0.0) ? (sellSlDistance / _Point) : 0.0;`);
  lines.push(`      double lots = CalculatePositionLots(slPoints);`);
  lines.push(`      if(lots <= 0.0) { Print("Entry skipped: configured risk sizing requires a valid stop-loss."); return; }`);
  if (ea.strategyMode === 'grid' && ea.gridConfig.enabled) {
    lines.push(`      lots = lots * MathPow(InpGridLotMultiplier, MathMin(openCount, InpGridMaxLevels - 1));`);
  }
  lines.push(`      double remainingExposure = MathMax(0.0, InpMaxExposureLots - openLots);`);
  lines.push(`      double cappedLots = MathMin(lots, remainingExposure);`);
  lines.push(`      if(cappedLots < SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN)) return;`);
  lines.push(`      lots = NormalizeVolume(cappedLots);`);
  lines.push(`      if(lots <= 0.0 || openLots + lots > InpMaxExposureLots) return;`);
  lines.push(`      double tp = (sellTpDistance > 0.0) ? (bid - sellTpDistance) : 0.0;`);
  lines.push(`      CheckStopsLevel(bid, sellSl, tp, false);`);
  lines.push(`      trade.Sell(lots, _Symbol, bid, sellSl, tp, InpTradeComment);`);
  lines.push(`   }`);
  lines.push(`}`);
  lines.push(``);

  return lines.join('\n');
}

export function generateMql5FromSpec(spec: StrategySpecification): string {
  if (spec.projectType === 'indicator') {
    return generateIndicatorMql5(spec);
  }
  return generateEaOrStrategyMql5(spec);
}
