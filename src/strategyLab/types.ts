export const CURRENT_SPEC_SCHEMA_VERSION = '1.0.0' as const;

export type ProjectKind = 'strategy' | 'expert-advisor' | 'indicator';
export type TargetPlatform = 'MetaTrader 5';
export type LanguageTarget = 'MQL5';
export type TimeframeCode = 'M1' | 'M5' | 'M15' | 'M30' | 'H1' | 'H4' | 'D1' | 'W1';
export type TradingDirection = 'LONG_ONLY' | 'SHORT_ONLY' | 'BOTH';

export type PortDataType = 'series' | 'boolean' | 'signal' | 'risk';

export type LibraryCategory =
  | 'Trend Indicators'
  | 'Momentum Indicators'
  | 'Volatility Indicators'
  | 'Volume Analysis'
  | 'Price Analysis'
  | 'Logical Components'
  | 'Trading Conditions'
  | 'Input & Data'
  | 'Machine Learning'
  | 'Indicators'
  | 'Execution & Risk';

export type IndicatorKind =
  | 'EMA'
  | 'SMA'
  | 'WMA'
  | 'ADX'
  | 'Ichimoku'
  | 'RSI'
  | 'CCI'
  | 'MACD'
  | 'Stochastic'
  | 'ATR'
  | 'BollingerBands'
  | 'VWAP'
  | 'TickVolume'
  | 'SupportResistance'
  | 'PivotLevels'
  | 'Fibonacci'
  | 'PriceAction'
  | 'CandleCondition'
  | 'BreakoutCondition';

export type LogicOperatorKind = 'AND' | 'OR' | 'NOT';

export type ComparisonOperatorKind =
  | 'GT'
  | 'LT'
  | 'EQ'
  | 'CROSS_ABOVE'
  | 'CROSS_BELOW'
  | 'RISING'
  | 'FALLING'
  | 'BETWEEN'
  | 'VALUE_COMPARE';

export type TradingConditionKind =
  | 'BUY_SIGNAL'
  | 'SELL_SIGNAL'
  | 'ENTRY_CONFIRMATION'
  | 'EXIT_CONDITION'
  | 'STOP_LOSS_RULE'
  | 'TAKE_PROFIT_RULE';

export type StrategyLabIntegrationNodeKind =
  | 'MarketFeed'
  | 'AlternativeData'
  | 'SentimentAPI'
  | 'OrderBook'
  | 'NeuralSignalPredictor'
  | 'RandomForestClassifier'
  | 'XGBoostTrend'
  | 'ReinforcementLearningPPO'
  | 'LLMNewsParser'
  | 'VolumeProfile'
  | 'SmartTakeProfitStopLoss'
  | 'TrailingATR'
  | 'PyramidingMatrix'
  | 'DynamicLotSizing'
  | 'BreakevenTrigger';

export type ComponentTypeId =
  | IndicatorKind
  | LogicOperatorKind
  | ComparisonOperatorKind
  | TradingConditionKind
  | StrategyLabIntegrationNodeKind;

export interface ParameterRangeSpec {
  min: number;
  max: number;
  step: number;
  optimizable: boolean;
}

export interface InputParameterSpec {
  id: string;
  name: string;
  label: string;
  type: 'int' | 'double' | 'bool' | 'string' | 'timeframe';
  value: number | boolean | string;
  range?: ParameterRangeSpec;
  description?: string;
}

export interface IndicatorDefinitionSpec {
  id: string;
  kind: IndicatorKind;
  label: string;
  timeframe: TimeframeCode | 'CURRENT';
  symbol?: string;
  params: Record<string, number | string | boolean>;
  outputBuffers: string[];
}

export interface OperandRef {
  kind: 'indicator' | 'price' | 'constant' | 'input';
  indicatorId?: string;
  buffer?: string;
  priceField?: 'CLOSE' | 'OPEN' | 'HIGH' | 'LOW';
  constantValue?: number;
  inputName?: string;
  shift?: number;
}

export type NativeConditionKind = 'CANDLE_PATTERN' | 'DONCHIAN_BREAKOUT';

export interface ConditionExpression {
  id: string;
  nodeType: 'comparison';
  operator: ComparisonOperatorKind;
  left: OperandRef;
  right?: OperandRef;
  upperBound?: OperandRef;
  /** Native price-action condition whose semantics cannot be represented by a simple comparison. */
  conditionKind?: NativeConditionKind;
  /** Parameters are validated against conditionKind by the specification schema. */
  conditionParams?: Record<string, number | string | boolean>;
  label: string;
}

export interface LogicGroupNode {
  id: string;
  nodeType: 'group';
  operator: LogicOperatorKind;
  children: Array<LogicGroupNode | ConditionExpression>;
  label?: string;
}

export type RuleTreeNode = LogicGroupNode | ConditionExpression;

