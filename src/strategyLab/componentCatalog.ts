import {
  ComponentTypeId,
  LibraryCategory,
  PortDataType,
} from './types';

export interface ComponentPortSpec {
  id: string;
  label: string;
  dataType: PortDataType;
}

export interface ComponentParamSchema {
  key: string;
  label: string;
  type: 'number' | 'select' | 'boolean' | 'text';
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: Array<{ label: string; value: string | number }>;
}

export interface ComponentCatalogItem {
  type: ComponentTypeId;
  category: LibraryCategory;
  name: string;
  shortTag: string;
  description: string;
  inputs: ComponentPortSpec[];
  outputs: ComponentPortSpec[];
  params: ComponentParamSchema[];
  defaultOutputBuffers: string[];
  implementationStatus?: 'native' | 'requires_integration';
  implementationNote?: string;
}

export const LIBRARY_CATEGORIES: LibraryCategory[] = [
  'Input & Data',
  'Machine Learning',
  'Indicators',
  'Execution & Risk',
  'Trend Indicators',
  'Momentum Indicators',
  'Volatility Indicators',
  'Volume Analysis',
  'Price Analysis',
  'Logical Components',
  'Trading Conditions',
];

const TIMEFRAME_PARAM: ComponentParamSchema = {
  key: 'timeframe',
  label: 'Timeframe',
  type: 'select',
  defaultValue: 'CURRENT',
  options: [
    { label: 'Chart Current', value: 'CURRENT' },
    { label: 'M1', value: 'M1' },
    { label: 'M5', value: 'M5' },
    { label: 'M15', value: 'M15' },
    { label: 'M30', value: 'M30' },
    { label: 'H1', value: 'H1' },
    { label: 'H4', value: 'H4' },
    { label: 'D1', value: 'D1' },
    { label: 'W1', value: 'W1' },
  ],
};

const APPLIED_PRICE_PARAM: ComponentParamSchema = {
  key: 'appliedPrice',
  label: 'Applied Price',
  type: 'select',
  defaultValue: 'PRICE_CLOSE',
  options: [
    { label: 'Close', value: 'PRICE_CLOSE' },
    { label: 'Open', value: 'PRICE_OPEN' },
    { label: 'High', value: 'PRICE_HIGH' },
    { label: 'Low', value: 'PRICE_LOW' },
    { label: 'Median (HL/2)', value: 'PRICE_MEDIAN' },
    { label: 'Typical (HLC/3)', value: 'PRICE_TYPICAL' },
  ],
};

