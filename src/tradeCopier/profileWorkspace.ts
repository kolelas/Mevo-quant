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


export function createConnectionWorkspaceBackup(accounts: WorkspaceAccount[], connectionProfiles: ConnectionProfile[], exportedAt = new Date().toISOString()) {
  const safeAccounts = accounts.map(({ id, name, role, status, venue, balance, connectionProfileId }) => ({
    id, name, role, status, venue, balance, connectionProfileId: connectionProfileId ?? null,
  }));
  return { version: 1 as const, exportedAt, accounts: safeAccounts, connectionProfiles: sanitizeConnectionProfiles(connectionProfiles) };
}

export function createImportedDestinationMapping(accounts: Pick<WorkspaceAccount, 'id' | 'role'>[]): Record<string, boolean> {
  return Object.fromEntries(accounts.filter(account => account.role === 'Destination').map(account => [account.id, false]));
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
    const normalizedId = typeof account.id === 'string' ? account.id.trim() : '';
    if (!normalizedId || normalizedId.length > 80 || seen.has(normalizedId) ||
        typeof account.name !== 'string' || !account.name.trim() || account.name.length > 40 ||
        typeof account.venue !== 'string' || !account.venue.trim() || account.venue.length > 80 ||
        typeof account.balance !== 'number' || !Number.isFinite(account.balance) || account.balance < 0 || account.balance > 1_000_000_000_000 ||
        (account.role !== 'Source' && account.role !== 'Destination') ||
        (account.status !== 'Ready' && account.status !== 'Paused')) continue;
    const connectionProfileId = typeof account.connectionProfileId === 'string' &&
      account.connectionProfileId.trim().length > 0 && account.connectionProfileId.length <= 100
      ? account.connectionProfileId.trim() : null;
    seen.add(normalizedId);
    accounts.push({
      id: normalizedId, name: account.name.trim(), venue: account.venue.trim(),
      balance: account.balance, role: account.role, status: account.status,
      connectionProfileId,
    });
    if (accounts.length >= 50) break;
  }
  if (accounts.length === 0) return null;
  const connectionProfiles = sanitizeConnectionProfiles(input.connectionProfiles).slice(0, 30);
  const validProfileIds = new Set(connectionProfiles.map(profile => profile.id));
  return {
    accounts: accounts.map(account => account.connectionProfileId && !validProfileIds.has(account.connectionProfileId)
      ? { ...account, connectionProfileId: null } : account),
    connectionProfiles,
  };
}