export interface PositionManagementSpec {
  stopLossMode: 'NONE' | 'FIXED_PIPS' | 'ATR_MULTIPLE' | 'SWING';
  stopLossValue: number;
  /** Number of completed bars used to locate a swing stop. Defaults to 5 for older specs. */
  swingLookbackBars?: number;
  takeProfitMode: 'NONE' | 'FIXED_PIPS' | 'RISK_REWARD' | 'ATR_MULTIPLE';
  takeProfitValue: number;
  trailingStopEnabled: boolean;
  trailingStartPips: number;
  trailingStepPips: number;
  breakEvenEnabled: boolean;
  breakEvenTriggerPips: number;
  breakEvenOffsetPips: number;
  partialCloseEnabled: boolean;
  partialClosePercent: number;
  partialCloseTriggerPips: number;
  maxOpenPositions: number;
}

export interface RiskManagementSpec {
  sizingMode: 'FIXED_LOTS' | 'PERCENT_RISK' | 'EQUITY_RATIO';
  fixedLots: number;
  riskPercentPerTrade: number;
  equityPerLotUnit: number;
  maxTotalExposureLots: number;
  maxDailyLossPercent: number;
  maxOverallDrawdownPercent: number;
}

export interface TradingFiltersSpec {
  sessionEnabled: boolean;
  sessionStartHourUtc: number;
  sessionEndHourUtc: number;
  maxSpreadPoints: number;
  volatilityFilterEnabled: boolean;
  minAtrValue: number;
  maxAtrValue: number;
  newsFilterEnabled: boolean;
  newsWindowMinutesBefore: number;
  newsWindowMinutesAfter: number;
  trendFilterEnabled: boolean;
  trendFilterPeriod: number;
  multiTimeframeEnabled: boolean;
  higherTimeframe: TimeframeCode;
  multiSymbolList: string[];
}

export interface GridStrategySpec {
  enabled: boolean;
  gridStepPoints: number;
  maxGridLevels: number;
  lotMultiplier: number;
  equityCircuitBreakerPercent: number;
}

export interface EaConfigurationSpec {
  strategyMode: 'directional' | 'grid';
  magicNumber: number;
  comment: string;
  allowMultipleEntries: boolean;
  requireEntryConfirmation: boolean;
  positionManagement: PositionManagementSpec;
  riskManagement: RiskManagementSpec;
  filters: TradingFiltersSpec;
  gridConfig: GridStrategySpec;
}

export interface IndicatorBufferSpec {
  index: number;
  name: string;
  plotType: 'LINE' | 'HISTOGRAM' | 'ARROW';
  colorHex: string;
  lineWidth: number;
  style: 'SOLID' | 'DASH' | 'DOT';
  formulaExpression?: string;
}

export interface IndicatorAlertSpec {
  enabled: boolean;
  triggerCondition: 'CROSS_ZERO' | 'THRESHOLD_ABOVE' | 'THRESHOLD_BELOW' | 'BUFFER_CROSS';
  thresholdValue: number;
  message: string;
}

export interface IndicatorBuilderSpec {
  separateWindow: boolean;
  formulaExpression: string;
  baseSourceKind: IndicatorKind;
  buffers: IndicatorBufferSpec[];
  alerts: IndicatorAlertSpec;
  mtfEnabled: boolean;
  mtfTimeframe: TimeframeCode;
}

export interface ExecutionConstraintsSpec {
  slippagePoints: number;
  checkVolumeStep: boolean;
  checkStopsLevel: boolean;
  barCloseOnly: boolean;
}

export interface SpecMetadata {
  createdAt?: string;
  updatedAt?: string;
  author?: string;
  tags?: string[];
}

export interface SourceAssociationsSpec {
  entryFilePath: string;
  lastSyncedSpecHash: string;
  syncState?: 'IN_SYNC' | 'DRIFT_DETECTED' | 'UNGENERATED';
  lastSyncedAt?: string;
}

export interface StrategySpecification {
  schemaVersion: string;
  id: string;
  projectType: ProjectKind;
  name: string;
  description: string;
  targetPlatform: TargetPlatform;
  languageTarget: LanguageTarget;
  metadata?: SpecMetadata;
  symbols: string[];
  timeframes: TimeframeCode[];
  primaryTimeframe: TimeframeCode;
  direction: TradingDirection;
  inputParameters: InputParameterSpec[];
  indicators: IndicatorDefinitionSpec[];
  buyEntryRules: LogicGroupNode;
  sellEntryRules: LogicGroupNode;
  confirmationRules: LogicGroupNode;
  exitRules: LogicGroupNode;
  eaConfig: EaConfigurationSpec;
  indicatorBuilder: IndicatorBuilderSpec;
  executionConstraints: ExecutionConstraintsSpec;
  sourceAssociations: SourceAssociationsSpec;
}

export interface VisualGraphNodeData extends Record<string, unknown> {
  componentType: ComponentTypeId;
  category: LibraryCategory;
  label: string;
  timeframe?: TimeframeCode | 'CURRENT';
  params: Record<string, number | string | boolean>;
  linkedIndicatorId?: string;
}

