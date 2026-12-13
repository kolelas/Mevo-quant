export type IndicatorBar = { open: number; high: number; low: number; close: number; volume?: number };
export type IndicatorId =
  | 'sma' | 'ema' | 'smma' | 'lwma' | 'bollinger' | 'envelopes'
  | 'rsi' | 'macd' | 'stochastic' | 'cci' | 'atr' | 'momentum'
  | 'roc' | 'williams-r' | 'obv' | 'mfi' | 'adx' | 'parabolic-sar'
  | 'ichimoku' | 'awesome-oscillator' | 'acceleration-oscillator'
  | 'alligator' | 'fractals' | 'standard-deviation';

export type IndicatorCategory = 'trend' | 'momentum' | 'volatility' | 'volume' | 'bill-williams' | 'cloud';
export type IndicatorDefinition = {
  id: IndicatorId;
  name: string;
  category: IndicatorCategory;
  overlay: boolean;
  description: string;
  defaults: Record<string, number>;
  status: 'available' | 'in-development';
};

export type IndicatorOutput = Record<string, (number | null)[]>;

/** Returns every populated output line in stable calculation order. */
export function getIndicatorSeries(output: IndicatorOutput): [string, (number | null)[]][] {
  return Object.entries(output).filter(([, values]) => values.some((value) => value !== null));
}

export const INDICATOR_CATALOG: IndicatorDefinition[] = [
  { id: 'sma', name: 'Simple Moving Average', category: 'trend', overlay: true, description: 'Arithmetic mean of closing prices over a rolling period.', defaults: { period: 20 }, status: 'available' },
  { id: 'ema', name: 'Exponential Moving Average', category: 'trend', overlay: true, description: 'Exponentially weighted moving average.', defaults: { period: 20 }, status: 'available' },
  { id: 'smma', name: 'Smoothed Moving Average', category: 'trend', overlay: true, description: 'Smoothed moving average with recursive weighting.', defaults: { period: 14 }, status: 'available' },
  { id: 'lwma', name: 'Linear Weighted Moving Average', category: 'trend', overlay: true, description: 'Moving average with linearly increasing weights.', defaults: { period: 20 }, status: 'available' },
  { id: 'bollinger', name: 'Bollinger Bands', category: 'volatility', overlay: true, description: 'Moving average with standard-deviation envelopes.', defaults: { period: 20, deviation: 2 }, status: 'available' },
  { id: 'envelopes', name: 'Moving Average Envelopes', category: 'volatility', overlay: true, description: 'Moving average bands at a configurable percentage distance.', defaults: { period: 20, percent: 0.1 }, status: 'available' },
  { id: 'rsi', name: 'Relative Strength Index', category: 'momentum', overlay: false, description: 'Wilder-smoothed ratio of average gains to losses.', defaults: { period: 14 }, status: 'available' },
  { id: 'macd', name: 'MACD', category: 'momentum', overlay: false, description: 'Difference between fast and slow exponential averages with signal line.', defaults: { fast: 12, slow: 26, signal: 9 }, status: 'available' },
  { id: 'stochastic', name: 'Stochastic Oscillator', category: 'momentum', overlay: false, description: 'Close location within the rolling high-low range.', defaults: { kPeriod: 5, dPeriod: 3, slowing: 3 }, status: 'available' },
  { id: 'cci', name: 'Commodity Channel Index', category: 'momentum', overlay: false, description: 'Typical-price deviation normalised by mean deviation.', defaults: { period: 20 }, status: 'available' },
  { id: 'atr', name: 'Average True Range', category: 'volatility', overlay: false, description: 'Wilder-smoothed true range.', defaults: { period: 14 }, status: 'available' },
  { id: 'momentum', name: 'Momentum', category: 'momentum', overlay: false, description: 'Current close compared with the close N bars earlier.', defaults: { period: 14 }, status: 'available' },
  { id: 'roc', name: 'Rate of Change', category: 'momentum', overlay: false, description: 'Percentage change from the close N bars earlier.', defaults: { period: 12 }, status: 'available' },
  { id: 'williams-r', name: 'Williams %R', category: 'momentum', overlay: false, description: 'Close position within the rolling high-low range.', defaults: { period: 14 }, status: 'available' },
  { id: 'obv', name: 'On-Balance Volume', category: 'volume', overlay: false, description: 'Cumulative volume signed by close-to-close direction.', defaults: {}, status: 'available' },
  { id: 'mfi', name: 'Money Flow Index', category: 'volume', overlay: false, description: 'Volume-weighted typical-price money flow oscillator.', defaults: { period: 14 }, status: 'available' },
  { id: 'adx', name: 'Average Directional Index', category: 'trend', overlay: false, description: 'Wilder directional movement and trend-strength measure.', defaults: { period: 14 }, status: 'available' },
  { id: 'parabolic-sar', name: 'Parabolic SAR', category: 'trend', overlay: true, description: 'Stop-and-reversal trend-following curve.', defaults: { step: 0.02, maximum: 0.2 }, status: 'in-development' },
  { id: 'ichimoku', name: 'Ichimoku Cloud', category: 'cloud', overlay: true, description: 'Multi-line trend, momentum and projected support/resistance system.', defaults: { conversion: 9, base: 26, spanB: 52, displacement: 26 }, status: 'in-development' },
  { id: 'awesome-oscillator', name: 'Awesome Oscillator', category: 'bill-williams', overlay: false, description: 'Difference between short and long median-price averages.', defaults: { fast: 5, slow: 34 }, status: 'in-development' },
  { id: 'acceleration-oscillator', name: 'Acceleration Oscillator', category: 'bill-williams', overlay: false, description: 'Awesome Oscillator minus its short moving average.', defaults: { fast: 5, slow: 34, signal: 5 }, status: 'in-development' },
  { id: 'alligator', name: 'Alligator', category: 'bill-williams', overlay: true, description: 'Three smoothed moving averages with configurable shifts.', defaults: { jaw: 13, teeth: 8, lips: 5 }, status: 'in-development' },
  { id: 'fractals', name: 'Fractals', category: 'bill-williams', overlay: true, description: 'Local swing highs and lows confirmed by surrounding bars.', defaults: { wings: 2 }, status: 'in-development' },
  { id: 'standard-deviation', name: 'Standard Deviation', category: 'volatility', overlay: false, description: 'Rolling dispersion of closing prices around their mean.', defaults: { period: 20 }, status: 'available' },
];

