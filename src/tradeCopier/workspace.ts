export type WorkspaceProfile = { id: string; name: string; role: 'Source' | 'Destination'; status: 'Ready' | 'Paused' };
export type WorkspaceValidation = {
  profiles: WorkspaceProfile[];
  mapping: Record<string, boolean>;
  maxDestinations: number;
  dailyLimit: number;
};
export function validateWorkspace(config: WorkspaceValidation): string[] {
  const errors: string[] = [];
  const sources = config.profiles.filter(profile => profile.role === 'Source' && profile.status === 'Ready');
  const destinations = config.profiles.filter(profile => profile.role === 'Destination');
  const readyDestinations = destinations.filter(profile => profile.status === 'Ready');
  if (!sources.length) errors.push('Add or enable at least one ready source profile.');
  if (!destinations.length) errors.push('Add at least one destination profile.');
  if (destinations.length > config.maxDestinations) errors.push('Destination count exceeds the configured profile cap.');
  if (!readyDestinations.some(profile => config.mapping[profile.id])) errors.push('Enable at least one ready destination in the routing preview.');
  if (!Number.isFinite(config.dailyLimit) || config.dailyLimit < 0.1 || config.dailyLimit > 5) errors.push('Daily limit must be between 0.1% and 5%.');
  return errors;
}
