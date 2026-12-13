import type {
  MevoProjectRecord,
  ProjectAutonomyMode,
  ProjectEvent,
  ProjectEventStatus,
  ProjectEventType,
  ProjectOnboardingState,
  ProjectType,
  ProjectValidationIssue,
  TerminalId,
  ValidationResult,
  WorkflowState,
} from './types';

const PROJECT_TYPES: readonly ProjectType[] = ['strategy', 'expert-advisor', 'indicator', 'other'];
const TERMINALS: readonly TerminalId[] = ['charts', 'strategy-lab', 'quant-lab'];
const AUTONOMY_MODES: readonly ProjectAutonomyMode[] = ['full-auto', 'approval-required'];
const ONBOARDING_STATES: readonly ProjectOnboardingState[] = ['new', 'assessment-required', 'assessed'];
const WORKFLOW_STATES: readonly WorkflowState[] = ['queued', 'running', 'waiting-approval', 'completed', 'failed', 'cancelled'];
const EVENT_TYPES: readonly ProjectEventType[] = [
  'project.created',
  'project.assessment.requested',
  'project.assessment.completed',
  'project.action.requested',
  'project.version.created',
  'project.plan.proposed',
  'approval.requested',
  'approval.accepted',
  'approval.rejected',
  'terminal.handoff.requested',
  'terminal.handoff.accepted',
  'terminal.progress',
  'terminal.completed',
  'terminal.failed',
];
const EVENT_STATUSES: readonly ProjectEventStatus[] = ['queued', 'processing', 'completed', 'failed'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && Number.isFinite(Date.parse(value));
}

function addStringIssue(
  errors: ProjectValidationIssue[],
  record: Record<string, unknown>,
  path: string,
): void {
  if (!isNonEmptyString(record[path])) errors.push({ path, message: 'A non-empty string is required.' });
}

export function validateProjectRecord(input: unknown): ValidationResult<MevoProjectRecord> {
  const errors: ProjectValidationIssue[] = [];
  if (!isRecord(input)) {
    return { valid: false, errors: [{ path: '', message: 'Project record must be an object.' }] };
  }

  for (const field of ['id', 'ownerId', 'name', 'currentVersionId'] as const) {
    addStringIssue(errors, input, field);
  }
  if (!isNonEmptyString(input.description)) errors.push({ path: 'description', message: 'Description must be a string.' });
  if (!PROJECT_TYPES.includes(input.projectType as ProjectType)) {
    errors.push({ path: 'projectType', message: 'Unsupported project type.' });
  }
  if (!TERMINALS.includes(input.startTerminal as TerminalId)) {
    errors.push({ path: 'startTerminal', message: 'Unsupported starting terminal.' });
  }
  if (!TERMINALS.includes(input.currentTerminal as TerminalId)) {
    errors.push({ path: 'currentTerminal', message: 'Unsupported current terminal.' });
  }
  if (!AUTONOMY_MODES.includes(input.autonomyMode as ProjectAutonomyMode)) {
    errors.push({ path: 'autonomyMode', message: 'Unsupported autonomy mode.' });
  }
  if (!ONBOARDING_STATES.includes(input.onboardingState as ProjectOnboardingState)) {
    errors.push({ path: 'onboardingState', message: 'Unsupported onboarding state.' });
  }
  if (!WORKFLOW_STATES.includes(input.workflowState as WorkflowState)) {
    errors.push({ path: 'workflowState', message: 'Unsupported workflow state.' });
  }
  if (!Number.isSafeInteger(input.revision) || (input.revision as number) < 1) {
    errors.push({ path: 'revision', message: 'Revision must be a positive safe integer.' });
  }
  if (!isTimestamp(input.createdAt)) errors.push({ path: 'createdAt', message: 'A valid timestamp is required.' });
  if (!isTimestamp(input.updatedAt)) errors.push({ path: 'updatedAt', message: 'A valid timestamp is required.' });

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, value: input as unknown as MevoProjectRecord, errors };
}

export function validateProjectEvent(input: unknown): ValidationResult<ProjectEvent> {
  const errors: ProjectValidationIssue[] = [];
  if (!isRecord(input)) {
    return { valid: false, errors: [{ path: '', message: 'Project event must be an object.' }] };
  }

  for (const field of ['id', 'projectId', 'projectVersionId', 'idempotencyKey'] as const) {
    addStringIssue(errors, input, field);
  }
  if (!EVENT_TYPES.includes(input.eventType as ProjectEventType)) {
    errors.push({ path: 'eventType', message: 'Unsupported project event type.' });
  }
  if (!isRecord(input.payload)) errors.push({ path: 'payload', message: 'Event payload must be an object.' });
  if (!EVENT_STATUSES.includes(input.status as ProjectEventStatus)) {
    errors.push({ path: 'status', message: 'Unsupported event status.' });
  }
  if (!Number.isSafeInteger(input.attempt) || (input.attempt as number) < 0) {
    errors.push({ path: 'attempt', message: 'Attempt must be a non-negative safe integer.' });
  }
  if (!isTimestamp(input.createdAt)) errors.push({ path: 'createdAt', message: 'A valid timestamp is required.' });
  if (input.processedAt !== undefined && !isTimestamp(input.processedAt)) {
    errors.push({ path: 'processedAt', message: 'Processed timestamp must be valid when provided.' });
  }
  if (input.lastError !== undefined && typeof input.lastError !== 'string') {
    errors.push({ path: 'lastError', message: 'Last error must be a string when provided.' });
  }

  return errors.length > 0
    ? { valid: false, errors }
    : { valid: true, value: input as unknown as ProjectEvent, errors };
}

const WORKFLOW_TRANSITIONS: Record<WorkflowState, readonly WorkflowState[]> = {
  queued: ['running', 'failed', 'cancelled'],
  running: ['waiting-approval', 'completed', 'failed', 'cancelled'],
  'waiting-approval': ['queued', 'running', 'cancelled'],
  completed: [],
  failed: ['queued', 'cancelled'],
  cancelled: [],
};

export function isAllowedWorkflowTransition(from: WorkflowState, to: WorkflowState): boolean {
  return WORKFLOW_TRANSITIONS[from].includes(to);
}
