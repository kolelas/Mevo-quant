import { validateSpecAgainstSchema } from './schema';
import {
  ProjectKind,
  SourceFileRecord,
  StrategyLabProject,
  StrategySpecification,
  VisualGraphState,
} from './types';

export const STRATEGY_PROJECT_FILE_FORMAT = 'mevo-strategy-project';
export const STRATEGY_PROJECT_FILE_VERSION = 1;
export const MAX_STRATEGY_PROJECT_FILE_BYTES = 10 * 1024 * 1024;

export interface StrategyProjectFilePayload {
  name: string;
  description: string;
  projectType: ProjectKind;
  spec: StrategySpecification;
  visualGraph: VisualGraphState;
  files: SourceFileRecord[];
}

interface StrategyProjectFileEnvelope {
  format: typeof STRATEGY_PROJECT_FILE_FORMAT;
  formatVersion: typeof STRATEGY_PROJECT_FILE_VERSION;
  exportedAt: string;
  project: StrategyProjectFilePayload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isProjectKind(value: unknown): value is ProjectKind {
  return value === 'strategy' || value === 'expert-advisor' || value === 'indicator';
}

function validateGraph(value: unknown): value is VisualGraphState {
  if (!isRecord(value) || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) return false;
  if (value.nodes.length > 500 || value.edges.length > 1500) return false;

  const nodeIds = new Set<string>();
  for (const node of value.nodes) {
    if (
      !isRecord(node) ||
      typeof node.id !== 'string' ||
      !node.id.trim() ||
      nodeIds.has(node.id) ||
      node.type !== 'strategyNode' ||
      !isRecord(node.position) ||
      !Number.isFinite(node.position.x) ||
      !Number.isFinite(node.position.y) ||
      !isRecord(node.data) ||
      typeof node.data.componentType !== 'string' ||
      typeof node.data.label !== 'string' ||
      !isRecord(node.data.params)
    ) return false;
    nodeIds.add(node.id);
  }

  const edgeIds = new Set<string>();
  for (const edge of value.edges) {
    if (
      !isRecord(edge) ||
      typeof edge.id !== 'string' ||
      !edge.id.trim() ||
      edgeIds.has(edge.id) ||
      typeof edge.source !== 'string' ||
      typeof edge.target !== 'string' ||
      !nodeIds.has(edge.source) ||
      !nodeIds.has(edge.target)
    ) return false;
    edgeIds.add(edge.id);
  }

  if (value.viewport !== undefined) {
    if (
      !isRecord(value.viewport) ||
      !Number.isFinite(value.viewport.x) ||
      !Number.isFinite(value.viewport.y) ||
      typeof value.viewport.zoom !== 'number' ||
      !Number.isFinite(value.viewport.zoom) ||
      value.viewport.zoom <= 0
    ) return false;
  }
  return true;
}

function validateSourceFiles(value: unknown): value is SourceFileRecord[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) return false;
  const paths = new Set<string>();
  let totalBytes = 0;

  for (const file of value) {
    if (
      !isRecord(file) ||
      typeof file.path !== 'string' ||
      !file.path.trim() ||
      file.path.startsWith('/') ||
      file.path.includes('\\') ||
      file.path.split('/').some((part) => part === '..' || part === '.' || part === '') ||
      paths.has(file.path) ||
      (file.language !== 'mql5' && file.language !== 'json') ||
      typeof file.content !== 'string' ||
      typeof file.updatedAt !== 'string' ||
      (file.readOnly !== undefined && typeof file.readOnly !== 'boolean') ||
      (file.manualOverride !== undefined && typeof file.manualOverride !== 'boolean')
    ) return false;
    paths.add(file.path);
    totalBytes += new TextEncoder().encode(file.content).byteLength;
    if (totalBytes > 8 * 1024 * 1024) return false;
  }
  return true;
}

export function buildStrategyProjectFile(project: StrategyLabProject): string {
  const envelope: StrategyProjectFileEnvelope = {
    format: STRATEGY_PROJECT_FILE_FORMAT,
    formatVersion: STRATEGY_PROJECT_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    project: {
      name: project.name,
      description: project.description,
      projectType: project.projectType,
      spec: project.spec,
      visualGraph: project.visualGraph,
      files: project.files,
    },
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseStrategyProjectFile(
  raw: string
): { valid: true; project: StrategyProjectFilePayload } | { valid: false; errors: string[] } {
  if (new TextEncoder().encode(raw).byteLength > MAX_STRATEGY_PROJECT_FILE_BYTES) {
    return { valid: false, errors: ['Project file exceeds the 10 MB import limit.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { valid: false, errors: ['File is not valid JSON.'] };
  }

  if (!isRecord(parsed) || parsed.format !== STRATEGY_PROJECT_FILE_FORMAT) {
    return { valid: false, errors: ['This is not a MEVO Strategy Lab project file.'] };
  }
  if (parsed.formatVersion !== STRATEGY_PROJECT_FILE_VERSION) {
    return { valid: false, errors: ['Unsupported project file version. Update Strategy Lab or export with a compatible version.'] };
  }
  if (!isRecord(parsed.project)) {
    return { valid: false, errors: ['Project payload is missing or malformed.'] };
  }

  const project = parsed.project;
  const errors: string[] = [];
  if (typeof project.name !== 'string' || !project.name.trim() || project.name.length > 100) {
    errors.push('Project name must contain 1–100 characters.');
  }
  if (typeof project.description !== 'string' || project.description.length > 2000) {
    errors.push('Project description is missing or exceeds 2,000 characters.');
  }
  if (!isProjectKind(project.projectType)) errors.push('Project type is not supported.');

  const specCheck = validateSpecAgainstSchema(project.spec);
  if (!specCheck.valid) {
    errors.push(...specCheck.errors.slice(0, 12).map((issue) => `Specification invalid (${issue.path}): ${issue.message}`));
  } else if ((project.spec as StrategySpecification).projectType !== project.projectType) {
    errors.push('Project type does not match the embedded strategy specification.');
  }

  if (!validateGraph(project.visualGraph)) {
    errors.push('Visual graph is malformed or contains connections to missing nodes.');
  }
  if (!validateSourceFiles(project.files)) {
    errors.push('Source files are malformed, duplicated, unsafe, or exceed the import size limit.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    project: {
      name: project.name as string,
      description: project.description as string,
      projectType: project.projectType as ProjectKind,
      spec: project.spec as StrategySpecification,
      visualGraph: project.visualGraph as VisualGraphState,
      files: project.files as SourceFileRecord[],
    },
  };
}
