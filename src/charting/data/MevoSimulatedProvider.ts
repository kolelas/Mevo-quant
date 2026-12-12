type AssetClass = 'stocks' | 'forex' | 'crypto' | 'commodities';
type BarRange = { from?: number; to?: number; limit?: number };
type OHLCV = { time: number; open: number; high: number; low: number; close: number; volume?: number };
type ProviderInfo = { name: string; displayName: string; supportedTimeframes: string[]; capabilities: { enumerate: boolean; stream: boolean; symbolInfo: boolean } };
type SymbolDescriptor = { ticker: string; description: string; type: string };

interface ApiBar { timestamp: number; open: number; high: number; low: number; close: number; volume: number | null; }
interface BarsResponse { bars: ApiBar[]; notice: string; providerId: string; }
const SYMBOLS: Record<AssetClass, string[]> = {
  stocks: ['AAPL', 'MSFT', 'NVDA', 'TSLA'],
  forex: ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD'],
  crypto: ['BTCUSD', 'ETHUSD', 'SOLUSD', 'XRPUSD'],
  commodities: ['XAUUSD', 'XAGUSD', 'WTIUSD', 'BRENT'],
};
const TIMEFRAME_TO_API: Record<string, string> = { '1': '1m', '5': '5m', '15': '15m', '60': '1h', '240': '4h', D: '1d', '1D': '1d', W: '1w' };
const SYMBOL_CLASS = new Map<string, AssetClass>(Object.entries(SYMBOLS).flatMap(([assetClass, symbols]) => symbols.map((symbol) => [symbol, assetClass as AssetClass] as const)));

export class MevoSimulatedProvider {
  private readonly onStatus?: (message: string) => void;
  constructor(onStatus?: (message: string) => void) { this.onStatus = onStatus; }
  info(): ProviderInfo {
    return { name: 'mevo', displayName: 'MEVO Simulated Data', supportedTimeframes: ['1', '5', '15', '60', '240', 'D', 'W'], capabilities: { enumerate: true, stream: false, symbolInfo: false } };
  }
  async listSymbols(): Promise<SymbolDescriptor[]> {
    return Object.entries(SYMBOLS).flatMap(([assetClass, symbols]) => symbols.map((ticker) => ({ ticker, description: ticker + ' · ' + assetClass, type: assetClass })));
  }
  async getBars(ticker: string, timeframe: string, range: BarRange): Promise<OHLCV[]> {
    const symbol = ticker.trim().toUpperCase();
    const assetClass = SYMBOL_CLASS.get(symbol);
    const apiTimeframe = TIMEFRAME_TO_API[timeframe];
    if (!assetClass || !apiTimeframe) { this.onStatus?.('No simulated series is configured for ' + symbol + ' at ' + timeframe + '.'); return []; }
    const params = new URLSearchParams({ assetClass, symbol, timeframe: apiTimeframe, limit: String(Math.min(500, Math.max(1, range.limit ?? 240))) });
    if (range.from !== undefined) params.set('from', String(Math.floor(range.from)));
    if (range.to !== undefined) params.set('to', String(Math.floor(range.to)));
    this.onStatus?.('Loading simulated ' + symbol + ' bars…');
    const response = await fetch('/api/v1/charting/bars?' + params.toString());
    if (!response.ok) {
      const payload = await response.json().catch(() => ({})) as { error?: string };
      const message = payload.error || 'Chart data request failed (' + response.status + ').';
      this.onStatus?.(message); throw new Error(message);
    }
    const payload = await response.json() as BarsResponse;
    const bars = payload.bars.map((bar) => ({ time: bar.timestamp, open: bar.open, high: bar.high, low: bar.low, close: bar.close, ...(bar.volume === null ? {} : { volume: bar.volume }) }));
    this.onStatus?.(symbol + ': ' + bars.length + ' synthetic bars · ' + payload.providerId);
    return bars;
  }
}
