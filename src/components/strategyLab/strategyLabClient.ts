import {
  AiProposal,
  ProjectKind,
  QuantLabExportPackage,
  SourceFileRecord,
  StrategyLabProject,
  StrategyLabUser,
  StrategySpecification,
  VisualGraphState,
} from '../../strategyLab/types';

const BASE = '/api/v1/strategy-lab';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      String(data.error ?? 'REQUEST_FAILED'),
      String(data.message ?? `Request failed with HTTP ${res.status}`)
    );
  }
  return data as T;
}

export const strategyLabApi = {
  register(input: { email: string; password: string; fullName: string }) {
    return requestJson<{ user: StrategyLabUser; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  login(input: { email: string; password: string }) {
    return requestJson<{ user: StrategyLabUser; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  listProjects(token: string) {
    return requestJson<{ projects: StrategyLabProject[] }>('/projects', { method: 'GET' }, token);
  },
  createProject(
    token: string,
    input: { name: string; projectType: ProjectKind; description?: string }
  ) {
    return requestJson<{ project: StrategyLabProject }>(
      '/projects',
      { method: 'POST', body: JSON.stringify(input) },
      token
    );
  },
  updateProject(
    token: string,
    projectId: string,
    patch: {
      name?: string;
      description?: string;
      spec?: StrategySpecification;
      visualGraph?: VisualGraphState;
      files?: SourceFileRecord[];
    }
  ) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
  },
  duplicateProject(token: string, projectId: string) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}/duplicate`,
      { method: 'POST' },
      token
    );
  },
  deleteProject(token: string, projectId: string) {
    return requestJson<{ deleted: boolean }>(
      `/projects/${projectId}`,
      { method: 'DELETE' },
      token
    );
  },
  saveVersion(token: string, projectId: string, label: string) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}/versions`,
      { method: 'POST', body: JSON.stringify({ label }) },
      token
    );
  },
  restoreVersion(token: string, projectId: string, versionId: string) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}/versions/${versionId}/restore`,
      { method: 'POST' },
      token
    );
  },
  exportQuantLab(
    token: string,
    projectId: string,
    expected: { expectedVersionNumber: number; expectedUpdatedAt: string; expectedSpecHash: string }
  ) {
    return requestJson<{ project: StrategyLabProject; exportPackage: QuantLabExportPackage }>(
      `/projects/${projectId}/export/quant-lab`,
      { method: 'POST', body: JSON.stringify(expected) },
      token
    );
  },
  runAiBuild(
    token: string,
    projectId: string,
    input: { mode: 'build-with-ai' | 'build-together'; prompt: string }
  ) {
    return requestJson<{ proposal: AiProposal; project: StrategyLabProject }>(
      `/projects/${projectId}/ai/build`,
      { method: 'POST', body: JSON.stringify(input) },
      token
    );
  },
  acceptAiProposal(token: string, projectId: string, proposalId: string) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}/ai/proposals/${proposalId}/accept`,
      { method: 'POST' },
      token
    );
  },
  rejectAiProposal(token: string, projectId: string, proposalId: string) {
    return requestJson<{ project: StrategyLabProject }>(
      `/projects/${projectId}/ai/proposals/${proposalId}/reject`,
      { method: 'POST' },
      token
    );
  },
};
