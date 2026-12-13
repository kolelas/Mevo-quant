import Ajv2020Import, { type ErrorObject } from 'ajv/dist/2020.js';
import {
  CURRENT_SPEC_SCHEMA_VERSION,
  IndicatorDefinitionSpec,
  InputParameterSpec,
  LogicGroupNode,
  OperandRef,
  RuleTreeNode,
  StrategySpecification,
  TimeframeCode,
} from './types';

type AjvConstructor = new (opts?: Record<string, unknown>) => {
  compile: (schema: unknown) => {
    (data: unknown): boolean;
    errors?: ErrorObject[] | null;
  };
};

const Ajv2020 = ((Ajv2020Import as unknown as { default?: AjvConstructor }).default ??
  Ajv2020Import) as unknown as AjvConstructor;

const TIMEFRAME_ENUM = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'] as const;

const INDICATOR_KIND_ENUM = [
  'EMA',
  'SMA',
  'WMA',
  'ADX',
  'Ichimoku',
  'RSI',
  'CCI',
  'MACD',
  'Stochastic',
  'ATR',
  'BollingerBands',
  'VWAP',
  'TickVolume',
  'SupportResistance',
  'PivotLevels',
  'Fibonacci',
  'PriceAction',
  'CandleCondition',
  'BreakoutCondition',
] as const;

const COMPARISON_OPERATOR_ENUM = [
  'GT',
  'LT',
  'EQ',
  'CROSS_ABOVE',
  'CROSS_BELOW',
  'RISING',
  'FALLING',
  'BETWEEN',
  'VALUE_COMPARE',
] as const;

const LOGIC_OPERATOR_ENUM = ['AND', 'OR', 'NOT'] as const;

