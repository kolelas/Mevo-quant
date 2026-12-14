import { OFFLINE_CONNECTION_ADAPTERS, type ConnectionProviderId } from './connectionInfrastructure';

export type ConnectionProfileEnvironment = 'DEMO' | 'SANDBOX';
export type ConnectionProfile = {
  id: string;
  name: string;
  adapterId: ConnectionProviderId;
  environment: ConnectionProfileEnvironment;
  symbolLabels: Record<string, string>;
  createdAt: string;
  updatedAt: string;
};
export type ConnectionProfileDraft = {
  name: string;
  adapterId: string;
  environment: string;
  mappingsText: string;
};
export type ConnectionProfileValidation = { errors: string[]; symbolLabels: Record<string, string> };

const providerIds = new Set<string>(OFFLINE_CONNECTION_ADAPTERS.map(adapter => adapter.id));
const validLabel = /^[A-Z0-9][A-Z0-9._-]{1,23}$/;

export function validateConnectionProfileDraft(
  draft: ConnectionProfileDraft,
  existing: ConnectionProfile[],
  editingId?: string,
): ConnectionProfileValidation {
  const errors: string[] = [];
  const name = draft.name.trim();
  if (!name || name.length > 48) errors.push('Profile name must contain 1–48 characters.');
  if (!providerIds.has(draft.adapterId)) errors.push('Choose a supported local adapter.');
  if (draft.environment !== 'DEMO' && draft.environment !== 'SANDBOX') errors.push('Choose a supported local environment.');
  if (existing.some(profile => profile.id !== editingId && profile.name.toLowerCase() === name.toLowerCase())) errors.push('A profile with that name already exists.');
  const symbolLabels: Record<string, string> = {};
  const seenLabels = new Set<string>();
  const rows = draft.mappingsText.split(/[;,\n]+/).map(row => row.trim()).filter(Boolean);
  if (rows.length > 20) errors.push('A profile can contain at most 20 symbol labels.');
  for (const row of rows.slice(0, 20)) {
    const parts = row.split('=').map(part => part.trim().toUpperCase());
    if (parts.length !== 2 || !validLabel.test(parts[0]) || !validLabel.test(parts[1])) {
      errors.push('Use symbol labels in SOURCE=DEMO_ALIAS format (2–24 letters, numbers or . _ -).');
      continue;
    }
    const [source, alias] = parts;
    if (symbolLabels[source]) errors.push('Duplicate source symbol: ' + source + '.');
    if (seenLabels.has(alias)) errors.push('Duplicate demo alias: ' + alias + '.');
    symbolLabels[source] = alias;
    seenLabels.add(alias);
  }
  return { errors: [...new Set(errors)], symbolLabels };
}

export function sanitizeConnectionProfiles(value: unknown): ConnectionProfile[] {
  if (!Array.isArray(value)) return [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const result: ConnectionProfile[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const profile = item as Partial<ConnectionProfile>;
    if (typeof profile.id !== 'string' || !profile.id || profile.id.length > 100 || seenIds.has(profile.id)) continue;
    if (typeof profile.name !== 'string' || !profile.name.trim() || profile.name.length > 48) continue;
    const normalizedName = profile.name.trim().toLowerCase();
    if (seenNames.has(normalizedName)) continue;
    if (typeof profile.adapterId !== 'string' || !providerIds.has(profile.adapterId)) continue;
    if (profile.environment !== 'DEMO' && profile.environment !== 'SANDBOX') continue;
    if (typeof profile.createdAt !== 'string' || !Number.isFinite(Date.parse(profile.createdAt))) continue;
    if (typeof profile.updatedAt !== 'string' || !Number.isFinite(Date.parse(profile.updatedAt))) continue;
    if (!profile.symbolLabels || typeof profile.symbolLabels !== 'object' || Array.isArray(profile.symbolLabels)) continue;
    const symbolLabels: Record<string, string> = {};
    const entries = Object.entries(profile.symbolLabels as Record<string, unknown>);
    if (entries.length > 20) continue;
    let valid = true;
    const aliases = new Set<string>();
    for (const [source, alias] of entries) {
      if (!validLabel.test(source) || typeof alias !== 'string' || !validLabel.test(alias) || aliases.has(alias)) { valid = false; break; }
      aliases.add(alias);
      symbolLabels[source] = alias;
    }
    if (!valid) continue;
    seenIds.add(profile.id);
    seenNames.add(normalizedName);
    result.push({ id: profile.id, name: profile.name.trim(), adapterId: profile.adapterId as ConnectionProviderId, environment: profile.environment, symbolLabels, createdAt: profile.createdAt, updatedAt: profile.updatedAt });
    if (result.length >= 30) break;
  }
  return result;
}

export function formatConnectionProfileMappings(profile: ConnectionProfile): string {
  return Object.entries(profile.symbolLabels).map(([source, alias]) => source + '=' + alias).join('\n');
}
