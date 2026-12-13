import type { ProjectAutonomyMode, ProjectType, TerminalId } from './types';

export interface ProjectSetupDraft {
  name: string;
  description: string;
  projectType: ProjectType | string;
  autonomyMode: ProjectAutonomyMode | '';
  existingProject: boolean;
}
export interface ProjectSetupPayload extends Omit<ProjectSetupDraft, 'autonomyMode' | 'projectType'> {
  projectType: ProjectType;
  autonomyMode: ProjectAutonomyMode;
  startTerminal: TerminalId;
}
const PROJECT_TYPES: readonly ProjectType[] = ['strategy', 'expert-advisor', 'indicator', 'other'];
const AUTONOMY_MODES: readonly ProjectAutonomyMode[] = ['full-auto', 'approval-required'];

export function validateProjectSetupDraft(input: unknown): { valid: boolean; errors: string[] } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { valid: false, errors: ['Project setup details are required.'] };
  }
  const draft = input as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof draft.name !== 'string' || !draft.name.trim()) errors.push('Project name is required.');
  if (typeof draft.description !== 'string' || !draft.description.trim()) errors.push('Project description is required.');
  if (!PROJECT_TYPES.includes(draft.projectType as ProjectType)) errors.push('Choose a supported project type.');
  if (!AUTONOMY_MODES.includes(draft.autonomyMode as ProjectAutonomyMode)) errors.push('Choose Full AI Autonomy or Approval Mode.');
  if (typeof draft.existingProject !== 'boolean') errors.push('Specify whether this is an existing project.');
  return { valid: errors.length === 0, errors };
}

export function buildProjectSetupPayload(draft: ProjectSetupDraft, startTerminal: TerminalId): ProjectSetupPayload {
  const validation = validateProjectSetupDraft(draft);
  if (!validation.valid) throw new Error(validation.errors.join(' '));
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    projectType: draft.projectType as ProjectType,
    autonomyMode: draft.autonomyMode as ProjectAutonomyMode,
    existingProject: draft.existingProject,
    startTerminal,
  };
}
