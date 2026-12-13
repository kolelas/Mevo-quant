import { randomUUID } from 'node:crypto';
import { evaluateProjectAction, type ProjectAction } from '../../src/orchestrator/autonomyPolicy';
import type {
  MevoProjectRecord,
  ProjectAutonomyMode,
  ProjectEvent,
  ProjectType,
  ProjectPlanDraft,
  ProjectPlan,
  TerminalId,
} from '../../src/orchestrator/types';
import { OrchestratorStore, OrchestratorStoreError } from './orchestratorStore';

export interface ProjectActor { id: string; }
export interface CreateProjectInput {
  name: string;
  projectType: ProjectType;
  description: string;
  startTerminal: TerminalId;
  autonomyMode: ProjectAutonomyMode;
  existingProject?: boolean;
}
export interface OrchestratorServiceOptions {
  now?: () => Date;
  createId?: (prefix: string) => string;
}
export interface RequestProjectActionInput {
  action: ProjectAction;
  expectedVersionId: string;
  requestId: string;
}
export interface TerminalEventInput {
  eventId: string;
  projectVersionId: string;
  eventType: 'terminal.progress' | 'terminal.completed' | 'terminal.failed';
  idempotencyKey: string;
  payload: Record<string, unknown>;
}

export class OrchestratorService {
  private readonly now: () => Date;
  private readonly createId: (prefix: string) => string;

  constructor(private readonly store: OrchestratorStore, options: OrchestratorServiceOptions = {}) {
    this.now = options.now || (() => new Date());
    this.createId = options.createId || ((prefix) => `${prefix}_${randomUUID()}`);
  }

  async createProject(input: CreateProjectInput, actor: ProjectActor): Promise<MevoProjectRecord> {
    if (!actor.id.trim()) throw new OrchestratorStoreError('FORBIDDEN', 'An authenticated project owner is required.');
    const now = this.now().toISOString();
    const projectId = this.createId('project');
    const versionId = this.createId('version');
    const project: MevoProjectRecord = {
      id: projectId,
      ownerId: actor.id,
      name: input.name.trim(),
      projectType: input.projectType,
      description: input.description.trim(),
      startTerminal: input.startTerminal,
      currentTerminal: input.startTerminal,
      autonomyMode: input.autonomyMode,
      onboardingState: input.existingProject ? 'assessment-required' : 'new',
      workflowState: 'queued',
      currentVersionId: versionId,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    };
    const created = await this.store.createProject(project);
    await this.store.appendEvent({
      id: this.createId('event'),
      projectId,
      projectVersionId: versionId,
      eventType: 'project.created',
      payload: { startTerminal: input.startTerminal, existingProject: Boolean(input.existingProject) },
      status: 'completed',
      idempotencyKey: `${projectId}:${versionId}:created`,
      attempt: 0,
      createdAt: now,
      processedAt: now,
    });
    return created;
  }

  async assessExistingProject(
    projectId: string,
    assessment: { summary: string; findings?: string[] },
    actor: ProjectActor,
  ): Promise<MevoProjectRecord> {
    const project = await this.requireProject(projectId, actor);
    if (project.onboardingState !== 'assessment-required') {
      throw new OrchestratorStoreError('INVALID_STATE', 'This project is not waiting for an existing-project assessment.');
    }
    if (!assessment.summary.trim()) throw new OrchestratorStoreError('INVALID_RECORD', 'Assessment summary is required.');
    const now = this.now().toISOString();
    const updated = await this.store.updateProject(projectId, actor.id, project.revision, {
      onboardingState: 'assessed',
      workflowState: 'queued',
    });
    await this.store.appendEvent({
      id: this.createId('event'),
      projectId,
      projectVersionId: project.currentVersionId,
      eventType: 'project.assessment.completed',
      payload: { summary: assessment.summary.trim(), findings: assessment.findings || [] },
      status: 'completed',
      idempotencyKey: `${projectId}:${project.currentVersionId}:assessment-completed`,
      attempt: 0,
      createdAt: now,
      processedAt: now,
    });
    return updated;
  }

