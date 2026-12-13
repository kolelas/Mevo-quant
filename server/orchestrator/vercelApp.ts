import express, { type Express, type Request } from 'express';
import type { CentralUserPublic } from '../centralAuthStore';
import { createOrchestratorRouter } from './orchestratorRoutes';
import { OrchestratorService } from './orchestratorService';
import { OrchestratorStore } from './orchestratorStore';
import { generateProjectPlan } from './aiPlanner';

export type BuildModeEnvironment = Record<string, string | undefined>;

export const MEVO_BUILD_ADMIN: CentralUserPublic = {
  id: 'mevo-build-owner',
  email: 'owner@mevo.local',
  fullName: 'MEVO Build Administrator',
  role: 'admin',
  entitledModules: ['quant-lab', 'strategy-lab', 'trade-copiers', 'market-screeners', 'expert-advisors', 'indicators', 'trading-signals', 'charting'],
  createdAt: '2026-12-12T00:00:00.000Z',
};

export function isMevoBuildModeEnabled(env: BuildModeEnvironment = process.env): boolean {
  return env.MEVO_BUILD_MODE !== 'false' && env.VITE_MEVO_BUILD_MODE !== 'false';
}

export function createOrchestratorVercelApp(
  store: OrchestratorStore,
  service: OrchestratorService,
  env: BuildModeEnvironment = process.env,
): Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const resolveCentralUser = (_req: Request): CentralUserPublic | null =>
    isMevoBuildModeEnabled(env) ? MEVO_BUILD_ADMIN : null;
  app.use('/api/v1/orchestrator', createOrchestratorRouter(store, service, resolveCentralUser, generateProjectPlan));
  app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND', message: 'Orchestrator API route was not found.' }));
  return app;
}