export const COMPONENT_CATALOG: ComponentCatalogItem[] = [
  // Trend Indicators
  {
    type: 'EMA',
    category: 'Trend Indicators',
    name: 'EMA (Exponential Moving Average)',
    shortTag: 'TREND',
    description: 'Exponential weighted moving average via MQL5 iMA(..., MODE_EMA).',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'EMA Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 50, min: 1, max: 500, step: 1 },
      { key: 'shift', label: 'Bar Shift', type: 'number', defaultValue: 0, min: 0, max: 50, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'SMA',
    category: 'Trend Indicators',
    name: 'SMA (Simple Moving Average)',
    shortTag: 'TREND',
    description: 'Simple arithmetic moving average via MQL5 iMA(..., MODE_SMA).',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'SMA Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 20, min: 1, max: 500, step: 1 },
      { key: 'shift', label: 'Bar Shift', type: 'number', defaultValue: 0, min: 0, max: 50, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'WMA',
    category: 'Trend Indicators',
    name: 'WMA (Linear Weighted MA)',
    shortTag: 'TREND',
    description: 'Linear weighted moving average via MQL5 iMA(..., MODE_LWMA).',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'WMA Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 21, min: 1, max: 500, step: 1 },
      { key: 'shift', label: 'Bar Shift', type: 'number', defaultValue: 0, min: 0, max: 50, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'ADX',
    category: 'Trend Indicators',
    name: 'ADX (Average Directional Index)',
    shortTag: 'TREND',
    description: 'Trend strength +DI/-DI indicator via MQL5 iADX.',
    inputs: [],
    outputs: [
      { id: 'out-main', label: 'ADX Main', dataType: 'series' },
      { id: 'out-plus', label: '+DI', dataType: 'series' },
      { id: 'out-minus', label: '-DI', dataType: 'series' },
    ],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 14, min: 2, max: 200, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main', 'PlusDI', 'MinusDI'],
  },
  {
    type: 'Ichimoku',
    category: 'Trend Indicators',
    name: 'Ichimoku Kinko Hyo',
    shortTag: 'TREND',
    description: 'Tenkan, Kijun, and Cloud spans via MQL5 iIchimoku.',
    inputs: [],
    outputs: [
      { id: 'out-tenkan', label: 'Tenkan-sen', dataType: 'series' },
      { id: 'out-kijun', label: 'Kijun-sen', dataType: 'series' },
      { id: 'out-senkou-a', label: 'Senkou Span A', dataType: 'series' },
      { id: 'out-senkou-b', label: 'Senkou Span B', dataType: 'series' },
    ],
    params: [
      { key: 'tenkan', label: 'Tenkan-sen', type: 'number', defaultValue: 9, min: 1, max: 100, step: 1 },
      { key: 'kijun', label: 'Kijun-sen', type: 'number', defaultValue: 26, min: 1, max: 200, step: 1 },
      { key: 'senkou', label: 'Senkou Span B', type: 'number', defaultValue: 52, min: 1, max: 300, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Tenkan', 'Kijun', 'SenkouA', 'SenkouB'],
  },

  // Momentum Indicators
  {
    type: 'RSI',
    category: 'Momentum Indicators',
    name: 'RSI (Relative Strength Index)',
    shortTag: 'MOM',
    description: 'Bounded momentum oscillator (0-100) via MQL5 iRSI.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'RSI Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 14, min: 2, max: 200, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'CCI',
    category: 'Momentum Indicators',
    name: 'CCI (Commodity Channel Index)',
    shortTag: 'MOM',
    description: 'Cyclic statistical momentum deviation via MQL5 iCCI.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'CCI Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 14, min: 2, max: 200, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'MACD',
    category: 'Momentum Indicators',
    name: 'MACD (Moving Avg Convergence)',
    shortTag: 'MOM',
    description: 'MACD main and signal buffers via MQL5 iMACD.',
    inputs: [],
    outputs: [
      { id: 'out-main', label: 'MACD Main', dataType: 'series' },
      { id: 'out-signal', label: 'Signal Line', dataType: 'series' },
    ],
    params: [
      { key: 'fastEma', label: 'Fast EMA', type: 'number', defaultValue: 12, min: 2, max: 100, step: 1 },
      { key: 'slowEma', label: 'Slow EMA', type: 'number', defaultValue: 26, min: 3, max: 200, step: 1 },
      { key: 'signalPeriod', label: 'Signal SMA', type: 'number', defaultValue: 9, min: 1, max: 100, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main', 'Signal'],
  },
  {
    type: 'Stochastic',
    category: 'Momentum Indicators',
    name: 'Stochastic Oscillator',
    shortTag: 'MOM',
    description: '%K and %D stochastic oscillator via MQL5 iStochastic.',
    inputs: [],
    outputs: [
      { id: 'out-main', label: '%K Main', dataType: 'series' },
      { id: 'out-signal', label: '%D Signal', dataType: 'series' },
    ],
    params: [
      { key: 'kPeriod', label: '%K Period', type: 'number', defaultValue: 5, min: 1, max: 100, step: 1 },
      { key: 'dPeriod', label: '%D Period', type: 'number', defaultValue: 3, min: 1, max: 100, step: 1 },
      { key: 'slowing', label: 'Slowing', type: 'number', defaultValue: 3, min: 1, max: 50, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main', 'Signal'],
  },

  // Volatility Indicators
  {
    type: 'ATR',
    category: 'Volatility Indicators',
    name: 'ATR (Average True Range)',
    shortTag: 'VOL',
    description: 'True range volatility series via MQL5 iATR.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'ATR Value', dataType: 'series' }],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 14, min: 1, max: 200, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'BollingerBands',
    category: 'Volatility Indicators',
    name: 'Bollinger Bands',
    shortTag: 'VOL',
    description: 'Upper, base, and lower standard deviation bands via MQL5 iBands.',
    inputs: [],
    outputs: [
      { id: 'out-upper', label: 'Upper Band', dataType: 'series' },
      { id: 'out-base', label: 'Base Band', dataType: 'series' },
      { id: 'out-lower', label: 'Lower Band', dataType: 'series' },
    ],
    params: [
      { key: 'period', label: 'Period', type: 'number', defaultValue: 20, min: 2, max: 200, step: 1 },
      { key: 'deviation', label: 'Std Deviation', type: 'number', defaultValue: 2.0, min: 0.5, max: 6, step: 0.1 },
      { key: 'shift', label: 'Shift', type: 'number', defaultValue: 0, min: 0, max: 50, step: 1 },
      APPLIED_PRICE_PARAM,
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Base', 'Upper', 'Lower'],
  },

  // Volume Analysis
  {
    type: 'VWAP',
    category: 'Volume Analysis',
    name: 'Intraday VWAP Proxy',
    shortTag: 'VOLUME',
    description: 'Session volume-weighted average price computed from MQL5 CopyRates tick volumes.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'VWAP Level', dataType: 'series' }],
    params: [
      { key: 'lookbackBars', label: 'Lookback Bars', type: 'number', defaultValue: 48, min: 5, max: 500, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'TickVolume',
    category: 'Volume Analysis',
    name: 'Tick Volume Spike',
    shortTag: 'VOLUME',
    description: 'Current bar tick volume relative to moving average tick volume.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Volume Ratio', dataType: 'series' }],
    params: [
      { key: 'lookbackBars', label: 'Baseline Bars', type: 'number', defaultValue: 20, min: 2, max: 200, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Main'],
  },

  // Price Analysis
  {
    type: 'SupportResistance',
    category: 'Price Analysis',
    name: 'Support / Resistance Zone',
    shortTag: 'PRICE',
    description: 'Swing high/low support & resistance structure across lookback bars.',
    inputs: [],
    outputs: [
      { id: 'out-res', label: 'Resistance', dataType: 'series' },
      { id: 'out-sup', label: 'Support', dataType: 'series' },
    ],
    params: [
      { key: 'lookbackBars', label: 'Swing Lookback', type: 'number', defaultValue: 50, min: 5, max: 500, step: 1 },
      TIMEFRAME_PARAM,
    ],
    defaultOutputBuffers: ['Resistance', 'Support'],
  },
  {
    type: 'PivotLevels',
    category: 'Price Analysis',
    name: 'Classic Pivot Levels',
    shortTag: 'PRICE',
    description: 'Daily classic PP/R1/S1 price levels from prior D1 bar.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Pivot Point', dataType: 'series' }],
    params: [
      { key: 'levelOffset', label: 'Buffer (0=PP,1=R1,-1=S1)', type: 'number', defaultValue: 0, min: -2, max: 2, step: 1 },
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'Fibonacci',
    category: 'Price Analysis',
    name: 'Fibonacci Retracement Level',
    shortTag: 'PRICE',
    description: 'Calculates Fibonacci retracement price level between recent high/low.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Fib Price', dataType: 'series' }],
    params: [
      { key: 'lookbackBars', label: 'Swing Bars', type: 'number', defaultValue: 100, min: 10, max: 1000, step: 1 },
      { key: 'ratio', label: 'Fib Ratio', type: 'number', defaultValue: 0.618, min: 0.1, max: 1.618, step: 0.001 },
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'PriceAction',
    category: 'Price Analysis',
    name: 'Price Source (OHLC)',
    shortTag: 'PRICE',
    description: 'Direct symbol price stream (Close, Open, High, Low) at configured bar shift.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Price Level', dataType: 'series' }],
    params: [
      {
        key: 'priceField',
        label: 'Price Field',
        type: 'select',
        defaultValue: 'CLOSE',
        options: [
          { label: 'Close', value: 'CLOSE' },
          { label: 'Open', value: 'OPEN' },
          { label: 'High', value: 'HIGH' },
          { label: 'Low', value: 'LOW' },
        ],
      },
      { key: 'shift', label: 'Bar Shift', type: 'number', defaultValue: 1, min: 0, max: 50, step: 1 },
    ],
    defaultOutputBuffers: ['Main'],
  },
  {
    type: 'CandleCondition',
    category: 'Price Analysis',
    name: 'Candlestick Pattern Filter',
    shortTag: 'PRICE',
    description: 'Evaluates bullish/bearish engulfing, pinbar, or body-ratio bar structure.',
    inputs: [],
    outputs: [{ id: 'out-bool', label: 'Pattern Matched', dataType: 'boolean' }],
    params: [
      {
        key: 'pattern',
        label: 'Pattern',
        type: 'select',
        defaultValue: 'BULLISH_ENGULFING',
        options: [
          { label: 'Bullish Engulfing', value: 'BULLISH_ENGULFING' },
          { label: 'Bearish Engulfing', value: 'BEARISH_ENGULFING' },
          { label: 'Bullish Pin Bar', value: 'BULLISH_PIN' },
          { label: 'Strong Bullish Body', value: 'BULLISH_BODY' },
        ],
      },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'BreakoutCondition',
    category: 'Price Analysis',
    name: 'Donchian Range Breakout',
    shortTag: 'PRICE',
    description: 'Detects close breakout above N-bar high or below N-bar low.',
    inputs: [],
    outputs: [{ id: 'out-bool', label: 'Breakout Active', dataType: 'boolean' }],
    params: [
      { key: 'lookbackBars', label: 'Channel Bars', type: 'number', defaultValue: 20, min: 2, max: 500, step: 1 },
      {
        key: 'direction',
        label: 'Break Direction',
        type: 'select',
        defaultValue: 'HIGH_BREAK',
        options: [
          { label: 'Upper High Breakout', value: 'HIGH_BREAK' },
          { label: 'Lower Low Breakout', value: 'LOW_BREAK' },
        ],
      },
    ],
    defaultOutputBuffers: [],
  },

  // Logical Components
  {
    type: 'GT',
    category: 'Logical Components',
    name: 'Greater Than (>)',
    shortTag: 'COMPARE',
    description: 'True when Input A exceeds Input B or Threshold Constant.',
    inputs: [
      { id: 'in-a', label: 'Input A (Series)', dataType: 'series' },
      { id: 'in-b', label: 'Input B (Optional)', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Result (Bool)', dataType: 'boolean' }],
    params: [
      { key: 'threshold', label: 'Constant Threshold (if B unconnected)', type: 'number', defaultValue: 0, min: -100000, max: 100000, step: 0.1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'LT',
    category: 'Logical Components',
    name: 'Less Than (<)',
    shortTag: 'COMPARE',
    description: 'True when Input A is below Input B or Threshold Constant.',
    inputs: [
      { id: 'in-a', label: 'Input A (Series)', dataType: 'series' },
      { id: 'in-b', label: 'Input B (Optional)', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Result (Bool)', dataType: 'boolean' }],
    params: [
      { key: 'threshold', label: 'Constant Threshold (if B unconnected)', type: 'number', defaultValue: 0, min: -100000, max: 100000, step: 0.1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'EQ',
    category: 'Logical Components',
    name: 'Equals (=)',
    shortTag: 'COMPARE',
    description: 'True when Input A equals Input B or Threshold within tolerance.',
    inputs: [
      { id: 'in-a', label: 'Input A (Series)', dataType: 'series' },
      { id: 'in-b', label: 'Input B (Optional)', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Result (Bool)', dataType: 'boolean' }],
    params: [
      { key: 'threshold', label: 'Constant Target', type: 'number', defaultValue: 50, min: -100000, max: 100000, step: 0.1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'CROSS_ABOVE',
    category: 'Logical Components',
    name: 'Crosses Above',
    shortTag: 'CROSS',
    description: 'True on bar close when A[1] > B[1] and A[2] <= B[2] (or constant threshold).',
    inputs: [
      { id: 'in-a', label: 'Series A', dataType: 'series' },
      { id: 'in-b', label: 'Series B (Optional)', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Crossed Above', dataType: 'boolean' }],
    params: [
      { key: 'threshold', label: 'Threshold (if B unconnected)', type: 'number', defaultValue: 30, min: -100000, max: 100000, step: 0.5 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'CROSS_BELOW',
    category: 'Logical Components',
    name: 'Crosses Below',
    shortTag: 'CROSS',
    description: 'True on bar close when A[1] < B[1] and A[2] >= B[2] (or constant threshold).',
    inputs: [
      { id: 'in-a', label: 'Series A', dataType: 'series' },
      { id: 'in-b', label: 'Series B (Optional)', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Crossed Below', dataType: 'boolean' }],
    params: [
      { key: 'threshold', label: 'Threshold (if B unconnected)', type: 'number', defaultValue: 70, min: -100000, max: 100000, step: 0.5 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'RISING',
    category: 'Logical Components',
    name: 'Rising Slope',
    shortTag: 'SLOPE',
    description: 'True when Input A[1] > Input A[2] over consecutive completed bars.',
    inputs: [{ id: 'in-a', label: 'Series A', dataType: 'series' }],
    outputs: [{ id: 'out-bool', label: 'Is Rising', dataType: 'boolean' }],
    params: [
      { key: 'bars', label: 'Lookback Bars', type: 'number', defaultValue: 1, min: 1, max: 20, step: 1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'FALLING',
    category: 'Logical Components',
    name: 'Falling Slope',
    shortTag: 'SLOPE',
    description: 'True when Input A[1] < Input A[2] over consecutive completed bars.',
    inputs: [{ id: 'in-a', label: 'Series A', dataType: 'series' }],
    outputs: [{ id: 'out-bool', label: 'Is Falling', dataType: 'boolean' }],
    params: [
      { key: 'bars', label: 'Lookback Bars', type: 'number', defaultValue: 1, min: 1, max: 20, step: 1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'BETWEEN',
    category: 'Logical Components',
    name: 'Value Between [Min, Max]',
    shortTag: 'RANGE',
    description: 'True when Input A sits strictly within [lower, upper].',
    inputs: [{ id: 'in-a', label: 'Series A', dataType: 'series' }],
    outputs: [{ id: 'out-bool', label: 'In Range', dataType: 'boolean' }],
    params: [
      { key: 'lower', label: 'Lower Bound', type: 'number', defaultValue: 30, min: -100000, max: 100000, step: 0.5 },
      { key: 'upper', label: 'Upper Bound', type: 'number', defaultValue: 70, min: -100000, max: 100000, step: 0.5 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'VALUE_COMPARE',
    category: 'Logical Components',
    name: 'Value Compare (A - B >= Delta)',
    shortTag: 'COMPARE',
    description: 'Checks minimum spread/distance between two series.',
    inputs: [
      { id: 'in-a', label: 'Input A', dataType: 'series' },
      { id: 'in-b', label: 'Input B', dataType: 'series' },
    ],
    outputs: [{ id: 'out-bool', label: 'Delta Met', dataType: 'boolean' }],
    params: [
      { key: 'minDelta', label: 'Min Delta', type: 'number', defaultValue: 0.0005, min: -1000, max: 1000, step: 0.0001 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'AND',
    category: 'Logical Components',
    name: 'Logical AND Gate',
    shortTag: 'GATE',
    description: 'Requires all connected boolean inputs to be true.',
    inputs: [
      { id: 'in-1', label: 'Cond 1', dataType: 'boolean' },
      { id: 'in-2', label: 'Cond 2', dataType: 'boolean' },
    ],
    outputs: [{ id: 'out-bool', label: 'All True', dataType: 'boolean' }],
    params: [],
    defaultOutputBuffers: [],
  },
  {
    type: 'OR',
    category: 'Logical Components',
    name: 'Logical OR Gate',
    shortTag: 'GATE',
    description: 'True if at least one connected boolean input evaluates true.',
    inputs: [
      { id: 'in-1', label: 'Cond 1', dataType: 'boolean' },
      { id: 'in-2', label: 'Cond 2', dataType: 'boolean' },
    ],
    outputs: [{ id: 'out-bool', label: 'Any True', dataType: 'boolean' }],
    params: [],
    defaultOutputBuffers: [],
  },
  {
    type: 'NOT',
    category: 'Logical Components',
    name: 'Logical NOT Inverter',
    shortTag: 'GATE',
    description: 'Inverts a connected boolean condition.',
    inputs: [{ id: 'in-1', label: 'Input', dataType: 'boolean' }],
    outputs: [{ id: 'out-bool', label: 'Inverted', dataType: 'boolean' }],
    params: [],
    defaultOutputBuffers: [],
  },

  // Trading Conditions
  {
    type: 'BUY_SIGNAL',
    category: 'Trading Conditions',
    name: 'BUY Entry Signal',
    shortTag: 'ACTION',
    description: 'Dispatches market BUY execution when triggered and confirmed.',
    inputs: [
      { id: 'in-trigger', label: 'Trigger (Bool)', dataType: 'boolean' },
      { id: 'in-confirm', label: 'Confirm (Opt)', dataType: 'boolean' },
    ],
    outputs: [{ id: 'out-signal', label: 'Order Flow', dataType: 'signal' }],
    params: [
      { key: 'riskLots', label: 'Fixed Lots (if Fixed Mode)', type: 'number', defaultValue: 0.1, min: 0.01, max: 100, step: 0.01 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'SELL_SIGNAL',
    category: 'Trading Conditions',
    name: 'SELL Entry Signal',
    shortTag: 'ACTION',
    description: 'Dispatches market SELL execution when triggered and confirmed.',
    inputs: [
      { id: 'in-trigger', label: 'Trigger (Bool)', dataType: 'boolean' },
      { id: 'in-confirm', label: 'Confirm (Opt)', dataType: 'boolean' },
    ],
    outputs: [{ id: 'out-signal', label: 'Order Flow', dataType: 'signal' }],
    params: [
      { key: 'riskLots', label: 'Fixed Lots (if Fixed Mode)', type: 'number', defaultValue: 0.1, min: 0.01, max: 100, step: 0.01 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'ENTRY_CONFIRMATION',
    category: 'Trading Conditions',
    name: 'Entry Confirmation Filter',
    shortTag: 'FILTER',
    description: 'Configurable confirmation gate verified prior to opening positions.',
    inputs: [{ id: 'in-cond', label: 'Condition (Bool)', dataType: 'boolean' }],
    outputs: [{ id: 'out-bool', label: 'Confirmed', dataType: 'boolean' }],
    params: [
      { key: 'required', label: 'Enforce Confirmation', type: 'boolean', defaultValue: true },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'EXIT_CONDITION',
    category: 'Trading Conditions',
    name: 'Close Position Exit Rule',
    shortTag: 'EXIT',
    description: 'Closes matching open EA positions when boolean trigger fires.',
    inputs: [{ id: 'in-cond', label: 'Exit Trigger', dataType: 'boolean' }],
    outputs: [],
    params: [
      {
        key: 'side',
        label: 'Close Side',
        type: 'select',
        defaultValue: 'ALL',
        options: [
          { label: 'All Positions', value: 'ALL' },
          { label: 'Buy Only', value: 'BUY' },
          { label: 'Sell Only', value: 'SELL' },
        ],
      },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'STOP_LOSS_RULE',
    category: 'Trading Conditions',
    name: 'Stop-Loss Rule Attachment',
    shortTag: 'RISK',
    description: 'Attaches fixed pip or ATR multiple Stop-Loss protection to signal.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'SL Applied', dataType: 'risk' }],
    params: [
      {
        key: 'mode',
        label: 'SL Mode',
        type: 'select',
        defaultValue: 'FIXED_PIPS',
        options: [
          { label: 'Fixed Pips', value: 'FIXED_PIPS' },
          { label: 'ATR Multiple', value: 'ATR_MULTIPLE' },
          { label: 'Swing Low/High', value: 'SWING' },
        ],
      },
      { key: 'value', label: 'SL Value (Pips / Mult)', type: 'number', defaultValue: 35, min: 1, max: 5000, step: 1 },
    ],
    defaultOutputBuffers: [],
  },
  {
    type: 'TAKE_PROFIT_RULE',
    category: 'Trading Conditions',
    name: 'Take-Profit Rule Attachment',
    shortTag: 'RISK',
    description: 'Attaches fixed pip or R:R Take-Profit target to signal.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'TP Applied', dataType: 'risk' }],
    params: [
      {
        key: 'mode',
        label: 'TP Mode',
        type: 'select',
        defaultValue: 'FIXED_PIPS',
        options: [
          { label: 'Fixed Pips', value: 'FIXED_PIPS' },
          { label: 'Risk:Reward Ratio', value: 'RISK_REWARD' },
          { label: 'ATR Multiple', value: 'ATR_MULTIPLE' },
        ],
      },
      { key: 'value', label: 'TP Value (Pips / Mult)', type: 'number', defaultValue: 70, min: 1, max: 10000, step: 1 },
    ],
    defaultOutputBuffers: [],
  },
  // Input & Data — connection points are visible in the builder but require live adapters.
  {
    type: 'MarketFeed',
    category: 'Input & Data',
    name: 'Market Feed (Tick / M1-D1)',
    shortTag: 'DATA',
    description: 'Market data input for tick and multi-timeframe bars. Requires the MEVO local data-feed adapter before it can drive generated MQL5.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Market Series', dataType: 'series' }],
    params: [
      { key: 'feedType', label: 'Feed Type', type: 'select', defaultValue: 'OHLC', options: [{ label: 'OHLC Bars', value: 'OHLC' }, { label: 'Tick Stream', value: 'TICK' }] },
      TIMEFRAME_PARAM,
      { key: 'symbol', label: 'Symbol (blank = chart)', type: 'text', defaultValue: '' },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'Local MT5 feed adapter and multi-timeframe data contract are not connected yet.',
  },
  {
    type: 'AlternativeData',
    category: 'Input & Data',
    name: 'Alternative Data',
    shortTag: 'DATA',
    description: 'External alternative-data stream such as fundamentals or on-chain metrics. Requires a configured provider adapter.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Alternative Series', dataType: 'series' }],
    params: [
      { key: 'source', label: 'Data Source', type: 'select', defaultValue: 'CUSTOM', options: [{ label: 'Custom API', value: 'CUSTOM' }, { label: 'Fundamentals', value: 'FUNDAMENTALS' }, { label: 'On-chain', value: 'ON_CHAIN' }] },
      { key: 'seriesName', label: 'Series Name', type: 'text', defaultValue: 'alternative_metric' },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'No alternative-data provider is currently connected.',
  },
  {
    type: 'SentimentAPI',
    category: 'Input & Data',
    name: 'Sentiment API',
    shortTag: 'DATA',
    description: 'External market sentiment feed. Requires provider credentials, symbol mapping and a live adapter.',
    inputs: [],
    outputs: [{ id: 'out-series', label: 'Sentiment Score', dataType: 'series' }],
    params: [
      { key: 'provider', label: 'Provider', type: 'select', defaultValue: 'CUSTOM', options: [{ label: 'Custom API', value: 'CUSTOM' }, { label: 'News Sentiment', value: 'NEWS' }, { label: 'Social Sentiment', value: 'SOCIAL' }] },
      { key: 'symbol', label: 'Symbol', type: 'text', defaultValue: 'EURUSD' },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'Sentiment provider/API connection is not configured.',
  },
  {
    type: 'OrderBook',
    category: 'Input & Data',
    name: 'Order Book',
    shortTag: 'DATA',
    description: 'Depth-of-market input for bid/ask liquidity analysis. Availability depends on broker and symbol.',
    inputs: [],
    outputs: [
      { id: 'out-bid', label: 'Bid Depth', dataType: 'series' },
      { id: 'out-ask', label: 'Ask Depth', dataType: 'series' },
    ],
    params: [
      { key: 'depthLevels', label: 'Depth Levels', type: 'number', defaultValue: 10, min: 1, max: 100, step: 1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'Broker market-book subscription and a normalised depth adapter are not connected.',
  },

  // Machine Learning — these are model design blocks, not live inference engines yet.
  {
    type: 'NeuralSignalPredictor',
    category: 'Machine Learning',
    name: 'Neural Signal Predictor',
    shortTag: 'ML',
    description: 'Neural-network inference block with score and direction outputs. Requires a trained model and inference runtime.',
    inputs: [{ id: 'in-market', label: 'Market Features', dataType: 'series' }],
    outputs: [
      { id: 'out-score', label: 'Prediction Score', dataType: 'series' },
      { id: 'out-signal', label: 'Signal', dataType: 'boolean' },
    ],
    params: [
      { key: 'modelName', label: 'Model Name', type: 'text', defaultValue: 'lstm_trend_v1' },
      { key: 'confidenceThreshold', label: 'Confidence Threshold', type: 'number', defaultValue: 0.65, min: 0.5, max: 0.99, step: 0.01 },
      { key: 'lookbackBars', label: 'Lookback Bars', type: 'number', defaultValue: 64, min: 8, max: 512, step: 8 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'No trained neural model, feature pipeline or inference service is connected.',
  },
  {
    type: 'RandomForestClassifier',
    category: 'Machine Learning',
    name: 'RandomForest Classifier',
    shortTag: 'ML',
    description: 'Tree-ensemble classification block for market regimes or directional labels. Requires model training and inference integration.',
    inputs: [{ id: 'in-features', label: 'Feature Vector', dataType: 'series' }],
    outputs: [
      { id: 'out-probability', label: 'Class Probability', dataType: 'series' },
      { id: 'out-class', label: 'Class Signal', dataType: 'boolean' },
    ],
    params: [
      { key: 'modelName', label: 'Model Name', type: 'text', defaultValue: 'random_forest_v1' },
      { key: 'trees', label: 'Number of Trees', type: 'number', defaultValue: 200, min: 10, max: 2000, step: 10 },
      { key: 'confidenceThreshold', label: 'Confidence Threshold', type: 'number', defaultValue: 0.6, min: 0.5, max: 0.99, step: 0.01 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'RandomForest training, model registry and inference runtime are not connected.',
  },
  {
    type: 'XGBoostTrend',
    category: 'Machine Learning',
    name: 'XGBoost Trend',
    shortTag: 'ML',
    description: 'Gradient-boosted trend classifier. Requires a trained XGBoost model and validated inference adapter.',
    inputs: [{ id: 'in-features', label: 'Feature Vector', dataType: 'series' }],
    outputs: [
      { id: 'out-score', label: 'Trend Score', dataType: 'series' },
      { id: 'out-trend', label: 'Trend State', dataType: 'boolean' },
    ],
    params: [
      { key: 'modelName', label: 'Model Name', type: 'text', defaultValue: 'xgboost_trend_v1' },
      { key: 'confidenceThreshold', label: 'Confidence Threshold', type: 'number', defaultValue: 0.62, min: 0.5, max: 0.99, step: 0.01 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'XGBoost model training, packaging and inference are not connected.',
  },
  {
    type: 'ReinforcementLearningPPO',
    category: 'Machine Learning',
    name: 'Reinforcement Learning (PPO)',
    shortTag: 'RL',
    description: 'Policy action block using Proximal Policy Optimisation. Requires a trained policy, observation schema and inference runtime.',
    inputs: [{ id: 'in-observation', label: 'Observation', dataType: 'series' }],
    outputs: [
      { id: 'out-action', label: 'Policy Action', dataType: 'boolean' },
      { id: 'out-confidence', label: 'Action Score', dataType: 'series' },
    ],
    params: [
      { key: 'policyName', label: 'Policy Name', type: 'text', defaultValue: 'ppo_scalper_v1' },
      { key: 'actionThreshold', label: 'Action Threshold', type: 'number', defaultValue: 0.6, min: 0.5, max: 0.99, step: 0.01 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'PPO training, policy evaluation and live inference are not connected.',
  },
  {
    type: 'LLMNewsParser',
    category: 'Machine Learning',
    name: 'LLM News Parser',
    shortTag: 'LLM',
    description: 'Extracts structured event and sentiment signals from news. Requires a connected news source and LLM provider.',
    inputs: [{ id: 'in-news', label: 'News Feed', dataType: 'series' }],
    outputs: [
      { id: 'out-sentiment', label: 'Sentiment Score', dataType: 'series' },
      { id: 'out-catalyst', label: 'Catalyst Flag', dataType: 'boolean' },
    ],
    params: [
      { key: 'model', label: 'Model', type: 'text', defaultValue: 'configured-news-model' },
      { key: 'impactThreshold', label: 'Impact Threshold', type: 'number', defaultValue: 0.7, min: 0.1, max: 1, step: 0.05 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'News ingestion, LLM provider and structured-output validation are not connected.',
  },

  // Extra indicator.
  {
    type: 'VolumeProfile',
    category: 'Indicators',
    name: 'Volume Profile',
    shortTag: 'VOLUME',
    description: 'Volume-at-price distribution, Point of Control and value area. Requires historical tick/real-volume data and its profile calculation engine.',
    inputs: [],
    outputs: [
      { id: 'out-poc', label: 'Point of Control', dataType: 'series' },
      { id: 'out-vah', label: 'Value Area High', dataType: 'series' },
      { id: 'out-val', label: 'Value Area Low', dataType: 'series' },
    ],
    params: [
      { key: 'lookbackBars', label: 'Lookback Bars', type: 'number', defaultValue: 100, min: 10, max: 2000, step: 10 },
      { key: 'valueAreaPercent', label: 'Value Area %', type: 'number', defaultValue: 70, min: 50, max: 95, step: 1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'Volume-at-price calculation and historical tick/real-volume source are not implemented.',
  },

  // Execution & Risk — three blocks map to existing native EA settings.
  {
    type: 'SmartTakeProfitStopLoss',
    category: 'Execution & Risk',
    name: 'Smart TakeProfit / StopLoss',
    shortTag: 'RISK',
    description: 'Sets the EA stop-loss and take-profit modes and values using the existing MQL5 position-management engine.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'Protected Signal', dataType: 'risk' }],
    params: [
      { key: 'stopLossMode', label: 'Stop-Loss Mode', type: 'select', defaultValue: 'ATR_MULTIPLE', options: [{ label: 'Fixed Pips', value: 'FIXED_PIPS' }, { label: 'ATR Multiple', value: 'ATR_MULTIPLE' }, { label: 'Swing', value: 'SWING' }] },
      { key: 'stopLossValue', label: 'Stop-Loss Value', type: 'number', defaultValue: 2, min: 0.1, max: 5000, step: 0.1 },
      { key: 'takeProfitMode', label: 'Take-Profit Mode', type: 'select', defaultValue: 'RISK_REWARD', options: [{ label: 'Fixed Pips', value: 'FIXED_PIPS' }, { label: 'Risk:Reward', value: 'RISK_REWARD' }, { label: 'ATR Multiple', value: 'ATR_MULTIPLE' }] },
      { key: 'takeProfitValue', label: 'Take-Profit Value', type: 'number', defaultValue: 2, min: 0.1, max: 10000, step: 0.1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'native',
  },
  {
    type: 'DynamicLotSizing',
    category: 'Execution & Risk',
    name: 'Dynamic Lot Sizing',
    shortTag: 'RISK',
    description: 'Maps position sizing to the existing fixed-lot, percentage-risk or equity-ratio MQL5 sizing engine.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'Sized Signal', dataType: 'risk' }],
    params: [
      { key: 'sizingMode', label: 'Sizing Mode', type: 'select', defaultValue: 'PERCENT_RISK', options: [{ label: 'Fixed Lots', value: 'FIXED_LOTS' }, { label: 'Percent Risk', value: 'PERCENT_RISK' }, { label: 'Equity Ratio', value: 'EQUITY_RATIO' }] },
      { key: 'fixedLots', label: 'Fixed Lots', type: 'number', defaultValue: 0.1, min: 0.01, max: 100, step: 0.01 },
      { key: 'riskPercent', label: 'Risk %', type: 'number', defaultValue: 0.5, min: 0.01, max: 10, step: 0.01 },
      { key: 'equityPerLotUnit', label: 'Equity per Lot Unit', type: 'number', defaultValue: 1000, min: 100, max: 10000000, step: 100 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'native',
  },
  {
    type: 'BreakevenTrigger',
    category: 'Execution & Risk',
    name: 'Breakeven Trigger',
    shortTag: 'RISK',
    description: 'Maps the breakeven trigger and offset into the existing MQL5 position-management engine.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'Protected Signal', dataType: 'risk' }],
    params: [
      { key: 'enabled', label: 'Enable Breakeven', type: 'boolean', defaultValue: true },
      { key: 'triggerPips', label: 'Trigger Pips', type: 'number', defaultValue: 25, min: 1, max: 5000, step: 1 },
      { key: 'offsetPips', label: 'Offset Pips', type: 'number', defaultValue: 2, min: 0, max: 1000, step: 1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'native',
  },
  {
    type: 'TrailingATR',
    category: 'Execution & Risk',
    name: 'Trailing ATR',
    shortTag: 'RISK',
    description: 'ATR-based volatility trailing stop. The current EA generator supports fixed-distance trailing only; this ATR mode is a design block pending implementation.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'Trailing Signal', dataType: 'risk' }],
    params: [
      { key: 'atrPeriod', label: 'ATR Period', type: 'number', defaultValue: 14, min: 1, max: 200, step: 1 },
      { key: 'atrMultiplier', label: 'ATR Multiplier', type: 'number', defaultValue: 2, min: 0.1, max: 20, step: 0.1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'ATR-driven trailing logic is not yet represented in the MQL5 generator.',
  },
  {
    type: 'PyramidingMatrix',
    category: 'Execution & Risk',
    name: 'Pyramiding Matrix',
    shortTag: 'RISK',
    description: 'Configurable scale-in matrix with spacing, level and exposure rules. This is distinct from the existing grid mode and remains a design-stage block.',
    inputs: [{ id: 'in-signal', label: 'Order Signal', dataType: 'signal' }],
    outputs: [{ id: 'out-risk', label: 'Pyramiding Plan', dataType: 'risk' }],
    params: [
      { key: 'maxLevels', label: 'Maximum Levels', type: 'number', defaultValue: 3, min: 1, max: 20, step: 1 },
      { key: 'spacingPoints', label: 'Spacing Points', type: 'number', defaultValue: 250, min: 1, max: 100000, step: 1 },
      { key: 'sizeMultiplier', label: 'Size Multiplier', type: 'number', defaultValue: 1, min: 0.1, max: 5, step: 0.1 },
    ],
    defaultOutputBuffers: [],
    implementationStatus: 'requires_integration',
    implementationNote: 'A standalone pyramiding matrix has not been implemented; existing grid settings are not substituted for it.',
  }
];

export interface NodeParameterSummaryItem {
  key: string;
  label: string;
  value: string;
}

/** Build a compact, readable summary of the parameters that define a graph node. */
export function getNodeParameterSummary(
  item: ComponentCatalogItem | undefined,
  values: Record<string, number | string | boolean>,
  maxItems = 3
): { items: NodeParameterSummaryItem[]; remaining: number } {
  if (!item || maxItems <= 0) return { items: [], remaining: 0 };
  const schemas = item.params;
  const timeframe = schemas.find((param) => param.key === 'timeframe');
  const prioritized = timeframe
    ? [timeframe, ...schemas.filter((param) => param.key !== 'timeframe')]
    : schemas;
  const visible = prioritized.slice(0, maxItems);
  const items = visible.map((param) => {
    const raw = values[param.key] ?? param.defaultValue;
    const option = param.options?.find((candidate) => String(candidate.value) === String(raw));
    const value = option
      ? option.label
      : typeof raw === 'boolean'
        ? (raw ? 'On' : 'Off')
        : String(raw);
    return { key: param.key, label: param.label, value };
  });
  return { items, remaining: Math.max(0, schemas.length - items.length) };
}

export function normalizeComponentParamValue(
  param: ComponentParamSchema,
  value: string | number | boolean
): string | number | boolean | null {
  if (param.type === 'text') {
    return typeof value === 'string' ? value : null;
  }
  if (param.type === 'boolean') {
    return typeof value === 'boolean' ? value : null;
  }
  if (param.type === 'select') {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    return param.options?.some((option) => String(option.value) === String(value))
      ? value
      : null;
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (param.min !== undefined && value < param.min) return null;
  if (param.max !== undefined && value > param.max) return null;
  return value;
}

export const COMPONENT_CATALOG_MAP: Record<ComponentTypeId, ComponentCatalogItem> = COMPONENT_CATALOG.reduce(
  (acc, item) => {
    acc[item.type] = item;
    return acc;
  },
  {} as Record<ComponentTypeId, ComponentCatalogItem>
);

export function getComponentCatalogItem(type: ComponentTypeId): ComponentCatalogItem {
  return COMPONENT_CATALOG_MAP[type];
}

export function searchComponentCatalog(query: string, category?: LibraryCategory | 'ALL'): ComponentCatalogItem[] {
  const q = query.trim().toLowerCase();
  return COMPONENT_CATALOG.filter((item) => {
    if (category && category !== 'ALL' && item.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });
}
