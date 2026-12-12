export type IndicatorPoint = number | null;

/**
 * Builds one closed SVG polygon for each contiguous upper/lower band segment.
 * Missing values split the band rather than drawing misleading bridges.
 */
export function buildIndicatorBandPaths(
  upper: IndicatorPoint[],
  lower: IndicatorPoint[],
  start: number,
  end: number,
  x: (index: number) => number,
  y: (value: number) => number,
): string[] {
  const paths: string[] = [];
  const segments: number[] = [];
  const limit = Math.min(upper.length, lower.length, end);

  const flush = () => {
    if (segments.length >= 2) {
      const upperPath = segments.map((index) => `${x(index)},${y(upper[index] as number)}`).join(' L ');
      const lowerPath = [...segments].reverse().map((index) => `${x(index)},${y(lower[index] as number)}`).join(' L ');
      paths.push(`M ${upperPath} L ${lowerPath} Z`);
    }
    segments.length = 0;
  };

  for (let index = Math.max(0, start); index < limit; index += 1) {
    const upperValue = upper[index];
    const lowerValue = lower[index];
    if (typeof upperValue === 'number' && Number.isFinite(upperValue)
      && typeof lowerValue === 'number' && Number.isFinite(lowerValue)) {
      segments.push(index);
    } else {
      flush();
    }
  }
  flush();
  return paths;
}
