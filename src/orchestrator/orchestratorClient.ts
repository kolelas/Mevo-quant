import type { MevoProjectRecord, ProjectAutonomyMode, ProjectEvent, ProjectPlan, TerminalId } from './types';
import type { ProjectAction } from './autonomyPolicy';
import type { ProjectSetupPayload } from './projectSetup';

const BASE = '/api/v1/orchestrator';

export class OrchestratorApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = 'OrchestratorApiError';
  }
}

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(BASE + path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'MEVO-Client',
      ...(options.headers as Record<string, string> | undefined),
    },
  });
  const data = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    throw new OrchestratorApiError(
      response.status,
      String(data.error || 'REQUEST_FAILED'),
      String(data.message || ('Request failed with HTTP ' + response.status)),
    );
  }
  return data as T;
}

export interface ProjectActionResponse {
  decision: { decision: 'allow' | 'require-approval' | 'deny'; reason: string };
  event: ProjectEvent;
  project: MevoProjectRecord;
}

export const orchestratorClient = {
  listProjects() {
    return requestJson<{ projects: MevoProjectRecord[] }>('/projects');
  },
  createProject(input: ProjectSetupPayload) {
    return requestJson<{ project: MevoProjectRecord }>('/projects', { method: 'POST', body: JSON.stringify(input) });
  },
  getProject(projectId: string) {
    return requestJson<{ project: MevoProjectRecord }>('/projects/' + encodeURIComponent(projectId));
  },
  updateAutonomy(projectId: string, autonomyMode: ProjectAutonomyMode, expectedRevision: number) {
    return requestJson<{ project: MevoProjectRecord }>('/projects/' + encodeURIComponent(projectId) + '/autonomy', {
      method: 'PATCH', body: JSON.stringify({ autonomyMode, expectedRevision }),
    });
  },
  assessExistingProject(projectId: string, input: { summary: string; findings?: string[] }) {
    return requestJson<{ project: MevoProjectRecord }>('/projects/' + encodeURIComponent(projectId) + '/assessment', {
      method: 'POST', body: JSON.stringify(input),
    });
  },
  generatePlan(projectId: string, input: { prompt: string; context?: string }) {
    return requestJson<{ plan: ProjectPlan; event: ProjectEvent; project: MevoProjectRecord }>(
      '/projects/' + encodeURIComponent(projectId) + '/plan',
      { method: 'POST', body: JSON.stringify(input) },
    );
  },
  decidePlan(projectId: string, planId: string, decision: 'accepted' | 'rejected') {
    return requestJson<{ event: ProjectEvent; project: MevoProjectRecord }>(
      '/projects/' + encodeURIComponent(projectId) + '/plans/' + encodeURIComponent(planId) + '/decision',
      { method: 'POST', body: JSON.stringify({ decision }) },
    );
  },
  getTimeline(projectId: string) {
    return requestJson<{ events: ProjectEvent[] }>('/projects/' + encodeURIComponent(projectId) + '/timeline');
  },
  requestAction(projectId: string, input: { action: ProjectAction; expectedVersionId: string; requestId: string }) {
    return requestJson<ProjectActionResponse>('/projects/' + encodeURIComponent(projectId) + '/actions', {
      method: 'POST', body: JSON.stringify(input),
    });
  },
  requestHandoff(projectId: string, input: {
    targetTerminal: TerminalId; jobType: string; expectedVersionId: string; requestId: string; payload?: Record<string, unknown>;
  }) {
    return requestJson<{ event: ProjectEvent; project: MevoProjectRecord }>('/projects/' + encodeURIComponent(projectId) + '/handoffs', {
      method: 'POST', body: JSON.stringify(input),
    });
  },
  recordTerminalEvent(projectId: string, input: {
    eventId: string; projectVersionId: string; eventType: 'terminal.progress' | 'terminal.completed' | 'terminal.failed';
    idempotencyKey: string; payload: Record<string, unknown>;
  }) {
    return requestJson<{ event: ProjectEvent }>('/projects/' + encodeURIComponent(projectId) + '/terminal-events', {
      method: 'POST', body: JSON.stringify(input),
    });
  },
};
