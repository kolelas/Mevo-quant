export type WorkspaceProfile = { id: string; name: string; role: 'Source' | 'Destination'; status: 'Ready' | 'Paused' };
export type WorkspaceAccount = WorkspaceProfile & { venue: string; balance: number; connectionProfileId?: string | null };
export type WorkspaceEvent = { id: string | number; time: string; type: string; detail: string; status: string };
export type WorkspaceSnapshot = {
  accounts: WorkspaceAccount[];
  events: WorkspaceEvent[];
  dailyLimit: number;
  maxProfiles: number;
  requireReview: boolean;
  paused: boolean;
  mapping: Record<string, boolean>;
};
export type WorkspaceValidation = {
  profiles: WorkspaceProfile[];
  mapping: Record<string, boolean>;
  maxDestinations: number;
  dailyLimit: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value: unknown, max = 120): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;

export function sanitizeWorkspaceSnapshot(value: unknown, defaults: WorkspaceSnapshot): WorkspaceSnapshot {
  if (!isRecord(value)) return defaults;
  let accounts = defaults.accounts;
  if (Array.isArray(value.accounts)) {
    const seen = new Set<string>();
    accounts = value.accounts.flatMap((item): WorkspaceAccount[] => {
      if (!isRecord(item)) return [];
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const venue = typeof item.venue === 'string' ? item.venue.trim() : '';
      const balance = Number(item.balance);
      if (!isText(id, 80) || !isText(name, 40) || !isText(venue, 80) ||
          !Number.isFinite(balance) || balance < 0 || balance > 1_000_000_000_000 ||
          (item.role !== 'Source' && item.role !== 'Destination') ||
          (item.status !== 'Ready' && item.status !== 'Paused') || seen.has(id)) return [];
      const connectionProfileId = typeof item.connectionProfileId === 'string' && item.connectionProfileId.trim().length > 0 && item.connectionProfileId.trim().length <= 100
        ? item.connectionProfileId.trim() : null;
      seen.add(id);
      return [{ id, name, venue, balance, role: item.role, status: item.status,
        ...(connectionProfileId ? { connectionProfileId } : {}) }];
    }).slice(0, 50);
  }
  let events = defaults.events;
  if (Array.isArray(value.events)) {
    events = value.events.flatMap((item): WorkspaceEvent[] => {
      if (!isRecord(item) || !(typeof item.id === 'string' || (typeof item.id === 'number' && Number.isFinite(item.id))) ||
          !isText(item.time, 40) || !isText(item.type, 60) || !isText(item.detail, 500) ||
          !isText(item.status, 24)) return [];
      return [{ id: item.id, time: item.time, type: item.type, detail: item.detail, status: item.status }];
    }).slice(0, 100);
  }
  const destinationIds = new Set(accounts.filter(a => a.role === 'Destination').map(a => a.id));
  const sourceMapping = isRecord(value.mapping) ? value.mapping : defaults.mapping;
  const mapping: Record<string, boolean> = {};
  for (const [id, enabled] of Object.entries(sourceMapping)) {
    if (destinationIds.has(id) && typeof enabled === 'boolean') mapping[id] = enabled;
  }
  for (const [id, enabled] of Object.entries(defaults.mapping)) {
    if (destinationIds.has(id) && mapping[id] === undefined) mapping[id] = enabled;
  }
  const dailyLimit = typeof value.dailyLimit === 'number' && Number.isFinite(value.dailyLimit) &&
    value.dailyLimit >= 0.1 && value.dailyLimit <= 5 ? value.dailyLimit : defaults.dailyLimit;
  const maxProfiles = [1, 3, 5, 10].includes(Number(value.maxProfiles)) ? Number(value.maxProfiles) : defaults.maxProfiles;
  return {
    accounts, events, dailyLimit, maxProfiles,
    requireReview: typeof value.requireReview === 'boolean' ? value.requireReview : defaults.requireReview,
    paused: typeof value.paused === 'boolean' ? value.paused : defaults.paused,
    mapping,
  };
}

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