export const STRATEGY_SPEC_JSON_SCHEMA_2020_12 = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://mevoquant.io/schemas/strategy-specification/1.0.0.json',
  title: 'MEVO Strategy Lab Specification',
  type: 'object',
  additionalProperties: false,
  required: [
    'schemaVersion',
    'id',
    'projectType',
    'name',
    'description',
    'targetPlatform',
    'languageTarget',
    'symbols',
    'timeframes',
    'primaryTimeframe',
    'direction',
    'inputParameters',
    'indicators',
    'buyEntryRules',
    'sellEntryRules',
    'confirmationRules',
    'exitRules',
    'eaConfig',
    'indicatorBuilder',
    'executionConstraints',
    'sourceAssociations',
  ],
  properties: {
    schemaVersion: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
    id: { type: 'string', minLength: 1, maxLength: 120 },
    projectType: { enum: ['strategy', 'expert-advisor', 'indicator'] },
    name: { type: 'string', minLength: 2, maxLength: 120 },
    description: { type: 'string', maxLength: 2000 },
    targetPlatform: { enum: ['MetaTrader 5'] },
    languageTarget: { enum: ['MQL5'] },
    metadata: {
      type: 'object',
      additionalProperties: false,
      properties: {
        createdAt: { type: 'string', minLength: 1 },
        updatedAt: { type: 'string', minLength: 1 },
        author: { type: 'string', maxLength: 120 },
        tags: {
          type: 'array',
          items: { type: 'string', minLength: 1, maxLength: 64 },
        },
      },
    },
    symbols: {
      type: 'array',
      minItems: 1,
      items: { type: 'string', pattern: '^[A-Za-z0-9._#-]{2,24}$' },
    },
    timeframes: {
      type: 'array',
      minItems: 1,
      items: { $ref: '#/$defs/timeframe' },
    },
    primaryTimeframe: { $ref: '#/$defs/timeframe' },
    direction: { enum: ['LONG_ONLY', 'SHORT_ONLY', 'BOTH'] },
    inputParameters: {
      type: 'array',
      items: { $ref: '#/$defs/inputParameter' },
    },
    indicators: {
      type: 'array',
      items: { $ref: '#/$defs/indicatorDefinition' },
    },
    buyEntryRules: { $ref: '#/$defs/logicGroupNode' },
    sellEntryRules: { $ref: '#/$defs/logicGroupNode' },
    confirmationRules: { $ref: '#/$defs/logicGroupNode' },
    exitRules: { $ref: '#/$defs/logicGroupNode' },
    eaConfig: { $ref: '#/$defs/eaConfig' },
    indicatorBuilder: { $ref: '#/$defs/indicatorBuilder' },
    executionConstraints: { $ref: '#/$defs/executionConstraints' },
    sourceAssociations: { $ref: '#/$defs/sourceAssociations' },
  },
  $defs: {
    timeframe: {
      type: 'string',
      enum: TIMEFRAME_ENUM,
    },
    indicatorKind: {
      type: 'string',
      enum: INDICATOR_KIND_ENUM,
    },
    parameterRange: {
      type: 'object',
      additionalProperties: false,
      required: ['min', 'max', 'step', 'optimizable'],
      properties: {
        min: { type: 'number' },
        max: { type: 'number' },
        step: { type: 'number', exclusiveMinimum: 0 },
        optimizable: { type: 'boolean' },
      },
    },
    inputParameter: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'name', 'label', 'type', 'value'],
      properties: {
        id: { type: 'string', minLength: 1 },
        name: { type: 'string', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
        label: { type: 'string', minLength: 1, maxLength: 120 },
        type: { enum: ['int', 'double', 'bool', 'string', 'timeframe'] },
        value: { type: ['number', 'boolean', 'string'] },
        range: { $ref: '#/$defs/parameterRange' },
        description: { type: 'string', maxLength: 500 },
      },
    },
    indicatorDefinition: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'kind', 'label', 'timeframe', 'params', 'outputBuffers'],
      properties: {
        id: { type: 'string', minLength: 1 },
        kind: { $ref: '#/$defs/indicatorKind' },
        label: { type: 'string', minLength: 1, maxLength: 120 },
        timeframe: { enum: [...TIMEFRAME_ENUM, 'CURRENT'] },
        symbol: { type: 'string', pattern: '^[A-Za-z0-9._#-]{2,24}$' },
        params: {
          type: 'object',
          additionalProperties: { type: ['number', 'string', 'boolean'] },
        },
        outputBuffers: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', minLength: 1 },
        },
      },
    },
    operandRef: {
      type: 'object',
      additionalProperties: false,
      required: ['kind'],
      properties: {
        kind: { enum: ['indicator', 'price', 'constant', 'input'] },
        indicatorId: { type: 'string', minLength: 1 },
        buffer: { type: 'string', minLength: 1 },
        priceField: { enum: ['CLOSE', 'OPEN', 'HIGH', 'LOW'] },
        constantValue: { type: 'number' },
        inputName: { type: 'string', pattern: '^[A-Za-z_][A-Za-z0-9_]*$' },
        shift: { type: 'integer', minimum: 0, maximum: 500 },
      },
    },
    conditionExpression: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'nodeType', 'operator', 'left', 'label'],
      properties: {
        id: { type: 'string', minLength: 1 },
        nodeType: { const: 'comparison' },
        operator: { enum: COMPARISON_OPERATOR_ENUM },
        left: { $ref: '#/$defs/operandRef' },
        right: { $ref: '#/$defs/operandRef' },
        upperBound: { $ref: '#/$defs/operandRef' },
        conditionKind: { enum: ['CANDLE_PATTERN', 'DONCHIAN_BREAKOUT'] },
        conditionParams: {
          type: 'object',
          additionalProperties: { type: ['number', 'string', 'boolean'] },
        },
        label: { type: 'string', minLength: 1, maxLength: 200 },
      },
      allOf: [
        {
          if: {
            properties: { conditionKind: { const: 'CANDLE_PATTERN' } },
            required: ['conditionKind'],
          },
          then: {
            required: ['conditionParams'],
            properties: {
              conditionParams: {
                type: 'object',
                required: ['pattern'],
                properties: {
                  pattern: {
                    enum: [
                      'BULLISH_ENGULFING',
                      'BEARISH_ENGULFING',
                      'BULLISH_PIN',
                      'BULLISH_BODY',
                    ],
                  },
                },
              },
            },
          },
        },
        {
          if: {
            properties: { conditionKind: { const: 'DONCHIAN_BREAKOUT' } },
            required: ['conditionKind'],
          },
          then: {
            required: ['conditionParams'],
            properties: {
              conditionParams: {
                type: 'object',
                required: ['lookbackBars', 'direction'],
                properties: {
                  lookbackBars: { type: 'integer', minimum: 2, maximum: 500 },
                  direction: { enum: ['HIGH_BREAK', 'LOW_BREAK'] },
                },
              },
            },
          },
        },
      ],
    },
    logicGroupNode: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'nodeType', 'operator', 'children'],
      properties: {
        id: { type: 'string', minLength: 1 },
        nodeType: { const: 'group' },
        operator: { enum: LOGIC_OPERATOR_ENUM },
        label: { type: 'string', maxLength: 200 },
        children: {
          type: 'array',
          items: {
            oneOf: [{ $ref: '#/$defs/logicGroupNode' }, { $ref: '#/$defs/conditionExpression' }],
          },
        },
      },
    },
    positionManagement: {
      type: 'object',
      additionalProperties: false,
      required: [
        'stopLossMode',
        'stopLossValue',
        'takeProfitMode',
        'takeProfitValue',
        'trailingStopEnabled',
        'trailingStartPips',
        'trailingStepPips',
        'breakEvenEnabled',
        'breakEvenTriggerPips',
        'breakEvenOffsetPips',
        'partialCloseEnabled',
        'partialClosePercent',
        'partialCloseTriggerPips',
        'maxOpenPositions',
      ],
      properties: {
        stopLossMode: { enum: ['NONE', 'FIXED_PIPS', 'ATR_MULTIPLE', 'SWING'] },
        stopLossValue: { type: 'number', minimum: 0 },
        swingLookbackBars: { type: 'integer', minimum: 2, maximum: 500 },
        takeProfitMode: { enum: ['NONE', 'FIXED_PIPS', 'RISK_REWARD', 'ATR_MULTIPLE'] },
        takeProfitValue: { type: 'number', minimum: 0 },
        trailingStopEnabled: { type: 'boolean' },
        trailingStartPips: { type: 'number', minimum: 0 },
        trailingStepPips: { type: 'number', minimum: 0 },
        breakEvenEnabled: { type: 'boolean' },
        breakEvenTriggerPips: { type: 'number', minimum: 0 },
        breakEvenOffsetPips: { type: 'number', minimum: 0 },
        partialCloseEnabled: { type: 'boolean' },
        partialClosePercent: { type: 'number', minimum: 0, maximum: 100 },
        partialCloseTriggerPips: { type: 'number', minimum: 0 },
        maxOpenPositions: { type: 'integer', minimum: 1, maximum: 100 },
      },
    },
    riskManagement: {
      type: 'object',
      additionalProperties: false,
      required: [
        'sizingMode',
        'fixedLots',
        'riskPercentPerTrade',
        'equityPerLotUnit',
        'maxTotalExposureLots',
        'maxDailyLossPercent',
        'maxOverallDrawdownPercent',
      ],
      properties: {
        sizingMode: { enum: ['FIXED_LOTS', 'PERCENT_RISK', 'EQUITY_RATIO'] },
        fixedLots: { type: 'number', minimum: 0.001, maximum: 1000 },
        riskPercentPerTrade: { type: 'number', minimum: 0.01, maximum: 100 },
        equityPerLotUnit: { type: 'number', minimum: 1 },
        maxTotalExposureLots: { type: 'number', minimum: 0.01, maximum: 5000 },
        maxDailyLossPercent: { type: 'number', minimum: 0.1, maximum: 100 },
        maxOverallDrawdownPercent: { type: 'number', minimum: 0.1, maximum: 100 },
      },
    },
    tradingFilters: {
      type: 'object',
      additionalProperties: false,
      required: [
        'sessionEnabled',
        'sessionStartHourUtc',
        'sessionEndHourUtc',
        'maxSpreadPoints',
        'volatilityFilterEnabled',
        'minAtrValue',
        'maxAtrValue',
        'newsFilterEnabled',
        'newsWindowMinutesBefore',
        'newsWindowMinutesAfter',
        'trendFilterEnabled',
        'trendFilterPeriod',
        'multiTimeframeEnabled',
        'higherTimeframe',
        'multiSymbolList',
      ],
      properties: {
        sessionEnabled: { type: 'boolean' },
        sessionStartHourUtc: { type: 'integer', minimum: 0, maximum: 23 },
        sessionEndHourUtc: { type: 'integer', minimum: 0, maximum: 23 },
        maxSpreadPoints: { type: 'number', minimum: 0 },
        volatilityFilterEnabled: { type: 'boolean' },
        minAtrValue: { type: 'number', minimum: 0 },
        maxAtrValue: { type: 'number', minimum: 0 },
        newsFilterEnabled: { type: 'boolean' },
        newsWindowMinutesBefore: { type: 'integer', minimum: 0, maximum: 1440 },
        newsWindowMinutesAfter: { type: 'integer', minimum: 0, maximum: 1440 },
        trendFilterEnabled: { type: 'boolean' },
        trendFilterPeriod: { type: 'integer', minimum: 1, maximum: 1000 },
        multiTimeframeEnabled: { type: 'boolean' },
        higherTimeframe: { $ref: '#/$defs/timeframe' },
        multiSymbolList: {
          type: 'array',
          items: { type: 'string', pattern: '^[A-Za-z0-9._#-]{2,24}$' },
        },
      },
    },
    gridConfig: {
      type: 'object',
      additionalProperties: false,
      required: [
        'enabled',
        'gridStepPoints',
        'maxGridLevels',
        'lotMultiplier',
        'equityCircuitBreakerPercent',
      ],
      properties: {
        enabled: { type: 'boolean' },
        gridStepPoints: { type: 'number', minimum: 1 },
        maxGridLevels: { type: 'integer', minimum: 1, maximum: 100 },
        lotMultiplier: { type: 'number', minimum: 1, maximum: 10 },
        equityCircuitBreakerPercent: { type: 'number', minimum: 0.1, maximum: 100 },
      },
    },
    eaConfig: {
      type: 'object',
      additionalProperties: false,
      required: [
        'strategyMode',
        'magicNumber',
        'comment',
        'allowMultipleEntries',
        'requireEntryConfirmation',
        'positionManagement',
        'riskManagement',
        'filters',
        'gridConfig',
      ],
      properties: {
        strategyMode: { enum: ['directional', 'grid'] },
        magicNumber: { type: 'integer', minimum: 0 },
        comment: { type: 'string', maxLength: 64 },
        allowMultipleEntries: { type: 'boolean' },
        requireEntryConfirmation: { type: 'boolean' },
        positionManagement: { $ref: '#/$defs/positionManagement' },
        riskManagement: { $ref: '#/$defs/riskManagement' },
        filters: { $ref: '#/$defs/tradingFilters' },
        gridConfig: { $ref: '#/$defs/gridConfig' },
      },
    },
    indicatorBuffer: {
      type: 'object',
      additionalProperties: false,
      required: ['index', 'name', 'plotType', 'colorHex', 'lineWidth', 'style'],
      properties: {
        index: { type: 'integer', minimum: 0, maximum: 511 },
        name: { type: 'string', minLength: 1, maxLength: 64 },
        plotType: { enum: ['LINE', 'HISTOGRAM', 'ARROW'] },
        colorHex: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$' },
        lineWidth: { type: 'integer', minimum: 1, maximum: 5 },
        style: { enum: ['SOLID', 'DASH', 'DOT'] },
        formulaExpression: { type: 'string', maxLength: 1000 },
      },
    },
    indicatorAlert: {
      type: 'object',
      additionalProperties: false,
      required: ['enabled', 'triggerCondition', 'thresholdValue', 'message'],
      properties: {
        enabled: { type: 'boolean' },
        triggerCondition: { enum: ['CROSS_ZERO', 'THRESHOLD_ABOVE', 'THRESHOLD_BELOW', 'BUFFER_CROSS'] },
        thresholdValue: { type: 'number' },
        message: { type: 'string', maxLength: 200 },
      },
    },
    indicatorBuilder: {
      type: 'object',
      additionalProperties: false,
      required: [
        'separateWindow',
        'formulaExpression',
        'baseSourceKind',
        'buffers',
        'alerts',
        'mtfEnabled',
        'mtfTimeframe',
      ],
      properties: {
        separateWindow: { type: 'boolean' },
        formulaExpression: { type: 'string', maxLength: 1000 },
        baseSourceKind: { $ref: '#/$defs/indicatorKind' },
        buffers: {
          type: 'array',
          items: { $ref: '#/$defs/indicatorBuffer' },
        },
        alerts: { $ref: '#/$defs/indicatorAlert' },
        mtfEnabled: { type: 'boolean' },
        mtfTimeframe: { $ref: '#/$defs/timeframe' },
      },
    },
    executionConstraints: {
      type: 'object',
      additionalProperties: false,
      required: ['slippagePoints', 'checkVolumeStep', 'checkStopsLevel', 'barCloseOnly'],
      properties: {
        slippagePoints: { type: 'integer', minimum: 0, maximum: 5000 },
        checkVolumeStep: { type: 'boolean' },
        checkStopsLevel: { type: 'boolean' },
        barCloseOnly: { type: 'boolean' },
      },
    },
    sourceAssociations: {
      type: 'object',
      additionalProperties: false,
      required: ['entryFilePath', 'lastSyncedSpecHash'],
      properties: {
        entryFilePath: { type: 'string', minLength: 1, maxLength: 260 },
        lastSyncedSpecHash: { type: 'string', maxLength: 120 },
        syncState: { enum: ['IN_SYNC', 'DRIFT_DETECTED', 'UNGENERATED'] },
        lastSyncedAt: { type: 'string', minLength: 1 },
      },
    },
  },
} as const;

