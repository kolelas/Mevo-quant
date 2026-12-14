export type ReplayWindow = { start: number; end: number };

export function getReplayWindow(index: number, totalBars: number, windowSize = 120): ReplayWindow {
  if (!Number.isInteger(totalBars) || totalBars < 0) throw new Error('Total bars must be a non-negative integer.');
  if (!Number.isInteger(windowSize) || windowSize < 1) throw new Error('Replay window size must be a positive integer.');
  if (totalBars === 0) return { start: 0, end: 0 };
  const safeIndex = Number.isFinite(index) ? Math.floor(index) : 0;
  const end = Math.max(1, Math.min(totalBars, safeIndex + 1));
  return { start: Math.max(0, end - windowSize), end };
}

export function advanceReplayIndex(index: number, totalBars: number, step = 1): number {
  if (!Number.isInteger(totalBars) || totalBars < 1) throw new Error('Replay requires at least one bar.');
  if (!Number.isInteger(step)) throw new Error('Replay step must be an integer.');
  const safeIndex = Number.isFinite(index) ? Math.floor(index) : 0;
  return Math.max(0, Math.min(totalBars - 1, safeIndex + step));
}
