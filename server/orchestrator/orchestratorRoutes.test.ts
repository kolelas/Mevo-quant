import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer, type Server } from 'node:http';
import { createOrchestratorRouter } from './orchestratorRoutes';
import { OrchestratorService } from './orchestratorService';
import { InMemoryOrchestratorDatabase, OrchestratorStore } from './orchestratorStore';
import type { CentralUserPublic } from '../centralAuthStore';

const user = (id: string): CentralUserPublic => ({
  id, email: `${id}@example.test`, fullName: 'Test User', role: 'user', entitledModules: [], createdAt: '2026-12-13T10:00:00.000Z',
});

async function withApp(run: (baseUrl: string) => Promise<void>) {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase());
  let nextId = 0;
  const service = new OrchestratorService(store, { createId: (prefix) => `${prefix}_${++nextId}` });
  const app = express();
  app.use(express.json());
  app.use('/api/v1/orchestrator', createOrchestratorRouter(store, service, (req) => {
    const id = String(req.headers['x-test-user'] || '');
    return id ? user(id) : null;
  }, async () => ({
    summary: 'A test plan for the strategy project.',
    assumptions: ['Historical price data is available.'],
    milestones: [{
      id: 'milestone-1', title: 'Define requirements', description: 'Document the research scope.',
      category: 'requirements', terminal: 'strategy-lab',
      deliverables: ['Requirements brief'], acceptanceCriteria: ['Scope is documented'],
    }],
    risks: [], openQuestions: [], model: 'test-model',
  })));
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not bind a TCP port.');
  try { await run(`http://127.0.0.1:${address.port}/api/v1/orchestrator`); }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('orchestrator routes require an authenticated central user', async () => {
  await withApp(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/projects`);
    assert.equal(response.status, 401);
  });
});

test('authenticated users can create and retrieve their own canonical projects', async () => {
  await withApp(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/projects`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ name: 'Gold Strategy', projectType: 'strategy', description: 'Test', startTerminal: 'charts', autonomyMode: 'approval-required' }),
    });
    assert.equal(created.status, 201);
    const responseBody = await created.json() as { project: { id: string; ownerId: string } };
    const project = responseBody.project;
    assert.equal(project.ownerId, 'user_a');
    const own = await fetch(`${baseUrl}/projects/${project.id}`, { headers: { 'x-test-user': 'user_a' } });
    assert.equal(own.status, 200);
    const other = await fetch(`${baseUrl}/projects/${project.id}`, { headers: { 'x-test-user': 'user_b' } });
    assert.equal(other.status, 404);
  });
});

test('autonomy updates validate mode and enforce expected project revision', async () => {
  await withApp(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/projects`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ name: 'Gold Strategy', projectType: 'strategy', description: 'Test', startTerminal: 'charts', autonomyMode: 'approval-required' }),
    });
    const responseBody = await created.json() as { project: { id: string; revision: number } };
    const project = responseBody.project;
    const invalid = await fetch(`${baseUrl}/projects/${project.id}/autonomy`, {
      method: 'PATCH', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ autonomyMode: 'unrestricted', expectedRevision: project.revision }),
    });
    assert.equal(invalid.status, 400);
    const valid = await fetch(`${baseUrl}/projects/${project.id}/autonomy`, {
      method: 'PATCH', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ autonomyMode: 'full-auto', expectedRevision: project.revision }),
    });
    assert.equal(valid.status, 200);
    const stale = await fetch(`${baseUrl}/projects/${project.id}/autonomy`, {
      method: 'PATCH', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ autonomyMode: 'approval-required', expectedRevision: project.revision }),
    });
    assert.equal(stale.status, 409);
  });
});


test('central AI planner stores a version-bound plan and approval mode pauses for review', async () => {
  await withApp(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/projects`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ name: 'Research Project', projectType: 'strategy', description: 'Historical strategy research', startTerminal: 'charts', autonomyMode: 'approval-required' }),
    });
    const { project } = await created.json() as { project: { id: string; currentVersionId: string } };
    const response = await fetch(`${baseUrl}/projects/${project.id}/plan`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ prompt: 'Plan a historical strategy research workflow.' }),
    });
    assert.equal(response.status, 201);
    const result = await response.json() as { plan: { status: string; projectVersionId: string }; project: { workflowState: string } };
    assert.equal(result.plan.status, 'ready-for-review');
    assert.equal(result.plan.projectVersionId, project.currentVersionId);
    assert.equal(result.project.workflowState, 'waiting-approval');
  });
});

test('existing projects must be assessed before the AI planner is called', async () => {
  await withApp(async (baseUrl) => {
    const created = await fetch(`${baseUrl}/projects`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ name: 'Existing Project', projectType: 'strategy', description: 'Existing work', startTerminal: 'strategy-lab', autonomyMode: 'full-auto', existingProject: true }),
    });
    const { project } = await created.json() as { project: { id: string } };
    const response = await fetch(`${baseUrl}/projects/${project.id}/plan`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-test-user': 'user_a' },
      body: JSON.stringify({ prompt: 'Review and plan the next project steps.' }),
    });
    assert.equal(response.status, 409);
    const result = await response.json() as { error: string };
    assert.equal(result.error, 'ASSESSMENT_REQUIRED');
  });
});