const ajv2020 = new Ajv2020({ allErrors: true, strict: false });
const compiledSchemaValidator = ajv2020.compile(STRATEGY_SPEC_JSON_SCHEMA_2020_12);

const VALID_TIMEFRAMES = new Set<TimeframeCode>(TIMEFRAME_ENUM);
const BINARY_OPERATORS = new Set(['GT', 'LT', 'EQ', 'CROSS_ABOVE', 'CROSS_BELOW', 'VALUE_COMPARE']);

export interface SchemaValidationError {
  path: string;
  message: string;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: SchemaValidationError[];
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function stripUndefinedProps(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedProps(item));
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedProps(v);
      }
    }
    return out;
  }
  return value;
}

function formatAjvPath(instancePath: string, missingProp?: string): string {
  const base = instancePath ? `$${instancePath.replace(/\//g, '.').replace(/\.(\d+)/g, '[$1]')}` : '$';
  return missingProp ? `${base}.${missingProp}` : base;
}

function collectNonFiniteNumbers(value: unknown, path: string, errors: SchemaValidationError[]): void {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      errors.push({ path, message: 'Numeric value must be finite (cannot be NaN or Infinity).' });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectNonFiniteNumbers(item, `${path}[${idx}]`, errors));
    return;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      collectNonFiniteNumbers(v, `${path}.${k}`, errors);
    }
  }
}

function validateIndicatorParameters(
  ind: IndicatorDefinitionSpec,
  idx: number,
  errors: SchemaValidationError[]
): void {
  const basePath = `$.indicators[${idx}].params`;
  const params = isPlainObject(ind.params) ? ind.params : {};

  const checkNumRange = (key: string, min: number, max: number, integer = false): number | null => {
    const raw = params[key];
    if (raw === undefined) return null;
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      errors.push({ path: `${basePath}.${key}`, message: `${ind.kind} parameter "${key}" must be a finite number.` });
      return null;
    }
    if (integer && !Number.isInteger(raw)) {
      errors.push({ path: `${basePath}.${key}`, message: `${ind.kind} parameter "${key}" must be an integer.` });
      return null;
    }
    if (raw < min || raw > max) {
      errors.push({
        path: `${basePath}.${key}`,
        message: `${ind.kind} parameter "${key}" (${raw}) must be between ${min} and ${max}.`,
      });
      return null;
    }
    return raw;
  };

  if (params.appliedPrice !== undefined) {
    const allowedAppliedPrices = new Set([
      'PRICE_CLOSE', 'PRICE_OPEN', 'PRICE_HIGH', 'PRICE_LOW',
      'PRICE_MEDIAN', 'PRICE_TYPICAL', 'PRICE_WEIGHTED',
    ]);
    if (typeof params.appliedPrice !== 'string' || !allowedAppliedPrices.has(params.appliedPrice)) {
      errors.push({
        path: `${basePath}.appliedPrice`,
        message: `${ind.kind} appliedPrice must be one of: ${[...allowedAppliedPrices].join(', ')}.`,
      });
    }
  }

  if (['EMA', 'SMA', 'WMA', 'ADX', 'RSI', 'CCI', 'ATR', 'BollingerBands'].includes(ind.kind)) {
    if (params.period === undefined) {
      errors.push({ path: `${basePath}.period`, message: `${ind.kind} requires a "period" parameter.` });
    } else {
      checkNumRange('period', 1, 1000, true);
    }
  }

  checkNumRange('shift', 0, 100, true);

  if (ind.kind === 'MACD') {
    const fast = checkNumRange('fastEma', 1, 500, true);
    const slow = checkNumRange('slowEma', 2, 1000, true);
    checkNumRange('signalPeriod', 1, 200, true);
    if (fast !== null && slow !== null && fast >= slow) {
      errors.push({
        path: basePath,
        message: `MACD fastEma (${fast}) must be strictly smaller than slowEma (${slow}).`,
      });
    }
  }

  if (ind.kind === 'Ichimoku') {
    const tenkan = checkNumRange('tenkan', 1, 200, true);
    const kijun = checkNumRange('kijun', 1, 400, true);
    checkNumRange('senkou', 1, 600, true);
    if (tenkan !== null && kijun !== null && tenkan > kijun) {
      errors.push({
        path: basePath,
        message: `Ichimoku tenkan (${tenkan}) must not exceed kijun (${kijun}).`,
      });
    }
  }

  if (ind.kind === 'Stochastic') {
    checkNumRange('kPeriod', 1, 200, true);
    checkNumRange('dPeriod', 1, 200, true);
    checkNumRange('slowing', 1, 100, true);
  }

  if (ind.kind === 'BollingerBands') {
    if (params.deviation !== undefined) {
      checkNumRange('deviation', 0.1, 10, false);
    }
  }

  if (['VWAP', 'TickVolume', 'SupportResistance', 'Fibonacci'].includes(ind.kind)) {
    if (params.lookbackBars !== undefined) {
      checkNumRange('lookbackBars', 2, 2000, true);
    }
  }

  const bufferSet = new Set<string>();
  ind.outputBuffers.forEach((buf, bIdx) => {
    const normalized = typeof buf === 'string' ? buf.trim().toLowerCase() : '';
    if (!normalized) {
      errors.push({
        path: `$.indicators[${idx}].outputBuffers[${bIdx}]`,
        message: `Output buffer names on indicator "${ind.id}" cannot be blank.`,
      });
      return;
    }
    if (bufferSet.has(normalized)) {
      errors.push({
        path: `$.indicators[${idx}].outputBuffers[${bIdx}]`,
        message: `Duplicate output buffer "${buf}" on indicator "${ind.id}" (names are compared without case or surrounding whitespace).`,
      });
    }
    bufferSet.add(normalized);
  });
}

