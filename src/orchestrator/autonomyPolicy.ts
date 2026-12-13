import type { ProjectAutonomyMode, ProjectOnboardingState } from './types';

export type ProjectAction =
  | 'routine-processing'
  | 'terminal-delegation'
  | 'existing-project-assessment'
  | 'source-modification'
  | 'version-acceptance'
  | 'research-configuration-change'
  | 'destructive-replacement'
  | 'live-brokerage-execution';

export interface ProjectActionPolicyInput {
  mode?: ProjectAutonomyMode | string;
  action: ProjectAction;
  onboardingState: ProjectOnboardingState;
}

export interface ProjectActionPolicyDecision {
  decision: 'allow' | 'require-approval' | 'deny';
  reason: string;
}

const MATERIAL_ACTIONS: ReadonlySet<ProjectAction> = new Set([
  'source-modification',
  'version-acceptance',
  'research-configuration-change',
]);

export function evaluateProjectAction(input: ProjectActionPolicyInput): ProjectActionPolicyDecision {
  if (input.action === 'live-brokerage-execution') {
    return { decision: 'deny', reason: 'Live brokerage execution is outside the project orchestrator scope.' };
  }

  if (input.action === 'destructive-replacement') {
    return { decision: 'deny', reason: 'Destructive replacement requires a separate explicit recovery and confirmation workflow.' };
  }

  if (input.onboardingState === 'assessment-required') {
    if (input.action === 'existing-project-assessment') {
      return { decision: 'allow', reason: 'Assessment is the only permitted operation before an existing project is reviewed.' };
    }
    return { decision: 'deny', reason: 'The existing project must be assessed before it can be modified or handed off.' };
  }

  if (input.action === 'existing-project-assessment') {
    return { decision: 'deny', reason: 'Assessment is only available while the project is awaiting assessment.' };
  }

  const mode = input.mode === 'full-auto' || input.mode === 'approval-required'
    ? input.mode
    : 'approval-required';

  if (mode === 'full-auto') {
    return { decision: 'allow', reason: 'The project permits autonomous execution of this workflow action.' };
  }

  if (MATERIAL_ACTIONS.has(input.action)) {
    return { decision: 'require-approval', reason: 'This action changes project source, accepted versions or research settings.' };
  }

  return { decision: 'allow', reason: 'This action is routine and permitted under approval mode.' };
}
