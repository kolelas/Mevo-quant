export type DrawingHistory<T> = { past: T[]; future: T[] };

export function commitDrawingHistory<T>(history: DrawingHistory<T>, current: T, _next: T): DrawingHistory<T> {
  return { past: [...history.past.slice(-39), current], future: [] };
}

export function undoDrawingHistory<T>(history: DrawingHistory<T>, current: T): { history: DrawingHistory<T>; value: T } | null {
  if (!history.past.length) return null;
  const value = history.past[history.past.length - 1];
  return { history: { past: history.past.slice(0, -1), future: [current, ...history.future].slice(0, 40) }, value };
}

export function redoDrawingHistory<T>(history: DrawingHistory<T>, current: T): { history: DrawingHistory<T>; value: T } | null {
  if (!history.future.length) return null;
  const value = history.future[0];
  return { history: { past: [...history.past, current].slice(-40), future: history.future.slice(1) }, value };
}