function validateOperand(
  operand: OperandRef,
  path: string,
  indicatorMap: Map<string, IndicatorDefinitionSpec>,
  inputNames: Set<string>,
  errors: SchemaValidationError[]
): void {
  if (!isPlainObject(operand)) {
    return;
  }
  if (operand.kind === 'indicator') {
    if (!operand.indicatorId) {
      errors.push({ path: `${path}.indicatorId`, message: 'Indicator operand must specify indicatorId.' });
      return;
    }
    const targetInd = indicatorMap.get(operand.indicatorId);
    if (!targetInd) {
      errors.push({
        path: `${path}.indicatorId`,
        message: `Operand references non-existent indicator "${operand.indicatorId}".`,
      });
      return;
    }
    if (typeof operand.buffer !== 'string' || !operand.buffer.trim()) {
      errors.push({
        path: `${path}.buffer`,
        message: `Indicator operand for "${operand.indicatorId}" must specify an output buffer.`,
      });
    } else if (!targetInd.outputBuffers.includes(operand.buffer)) {
      errors.push({
        path: `${path}.buffer`,
        message: `Buffer "${operand.buffer}" does not exist on indicator "${operand.indicatorId}" (available: ${targetInd.outputBuffers.join(', ')}).`,
      });
    }
    return;
  }

  if (operand.kind === 'price') {
    if (!operand.priceField) {
      errors.push({ path: `${path}.priceField`, message: 'Price operand must specify priceField (CLOSE, OPEN, HIGH, LOW).' });
    }
    return;
  }

  if (operand.kind === 'constant') {
    if (typeof operand.constantValue !== 'number' || !Number.isFinite(operand.constantValue)) {
      errors.push({ path: `${path}.constantValue`, message: 'Constant operand must specify a finite numeric constantValue.' });
    }
    return;
  }

  if (operand.kind === 'input') {
    if (!operand.inputName) {
      errors.push({ path: `${path}.inputName`, message: 'Input operand must specify inputName.' });
    } else if (!inputNames.has(operand.inputName)) {
      errors.push({
        path: `${path}.inputName`,
        message: `Input operand references undefined input parameter "${operand.inputName}".`,
      });
    }
  }
}

function validateRuleTreeSemantics(
  node: RuleTreeNode,
  path: string,
  depth: number,
  indicatorMap: Map<string, IndicatorDefinitionSpec>,
  inputNames: Set<string>,
  errors: SchemaValidationError[]
): void {
  if (!isPlainObject(node)) {
    return;
  }
  if (node.nodeType === 'group') {
    if (!Array.isArray(node.children)) {
      return;
    }
    if (depth > 0 && node.children.length === 0) {
      errors.push({
        path: `${path}.children`,
        message: `Nested ${node.operator} group cannot be empty.`,
      });
    }
    if (node.operator === 'NOT' && node.children.length !== 1) {
      errors.push({
        path: `${path}.children`,
        message: `NOT group must wrap exactly 1 child rule (found ${node.children.length}).`,
      });
    }
    node.children.forEach((child, idx) => {
      validateRuleTreeSemantics(
        child,
        `${path}.children[${idx}]`,
        depth + 1,
        indicatorMap,
        inputNames,
        errors
      );
    });
    return;
  }

  if (node.nodeType !== 'comparison') {
    return;
  }

  if (isPlainObject(node.left)) {
    validateOperand(node.left, `${path}.left`, indicatorMap, inputNames, errors);
  }

  if (BINARY_OPERATORS.has(node.operator)) {
    if (!isPlainObject(node.right)) {
      errors.push({
        path: `${path}.right`,
        message: `Comparison operator "${node.operator}" requires a right operand.`,
      });
    } else {
      validateOperand(node.right, `${path}.right`, indicatorMap, inputNames, errors);
    }
  } else if (node.operator === 'BETWEEN') {
    if (!isPlainObject(node.right)) {
      errors.push({ path: `${path}.right`, message: 'BETWEEN operator requires a lower-bound right operand.' });
    } else {
      validateOperand(node.right, `${path}.right`, indicatorMap, inputNames, errors);
    }
    if (!isPlainObject(node.upperBound)) {
      errors.push({ path: `${path}.upperBound`, message: 'BETWEEN operator requires an upperBound operand.' });
    } else {
      validateOperand(node.upperBound, `${path}.upperBound`, indicatorMap, inputNames, errors);
    }
    if (
      isPlainObject(node.right) &&
      isPlainObject(node.upperBound) &&
      node.right.kind === 'constant' &&
      node.upperBound.kind === 'constant' &&
      typeof node.right.constantValue === 'number' &&
      typeof node.upperBound.constantValue === 'number' &&
      node.right.constantValue > node.upperBound.constantValue
    ) {
      errors.push({
        path,
        message: `BETWEEN lower bound (${node.right.constantValue}) cannot exceed upper bound (${node.upperBound.constantValue}).`,
      });
    }
  } else if (isPlainObject(node.right)) {
    validateOperand(node.right, `${path}.right`, indicatorMap, inputNames, errors);
  }
}

