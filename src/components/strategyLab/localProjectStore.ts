import { createStarterProjectData } from '../../strategyLab/defaults';
import { generateMql5FromSpec } from '../../strategyLab/mql5Generator';
import { StrategyLabProject } from '../../strategyLab/types';

export interface StrategyLabStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const STORAGE_PREFIX = 'mevo.strategy-lab.projects.v1:';

function browserStorage(): StrategyLabStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function storageKey(ownerId: string): string {
  return `${STORAGE_PREFIX}${encodeURIComponent(ownerId)}`;
}

export function readLocalProjects(
  ownerId: string,
  storage: StrategyLabStorage | null = browserStorage()
): StrategyLabProject[] {
  if (!storage || !ownerId) return [];
  try {
    const raw = storage.getItem(storageKey(ownerId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((project): project is StrategyLabProject => {
      if (!project || typeof project !== 'object') return false;
      const candidate = project as Partial<StrategyLabProject>;
      return candidate.ownerId === ownerId &&
        typeof candidate.id === 'string' &&
        typeof candidate.name === 'string' &&
        !!candidate.spec &&
        !!candidate.visualGraph &&
        Array.isArray(candidate.files) &&
        Array.isArray(candidate.versions);
    });
  } catch {
    // Preserve malformed data for diagnosis; never overwrite it during read.
    return [];
  }
}

export function writeLocalProjects(
  ownerId: string,
  projects: StrategyLabProject[],
  storage: StrategyLabStorage | null = browserStorage()
): boolean {
  if (!storage || !ownerId) return false;
  try {
    storage.setItem(storageKey(ownerId), JSON.stringify(
      projects.filter((project) => project.ownerId === ownerId)
    ));
    return true;
  } catch {
    return false;
  }
}

export function saveLocalProject(
  project: StrategyLabProject,
  storage: StrategyLabStorage | null = browserStorage()
): boolean {
  const projects = readLocalProjects(project.ownerId, storage);
  const index = projects.findIndex((item) => item.id === project.id);
  if (index >= 0) projects[index] = project;
  else projects.unshift(project);
  return writeLocalProjects(project.ownerId, projects, storage);
}

export function createLocalStarterProject(
  ownerId: string,
  storage: StrategyLabStorage | null = browserStorage()
): StrategyLabProject {
  const id = `proj-local-${globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)}`;
  const project = createStarterProjectData({
    id,
    ownerId,
    name: 'MEVO Alpha Trend EA (Local)',
    projectType: 'expert-advisor',
    mql5Generator: generateMql5FromSpec,
  });
  saveLocalProject(project, storage);
  return project;
}
