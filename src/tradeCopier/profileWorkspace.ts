import type { WorkspaceAccount } from './workspace';
import { sanitizeConnectionProfiles, type ConnectionProfile } from './connectionProfiles';

export type ProfileAssignmentStatus = 'UNASSIGNED' | 'MISSING' | 'COMPATIBLE' | 'REVIEW';
export type ProfileAssignmentResult = { status: ProfileAssignmentStatus; message: string; profile?: ConnectionProfile };

export function evaluateProfileAssignment(account: Pick<WorkspaceAccount, 'venue' | 'connectionProfileId'>, profiles: ConnectionProfile[]): ProfileAssignmentResult {
  if (!account.connectionProfileId) return { status: 'UNASSIGNED', message: 'No local provider profile assigned.' };
  const profile = profiles.find(item => item.id === account.connectionProfileId);
  if (!profile) return { status: 'MISSING', message: 'Assigned local profile no longer exists.' };
  const venue = account.venue.toLowerCase();
  if ((venue.includes('mt5') && profile.adapterId !== 'mt5-demo') ||
      (venue.includes('ctrader') && profile.adapterId !== 'ctrader-demo') ||
      (venue.includes('sandbox') && profile.environment !== 'SANDBOX') ||
      (venue.includes('demo') && profile.environment !== 'DEMO')) {
    return { status: 'REVIEW', message: 'Provider type or environment differs from the account profile label.', profile };
  }
  return { status: 'COMPATIBLE', message: 'Local metadata matches the account profile label.', profile };
}

export function sanitizeConnectionWorkspaceBackup(value: unknown): { accounts: WorkspaceAccount[]; connectionProfiles: ConnectionProfile[] } | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (input.version !== 1 || !Array.isArray(input.accounts) || !Array.isArray(input.connectionProfiles)) return null;
  const accounts: WorkspaceAccount[] = [];
  const seen = new Set<string>();
  for (const item of input.accounts) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const account = item as Record<string, unknown>;
    if (typeof account.id !== 'string' || seen.has(account.id) || typeof account.name !== 'string' ||
        typeof account.venue !== 'string' || typeof account.balance !== 'number' ||
        (account.role !== 'Source' && account.role !== 'Destination') ||
        (account.status !== 'Ready' && account.status !== 'Paused') ||
        account.name.length > 40 || account.venue.length > 80 || !Number.isFinite(account.balance) || account.balance < 0) continue;
    seen.add(account.id);
    accounts.push({ id: account.id, name: account.name.trim(), venue: account.venue, balance: account.balance, role: account.role, status: account.status,
      ...(typeof account.connectionProfileId === 'string' && account.connectionProfileId.length <= 100 ? { connectionProfileId: account.connectionProfileId } : {}) });
    if (accounts.length >= 50) break;
  }
  const connectionProfiles = sanitizeConnectionProfiles(input.connectionProfiles).slice(0, 30);
  const validProfileIds = new Set(connectionProfiles.map(profile => profile.id));
  return { accounts: accounts.map(account => account.connectionProfileId && !validProfileIds.has(account.connectionProfileId) ? { ...account, connectionProfileId: null } : account), connectionProfiles };
}