function validateFormulaSyntax(formula: string): string | null {
  const trimmed = formula.trim();
  if (!trimmed) {
    return 'Custom indicator calculation formulaExpression cannot be empty.';
  }
  if (/[;{}]/.test(trimmed)) {
    return 'Formula expression cannot contain statement terminators or block braces.';
  }
  let balance = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '(') balance += 1;
    if (ch === ')') balance -= 1;
    if (balance < 0) return 'Formula expression contains an unmatched closing parenthesis ")".';
  }
  if (balance !== 0) {
    return 'Formula expression contains an unclosed opening parenthesis "(".';
  }
  if (/\(\s*\)/.test(trimmed)) {
    return 'Formula expression contains empty parentheses "()".';
  }
  // Only documented input series and pure math functions are supported.
  const allowedVariables = new Set(['iRSI_Val', 'RsiValue', 'FastValue', 'SlowValue', 'MtfValue']);
  const allowedFunctions = new Set(['MathAbs', 'MathMax', 'MathMin', 'MathPow', 'MathSqrt', 'MathLog', 'MathExp']);
  const tokens = trimmed.match(/[A-Za-z_][A-Za-z0-9_]*|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[^\s]/g) ?? [];
  const reconstructed = tokens.join('');
  if (reconstructed !== trimmed.replace(/\s+/g, '')) return 'Formula contains unsupported characters or tokens.';
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (/^[A-Za-z_]/.test(token)) {
      if (allowedVariables.has(token)) continue;
      if (allowedFunctions.has(token) && tokens[i + 1] === '(') continue;
      return 'Unsupported formula identifier: ' + token + '. Use iRSI_Val, RsiValue, FastValue, SlowValue, MtfValue, or a supported Math function.';
    }
    const isNumber = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token);
    const isOperator = new Set(['(', ')', '+', '-', '*', '/', '%', ',']).has(token);
    if (!isNumber && !isOperator) return 'Unsupported formula token: ' + token + '.';
  }
  if (new Set(['+', '-', '*', '/', '%', ',', '(']).has(tokens[tokens.length - 1])) {
    return 'Formula expression ends abruptly with an incomplete operator or delimiter.';
  }
  return null;
}

