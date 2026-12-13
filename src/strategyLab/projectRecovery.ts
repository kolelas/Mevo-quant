import { StrategyLabProject } from './types';

export const STRATEGY_RECOVERY_STORAGE_PREFIX = 'mevo.strategy-lab.recovery.v1:';

export interface StrategyProjectRecoveryDraft {
  formatVersion: 1;
  savedAt: string;
  project: StrategyLabProject;
}

export interface RecoveryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): RecoveryStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function recoveryKey(projectId: string): string {
  return `${STRATEGY_RECOVERY_STORAGE_PREFIX}${encodeURIComponent(projectId)}`;
}

export function saveStrategyProjectRecoveryDraft(
  project: StrategyLabProject,
  storage: RecoveryStorage | null = getBrowserStorage(),
  savedAt = new Date().toISOString()
): boolean {
  if (!storage) return false;
  const draft: StrategyProjectRecoveryDraft = {
    formatVersion: 1,
    savedAt,
    project,
  };
  try {
    storage.setItem(recoveryKey(project.id), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function readStrategyProjectRecoveryDraft(
  projectId: string,
  storage: RecoveryStorage | null = getBrowserStorage()
): StrategyProjectRecoveryDraft | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(recoveryKey(projectId));
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== 'object' ||
      value === null ||
      Array.isArray(value) ||
      (value as Record<string, unknown>).formatVersion !== 1 ||
      typeof (value as Record<string, unknown>).savedAt !== 'string' ||
      !Number.isFinite(Date.parse((value as Record<string, unknown>).savedAt as string))
    ) return null;
    const project = (value as Record<string, unknown>).project;
    if (
      typeof project !== 'object' ||
      project === null ||
      Array.isArray(project) ||
      (project as Record<string, unknown>).id !== projectId ||
      typeof (project as Record<string, unknown>).name !== 'string' ||
      typeof (project as Record<string, unknown>).description !== 'string' ||
      !Array.isArray((project as Record<string, unknown>).files) ||
      typeof (project as Record<string, unknown>).spec !== 'object' ||
      typeof (project as Record<string, unknown>).visualGraph !== 'object'
    ) return null;
    return value as StrategyProjectRecoveryDraft;
  } catch {
    return null;
  }
}

export function clearStrategyProjectRecoveryDraft(
  projectId: string,
  storage: RecoveryStorage | null = getBrowserStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(recoveryKey(projectId));
  } catch {
    // Recovery cleanup is best-effort; it must never interrupt project editing.
  }
}
