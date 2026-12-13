export type ProjectAutonomyMode = 'full-auto' | 'approval-required';
export type ProjectOnboardingState = 'new' | 'assessment-required' | 'assessed';
export type WorkflowState =
  | 'queued'
  | 'running'
  | 'waiting-approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ProjectType = 'strategy' | 'expert-advisor' | 'indicator' | 'other';
export type TerminalId = 'charts' | 'strategy-lab' | 'quant-lab';

export type ProjectPlanCategory = 'requirements' | 'design' | 'historical-research' | 'simulation-validation' | 'quality-review';
export interface ProjectPlanMilestone {
  id: string; title: string; description: string; category: ProjectPlanCategory; terminal: TerminalId;
  deliverables: string[]; acceptanceCriteria: string[];
}
export interface ProjectPlanDraft {
  summary: string; assumptions: string[]; milestones: ProjectPlanMilestone[];
  risks: string[]; openQuestions: string[]; model: string;
}
export interface ProjectPlan extends ProjectPlanDraft {
  id: string; projectVersionId: string; createdAt: string;
  status: 'ready-for-review' | 'ready-for-workflow'; scopeBoundaries: string[];
}

export type ProjectEventType =
  | 'project.created'
  | 'project.assessment.requested'
  | 'project.assessment.completed'
  | 'project.action.requested'
  | 'project.version.created'
  | 'project.plan.proposed'
  | 'approval.requested'
  | 'approval.accepted'
  | 'approval.rejected'
  | 'terminal.handoff.requested'
  | 'terminal.handoff.accepted'
  | 'terminal.progress'
  | 'terminal.completed'
  | 'terminal.failed';

export type ProjectEventStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface ProjectValidationIssue {
  path: string;
  message: string;
}

export interface ValidationResult<T> {
  valid: boolean;
  value?: T;
  errors: ProjectValidationIssue[];
}

export interface MevoProjectRecord {
  id: string;
  ownerId: string;
  name: string;
  projectType: ProjectType;
  description: string;
  startTerminal: TerminalId;
  currentTerminal: TerminalId;
  autonomyMode: ProjectAutonomyMode;
  onboardingState: ProjectOnboardingState;
  workflowState: WorkflowState;
  currentVersionId: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  id: string;
  projectId: string;
  projectVersionId: string;
  eventType: ProjectEventType;
  payload: TPayload;
  status: ProjectEventStatus;
  idempotencyKey: string;
  attempt: number;
  createdAt: string;
  processedAt?: string;
  lastError?: string;
  lockedBy?: string;
  leaseUntil?: string;
}

export type ProjectPatch = Partial<Pick<
  MevoProjectRecord,
  | 'name'
  | 'description'
  | 'projectType'
  | 'currentTerminal'
  | 'autonomyMode'
  | 'onboardingState'
  | 'workflowState'
  | 'currentVersionId'
>>;

export interface ProjectStore {
  createProject(project: MevoProjectRecord): Promise<MevoProjectRecord>;
  getProject(projectId: string, ownerId: string): Promise<MevoProjectRecord | null>;
  listProjects(ownerId: string): Promise<MevoProjectRecord[]>;
  updateProject(
    projectId: string,
    ownerId: string,
    expectedRevision: number,
    patch: ProjectPatch,
  ): Promise<MevoProjectRecord>;
}

export interface EventStore {
  appendEvent(event: ProjectEvent): Promise<{ event: ProjectEvent; created: boolean }>;
  getEvent(eventId: string, projectId: string): Promise<ProjectEvent | null>;
  listProjectEvents(projectId: string, limit?: number): Promise<ProjectEvent[]>;
  listQueuedEvents(limit?: number): Promise<ProjectEvent[]>;
  claimEvent(eventId: string, workerId: string, leaseUntil: string): Promise<ProjectEvent | null>;
  completeEvent(eventId: string, processedAt: string): Promise<ProjectEvent>;
  failEvent(eventId: string, message: string, retryable: boolean): Promise<ProjectEvent>;
}

export interface TerminalJobRequest {
  jobId: string;
  projectId: string;
  projectVersionId: string;
  jobType: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
}

export interface TerminalJobReceipt {
  terminalJobId: string;
  status: 'accepted' | 'rejected';
  message?: string;
}

export interface TerminalAdapter {
  readonly terminalId: TerminalId;
  readonly capabilities: readonly string[];
  submit(request: TerminalJobRequest): Promise<TerminalJobReceipt>;
}
