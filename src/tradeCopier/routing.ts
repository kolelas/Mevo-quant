export type DestinationMapping = Record<string, boolean>;

export function updateDestinationMapping(current: DestinationMapping, destinationId: string, enabled: boolean): DestinationMapping {
  if (!destinationId.trim()) return current;
  return { ...current, [destinationId]: enabled };
}

export function removeDestinationMapping(current: DestinationMapping, destinationId: string): DestinationMapping {
  if (!(destinationId in current)) return current;
  const next = { ...current };
  delete next[destinationId];
  return next;
}
