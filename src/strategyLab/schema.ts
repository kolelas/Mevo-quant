import { CURRENT_SPEC_SCHEMA_VERSION, StrategySpecification, TimeframeCode } from './types';

export const STRATEGY_SPEC_JSON_SCHEMA_2020_12 = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://mevoquant.io/schemas/strategy-specification/1.0.0.json',
  title: 'MEVO Strategy Lab Specification',
  type: 'object',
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
    id: { type: 'string', minLength: 1 },
    projectType: { enum: ['strategy', 'expert-advisor', 'indicator'] },
    name: { type: 'string', minLength: 2, maxLength: 120 },
    description: { type: 'string', maxLength: 2000 },
    targetPlatform: { enum: ['MetaTrader 5'] },
    languageTarget: { enum: ['MQL5'] },
    symbols: {
      type: 'array',
      minItems: 1,
      items: { type: 'string', minLength: 2, maxLength: 24 },
    },
    timeframes: {
      type: 'array',
      minItems: 1,
      items: { enum: ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'] },
    },
    primaryTimeframe: { enum: ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'] },
    direction: { enum: ['LONG_ONLY', 'SHORT_ONLY', 'BOTH'] },
    inputParameters: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'name', 'label', 'type', 'value'],
      },
    },
    indicators: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'kind', 'label', 'timeframe', 'params', 'outputBuffers'],
      },
    },
  },
} as const;

const VALID_TIMEFRAMES = new Set<TimeframeCode>(['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']);

