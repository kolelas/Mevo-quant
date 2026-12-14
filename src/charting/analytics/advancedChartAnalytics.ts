export type PriceVolumeBar = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

export type VolumeAtPriceBin = {
  index: number;
  low: number;
  high: number;
  price: number;
  volume: number;
  isPointOfControl: boolean;
};

/**
 * Derives Heikin-Ashi display candles from an existing OHLC series.
 * The source bars are never mutated; values remain illustrative when the
 * source series is synthetic.
 */
export function createHeikinAshiBars<T extends PriceVolumeBar>(bars: T[]): T[] {
  let previousOpen: number | null = null;
  let previousClose: number | null = null;

  return bars.map((bar) => {
    const close = (bar.open + bar.high + bar.low + bar.close) / 4;
    const open = previousOpen === null || previousClose === null
      ? (bar.open + bar.close) / 2
      : (previousOpen + previousClose) / 2;
    const high = Math.max(bar.high, open, close);
    const low = Math.min(bar.low, open, close);
    previousOpen = open;
    previousClose = close;
    return { ...bar, open, high, low, close };
  });
}

/**
 * Builds a candle-level volume-at-price approximation by assigning each
 * candle's volume to its typical price. This is not exchange trade-level
 * volume profile or footprint data.
 */
export function buildVolumeAtPriceProfile(
  bars: PriceVolumeBar[],
  requestedBins = 24,
): VolumeAtPriceBin[] {
  if (!bars.length) return [];
  if (!Number.isInteger(requestedBins) || requestedBins < 2 || requestedBins > 100) {
    throw new Error('Volume profile bins must be an integer between 2 and 100.');
  }

  const lowest = Math.min(...bars.map((bar) => bar.low));
  const highest = Math.max(...bars.map((bar) => bar.high));
  const span = highest - lowest;
  const width = span === 0 ? Math.max(Math.abs(highest) * 0.0001, 0.0001) : span / requestedBins;
  const profileHighest = span === 0 ? lowest + width * requestedBins : highest;
  const volumes = Array.from({ length: requestedBins }, () => 0);

  bars.forEach((bar) => {
    const typicalPrice = (bar.high + bar.low + bar.close) / 3;
    const index = Math.max(0, Math.min(requestedBins - 1, Math.floor((typicalPrice - lowest) / width)));
    volumes[index] += Math.max(0, bar.volume ?? 0);
  });

  const maxVolume = Math.max(...volumes);
  const pointOfControl = volumes.indexOf(maxVolume);
  return volumes.map((volume, index) => {
    const low = lowest + index * width;
    const high = index === requestedBins - 1 ? profileHighest : low + width;
    return {
      index,
      low,
      high,
      price: (low + high) / 2,
      volume,
      isPointOfControl: maxVolume > 0 && index === pointOfControl,
    };
  });
}
