import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { InMemoryOrchestratorDatabase, OrchestratorStore } from './orchestratorStore';
import { OrchestratorService } from './orchestratorService';
import { createOrchestratorVercelApp } from './vercelApp';

async function withApp(env: Record<string, string | undefined>, run: (baseUrl: string) => Promise<void>) {
  const store = new OrchestratorStore(new InMemoryOrchestratorDatabase());
  const service = new OrchestratorService(store);
  const server: Server = createServer(createOrchestratorVercelApp(store, service, env));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not bind a TCP port.');
  try { await run('http://127.0.0.1:' + address.port); }
  finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('Vercel orchestrator API defaults to open MEVO build mode for the build administrator', async () => {
  await withApp({}, async (baseUrl) => {
    const response = await fetch(baseUrl + '/api/v1/orchestrator/projects', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Build Mode Project', description: 'Project created in build mode', projectType: 'strategy', startTerminal: 'charts', autonomyMode: 'approval-required' }),
    });
    assert.equal(response.status, 201);
    const body = await response.json() as { project: { ownerId: string } };
    assert.equal(body.project.ownerId, 'mevo-build-owner');
  });
});

test('explicitly disabling MEVO build mode does not silently grant administrator access', async () => {
  await withApp({ VITE_MEVO_BUILD_MODE: 'false' }, async (baseUrl) => {
    const response = await fetch(baseUrl + '/api/v1/orchestrator/projects');
    assert.equal(response.status, 401);
  });
  await withApp({ MEVO_BUILD_MODE: 'false' }, async (baseUrl) => {
    const response = await fetch(baseUrl + '/api/v1/orchestrator/projects');
    assert.equal(response.status, 401);
  });
});