  async requestProjectAction(
    projectId: string,
    input: RequestProjectActionInput,
    actor: ProjectActor,
  ): Promise<{ decision: ReturnType<typeof evaluateProjectAction>; event: ProjectEvent; project: MevoProjectRecord }> {
    const project = await this.requireProject(projectId, actor);
    if (project.currentVersionId !== input.expectedVersionId) {
      throw new OrchestratorStoreError('VERSION_CONFLICT', 'The requested action references a stale project version.');
    }
    const decision = evaluateProjectAction({
      mode: project.autonomyMode,
      action: input.action,
      onboardingState: project.onboardingState,
    });
    if (decision.decision === 'deny') throw new OrchestratorStoreError('INVALID_STATE', decision.reason);
    const now = this.now().toISOString();
    const eventType = decision.decision === 'require-approval' ? 'approval.requested' : 'project.action.requested';
    const appended = await this.store.appendEvent({
      id: this.createId('event'),
      projectId,
      projectVersionId: project.currentVersionId,
      eventType,
      payload: { action: input.action, requestId: input.requestId, decision: decision.decision },
      status: 'queued',
      idempotencyKey: `${projectId}:${project.currentVersionId}:${input.requestId}`,
      attempt: 0,
      createdAt: now,
    });
    const workflowState = decision.decision === 'require-approval' ? 'waiting-approval' : 'queued';
    const updated = project.workflowState === workflowState
      ? project
      : await this.store.updateProject(projectId, actor.id, project.revision, { workflowState });
    return { decision, event: appended.event, project: updated };
  }

  async recordTerminalEvent(projectId: string, input: TerminalEventInput, actor: ProjectActor): Promise<ProjectEvent> {
    const project = await this.requireProject(projectId, actor);
    if (project.currentVersionId !== input.projectVersionId) {
      throw new OrchestratorStoreError('VERSION_CONFLICT', 'Terminal result belongs to a stale project version.');
    }
    const now = this.now().toISOString();
    const event = await this.store.appendEvent({
      id: input.eventId,
      projectId,
      projectVersionId: input.projectVersionId,
      eventType: input.eventType,
      payload: input.payload,
      status: 'completed',
      idempotencyKey: input.idempotencyKey,
      attempt: 0,
      createdAt: now,
      processedAt: now,
    });
    const workflowState = input.eventType === 'terminal.completed'
      ? 'completed'
      : input.eventType === 'terminal.failed' ? 'failed' : 'running';
    if (project.workflowState !== workflowState) {
      await this.store.updateProject(projectId, actor.id, project.revision, { workflowState });
    }
    return event.event;
  }

  async updateAutonomy(
    projectId: string,
    autonomyMode: ProjectAutonomyMode,
    expectedRevision: number,
    actor: ProjectActor,
  ): Promise<MevoProjectRecord> {
    const project = await this.requireProject(projectId, actor);
    return this.store.updateProject(projectId, actor.id, expectedRevision, { autonomyMode });
  }

  async requestTerminalHandoff(
    projectId: string,
    input: {
      targetTerminal: TerminalId;
      jobType: string;
      expectedVersionId: string;
      requestId: string;
      payload: Record<string, unknown>;
    },
    actor: ProjectActor,
  ): Promise<{ event: ProjectEvent; project: MevoProjectRecord }> {
    const project = await this.requireProject(projectId, actor);
    if (project.currentVersionId !== input.expectedVersionId) {
      throw new OrchestratorStoreError('VERSION_CONFLICT', 'The handoff references a stale project version.');
    }
    const decision = evaluateProjectAction({
      mode: project.autonomyMode,
      action: 'terminal-delegation',
      onboardingState: project.onboardingState,
    });
    if (decision.decision !== 'allow') throw new OrchestratorStoreError('INVALID_STATE', decision.reason);
    if (!input.jobType.trim() || !input.requestId.trim()) {
      throw new OrchestratorStoreError('INVALID_EVENT', 'A job type and request ID are required.');
    }
    const now = this.now().toISOString();
    const appended = await this.store.appendEvent({
      id: this.createId('event'),
      projectId,
      projectVersionId: project.currentVersionId,
      eventType: 'terminal.handoff.requested',
      payload: { ...input.payload, targetTerminal: input.targetTerminal, jobType: input.jobType, requestId: input.requestId },
      status: 'queued',
      idempotencyKey: projectId + ":" + project.currentVersionId + ":" + input.requestId,
      attempt: 0,
      createdAt: now,
    });
    const updated = project.workflowState === 'queued'
      ? project
      : await this.store.updateProject(projectId, actor.id, project.revision, { workflowState: 'queued' });
    return { event: appended.event, project: updated };
  }


