import { NextFunction, Request, Response, Router } from 'express';
import type { CentralUserPublic } from '../centralAuthStore';
import type { ProjectAutonomyMode, ProjectType, TerminalId } from '../../src/orchestrator/types';
import type { ProjectAction } from '../../src/orchestrator/autonomyPolicy';
import { OrchestratorService } from './orchestratorService';
import { OrchestratorStore, OrchestratorStoreError } from './orchestratorStore';
import type { ProjectPlanGenerator } from './aiPlanner';
import { ProjectPlannerError } from './aiPlanner';

interface AuthenticatedRequest extends Request {
  orchestratorUser?: CentralUserPublic;
}
type CentralUserResolver = (req: Request) => CentralUserPublic | null;

const PROJECT_TYPES: readonly ProjectType[] = ['strategy', 'expert-advisor', 'indicator', 'other'];
const TERMINALS: readonly TerminalId[] = ['charts', 'strategy-lab', 'quant-lab'];
const AUTONOMY_MODES: readonly ProjectAutonomyMode[] = ['full-auto', 'approval-required'];
const PROJECT_ACTIONS: readonly ProjectAction[] = [
  'routine-processing', 'terminal-delegation', 'existing-project-assessment',
  'source-modification', 'version-acceptance', 'research-configuration-change',
  'destructive-replacement', 'live-brokerage-execution',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
function sendError(res: Response, error: unknown): void {
  if (error instanceof OrchestratorStoreError) {
    const status: Record<OrchestratorStoreError['code'], number> = {
      NOT_FOUND: 404, FORBIDDEN: 403, CONFLICT: 409, VERSION_CONFLICT: 409,
      INVALID_RECORD: 400, INVALID_EVENT: 400, INVALID_STATE: 409, STORAGE_ERROR: 503,
    };
    res.status(status[error.code]).json({ error: error.code, message: error.message });
    return;
  }
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'The orchestrator could not complete this request.' });
}