const closes = (bars: IndicatorBar[]) => bars.map((bar) => bar.close);
const typical = (bar: IndicatorBar) => (bar.high + bar.low + bar.close) / 3;
const periodOf = (params: Record<string, number>, key = 'period', fallback = 14) => Math.max(1, Math.floor(params[key] ?? fallback));

export function simpleMovingAverage(values: number[], period: number): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null);
  for (let i = period - 1; i < values.length; i++) {
    let total = 0;
    for (let j = i - period + 1; j <= i; j++) total += values[j];
    result[i] = total / period;
  }
  return result;
}

export function exponentialMovingAverage(values: number[], period: number): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null);
  if (values.length < period) return result;
  const alpha = 2 / (period + 1);
  let previous = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
  result[period - 1] = previous;
  for (let i = period; i < values.length; i++) {
    previous = values[i] * alpha + previous * (1 - alpha);
    result[i] = previous;
  }
  return result;
}

export function rollingStandardDeviation(values: number[], period: number): (number | null)[] {
  const mean = simpleMovingAverage(values, period);
  return values.map((_, i) => {
    if (mean[i] === null) return null;
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += (values[j] - (mean[i] as number)) ** 2;
    return Math.sqrt(sum / period);
  });
}

function exponentialNullable(values: (number | null)[], period: number): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null);
  const alpha = 2 / (period + 1);
  let seed: number[] = [];
  let previous: number | null = null;

  values.forEach((value, index) => {
    if (value === null) {
      seed = [];
      previous = null;
      return;
    }
    if (previous === null) {
      seed.push(value);
      if (seed.length === period) {
        previous = seed.reduce((sum, item) => sum + item, 0) / period;
        result[index] = previous;
      }
      return;
    }
    previous = value * alpha + previous * (1 - alpha);
    result[index] = previous;
  });
  return result;
}