  async recordProjectPlan(projectId: string, draft: ProjectPlanDraft, actor: ProjectActor):
    Promise<{ plan: ProjectPlan; event: ProjectEvent; project: MevoProjectRecord }> {
    const project = await this.requireProject(projectId, actor);
    if (project.onboardingState === 'assessment-required') {
      throw new OrchestratorStoreError('INVALID_STATE', 'Assess the existing project before generating a plan.');
    }
    if (!draft.summary.trim() || draft.milestones.length < 1 || draft.milestones.length > 8) {
      throw new OrchestratorStoreError('INVALID_EVENT', 'The AI plan did not meet the minimum structure requirements.');
    }
    const now = this.now().toISOString();
    const plan: ProjectPlan = {
      ...draft, id: this.createId('plan'), projectVersionId: project.currentVersionId, createdAt: now,
      status: project.autonomyMode === 'approval-required' ? 'ready-for-review' : 'ready-for-workflow',
      scopeBoundaries: [
        'Planning, software design, research and historical simulation only.',
        'No live brokerage connection, order placement, copy trading or real-money execution.',
        'No profitability guarantees or fabricated research results.',
        'Plan generation does not modify source files or deploy software.',
      ],
    };
    const appended = await this.store.appendEvent({
      id: this.createId('event'), projectId, projectVersionId: project.currentVersionId,
      eventType: 'project.plan.proposed', payload: { plan }, status: 'completed',
      idempotencyKey: `${projectId}:${project.currentVersionId}:plan:${plan.id}`,
      attempt: 0, createdAt: now, processedAt: now,
    });
    const workflowState = plan.status === 'ready-for-review' ? 'waiting-approval' : 'queued';
    const updated = project.workflowState === workflowState ? project
      : await this.store.updateProject(projectId, actor.id, project.revision, { workflowState });
    return { plan, event: appended.event, project: updated };
  }

  async decideProjectPlan(
    projectId: string,
    planId: string,
    decision: 'accepted' | 'rejected',
    actor: ProjectActor,
  ): Promise<{ event: ProjectEvent; project: MevoProjectRecord }> {
    const project = await this.requireProject(projectId, actor);
    if (project.autonomyMode !== 'approval-required') {
      throw new OrchestratorStoreError('INVALID_STATE', 'Plan decisions are only available in Approval Mode.');
    }
    const events = await this.store.listProjectEvents(projectId, 200);
    const planEvent = events.find((event) => event.eventType === 'project.plan.proposed'
      && (event.payload.plan as ProjectPlan | undefined)?.id === planId);
    const plan = planEvent?.payload.plan as ProjectPlan | undefined;
    if (!plan || plan.projectVersionId !== project.currentVersionId) {
      throw new OrchestratorStoreError('VERSION_CONFLICT', 'The plan is missing or belongs to an older project version.');
    }
    if (plan.status !== 'ready-for-review') {
      throw new OrchestratorStoreError('INVALID_STATE', 'This plan is not awaiting approval.');
    }
    const priorDecision = events.find((event) =>
      (event.eventType === 'approval.accepted' || event.eventType === 'approval.rejected')
      && event.payload.planId === planId);
    if (priorDecision) throw new OrchestratorStoreError('CONFLICT', 'A decision has already been recorded for this plan.');

    const now = this.now().toISOString();
    const eventType = decision === 'accepted' ? 'approval.accepted' : 'approval.rejected';
    const appended = await this.store.appendEvent({
      id: this.createId('event'),
      projectId,
      projectVersionId: project.currentVersionId,
      eventType,
      payload: { planId, decision, scope: 'plan-review-only' },
      status: 'completed',
      idempotencyKey: `${projectId}:${project.currentVersionId}:plan:${planId}:${decision}`,
      attempt: 0,
      createdAt: now,
      processedAt: now,
    });
    const updated = project.workflowState === 'queued'
      ? project
      : await this.store.updateProject(projectId, actor.id, project.revision, { workflowState: 'queued' });
    return { event: appended.event, project: updated };
  }

  async getProjectTimeline(projectId: string, actor: ProjectActor): Promise<ProjectEvent[]> {
    await this.requireProject(projectId, actor);
    return this.store.listProjectEvents(projectId, 200);
  }

  private async requireProject(projectId: string, actor: ProjectActor): Promise<MevoProjectRecord> {
    const project = await this.store.getProject(projectId, actor.id);
    if (!project) throw new OrchestratorStoreError('NOT_FOUND', 'Project was not found.');
    return project;
  }
}