export interface SchemaValidationResult {
  valid: boolean;
  errors: Array<{ path: string; message: string }>;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function validateRuleNode(node: unknown, path: string, errors: Array<{ path: string; message: string }>) {
  if (!isPlainObject(node)) {
    errors.push({ path, message: 'Rule node must be an object.' });
    return;
  }
  if (node.nodeType === 'group') {
    if (!['AND', 'OR', 'NOT'].includes(String(node.operator))) {
      errors.push({ path: `${path}.operator`, message: 'Group operator must be AND, OR, or NOT.' });
    }
    if (!Array.isArray(node.children)) {
      errors.push({ path: `${path}.children`, message: 'Group children must be an array.' });
    } else {
      node.children.forEach((child, idx) => validateRuleNode(child, `${path}.children[${idx}]`, errors));
    }
    return;
  }
  if (node.nodeType === 'comparison') {
    const validOps = [
      'GT',
      'LT',
      'EQ',
      'CROSS_ABOVE',
      'CROSS_BELOW',
      'RISING',
      'FALLING',
      'BETWEEN',
      'VALUE_COMPARE',
    ];
    if (!validOps.includes(String(node.operator))) {
      errors.push({ path: `${path}.operator`, message: `Unsupported comparison operator "${String(node.operator)}".` });
    }
    if (!isPlainObject(node.left)) {
      errors.push({ path: `${path}.left`, message: 'Left operand is required.' });
    }
    return;
  }
  errors.push({ path, message: 'Rule node must specify nodeType "group" or "comparison".' });
}

export function validateSpecAgainstSchema(spec: unknown): SchemaValidationResult {
  const errors: Array<{ path: string; message: string }> = [];

  if (!isPlainObject(spec)) {
    return { valid: false, errors: [{ path: '$', message: 'Specification must be a JSON object.' }] };
  }

  for (const field of STRATEGY_SPEC_JSON_SCHEMA_2020_12.required) {
    if (!(field in spec) || spec[field] === undefined || spec[field] === null) {
      errors.push({ path: `$.${field}`, message: `Missing required property "${field}".` });
    }
  }

  if (typeof spec.schemaVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(spec.schemaVersion)) {
    errors.push({ path: '$.schemaVersion', message: 'schemaVersion must follow semver format (e.g. 1.0.0).' });
  } else if (spec.schemaVersion.split('.')[0] !== CURRENT_SPEC_SCHEMA_VERSION.split('.')[0]) {
    errors.push({
      path: '$.schemaVersion',
      message: `Unsupported major specification version "${spec.schemaVersion}". Expected major v${CURRENT_SPEC_SCHEMA_VERSION.split('.')[0]}.`,
    });
  }

  if (!['strategy', 'expert-advisor', 'indicator'].includes(String(spec.projectType))) {
    errors.push({ path: '$.projectType', message: 'projectType must be strategy, expert-advisor, or indicator.' });
  }

  if (typeof spec.name !== 'string' || spec.name.trim().length < 2 || spec.name.trim().length > 120) {
    errors.push({ path: '$.name', message: 'name must be between 2 and 120 characters.' });
  }

  if (spec.targetPlatform !== 'MetaTrader 5') {
    errors.push({ path: '$.targetPlatform', message: 'targetPlatform must be "MetaTrader 5".' });
  }
  if (spec.languageTarget !== 'MQL5') {
    errors.push({ path: '$.languageTarget', message: 'languageTarget must be "MQL5".' });
  }

  if (!Array.isArray(spec.symbols) || spec.symbols.length === 0) {
    errors.push({ path: '$.symbols', message: 'At least one target trading symbol is required.' });
  }

  if (!Array.isArray(spec.timeframes) || spec.timeframes.length === 0) {
    errors.push({ path: '$.timeframes', message: 'At least one supported timeframe is required.' });
  } else {
    for (const tf of spec.timeframes) {
      if (!VALID_TIMEFRAMES.has(tf as TimeframeCode)) {
        errors.push({ path: '$.timeframes', message: `Unsupported timeframe "${String(tf)}".` });
      }
    }
  }

  if (!VALID_TIMEFRAMES.has(spec.primaryTimeframe as TimeframeCode)) {
    errors.push({ path: '$.primaryTimeframe', message: `Invalid primaryTimeframe "${String(spec.primaryTimeframe)}".` });
  }

  if (!['LONG_ONLY', 'SHORT_ONLY', 'BOTH'].includes(String(spec.direction))) {
    errors.push({ path: '$.direction', message: 'direction must be LONG_ONLY, SHORT_ONLY, or BOTH.' });
  }

  if (!Array.isArray(spec.inputParameters)) {
    errors.push({ path: '$.inputParameters', message: 'inputParameters must be an array.' });
  } else {
    spec.inputParameters.forEach((param, idx) => {
      if (!isPlainObject(param) || typeof param.name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(param.name)) {
        errors.push({
          path: `$.inputParameters[${idx}].name`,
          message: 'Input parameter names must be valid MQL5 identifiers.',
        });
      }
    });
  }

  if (!Array.isArray(spec.indicators)) {
    errors.push({ path: '$.indicators', message: 'indicators must be an array.' });
  }

  validateRuleNode(spec.buyEntryRules, '$.buyEntryRules', errors);
  validateRuleNode(spec.sellEntryRules, '$.sellEntryRules', errors);
  validateRuleNode(spec.confirmationRules, '$.confirmationRules', errors);
  validateRuleNode(spec.exitRules, '$.exitRules', errors);

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function migrateStrategySpecification(raw: unknown): StrategySpecification {
  if (!isPlainObject(raw)) {
    throw new Error('Cannot migrate non-object Strategy Specification.');
  }

  const version = String(raw.schemaVersion ?? '0.9.0');
  const migrated: Record<string, unknown> = { ...raw };

  if (version.startsWith('0.')) {
    migrated.schemaVersion = CURRENT_SPEC_SCHEMA_VERSION;
    if (!migrated.direction) migrated.direction = 'BOTH';
    if (!migrated.confirmationRules) {
      migrated.confirmationRules = { id: 'conf-root', nodeType: 'group', operator: 'AND', children: [] };
    }
    if (!migrated.executionConstraints) {
      migrated.executionConstraints = {
        slippagePoints: 15,
        checkVolumeStep: true,
        checkStopsLevel: true,
        barCloseOnly: true,
      };
    }
  }

  const validation = validateSpecAgainstSchema(migrated);
  if (!validation.valid) {
    throw new Error(
      `Specification migration failed schema validation: ${validation.errors[0]?.message ?? 'Invalid specification'}`
    );
  }

  return migrated as unknown as StrategySpecification;
}

export function computeSpecHash(spec: StrategySpecification): string {
  const canonical = JSON.stringify({
    schemaVersion: spec.schemaVersion,
    projectType: spec.projectType,
    name: spec.name,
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

  let hash = 2166136261;
  for (let i = 0; i < canonical.length; i += 1) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `spec-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}