function wilderAverage(values: (number | null)[], period: number): (number | null)[] {
  const result: (number | null)[] = Array(values.length).fill(null);
  const seed: number[] = [];
  let previous: number | null = null;
  values.forEach((value, index) => {
    if (value === null) return;
    if (previous === null) {
      seed.push(value);
      if (seed.length === period) {
        previous = seed.reduce((sum, item) => sum + item, 0) / period;
        result[index] = previous;
      }
    } else {
      previous = (previous * (period - 1) + value) / period;
      result[index] = previous;
    }
  });
  return result;
}

export function calculateIndicator(id: IndicatorId, bars: IndicatorBar[], params: Record<string, number> = {}): IndicatorOutput {
  const period = periodOf(params);
  const close = closes(bars);
  const high = bars.map((bar) => bar.high);
  const low = bars.map((bar) => bar.low);
  const volume = bars.map((bar) => Math.max(0, bar.volume ?? 0));

  switch (id) {
    case 'sma': return { value: simpleMovingAverage(close, period) };
    case 'ema': return { value: exponentialMovingAverage(close, period) };
    case 'smma': return { value: wilderAverage(close.map((value) => value), period) };
    case 'lwma': {
      const result: (number | null)[] = Array(close.length).fill(null);
      const denominator = period * (period + 1) / 2;
      for (let i = period - 1; i < close.length; i++) {
        let total = 0;
        for (let j = 0; j < period; j++) total += close[i - period + 1 + j] * (j + 1);
        result[i] = total / denominator;
      }
      return { value: result };
    }
    case 'bollinger': {
      const middle = simpleMovingAverage(close, period);
      const deviation = rollingStandardDeviation(close, period);
      const multiplier = params.deviation ?? 2;
      return {
        middle,
        upper: middle.map((value, i) => value === null || deviation[i] === null ? null : value + multiplier * (deviation[i] as number)),
        lower: middle.map((value, i) => value === null || deviation[i] === null ? null : value - multiplier * (deviation[i] as number)),
      };
    }
    case 'envelopes': {
      const middle = simpleMovingAverage(close, period);
      const percent = (params.percent ?? 0.1) / 100;
      return { middle, upper: middle.map((value) => value === null ? null : value * (1 + percent)), lower: middle.map((value) => value === null ? null : value * (1 - percent)) };
    }
    case 'rsi': {
      const changes = close.map((value, i) => i === 0 ? null : value - close[i - 1]);
      const gains = changes.map((value) => value === null ? null : Math.max(0, value));
      const losses = changes.map((value) => value === null ? null : Math.max(0, -value));
      const avgGain = wilderAverage(gains, period);
      const avgLoss = wilderAverage(losses, period);
      return { value: avgGain.map((gain, i) => gain === null || avgLoss[i] === null ? null : (avgLoss[i] === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / (avgLoss[i] as number)))) };
    }
    case 'macd': {
      const fast = exponentialMovingAverage(close, periodOf(params, 'fast', 12));
      const slow = exponentialMovingAverage(close, periodOf(params, 'slow', 26));
      const line = fast.map((value, i) => value === null || slow[i] === null ? null : value - (slow[i] as number));
      const signal = exponentialNullable(line, periodOf(params, 'signal', 9));
      return { line, signal, histogram: line.map((value, i) => value === null || signal[i] === null ? null : value - (signal[i] as number)) };
    }
    case 'stochastic': {
      const kPeriod = periodOf(params, 'kPeriod', 5);
      const dPeriod = periodOf(params, 'dPeriod', 3);
      const slowing = periodOf(params, 'slowing', 3);
      const raw: (number | null)[] = Array(close.length).fill(null);
      for (let i = kPeriod - 1; i < close.length; i++) {
        const hh = Math.max(...high.slice(i - kPeriod + 1, i + 1));
        const ll = Math.min(...low.slice(i - kPeriod + 1, i + 1));
        raw[i] = hh === ll ? 50 : 100 * (close[i] - ll) / (hh - ll);
      }
      const k = simpleMovingAverage(raw.map((value) => value ?? 0), slowing).map((value, i) => i < kPeriod + slowing - 2 ? null : value);
      return { k, d: simpleMovingAverage(k.map((value) => value ?? 0), dPeriod).map((value, i) => i < kPeriod + slowing + dPeriod - 3 ? null : value) };
    }
    case 'cci': {
      const tp = bars.map(typical);
      const mean = simpleMovingAverage(tp, period);
      return { value: tp.map((value, i) => {
        if (mean[i] === null) return null;
        let deviation = 0;
        for (let j = i - period + 1; j <= i; j++) deviation += Math.abs(tp[j] - (mean[i] as number));
        const meanDeviation = deviation / period;
        return meanDeviation === 0 ? 0 : (value - (mean[i] as number)) / (0.015 * meanDeviation);
      }) };
    }
    case 'atr': {
      const tr = bars.map((bar, i) => i === 0 ? bar.high - bar.low : Math.max(bar.high - bar.low, Math.abs(bar.high - bars[i - 1].close), Math.abs(bar.low - bars[i - 1].close)));
      return { value: wilderAverage(tr, period) };
    }
    case 'momentum': return { value: close.map((value, i) => i < period ? null : value - close[i - period]) };
    case 'roc': return { value: close.map((value, i) => i < period || close[i - period] === 0 ? null : 100 * (value - close[i - period]) / close[i - period]) };
    case 'williams-r': return { value: close.map((value, i) => {
      if (i < period - 1) return null;
      const hh = Math.max(...high.slice(i - period + 1, i + 1));
      const ll = Math.min(...low.slice(i - period + 1, i + 1));
      return hh === ll ? -50 : -100 * (hh - value) / (hh - ll);
    }) };
    case 'obv': {
      let total = 0;
      return { value: close.map((value, i) => { if (i > 0) total += value > close[i - 1] ? volume[i] : value < close[i - 1] ? -volume[i] : 0; return total; }) };
    }
    case 'mfi': {
      const flow = bars.map((bar, i) => typical(bar) * volume[i]);
      return { value: close.map((_, i) => {
        if (i < period) return null;
        let positive = 0; let negative = 0;
        for (let j = i - period + 1; j <= i; j++) {
          if (typical(bars[j]) > typical(bars[j - 1])) positive += flow[j];
          else if (typical(bars[j]) < typical(bars[j - 1])) negative += flow[j];
        }
        return negative === 0 ? (positive === 0 ? 50 : 100) : 100 - 100 / (1 + positive / negative);
      }) };
    }
    case 'adx': {
      const tr: (number | null)[] = [];
      const plus: (number | null)[] = [];
      const minus: (number | null)[] = [];
      bars.forEach((bar, i) => {
        if (i === 0) { tr.push(null); plus.push(null); minus.push(null); return; }
        const up = bar.high - bars[i - 1].high;
        const down = bars[i - 1].low - bar.low;
        plus.push(up > down && up > 0 ? up : 0);
        minus.push(down > up && down > 0 ? down : 0);
        tr.push(Math.max(bar.high - bar.low, Math.abs(bar.high - bars[i - 1].close), Math.abs(bar.low - bars[i - 1].close)));
      });
      const smoothTr = wilderAverage(tr, period);
      const smoothPlus = wilderAverage(plus, period);
      const smoothMinus = wilderAverage(minus, period);
      const dx = tr.map((_, i) => {
        if (!smoothTr[i] || smoothPlus[i] === null || smoothMinus[i] === null) return null;
        const p = 100 * (smoothPlus[i] as number) / (smoothTr[i] as number);
        const m = 100 * (smoothMinus[i] as number) / (smoothTr[i] as number);
        return p + m === 0 ? 0 : 100 * Math.abs(p - m) / (p + m);
      });
      return { value: wilderAverage(dx, period) };
    }
    case 'standard-deviation': return { value: rollingStandardDeviation(close, period) };
    default: return {};
  }
}
