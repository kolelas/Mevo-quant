export type IndicatorVisibilityMap = Record<string, boolean>;

/** Toggle one indicator series without mutating the saved visibility map. */
export function toggleIndicatorVisibility(current: IndicatorVisibilityMap, key: string): IndicatorVisibilityMap {
  return { ...current, [key]: !current[key] };
}

/** Missing keys remain visible so older workspaces keep their original appearance. */
export function isIndicatorSeriesVisible(hidden: IndicatorVisibilityMap, key: string): boolean {
  return hidden[key] !== true;
}