export function validateSpecAgainstSchema(spec: unknown): SchemaValidationResult {
  const errors: SchemaValidationError[] = [];

  if (!isPlainObject(spec)) {
    return { valid: false, errors: [{ path: '$', message: 'Specification must be a JSON object.' }] };
  }

  collectNonFiniteNumbers(spec, '$', errors);

  const normalizedForSchema = stripUndefinedProps(spec);
  const ajvValid = compiledSchemaValidator(normalizedForSchema);
  if (!ajvValid && compiledSchemaValidator.errors) {
    for (const err of compiledSchemaValidator.errors) {
      if (err.keyword === 'oneOf' && err.instancePath.includes('children')) {
        continue;
      }
      const missingProp =
        typeof err.params?.missingProperty === 'string' ? err.params.missingProperty : undefined;
      errors.push({
        path: formatAjvPath(err.instancePath, missingProp),
        message: err.message ? `${err.message}.` : 'Schema constraint violation.',
      });
    }
  }

  const typed = normalizedForSchema as Partial<StrategySpecification>;

  // Version check: Module 1 supports v1.0.x only (future versions rejected cleanly)
  if (typeof typed.schemaVersion === 'string' && /^\d+\.\d+\.\d+$/.test(typed.schemaVersion)) {
    const [majorStr, minorStr] = typed.schemaVersion.split('.');
    const expectedMajor = CURRENT_SPEC_SCHEMA_VERSION.split('.')[0];
    if (majorStr !== expectedMajor || Number(minorStr) > 0) {
      errors.push({
        path: '$.schemaVersion',
        message: `Unsupported specification schemaVersion "${typed.schemaVersion}". Expected compatible v${CURRENT_SPEC_SCHEMA_VERSION}.`,
      });
    }
  }

  if (typeof typed.name === 'string' && typed.name.length >= 2 && typed.name.trim().length < 2) {
    errors.push({ path: '$.name', message: 'name must contain at least 2 non-whitespace characters.' });
  }

  // Symbols & timeframes consistency
  if (Array.isArray(typed.symbols)) {
    const seenSymbols = new Set<string>();
    typed.symbols.forEach((sym, idx) => {
      if (typeof sym !== 'string') return;
      const key = sym.trim().toUpperCase();
      if (seenSymbols.has(key)) {
        errors.push({ path: `$.symbols[${idx}]`, message: `Duplicate symbol "${sym}" in symbols.` });
      }
      seenSymbols.add(key);
    });
  }

  const seenTf = new Set<TimeframeCode>();
  if (Array.isArray(typed.timeframes)) {
    typed.timeframes.forEach((tf, idx) => {
      if (seenTf.has(tf)) {
        errors.push({ path: `$.timeframes[${idx}]`, message: `Duplicate timeframe "${tf}" in timeframes.` });
      }
      seenTf.add(tf);
    });

    if (
      typeof typed.primaryTimeframe === 'string' &&
      VALID_TIMEFRAMES.has(typed.primaryTimeframe as TimeframeCode) &&
      !seenTf.has(typed.primaryTimeframe)
    ) {
      errors.push({
        path: '$.primaryTimeframe',
        message: `primaryTimeframe "${typed.primaryTimeframe}" must be included in supported timeframes [${typed.timeframes.join(', ')}].`,
      });
    }
  }

  // Input parameters uniqueness, value type, and range check
  const seenParamIds = new Set<string>();
  const seenParamNames = new Set<string>();
  const seenMql5InputIdentifiers = new Map<string, string>();
  if (Array.isArray(typed.inputParameters)) {
    typed.inputParameters.forEach((param: InputParameterSpec, idx) => {
      if (!isPlainObject(param)) return;
      if (typeof param.id === 'string') {
        if (seenParamIds.has(param.id)) {
          errors.push({ path: `$.inputParameters[${idx}].id`, message: `Duplicate input parameter ID "${param.id}".` });
        }
        seenParamIds.add(param.id);
      }

      if (typeof param.name === 'string') {
        if (seenParamNames.has(param.name)) {
          errors.push({ path: `$.inputParameters[${idx}].name`, message: `Duplicate input parameter name "${param.name}".` });
        }
        seenParamNames.add(param.name);

        // Generated input identifiers are consumed by both declarations and rule expressions.
        // Reject collisions rather than silently suffixing a declaration and leaving operands
        // pointed at a different identifier.
        const normalizedIdentifier = param.name.toLowerCase();
        const previousIdentifier = seenMql5InputIdentifiers.get(normalizedIdentifier);
        if (previousIdentifier) {
          errors.push({
            path: `$.inputParameters[${idx}].name`,
            message: `Input parameter name "${param.name}" collides with "${previousIdentifier}" after case normalization for MQL5 generation.`,
          });
        } else {
          seenMql5InputIdentifiers.set(normalizedIdentifier, param.name);
        }
        if (normalizedIdentifier === 'inpenablealerts') {
          errors.push({
            path: `$.inputParameters[${idx}].name`,
            message: 'Input parameter name "InpEnableAlerts" is reserved by the generated indicator alert control.',
          });
        }
      }

      if (param.type === 'int' && (typeof param.value !== 'number' || !Number.isFinite(param.value) || !Number.isInteger(param.value))) {
        errors.push({ path: `$.inputParameters[${idx}].value`, message: `Parameter "${param.name}" of type "int" requires an integer value.` });
      } else if (param.type === 'double' && (typeof param.value !== 'number' || !Number.isFinite(param.value))) {
        errors.push({ path: `$.inputParameters[${idx}].value`, message: `Parameter "${param.name}" of type "double" requires a finite numeric value.` });
      } else if (param.type === 'bool' && typeof param.value !== 'boolean') {
        errors.push({ path: `$.inputParameters[${idx}].value`, message: `Parameter "${param.name}" of type "bool" requires a boolean value.` });
      } else if (param.type === 'string' && typeof param.value !== 'string') {
        errors.push({ path: `$.inputParameters[${idx}].value`, message: `Parameter "${param.name}" of type "string" requires a string value.` });
      } else if (param.type === 'timeframe' && !VALID_TIMEFRAMES.has(param.value as TimeframeCode)) {
        errors.push({ path: `$.inputParameters[${idx}].value`, message: `Parameter "${param.name}" requires a valid timeframe code.` });
      }

      if (isPlainObject(param.range)) {
        const { min, max, step } = param.range;
        if (
          typeof min === 'number' && typeof max === 'number' &&
          typeof step === 'number' && step > 0 && min <= max &&
          typeof param.value === 'number' && Number.isFinite(param.value)
        ) {
          const stepsFromMin = (param.value - min) / step;
          if (Math.abs(stepsFromMin - Math.round(stepsFromMin)) > 1e-8) {
            errors.push({
              path: `$.inputParameters[${idx}].value`,
              message: `Parameter "${param.name}" value must align with range step ${step} from minimum ${min}.`,
            });
          }
        }
        if (typeof param.range.min === 'number' && typeof param.range.max === 'number' && param.range.min > param.range.max) {
          errors.push({
            path: `$.inputParameters[${idx}].range`,
            message: `Parameter "${param.name}" range.min (${param.range.min}) cannot exceed range.max (${param.range.max}).`,
          });
        }
        if (
          typeof param.value === 'number' &&
          typeof param.range.min === 'number' &&
          typeof param.range.max === 'number' &&
          (param.value < param.range.min || param.value > param.range.max)
        ) {
          errors.push({
            path: `$.inputParameters[${idx}].value`,
            message: `Parameter "${param.name}" value (${param.value}) lies outside [${param.range.min}, ${param.range.max}].`,
          });
        }
      }
    });
  }

  // Indicators uniqueness & parameter validation
  const indicatorMap = new Map<string, IndicatorDefinitionSpec>();
  const generatedIndicatorIdentifiers = new Map<string, string>();
  if (Array.isArray(typed.indicators)) {
    typed.indicators.forEach((ind, idx) => {
      if (!isPlainObject(ind) || typeof ind.id !== 'string' || !Array.isArray(ind.outputBuffers)) return;
      if (indicatorMap.has(ind.id)) {
        errors.push({ path: `$.indicators[${idx}].id`, message: `Duplicate indicator ID "${ind.id}".` });
      }
      const sanitizedId = ind.id.replace(/[^A-Za-z0-9_]/g, '_');
      const generatedId = /^[A-Za-z_]/.test(sanitizedId) ? sanitizedId : `id_${sanitizedId}`;
      const previousId = generatedIndicatorIdentifiers.get(generatedId);
      if (previousId && previousId !== ind.id) {
        errors.push({
          path: `$.indicators[${idx}].id`,
          message: `Indicator ID "${ind.id}" collides with "${previousId}" after MQL5 identifier sanitization (both become "${generatedId}"). Choose a distinct ID.`,
        });
      } else {
        generatedIndicatorIdentifiers.set(generatedId, ind.id);
      }
      indicatorMap.set(ind.id, ind);
      validateIndicatorParameters(ind, idx, errors);
    });
  }

  // Indicator-builder consistency: generated MQL5 maps buffers by array position,
  // so the stored index must match the emitted SetIndexBuffer/plot index.
  if (isPlainObject(typed.indicatorBuilder)) {
    const builder = typed.indicatorBuilder;
    const nativeHandleKinds = new Set([
      'EMA', 'SMA', 'WMA', 'ADX', 'Ichimoku', 'RSI', 'CCI',
      'MACD', 'Stochastic', 'ATR', 'BollingerBands',
    ]);
    if (typeof builder.baseSourceKind === 'string' && !nativeHandleKinds.has(builder.baseSourceKind)) {
      errors.push({
        path: '$.indicatorBuilder.baseSourceKind',
        message: `Base source "${builder.baseSourceKind}" is not yet supported by the generated native indicator-handle path. Choose a supported native indicator source.`,
      });
    }
    if (builder.mtfEnabled === true &&
      typeof typed.primaryTimeframe === 'string' &&
      typeof builder.mtfTimeframe === 'string') {
      const primaryRank = TIMEFRAME_ENUM.indexOf(typed.primaryTimeframe as typeof TIMEFRAME_ENUM[number]);
      const mtfRank = TIMEFRAME_ENUM.indexOf(builder.mtfTimeframe as typeof TIMEFRAME_ENUM[number]);
      if (primaryRank >= 0 && mtfRank >= 0 && mtfRank <= primaryRank) {
        errors.push({
          path: '$.indicatorBuilder.mtfTimeframe',
          message: `MTF timeframe "${builder.mtfTimeframe}" must be higher than primary timeframe "${typed.primaryTimeframe}" to prevent lower/equal-timeframe mapping.`,
        });
      }
    }
    if (Array.isArray(builder.buffers)) {
      if (builder.buffers.length < 1) {
        errors.push({
          path: '$.indicatorBuilder.buffers',
          message: 'At least one indicator output buffer is required.',
        });
      }
      const seenBufferIndexes = new Set<number>();
      const seenBufferNames = new Set<string>();
      builder.buffers.forEach((buffer, idx) => {
        if (!isPlainObject(buffer)) return;
        if (typeof buffer.index === 'number') {
          if (seenBufferIndexes.has(buffer.index)) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].index`,
              message: `Duplicate indicator buffer index "${buffer.index}".`,
            });
          }
          seenBufferIndexes.add(buffer.index);
          if (buffer.index !== idx) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].index`,
              message: `Buffer at position ${idx} must use index ${idx}, because generated MQL5 binds buffers in array order.`,
            });
          }
        }
        if (typeof buffer.name === 'string') {
          const normalizedName = buffer.name.trim().toLowerCase();
          if (seenBufferNames.has(normalizedName)) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].name`,
              message: `Duplicate indicator buffer name "${buffer.name}".`,
            });
          }
          seenBufferNames.add(normalizedName);
        }
      });
    }
  }

  // Rule trees reference, structure, and empty-group validation
  const validateTreeIfPresent = (tree: unknown, path: string) => {
    if (isPlainObject(tree) && (tree.nodeType === 'group' || tree.nodeType === 'comparison')) {
      validateRuleTreeSemantics(tree as unknown as RuleTreeNode, path, 0, indicatorMap, seenParamNames, errors);
    }
  };
  validateTreeIfPresent(typed.buyEntryRules, '$.buyEntryRules');
  validateTreeIfPresent(typed.sellEntryRules, '$.sellEntryRules');
  validateTreeIfPresent(typed.confirmationRules, '$.confirmationRules');
  validateTreeIfPresent(typed.exitRules, '$.exitRules');

  if (typed.projectType && typed.projectType !== 'indicator') {
    if (
      (typed.direction === 'LONG_ONLY' || typed.direction === 'BOTH') &&
      isPlainObject(typed.buyEntryRules) &&
      Array.isArray(typed.buyEntryRules.children) &&
      typed.buyEntryRules.children.length === 0
    ) {
      errors.push({
        path: '$.buyEntryRules.children',
        message: `buyEntryRules cannot be empty when direction is "${typed.direction}".`,
      });
    }
    if (
      (typed.direction === 'SHORT_ONLY' || typed.direction === 'BOTH') &&
      isPlainObject(typed.sellEntryRules) &&
      Array.isArray(typed.sellEntryRules.children) &&
      typed.sellEntryRules.children.length === 0
    ) {
      errors.push({
        path: '$.sellEntryRules.children',
        message: `sellEntryRules cannot be empty when direction is "${typed.direction}".`,
      });
    }
    if (
      isPlainObject(typed.eaConfig) &&
      typed.eaConfig.requireEntryConfirmation &&
      isPlainObject(typed.confirmationRules) &&
      Array.isArray(typed.confirmationRules.children) &&
      typed.confirmationRules.children.length === 0
    ) {
      errors.push({
        path: '$.confirmationRules.children',
        message: 'confirmationRules cannot be empty while eaConfig.requireEntryConfirmation is enabled.',
      });
    }
  }

  // EA position, risk, filters, and grid configuration consistency
  if (isPlainObject(typed.eaConfig)) {
    const pm = typed.eaConfig.positionManagement;
    if (isPlainObject(pm)) {
      if (pm.stopLossMode !== 'NONE' && typeof pm.stopLossValue === 'number' && pm.stopLossValue <= 0) {
        errors.push({
          path: '$.eaConfig.positionManagement.stopLossValue',
          message: `stopLossValue must be > 0 when stopLossMode is "${pm.stopLossMode}".`,
        });
      }
      if (pm.takeProfitMode !== 'NONE' && typeof pm.takeProfitValue === 'number' && pm.takeProfitValue <= 0) {
        errors.push({
          path: '$.eaConfig.positionManagement.takeProfitValue',
          message: `takeProfitValue must be > 0 when takeProfitMode is "${pm.takeProfitMode}".`,
        });
      }
    }

    const rm = typed.eaConfig.riskManagement;
    if (isPlainObject(rm)) {
      if (
        typeof rm.fixedLots === 'number' &&
        typeof rm.maxTotalExposureLots === 'number' &&
        rm.fixedLots > rm.maxTotalExposureLots
      ) {
        errors.push({
          path: '$.eaConfig.riskManagement.fixedLots',
          message: `fixedLots (${rm.fixedLots}) cannot exceed maxTotalExposureLots (${rm.maxTotalExposureLots}).`,
        });
      }
      if (
        typeof rm.maxDailyLossPercent === 'number' &&
        typeof rm.maxOverallDrawdownPercent === 'number' &&
        rm.maxDailyLossPercent > rm.maxOverallDrawdownPercent
      ) {
        errors.push({
          path: '$.eaConfig.riskManagement.maxDailyLossPercent',
          message: `maxDailyLossPercent (${rm.maxDailyLossPercent}%) cannot exceed maxOverallDrawdownPercent (${rm.maxOverallDrawdownPercent}%).`,
        });
      }
    }

    const flt = typed.eaConfig.filters;
    if (isPlainObject(flt)) {
      if (flt.sessionEnabled && flt.sessionStartHourUtc === flt.sessionEndHourUtc) {
        errors.push({
          path: '$.eaConfig.filters.sessionEndHourUtc',
          message: 'Session filter start and end UTC hours cannot be equal when session filtering is enabled.',
        });
      }
      if (
        flt.volatilityFilterEnabled &&
        typeof flt.minAtrValue === 'number' &&
        typeof flt.maxAtrValue === 'number' &&
        flt.minAtrValue > flt.maxAtrValue
      ) {
        errors.push({
          path: '$.eaConfig.filters.minAtrValue',
          message: `minAtrValue (${flt.minAtrValue}) cannot exceed maxAtrValue (${flt.maxAtrValue}).`,
        });
      }
      if (Array.isArray(flt.multiSymbolList)) {
        const multiSymSet = new Set<string>();
        flt.multiSymbolList.forEach((sym, idx) => {
          if (typeof sym !== 'string') return;
          const k = sym.trim().toUpperCase();
          if (multiSymSet.has(k)) {
            errors.push({
              path: `$.eaConfig.filters.multiSymbolList[${idx}]`,
              message: `Duplicate symbol "${sym}" in multiSymbolList.`,
            });
          }
          multiSymSet.add(k);
        });
      }
    }

    if (
      typed.eaConfig.strategyMode === 'grid' &&
      isPlainObject(typed.eaConfig.gridConfig) &&
      !typed.eaConfig.gridConfig.enabled
    ) {
      errors.push({
        path: '$.eaConfig.gridConfig.enabled',
        message: 'eaConfig.gridConfig.enabled must be true when strategyMode is "grid".',
      });
    }
  }

  // Custom Indicator Builder buffer & formula checks
  if (isPlainObject(typed.indicatorBuilder)) {
    if (Array.isArray(typed.indicatorBuilder.buffers)) {
      const seenBufferIdx = new Set<number>();
      const seenBufferNames = new Set<string>();
      typed.indicatorBuilder.buffers.forEach((buf, idx) => {
        if (!isPlainObject(buf)) return;
        if (typeof buf.index === 'number') {
          if (seenBufferIdx.has(buf.index)) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].index`,
              message: `Duplicate indicator buffer index ${buf.index}.`,
            });
          }
          seenBufferIdx.add(buf.index);
        }
        if (typeof buf.name === 'string') {
          if (seenBufferNames.has(buf.name)) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].name`,
              message: `Duplicate indicator buffer name "${buf.name}".`,
            });
          }
          seenBufferNames.add(buf.name);
        }
        if (typed.projectType === 'indicator' && typeof buf.formulaExpression === 'string') {
          const bufferFormulaError = validateFormulaSyntax(buf.formulaExpression);
          if (bufferFormulaError) {
            errors.push({
              path: `$.indicatorBuilder.buffers[${idx}].formulaExpression`,
              message: bufferFormulaError,
            });
          }
        }
      });

      if (typed.projectType === 'indicator' && typed.indicatorBuilder.buffers.length === 0) {
        errors.push({
          path: '$.indicatorBuilder.buffers',
          message: 'Custom indicator projects must define at least one plotted output buffer.',
        });
      }
    }

    if (typed.projectType === 'indicator' && isPlainObject(typed.indicatorBuilder.alerts) &&
      typed.indicatorBuilder.alerts.enabled === true &&
      typed.indicatorBuilder.alerts.triggerCondition === 'BUFFER_CROSS' &&
      (!Array.isArray(typed.indicatorBuilder.buffers) || typed.indicatorBuilder.buffers.length < 2)) {
      errors.push({
        path: '$.indicatorBuilder.alerts.triggerCondition',
        message: 'Buffer-cross alerts require at least two configured output buffers.',
      });
    }

    if (typed.projectType === 'indicator' && typeof typed.indicatorBuilder.formulaExpression === 'string') {
      const formulaErr = validateFormulaSyntax(typed.indicatorBuilder.formulaExpression);
      if (formulaErr) {
        errors.push({
          path: '$.indicatorBuilder.formulaExpression',
          message: formulaErr,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

function parseSemverTuple(rawVersion: unknown): { major: number; minor: number; patch: number } | null {
  if (typeof rawVersion !== 'string') return null;
  const trimmed = rawVersion.trim();
  const match = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: match[3] !== undefined ? Number(match[3]) : 0,
  };
}

export function migrateStrategySpecification(raw: unknown): StrategySpecification {
  if (!isPlainObject(raw)) {
    throw new Error('Cannot migrate non-object Strategy Specification.');
  }

  if (raw.schemaVersion === undefined || raw.schemaVersion === null) {
    throw new Error('Cannot migrate Strategy Specification without schemaVersion.');
  }

  const parsedVersion = parseSemverTuple(raw.schemaVersion);
  if (!parsedVersion) {
    throw new Error(
      `Invalid schemaVersion "${String(raw.schemaVersion)}". Expected semantic version such as "0.8.0", "0.9.0", or "1.0.0".`
    );
  }

  const isSupportedHistorical =
    parsedVersion.major === 0 && (parsedVersion.minor === 8 || parsedVersion.minor === 9);
  const isCurrent = parsedVersion.major === 1 && parsedVersion.minor === 0 && parsedVersion.patch === 0;

  if (!isSupportedHistorical && !isCurrent) {
    throw new Error(
      `Unsupported Strategy Specification version "${String(raw.schemaVersion)}". Supported versions: 0.8.x, 0.9.x, and 1.0.0.`
    );
  }

  const migrated: Record<string, unknown> = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>;

  if (isSupportedHistorical) {
    migrated.schemaVersion = CURRENT_SPEC_SCHEMA_VERSION;

    if (!migrated.targetPlatform) migrated.targetPlatform = 'MetaTrader 5';
    if (!migrated.languageTarget) migrated.languageTarget = 'MQL5';
    if (!migrated.direction) migrated.direction = 'BOTH';

    if (!Array.isArray(migrated.timeframes) && VALID_TIMEFRAMES.has(migrated.primaryTimeframe as TimeframeCode)) {
      migrated.timeframes = [migrated.primaryTimeframe];
    }

    const hadConfirmationRules = isPlainObject(migrated.confirmationRules);
    if (!hadConfirmationRules) {
      migrated.confirmationRules = { id: 'conf-root', nodeType: 'group', operator: 'AND', children: [] };
    }
    if (!migrated.exitRules) {
      migrated.exitRules = { id: 'exit-root', nodeType: 'group', operator: 'OR', children: [] };
    }

    if (isPlainObject(migrated.eaConfig)) {
      if (!migrated.eaConfig.strategyMode) migrated.eaConfig.strategyMode = 'directional';
      if (migrated.eaConfig.requireEntryConfirmation === undefined || !hadConfirmationRules) {
        migrated.eaConfig.requireEntryConfirmation =
          isPlainObject(migrated.confirmationRules) &&
          Array.isArray(migrated.confirmationRules.children) &&
          migrated.confirmationRules.children.length > 0;
      }
      if (!migrated.eaConfig.gridConfig) {
        migrated.eaConfig.gridConfig = {
          enabled: false,
          gridStepPoints: 200,
          maxGridLevels: 5,
          lotMultiplier: 1.3,
          equityCircuitBreakerPercent: 10,
        };
      }
      if (isPlainObject(migrated.eaConfig.filters)) {
        if (migrated.eaConfig.filters.multiTimeframeEnabled === undefined) {
          migrated.eaConfig.filters.multiTimeframeEnabled = false;
        }
        if (!migrated.eaConfig.filters.higherTimeframe) {
          migrated.eaConfig.filters.higherTimeframe = 'H4';
        }
        if (!Array.isArray(migrated.eaConfig.filters.multiSymbolList)) {
          migrated.eaConfig.filters.multiSymbolList = Array.isArray(migrated.symbols) ? [...migrated.symbols] : ['EURUSD'];
        }
      }
    }

    if (!migrated.indicatorBuilder) {
      migrated.indicatorBuilder = {
        separateWindow: true,
        formulaExpression: 'iRSI_Val - 50.0',
        baseSourceKind: 'RSI',
        buffers: [
          {
            index: 0,
            name: 'MainBuffer',
            plotType: 'LINE',
            colorHex: '#8755E8',
            lineWidth: 2,
            style: 'SOLID',
          },
        ],
        alerts: {
          enabled: false,
          triggerCondition: 'CROSS_ZERO',
          thresholdValue: 0,
          message: 'Threshold crossed',
        },
        mtfEnabled: false,
        mtfTimeframe: 'H4',
      };
    } else if (isPlainObject(migrated.indicatorBuilder)) {
      if (migrated.indicatorBuilder.mtfEnabled === undefined) {
        migrated.indicatorBuilder.mtfEnabled = false;
      }
      if (!migrated.indicatorBuilder.mtfTimeframe) {
        migrated.indicatorBuilder.mtfTimeframe = 'H4';
      }
    }

    if (!migrated.executionConstraints) {
      migrated.executionConstraints = {
        slippagePoints: 15,
        checkVolumeStep: true,
        checkStopsLevel: true,
        barCloseOnly: true,
      };
    }

    if (!migrated.sourceAssociations) {
      migrated.sourceAssociations = {
        entryFilePath: 'src/Main.mq5',
        lastSyncedSpecHash: '',
      };
    }
  } else {
    migrated.schemaVersion = CURRENT_SPEC_SCHEMA_VERSION;
  }

  const validation = validateSpecAgainstSchema(migrated);
  if (!validation.valid) {
    const first = validation.errors[0];
    throw new Error(
      `Specification migration failed schema validation${first ? ` at ${first.path}: ${first.message}` : '.'}`
    );
  }

  return migrated as unknown as StrategySpecification;
}

function canonicalizeForHash(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeForHash(item));
  }
  const sorted: Record<string, unknown> = {};
  const keys = Object.keys(value as Record<string, unknown>).sort();
  for (const key of keys) {
    const v = (value as Record<string, unknown>)[key];
    if (v !== undefined) {
      sorted[key] = canonicalizeForHash(v);
    }
  }
  return sorted;
}

export function computeSpecHash(spec: StrategySpecification): string {
  // Hash behavioral specification fields canonically, ignoring non-behavioral metadata
  // (id, name, description, metadata timestamps/tags, sourceAssociations.lastSyncedSpecHash)
  const behavioralPayload = canonicalizeForHash({
    schemaVersion: spec.schemaVersion,
    projectType: spec.projectType,
    targetPlatform: spec.targetPlatform,
    languageTarget: spec.languageTarget,
    symbols: spec.symbols,
    timeframes: spec.timeframes,
    primaryTimeframe: spec.primaryTimeframe,
    direction: spec.direction,
    inputParameters: spec.inputParameters,
    indicators: spec.indicators,
    buyEntryRules: spec.buyEntryRules,
    sellEntryRules: spec.sellEntryRules,
    confirmationRules: spec.confirmationRules,
    exitRules: spec.exitRules,
    eaConfig: spec.eaConfig,
    indicatorBuilder: spec.indicatorBuilder,
    executionConstraints: spec.executionConstraints,
  });

  const canonical = JSON.stringify(behavioralPayload);

  let h1 = 2166136261;
  let h2 = 33554467;
  for (let i = 0; i < canonical.length; i += 1) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 = Math.imul(h2 ^ code, 2246822519);
    h2 ^= h2 >>> 13;
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `spec-${part1}${part2}`;
}
