export type PreviewProfile = { id: string; name: string; status: 'Ready' | 'Paused'; enabled: boolean };
export type PreviewDirection = 'Any' | 'Long' | 'Short';
export type PreviewSession = 'Any' | 'London' | 'New York' | 'Asia';
export type RoutingPreviewInput = { sourceSymbol: string; sampleDirection: 'Long' | 'Short'; sampleSession: 'London' | 'New York' | 'Asia'; directionFilter: PreviewDirection; sessionFilter: PreviewSession; aliases: Record<string, string>; destinations: PreviewProfile[] };
export type RoutingPreviewRow = { destinationId: string; destinationName: string; alias: string; state: 'PREVIEW' | 'FILTERED' | 'PAUSED' | 'INVALID'; reason: string };
export type RoutingPreviewResult = { rows: RoutingPreviewRow[]; conflicts: string[] };
const SYMBOL_PATTERN = /^[A-Z0-9._-]{3,20}$/;

export function buildRoutingPreview(input: RoutingPreviewInput): RoutingPreviewResult {
  const normalized = input.destinations.map(destination => ({
    destination,
    alias: (input.aliases[destination.id] ?? input.sourceSymbol).trim().toUpperCase(),
    explicitlyAssigned: Object.prototype.hasOwnProperty.call(input.aliases, destination.id),
  }));
  const conflicts: string[] = [];
  const byAlias = new Map<string, string[]>();

  for (const item of normalized) {
    if (!item.alias || !SYMBOL_PATTERN.test(item.alias)) {
      conflicts.push(item.destination.name + ': symbol alias is blank or contains unsupported characters.');
      continue;
    }
    // The shared source-symbol default is valid across destinations. Only report a
    // collision when at least one destination has explicitly overridden its alias.
    if (item.destination.enabled && item.destination.status === 'Ready') {
      byAlias.set(item.alias, [...(byAlias.get(item.alias) ?? []), item.destination.name]);
    }
  }

  const conflictingAliases = new Set<string>();
  for (const [alias, names] of byAlias) {
    const hasExplicitOverride = normalized.some(item =>
      item.alias === alias && item.explicitlyAssigned && item.destination.enabled && item.destination.status === 'Ready'
    );
    if (names.length > 1 && hasExplicitOverride) {
      conflicts.push('Alias collision: ' + alias + ' is assigned to ' + names.join(', ') + '.');
      conflictingAliases.add(alias);
    }
  }

  const rows = normalized.map(({ destination, alias }): RoutingPreviewRow => {
    if (!alias || !SYMBOL_PATTERN.test(alias)) return { destinationId: destination.id, destinationName: destination.name, alias, state: 'INVALID', reason: 'Enter a valid demo alias (3–20 letters, numbers, dot, underscore or hyphen).' };
    if (destination.status !== 'Ready') return { destinationId: destination.id, destinationName: destination.name, alias, state: 'PAUSED', reason: 'Profile is paused in the local workspace.' };
    if (!destination.enabled) return { destinationId: destination.id, destinationName: destination.name, alias, state: 'FILTERED', reason: 'Destination mapping is switched off.' };
    if (input.directionFilter !== 'Any' && input.directionFilter !== input.sampleDirection) return { destinationId: destination.id, destinationName: destination.name, alias, state: 'FILTERED', reason: 'Display filter excludes the illustrative ' + input.sampleDirection.toLowerCase() + ' scenario.' };
    if (input.sessionFilter !== 'Any' && input.sessionFilter !== input.sampleSession) return { destinationId: destination.id, destinationName: destination.name, alias, state: 'FILTERED', reason: 'Display filter excludes the illustrative ' + input.sampleSession + ' session.' };
    if (conflictingAliases.has(alias)) return { destinationId: destination.id, destinationName: destination.name, alias, state: 'INVALID', reason: 'Alias is shared by another enabled destination; resolve the preview conflict.' };
    return { destinationId: destination.id, destinationName: destination.name, alias, state: 'PREVIEW', reason: 'Alias and display-only filters passed local preview checks.' };
  });

  return { rows, conflicts };
}
