export function cloneWorkspaceSnapshot<T extends {
  symbols: string[]; studies: unknown[]; timeframeByChart?: Record<string, string>; indicatorSettings?: Record<string, unknown>;
  indicatorParameters?: Record<string, Record<string, number>>; indicatorInstances?: unknown[];
  indicatorStyles?: Record<string, unknown>; drawingsByChart?: Record<string, unknown[]>;
  hiddenIndicatorLinesByChart?: Record<string, Record<string, boolean>>;
}>(workspace: T): T {
  return { ...workspace, symbols: [...workspace.symbols], studies: [...workspace.studies], ...(workspace.timeframeByChart ? { timeframeByChart: { ...workspace.timeframeByChart } } : {}),
    ...(workspace.indicatorSettings ? { indicatorSettings: { ...workspace.indicatorSettings } } : {}),
    ...(workspace.indicatorParameters ? { indicatorParameters: structuredClone(workspace.indicatorParameters) } : {}),
    ...(workspace.indicatorInstances ? { indicatorInstances: structuredClone(workspace.indicatorInstances) } : {}),
    ...(workspace.indicatorStyles ? { indicatorStyles: structuredClone(workspace.indicatorStyles) } : {}),
    ...(workspace.drawingsByChart ? { drawingsByChart: structuredClone(workspace.drawingsByChart) } : {}),
    ...(workspace.hiddenIndicatorLinesByChart ? { hiddenIndicatorLinesByChart: structuredClone(workspace.hiddenIndicatorLinesByChart) } : {}),
  };
}