export function createOrchestratorRouter(
  store: OrchestratorStore,
  service: OrchestratorService,
  resolveCentralUser: CentralUserResolver,
  planGenerator?: ProjectPlanGenerator,
): Router {
  const router = Router();
  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const user = resolveCentralUser(req);
    if (!user) {
      res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Sign in is required to access MEVO projects.' });
      return;
    }
    req.orchestratorUser = user;
    next();
  };
  const actor = (req: AuthenticatedRequest) => ({ id: req.orchestratorUser!.id });

  router.get('/projects', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({ projects: await store.listProjects(actor(req).id) });
    } catch (error) { sendError(res, error); }
  });

  router.post('/projects', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !isNonEmptyString(body.name) || !isNonEmptyString(body.description)
        || !PROJECT_TYPES.includes(body.projectType as ProjectType)
        || !TERMINALS.includes(body.startTerminal as TerminalId)
        || !AUTONOMY_MODES.includes(body.autonomyMode as ProjectAutonomyMode)
        || (body.existingProject !== undefined && typeof body.existingProject !== 'boolean')) {
        res.status(400).json({ error: 'INVALID_PROJECT_INPUT', message: 'Project name, description, type, starting terminal and autonomy mode are required.' });
        return;
      }
      const project = await service.createProject({
        name: body.name,
        description: body.description,
        projectType: body.projectType as ProjectType,
        startTerminal: body.startTerminal as TerminalId,
        autonomyMode: body.autonomyMode as ProjectAutonomyMode,
        existingProject: body.existingProject as boolean | undefined,
      }, actor(req));
      res.status(201).json({ project });
    } catch (error) { sendError(res, error); }
  });

  router.get('/projects/:projectId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const project = await store.getProject(req.params.projectId, actor(req).id);
      if (!project) { res.status(404).json({ error: 'NOT_FOUND', message: 'Project was not found.' }); return; }
      res.json({ project });
    } catch (error) { sendError(res, error); }
  });

  router.patch('/projects/:projectId/autonomy', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !AUTONOMY_MODES.includes(body.autonomyMode as ProjectAutonomyMode)
        || !Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 1) {
        res.status(400).json({ error: 'INVALID_AUTONOMY_INPUT', message: 'A supported autonomy mode and expected revision are required.' });
        return;
      }
      const project = await service.updateAutonomy(
        req.params.projectId,
        body.autonomyMode as ProjectAutonomyMode,
        body.expectedRevision as number,
        actor(req),
      );
      res.json({ project });
    } catch (error) { sendError(res, error); }
  });

  router.post('/projects/:projectId/assessment', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !isNonEmptyString(body.summary)
        || (body.findings !== undefined && (!Array.isArray(body.findings) || !body.findings.every(isNonEmptyString)))) {
        res.status(400).json({ error: 'INVALID_ASSESSMENT_INPUT', message: 'A summary and optional string findings are required.' });
        return;
      }
      const project = await service.assessExistingProject(req.params.projectId, {
        summary: body.summary,
        findings: body.findings as string[] | undefined,
      }, actor(req));
      res.json({ project });
    } catch (error) { sendError(res, error); }
  });

  router.post('/projects/:projectId/actions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !PROJECT_ACTIONS.includes(body.action as ProjectAction)
        || !isNonEmptyString(body.expectedVersionId) || !isNonEmptyString(body.requestId)) {
        res.status(400).json({ error: 'INVALID_ACTION_INPUT', message: 'Action, current project version and request ID are required.' });
        return;
      }
      const result = await service.requestProjectAction(req.params.projectId, {
        action: body.action as ProjectAction,
        expectedVersionId: body.expectedVersionId,
        requestId: body.requestId,
      }, actor(req));
      res.json(result);
    } catch (error) { sendError(res, error); }
  });

  router.post('/projects/:projectId/handoffs', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !TERMINALS.includes(body.targetTerminal as TerminalId)
        || !isNonEmptyString(body.jobType) || !isNonEmptyString(body.expectedVersionId)
        || !isNonEmptyString(body.requestId) || (body.payload !== undefined && !isRecord(body.payload))) {
        res.status(400).json({ error: 'INVALID_HANDOFF_INPUT', message: 'Target terminal, job type, current version and request ID are required.' });
        return;
      }
      const result = await service.requestTerminalHandoff(req.params.projectId, {
        targetTerminal: body.targetTerminal as TerminalId,
        jobType: body.jobType,
        expectedVersionId: body.expectedVersionId,
        requestId: body.requestId,
        payload: (body.payload || {}) as Record<string, unknown>,
      }, actor(req));
      res.status(202).json(result);
    } catch (error) { sendError(res, error); }
  });

  router.post('/projects/:projectId/terminal-events', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const eventTypes = ['terminal.progress', 'terminal.completed', 'terminal.failed'] as const;
      if (!isRecord(body) || !isNonEmptyString(body.eventId) || !isNonEmptyString(body.projectVersionId)
        || !eventTypes.includes(body.eventType as typeof eventTypes[number])
        || !isNonEmptyString(body.idempotencyKey) || !isRecord(body.payload)) {
        res.status(400).json({ error: 'INVALID_TERMINAL_EVENT', message: 'A version-bound terminal event is required.' });
        return;
      }
      const event = await service.recordTerminalEvent(req.params.projectId, {
        eventId: body.eventId,
        projectVersionId: body.projectVersionId,
        eventType: body.eventType as typeof eventTypes[number],
        idempotencyKey: body.idempotencyKey,
        payload: body.payload,
      }, actor(req));
      res.status(202).json({ event });
    } catch (error) { sendError(res, error); }
  });


  router.post('/projects/:projectId/plan', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!planGenerator) {
        res.status(503).json({ error: 'AI_PLANNER_UNAVAILABLE', message: 'The central AI planner is not configured.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || !isNonEmptyString(body.prompt) || body.prompt.length > 6000
        || (body.context !== undefined && typeof body.context !== 'string')) {
        res.status(400).json({ error: 'INVALID_PLAN_INPUT', message: 'A project goal and optional context are required.' });
        return;
      }
      const project = await store.getProject(req.params.projectId, actor(req).id);
      if (!project) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Project was not found.' });
        return;
      }
      if (project.onboardingState === 'assessment-required') {
        res.status(409).json({ error: 'ASSESSMENT_REQUIRED', message: 'Assess the existing project before generating a plan.' });
        return;
      }
      const draft = await planGenerator(project, { prompt: body.prompt, context: body.context as string | undefined });
      const result = await service.recordProjectPlan(project.id, draft, actor(req));
      res.status(201).json(result);
    } catch (error) {
      if (error instanceof ProjectPlannerError) {
        res.status(error.status).json({ error: error.code, message: error.message });
        return;
      }
      sendError(res, error);
    }
  });

  router.post('/projects/:projectId/plans/:planId/decision', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!isRecord(body) || (body.decision !== 'accepted' && body.decision !== 'rejected')) {
        res.status(400).json({ error: 'INVALID_PLAN_DECISION', message: 'Choose accept or reject for this plan.' });
        return;
      }
      const result = await service.decideProjectPlan(
        req.params.projectId, req.params.planId, body.decision, actor(req),
      );
      res.json(result);
    } catch (error) { sendError(res, error); }
  });

  router.get('/projects/:projectId/timeline', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({ events: await service.getProjectTimeline(req.params.projectId, actor(req)) });
    } catch (error) { sendError(res, error); }
  });

  return router;
}
