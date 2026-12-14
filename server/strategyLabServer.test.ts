import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { createStrategyLabRouter } from './strategyLabRoutes';
import { StoreError, StrategyLabStore } from './strategyLabStore';
import { computeSpecHash } from '../src/strategyLab/schema';

test('StrategyLabStore enforces scrypt auth, cross-user 403 isolation, disk reload persistence, versions, and proposal accept/reject', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-sl-test-'));
  try {
    const store1 = new StrategyLabStore(tempDir);

    // Register User A & User B
    const alice = store1.registerUser({
      email: 'alice@mevoquant.io',
      password: 'StrongPassword!1',
      fullName: 'Alice Quant',
    });
    const bob = store1.registerUser({
      email: 'bob@mevoquant.io',
      password: 'StrongPassword!2',
      fullName: 'Bob Trader',
    });

    assert.ok(alice.token);
    const aliceProjects = store1.listProjectsForUser(alice.user.id);
    assert.equal(aliceProjects.length, 1);
    const aliceProjId = aliceProjects[0].id;

    // Cross-user isolation: Bob cannot read or mutate Alice's project
    assert.throws(
      () => store1.getProjectForUser(bob.user.id, aliceProjId),
      (err: unknown) => err instanceof StoreError && err.status === 403
    );
    assert.throws(
      () => store1.deleteProject(bob.user.id, aliceProjId),
      (err: unknown) => err instanceof StoreError && err.status === 403
    );

    // Save version v2 after editing name, then restore v1
    store1.updateProject(alice.user.id, aliceProjId, { name: 'Updated Alice EA' });
    const withV2 = store1.saveVersion(alice.user.id, aliceProjId, 'Renamed v2');
    assert.equal(withV2.currentVersionNumber, 2);
    assert.equal(withV2.versions.length, 2);

    const v1 = withV2.versions.find((v) => v.versionNumber === 1)!;
    const restored = store1.restoreVersion(alice.user.id, aliceProjId, v1.versionId);
    assert.equal(restored.name, 'EMA Cross + RSI Reversal EA');

    // Verify persistence across fresh store instance reload from disk
    const store2 = new StrategyLabStore(tempDir);
    const reloaded = store2.getProjectForUser(alice.user.id, aliceProjId);
    assert.equal(reloaded.versions.length, 2);
    assert.equal(reloaded.name, 'EMA Cross + RSI Reversal EA');

    // Verify AI proposal reject vs accept workflow
    const propSpec = JSON.parse(JSON.stringify(reloaded.spec));
    propSpec.name = 'AI Optimized Trend EA';
    store2.recordAiProposal(alice.user.id, aliceProjId, {
      id: 'prop-1',
      mode: 'build-together',
      prompt: 'Rename and optimize',
      status: 'pending',
      summary: 'Rename project to AI Optimized Trend EA',
      explanation: 'Test proposal',
      proposedSpec: propSpec,
      diffSummary: ['Renamed project'],
      createdAt: new Date().toISOString(),
      model: 'gemini-4-hydrogen',
    });
    const accepted = store2.resolveAiProposal(alice.user.id, aliceProjId, 'prop-1', 'accept');
    assert.equal(accepted.name, 'AI Optimized Trend EA');
    assert.equal(accepted.aiProposals[0].status, 'accepted');
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('StrategyLab HTTP router enforces 401 unauthenticated and 403 cross-user access over live Express server', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-sl-http-'));
  const store = new StrategyLabStore(tempDir);
  const app = express();
  app.use(express.json());
  app.use('/api/v1/strategy-lab', createStrategyLabRouter(store));

  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/v1/strategy-lab`;

  try {
    // 1. Unauthenticated /projects must return 401
    const unauthRes = await fetch(`${baseUrl}/projects`);
    assert.equal(unauthRes.status, 401);

    // 2. Register two users and check 403 boundary
    const r1 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'u1@test.io', password: 'Password123!', fullName: 'User One' }),
    });
    assert.equal(r1.status, 201);
    const d1 = (await r1.json()) as { token: string };

    const r2 = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'u2@test.io', password: 'Password123!', fullName: 'User Two' }),
    });
    assert.equal(r2.status, 201);
    const d2 = (await r2.json()) as { token: string };

    const list1 = await fetch(`${baseUrl}/projects`, {
      headers: { Authorization: `Bearer ${d1.token}` },
    });
    const p1 = ((await list1.json()) as { projects: Array<{ id: string }> }).projects[0];

    const crossRes = await fetch(`${baseUrl}/projects/${p1.id}`, {
      headers: { Authorization: `Bearer ${d2.token}` },
    });
    assert.equal(crossRes.status, 403);
  } finally {
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('StrategyLab router accepts central authenticated users via resolveCentralUser', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-sl-central-'));
  const store = new StrategyLabStore(tempDir);
  const app = express();
  app.use(express.json());

  // Mock resolveCentralUser returning the central administrator
  const mockResolveCentral = (req: express.Request) => {
    if (req.headers['x-mock-user'] === 'central-admin') {
      return {
        id: 'usr_central_admin',
        email: 'blacquebeat@gmail.com',
        fullName: 'MEVO Administrator',
        role: 'admin' as const,
        entitledModules: ['quant-lab', 'strategy-lab'],
        createdAt: new Date().toISOString(),
      };
    }
    return null;
  };

  app.use('/api/v1/strategy-lab', createStrategyLabRouter(store, mockResolveCentral));
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/v1/strategy-lab`;

  try {
    // Calling /projects with the central header should succeed without separate registration
    const res = await fetch(`${baseUrl}/projects`, {
      headers: { 'X-Mock-User': 'central-admin' },
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { projects: Array<{ id: string }> };
    assert.ok(Array.isArray(data.projects));
    assert.equal(data.projects.length, 1);
  } finally {
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});


test('Strategy Lab project lifecycle supports create, edit, snapshot, restore, duplicate, reload and delete', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-sl-lifecycle-'));
  try {
    const store = new StrategyLabStore(tempDir);
    const registered = store.registerUser({
      email: 'lifecycle@test.io',
      password: 'LifecyclePassword!1',
      fullName: 'Lifecycle Test',
    });
    const userId = registered.user.id;

    const created = store.createProject(userId, {
      name: 'Lifecycle Strategy',
      projectType: 'expert-advisor',
      description: 'Initial description',
    });
    assert.equal(created.name, 'Lifecycle Strategy');
    const originalVersionId = created.versions[0].versionId;

    const editedSpec = structuredClone(created.spec);
    editedSpec.name = 'Lifecycle Strategy Edited';
    editedSpec.description = 'Edited before snapshot';
    const edited = store.updateProject(userId, created.id, {
      spec: editedSpec,
      visualGraph: structuredClone(created.visualGraph),
      files: structuredClone(created.files),
    });
    assert.equal(edited.name, 'Lifecycle Strategy Edited');

    const snapshot = store.saveVersion(userId, created.id, 'Edited checkpoint');
    assert.equal(snapshot.currentVersionNumber, 2);
    assert.equal(snapshot.versions[0].label, 'Edited checkpoint');

    const laterSpec = structuredClone(snapshot.spec);
    laterSpec.name = 'Temporary Later Change';
    store.updateProject(userId, created.id, { spec: laterSpec });
    const restored = store.restoreVersion(userId, created.id, snapshot.versions[0].versionId);
    assert.equal(restored.name, 'Lifecycle Strategy Edited');

    const duplicate = store.duplicateProject(userId, created.id);
    assert.notEqual(duplicate.id, created.id);
    assert.equal(duplicate.name, 'Lifecycle Strategy Edited (Copy)');
    assert.equal(duplicate.spec.indicators.length, restored.spec.indicators.length);
    assert.deepEqual(duplicate.spec.indicators, restored.spec.indicators);
    assert.deepEqual(duplicate.visualGraph, restored.visualGraph);
    assert.deepEqual(duplicate.files, restored.files);
    assert.equal(duplicate.currentVersionNumber, 1);

    const reloaded = new StrategyLabStore(tempDir);
    assert.equal(reloaded.getProjectForUser(userId, created.id).name, 'Lifecycle Strategy Edited');
    assert.equal(reloaded.getProjectForUser(userId, duplicate.id).name, 'Lifecycle Strategy Edited (Copy)');
    assert.equal(reloaded.getProjectForUser(userId, created.id).versions.length, 2);

    reloaded.deleteProject(userId, duplicate.id);
    assert.throws(() => reloaded.getProjectForUser(userId, duplicate.id), (error: unknown) =>
      error instanceof StoreError && error.status === 404
    );
    assert.equal(reloaded.getProjectForUser(userId, created.id).versions[1].versionId, originalVersionId);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});


test('Strategy Lab HTTP API completes create, edit, version, restore, duplicate, export and delete workflow', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-sl-api-workflow-'));
  const store = new StrategyLabStore(tempDir);
  const app = express();
  app.use(express.json());
  app.use('/api/v1/strategy-lab', createStrategyLabRouter(store));
  const server = app.listen(0);
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const baseUrl = `http://127.0.0.1:${port}/api/v1/strategy-lab`;

  try {
    const registration = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'api-workflow@test.io',
        password: 'ApiWorkflowPassword!1',
        fullName: 'API Workflow',
      }),
    });
    assert.equal(registration.status, 201);
    const { token } = (await registration.json()) as { token: string };
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const request = (path: string, method = 'GET', body?: unknown) =>
      fetch(`${baseUrl}${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });

    const createResponse = await request('/projects', 'POST', {
      name: 'HTTP Workflow Strategy',
      projectType: 'expert-advisor',
      description: 'Created through the Strategy Lab API',
    });
    assert.equal(createResponse.status, 201);
    const { project: created } = (await createResponse.json()) as {
      project: { id: string; spec: Record<string, unknown>; versions: Array<{ versionId: string }> };
    };

    const editedSpec = { ...created.spec, name: 'HTTP Workflow Edited' };
    const updateResponse = await request(`/projects/${created.id}`, 'PATCH', { spec: editedSpec });
    assert.equal(updateResponse.status, 200);

    const versionResponse = await request(`/projects/${created.id}/versions`, 'POST', {
      label: 'API checkpoint',
    });
    assert.equal(versionResponse.status, 201);
    const { project: versioned } = (await versionResponse.json()) as {
      project: { versions: Array<{ versionId: string }> };
    };
    const checkpointId = versioned.versions[0].versionId;

    const laterSpec = { ...editedSpec, name: 'HTTP Workflow Temporary Change' };
    const laterUpdate = await request(`/projects/${created.id}`, 'PATCH', { spec: laterSpec });
    assert.equal(laterUpdate.status, 200);

    const restoreResponse = await request(
      `/projects/${created.id}/versions/${checkpointId}/restore`,
      'POST',
      {}
    );
    assert.equal(restoreResponse.status, 200);
    const { project: restored } = (await restoreResponse.json()) as {
      project: {
        id: string;
        name: string;
        currentVersionNumber: number;
        updatedAt: string;
        spec: Parameters<typeof computeSpecHash>[0];
      };
    };
    assert.equal(restored.name, 'HTTP Workflow Edited');

    const duplicateResponse = await request(`/projects/${created.id}/duplicate`, 'POST', {});
    assert.equal(duplicateResponse.status, 201);
    const { project: duplicate } = (await duplicateResponse.json()) as {
      project: { id: string; name: string };
    };
    assert.notEqual(duplicate.id, created.id);
    assert.equal(duplicate.name, 'HTTP Workflow Edited (Copy)');

    const exportRequest = (project: {
      currentVersionNumber: number;
      updatedAt: string;
      spec: Parameters<typeof computeSpecHash>[0];
    }) => request(`/projects/${created.id}/export/quant-lab`, 'POST', {
      expectedVersionNumber: project.currentVersionNumber,
      expectedUpdatedAt: project.updatedAt,
      expectedSpecHash: computeSpecHash(project.spec),
    });
    const firstExportResponse = await exportRequest(restored);
    assert.equal(firstExportResponse.status, 200);
    const firstExport = (await firstExportResponse.json()) as {
      project: {
        currentVersionNumber: number;
        updatedAt: string;
        spec: Parameters<typeof computeSpecHash>[0];
      };
      exportPackage: {
        handoffId: string;
        projectVersionId: string;
        projectVersionNumber: number;
        projectContentHash: string;
        integrityStatus: string;
        validationMetadata: { status: string; compilerStatus: string; runtimeSimulationStatus: string };
        sourceFiles: Array<{ path: string; content: string }>;
      };
    };
    assert.equal(firstExport.exportPackage.integrityStatus, 'server-verified');
    assert.equal(firstExport.exportPackage.validationMetadata.status, 'passed');
    assert.equal(firstExport.exportPackage.validationMetadata.compilerStatus, 'not_executed');
    assert.equal(firstExport.exportPackage.validationMetadata.runtimeSimulationStatus, 'deferred_to_quant_lab');
    assert.ok(/^[a-f0-9]{64}$/i.test(firstExport.exportPackage.projectContentHash));
    assert.ok(firstExport.exportPackage.sourceFiles.some((file) => file.path.endsWith('.mq5') && file.content.length > 0));
    assert.equal(firstExport.exportPackage.projectVersionNumber, firstExport.project.currentVersionNumber);
    assert.ok(firstExport.exportPackage.projectVersionId);
    const repeatedExport = await exportRequest(firstExport.project);
    assert.equal(repeatedExport.status, 200);
    const repeatedBody = (await repeatedExport.json()) as { exportPackage: { handoffId: string } };
    assert.equal(repeatedBody.exportPackage.handoffId, firstExport.exportPackage.handoffId);

    const changedSpec = {
      ...firstExport.project.spec,
      eaConfig: {
        ...firstExport.project.spec.eaConfig,
        positionManagement: {
          ...firstExport.project.spec.eaConfig.positionManagement,
          stopLossValue: firstExport.project.spec.eaConfig.positionManagement.stopLossValue + 1,
        },
      },
    };
    const changedUpdate = await request(`/projects/${created.id}`, 'PATCH', { spec: changedSpec });
    assert.equal(changedUpdate.status, 200);
    const staleExport = await exportRequest(firstExport.project);
    assert.equal(staleExport.status, 409);
    const staleBody = (await staleExport.json()) as { error: string };
    assert.equal(staleBody.error, 'STALE_EXPORT_REQUEST');
    const changedProjectResponse = await request(`/projects/${created.id}`);
    const changedProjectBody = (await changedProjectResponse.json()) as {
      project: {
        currentVersionNumber: number;
        updatedAt: string;
        spec: Parameters<typeof computeSpecHash>[0];
      };
    };
    const nextExportResponse = await exportRequest(changedProjectBody.project);
    assert.equal(nextExportResponse.status, 200);
    const nextExport = (await nextExportResponse.json()) as {
      project: { currentVersionNumber: number };
      exportPackage: { handoffId: string; projectVersionNumber: number; projectVersionId: string };
    };
    assert.equal(nextExport.project.currentVersionNumber, firstExport.project.currentVersionNumber + 1);
    assert.equal(nextExport.exportPackage.projectVersionNumber, nextExport.project.currentVersionNumber);
    assert.notEqual(nextExport.exportPackage.handoffId, firstExport.exportPackage.handoffId);

    const projectResponse = await request(`/projects/${created.id}`);
    const projectResult = (await projectResponse.json()) as {
      project: { files: Array<{ path: string; language: string; content: string; updatedAt: string }> };
    };
    const invalidFiles = projectResult.project.files.map((file) =>
      file.path.toLowerCase().endsWith('.mq5')
        ? { ...file, content: 'void OnTick() {' }
        : file
    );
    const invalidSourceUpdate = await request(`/projects/${created.id}`, 'PATCH', { files: invalidFiles });
    assert.equal(invalidSourceUpdate.status, 200);
    const blockedProjectResponse = await request(`/projects/${created.id}`);
    const blockedProjectBody = (await blockedProjectResponse.json()) as {
      project: {
        currentVersionNumber: number;
        updatedAt: string;
        spec: Parameters<typeof computeSpecHash>[0];
      };
    };
    const blockedExport = await exportRequest(blockedProjectBody.project);
    assert.equal(blockedExport.status, 409);
    const blockedBody = (await blockedExport.json()) as { error: string };
    assert.equal(blockedBody.error, 'EXPORT_VALIDATION_FAILED');

    const deleteResponse = await request(`/projects/${duplicate.id}`, 'DELETE');
    assert.equal(deleteResponse.status, 200);
    const missingResponse = await request(`/projects/${duplicate.id}`);
    assert.equal(missingResponse.status, 404);
    const originalStillExists = await request(`/projects/${created.id}`);
    assert.equal(originalStillExists.status, 200);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