export interface VisualGraphNode {
  id: string;
  type: 'strategyNode';
  position: { x: number; y: number };
  data: VisualGraphNodeData;
}

export interface VisualGraphEdge {
  id: string;
  source: string;
  sourceHandle?: string;
  target: string;
  targetHandle?: string;
  label?: string;
  animated?: boolean;
}

export interface VisualGraphState {
  nodes: VisualGraphNode[];
  edges: VisualGraphEdge[];
  viewport?: { x: number; y: number; zoom: number };
}

export interface SourceFileRecord {
  path: string;
  language: 'mql5' | 'json';
  content: string;
  readOnly?: boolean;
  manualOverride?: boolean;
  updatedAt: string;
}

export type ValidationLayerName =
  | 'specification'
  | 'logical'
  | 'staticCode'
  | 'compiler'
  | 'runtimeSimulation';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  layer: ValidationLayerName;
  severity: ValidationSeverity;
  code: string;
  message: string;
  nodeId?: string;
  filePath?: string;
  line?: number;
}

export interface ValidationReport {
  checkedAt: string;
  specHash: string;
  specification: {
    valid: boolean;
    issues: ValidationIssue[];
  };
  logical: {
    valid: boolean;
    issues: ValidationIssue[];
  };
  staticCode: {
    valid: boolean;
    issues: ValidationIssue[];
    specSourceInSync: boolean;
  };
  compiler: {
    connected: false;
    status: 'not_executed';
    message: string;
  };
  runtimeSimulation: {
    status: 'deferred_to_quant_lab';
    message: string;
  };
}

export interface AiProposal {
  id: string;
  mode: 'build-with-ai' | 'build-together';
  prompt: string;
  status: 'pending' | 'accepted' | 'rejected' | 'clarification-needed';
  summary: string;
  explanation: string;
  clarificationQuestions?: string[];
  proposedSpec?: StrategySpecification;
  diffSummary: string[];
  createdAt: string;
  resolvedAt?: string;
  model: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  action:
    | 'PROJECT_CREATED'
    | 'PROJECT_UPDATED'
    | 'PROJECT_DUPLICATED'
    | 'VERSION_SAVED'
    | 'VERSION_RESTORED'
    | 'AI_PROPOSAL_GENERATED'
    | 'AI_PROPOSAL_ACCEPTED'
    | 'AI_PROPOSAL_REJECTED'
    | 'QUANT_LAB_EXPORTED';
  summary: string;
}

export interface ProjectVersionSnapshot {
  versionId: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  /** SHA-256 of this immutable specification, graph and source snapshot. */
  contentHash?: string;
  spec: StrategySpecification;
  visualGraph: VisualGraphState;
  files: SourceFileRecord[];
}

export interface QuantLabValidationMetadata {
  status: 'passed' | 'client_precheck_only';
  checkedAt: string;
  specificationValid: boolean;
  logicalValid: boolean;
  staticCodeValid: boolean;
  warningCount: number;
  compilerStatus: 'not_executed';
  runtimeSimulationStatus: 'deferred_to_quant_lab';
}

export interface QuantLabExportPackage {
  packageVersion: '1.0.0';
  exportedAt: string;
  sourceApplication: 'MEVO Strategy Lab';
  targetApplication: 'MEVO Quant Lab';
  transportState: 'fixture-validated-awaiting-quant-lab-repo';
  integrityStatus: 'server-verified' | 'local-preview';
  handoffId: string;
  projectId: string;
  projectVersionId: string;
  projectVersionNumber: number;
  projectContentHash: string;
  projectName: string;
  projectType: ProjectKind;
  targetPlatform: TargetPlatform;
  languageTarget: LanguageTarget;
  strategySpecification: StrategySpecification;
  indicators: IndicatorDefinitionSpec[];
  entryAndExitLogic: {
    buyEntryRules: LogicGroupNode;
    sellEntryRules: LogicGroupNode;
    confirmationRules: LogicGroupNode;
    exitRules: LogicGroupNode;
  };
  parameterDefinitions: InputParameterSpec[];
  sourceFiles: SourceFileRecord[];
  validationMetadata: QuantLabValidationMetadata;
  sourceCodeReference: {
    entryFilePath: string;
    specHash: string;
    sourceSha256: string;
    mql5ByteLength: number;
  };
  platformRequirements: string[];
}

export interface StrategyLabProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  projectType: ProjectKind;
  currentVersionNumber: number;
  createdAt: string;
  updatedAt: string;
  spec: StrategySpecification;
  visualGraph: VisualGraphState;
  files: SourceFileRecord[];
  versions: ProjectVersionSnapshot[];
  aiProposals: AiProposal[];
  auditLog: AuditLogEntry[];
  lastExportedPackage?: QuantLabExportPackage;
}

export interface StrategyLabUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}
