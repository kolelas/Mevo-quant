import { NextFunction, Request, Response, Router } from 'express';
import { AiServiceError, generateAiStrategyProposal } from './strategyLabAi';
import { StoreError, StrategyLabStore } from './strategyLabStore';
import { StrategyLabUser } from '../src/strategyLab/types';
import { CentralUserPublic } from './centralAuthStore';

interface AuthedRequest extends Request {
  strategyLabUser?: StrategyLabUser;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'local';
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

export function createStrategyLabRouter(
  store: StrategyLabStore,
  resolveCentralUser?: (req: Request) => CentralUserPublic | null
): Router {
  const router = Router();
  const authLimiter = createRateLimiter(30, 60_000);
  const aiLimiter = createRateLimiter(20, 60_000);

  const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
    // 1. Central auth session & dev admin privilege resolution
    if (resolveCentralUser) {
      const centralUser = resolveCentralUser(req);
      if (centralUser) {
        req.strategyLabUser = {
          id: centralUser.id,
          email: centralUser.email,
          fullName: centralUser.fullName,
          createdAt: centralUser.createdAt,
        };
        next();
        return;
      }
    }

    // 2. Fall back to StrategyLabStore Bearer token
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Bearer authentication token or valid MEVO QUANT session required.',
      });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    try {
      req.strategyLabUser = store.verifyToken(token);
      next();
    } catch (err) {
      if (err instanceof StoreError) {
        res.status(err.status).json({ error: err.code, message: err.message });
        return;
      }
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Invalid session token.' });
    }
  };

  const handleStoreError = (err: unknown, res: Response) => {
    if (err instanceof StoreError || err instanceof AiServiceError) {
      res.status(err.status).json({ error: err.code, message: err.message });
      return;
    }
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected server error.',
    });
  };

  // Auth Routes
  router.post('/auth/register', authLimiter, (req, res) => {
    try {
      const { email, password, fullName } = req.body ?? {};
      const result = store.registerUser({
        email: String(email ?? ''),
        password: String(password ?? ''),
        fullName: String(fullName ?? ''),
      });
      res.status(201).json(result);
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/auth/login', authLimiter, (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      const result = store.authenticateUser({
        email: String(email ?? ''),
        password: String(password ?? ''),
      });
      res.json(result);
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.strategyLabUser });
  });

  // Project CRUD (Strictly owner-isolated)
  router.get('/projects', requireAuth, (req: AuthedRequest, res) => {
    try {
      const projects = store.listProjectsForUser(req.strategyLabUser!.id);
      res.json({ projects });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/projects', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { name, projectType, description } = req.body ?? {};
      const project = store.createProject(req.strategyLabUser!.id, {
        name: String(name ?? ''),
        projectType: projectType ?? 'expert-advisor',
        description: description ? String(description) : undefined,
      });
      res.status(201).json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.get('/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.getProjectForUser(req.strategyLabUser!.id, String(req.params.id));
      res.json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.patch('/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.updateProject(req.strategyLabUser!.id, String(req.params.id), req.body ?? {});
      res.json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/projects/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.duplicateProject(req.strategyLabUser!.id, String(req.params.id));
      res.status(201).json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.delete('/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    try {
      store.deleteProject(req.strategyLabUser!.id, String(req.params.id));
      res.json({ deleted: true });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  // Versions
  router.post('/projects/:id/versions', requireAuth, (req: AuthedRequest, res) => {
    try {
      const label = String(req.body?.label ?? '');
      const project = store.saveVersion(req.strategyLabUser!.id, String(req.params.id), label);
      res.status(201).json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/projects/:id/versions/:versionId/restore', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.restoreVersion(
        req.strategyLabUser!.id,
        String(req.params.id),
        String(req.params.versionId)
      );
      res.json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  // Quant Lab Export Contract
  router.post('/projects/:id/export/quant-lab', requireAuth, (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      const result = store.exportToQuantLab(req.strategyLabUser!.id, String(req.params.id), {
        expectedVersionNumber: body.expectedVersionNumber,
        expectedUpdatedAt: body.expectedUpdatedAt,
        expectedSpecHash: body.expectedSpecHash,
      });
      res.json(result);
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  // Gemini AI Collaboration Routes
  router.post('/projects/:id/ai/build', requireAuth, aiLimiter, async (req: AuthedRequest, res) => {
    try {
      const project = store.getProjectForUser(req.strategyLabUser!.id, String(req.params.id));
      const mode = req.body?.mode === 'build-together' ? 'build-together' : 'build-with-ai';
      const proposal = await generateAiStrategyProposal({
        mode,
        prompt: String(req.body?.prompt ?? ''),
        currentSpec: project.spec,
      });
      const updated = store.recordAiProposal(req.strategyLabUser!.id, project.id, proposal);
      res.status(201).json({ proposal, project: updated });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/projects/:id/ai/proposals/:proposalId/accept', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.resolveAiProposal(
        req.strategyLabUser!.id,
        String(req.params.id),
        String(req.params.proposalId),
        'accept'
      );
      res.json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  router.post('/projects/:id/ai/proposals/:proposalId/reject', requireAuth, (req: AuthedRequest, res) => {
    try {
      const project = store.resolveAiProposal(
        req.strategyLabUser!.id,
        String(req.params.id),
        String(req.params.proposalId),
        'reject'
      );
      res.json({ project });
    } catch (err) {
      handleStoreError(err, res);
    }
  });

  return router;
}
