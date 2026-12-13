import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { randomUUID } from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { INTEGRATION_CONTRACTS, PRODUCT_CATEGORIES, PRODUCTS } from './src/data/products';
import { RESOURCES } from './src/data/resources';
import { getProductBySlug, validateContactInquiry } from './src/utils/catalog';
import { createStrategyLabRouter } from './server/strategyLabRoutes';
import { createChartingRouter } from './server/chartingRoutes';
import { createOrchestratorRouter } from './server/orchestrator/orchestratorRoutes';
import { createFirestoreOrchestratorStore } from './server/orchestrator/firestoreOrchestratorStore';
import { getOrchestratorFirestore } from './server/orchestrator/firestoreAdmin';
import { FirestoreContactInquiryStore } from './server/contactInquiryStore';
import { OrchestratorService } from './server/orchestrator/orchestratorService';
import { generateProjectPlan } from './server/orchestrator/aiPlanner';
import { StrategyLabStore } from './server/strategyLabStore';
import { registerEaTestBenchRoutes } from './server/eaTestBenchRoutes';
import {
  AuthStoreError,
  CentralAuthStore,
  CentralUserPublic,
  PAID_MODULE_CATALOG,
  hasModuleEntitlement,
  isValidModuleSlug,
} from './server/centralAuthStore';

const PORT = 3000;
const SESSION_COOKIE_NAME = 'mevo_session';

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isTrustworthyCookieContext(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const host = String(req.headers.host || '').toLowerCase();
  return (
    req.secure ||
    proto === 'https' ||
    host.startsWith('localhost:') ||
    host === 'localhost'
  );
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  if (!isTrustworthyCookieContext(req)) return;
  const maxAge = 7 * 24 * 60 * 60;
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=None; Secure; Partitioned`
  );
}

function clearSessionCookie(req: Request, res: Response): void {
  if (!isTrustworthyCookieContext(req)) return;
  res.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned`
  );
}

function extractAuthInfo(req: Request): { token: string | null; viaCookieOnly: boolean } {
  const authHeader = String(req.headers.authorization || '').trim();
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (bearerMatch?.[1]) {
    return { token: bearerMatch[1].trim(), viaCookieOnly: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, viaCookieOnly: true };
  }
  return { token: null, viaCookieOnly: false };
}

async function startServer() {
  const app = express();
  const centralAuthStore = new CentralAuthStore();

  const resolveCentralUser = (req: Request): CentralUserPublic | null => {
    const { token } = extractAuthInfo(req);
    if (token) {
      try {
        const verified = centralAuthStore.verifyToken(token);
        if (verified) return verified;
      } catch {
        // Fall through to dev administrator auto-session if configured
      }
    }
    // In development mode, auto-provision admin session if user hasn't explicitly logged out
    const cookies = parseCookies(req.headers.cookie);
    const explicitLogout = cookies['mevo_logged_out'] === '1';
    if (process.env.NODE_ENV !== 'production' && !explicitLogout) {
      return centralAuthStore.ensureAdminUser();
    }
    return null;
  };

  const enforceCsrfOnCookieMutation = (req: Request, res: Response, next: NextFunction) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
      next();
      return;
    }
    const { viaCookieOnly } = extractAuthInfo(req);
    if (!viaCookieOnly) {
      next();
      return;
    }
    const xRequestedWith = String(req.headers['x-requested-with'] || '');
    const origin = String(req.headers.origin || '');
    const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    const originHostMatches = (() => {
      if (!origin || !expectedHost) return false;
      try {
        return new URL(origin).host.toLowerCase() === expectedHost.toLowerCase();
      } catch {
        return false;
      }
    })();
    if (xRequestedWith === 'MEVO-Client' || originHostMatches) {
      next();
      return;
    }
    res.status(403).json({ error: 'Cross-site request validation failed.' });
  };

  const requireCentralAdmin = (req: Request, res: Response, next: NextFunction) => {
    const user = resolveCentralUser(req);
    if (!user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Sign in with a verified administrator account to access admin endpoints.',
      });
      return;
    }
    if (user.role !== 'admin') {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Server-side RBAC enforcement active: administrator privileges required.',
      });
      return;
    }
    next();
  };

  app.use('/api', enforceCsrfOnCookieMutation);

  registerEaTestBenchRoutes(app, {
    registerHealth: false,
    resolveCentralUser,
    enforceCentralWorkbenchAuth: true,
  });

  const firestore = getOrchestratorFirestore();
  const contactInquiryStore = new FirestoreContactInquiryStore(firestore);

  const strategyLabStore = new StrategyLabStore();
  app.use('/api/v1/strategy-lab', createStrategyLabRouter(strategyLabStore, resolveCentralUser));
  const orchestratorStore = createFirestoreOrchestratorStore(firestore);
  const orchestratorService = new OrchestratorService(orchestratorStore);
  app.use('/api/v1/orchestrator', createOrchestratorRouter(orchestratorStore, orchestratorService, resolveCentralUser, generateProjectPlan));
  app.use('/api/v1/charting', createChartingRouter());

  // Health & Readiness
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'mevo-quant-platform',
      timestamp: new Date().toISOString(),
    });
  });

  // Public Ecosystem Catalogue Endpoints
  app.get('/api/v1/ecosystem/products', (_req, res) => {
    res.json({
      categories: PRODUCT_CATEGORIES,
      products: PRODUCTS,
    });
  });

  app.get('/api/v1/ecosystem/products/*', (req, res) => {
    const rawParam = String((req.params as Record<string, string>)[0] ?? '').trim();
    const product = getProductBySlug(PRODUCTS, rawParam);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  });

  app.get('/api/v1/ecosystem/resources', (_req, res) => {
    res.json({ resources: RESOURCES });
  });

  // Independent App Integration Boundary Manifest
  app.get('/api/v1/integration/boundary', (_req, res) => {
    res.json({
      architecture: 'decoupled-multi-app',
      identityProtocol: 'MEVO Central Identity & Paid-Module Entitlement Session',
      contracts: INTEGRATION_CONTRACTS,
    });
  });

  // Contact & Early Access Inquiry Endpoint
  app.post('/api/v1/contact', async (req, res) => {
    const body = req.body ?? {};
    const input = {
      fullName: String(body.fullName ?? ''),
      email: String(body.email ?? ''),
      organization: String(body.organization ?? ''),
      topic: String(body.topic ?? ''),
      message: String(body.message ?? ''),
    };

    const errors = validateContactInquiry(input);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'Validation failed', errors });
      return;
    }

    const referenceId = `MQ-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
    try {
      await contactInquiryStore.create({
        referenceId,
        ...input,
        createdAt: new Date().toISOString(),
      });
      res.status(201).json({ referenceId, status: 'recorded' });
    } catch (error) {
      console.error('Failed to persist contact inquiry:', error);
      res.status(503).json({
        error: 'INQUIRY_STORAGE_UNAVAILABLE',
        message: 'Your enquiry could not be saved. Please try again later.',
      });
    }
  });

  // Central Identity & Paid-Module Entitlement Service
  app.get('/api/v1/auth/status', (_req, res) => {
    res.json({
      provisioned: true,
      hasAdmin: centralAuthStore.hasAdmin(),
      passcodeRequired: Boolean((process.env.ADMIN_PASSCODE || '').trim()),
      authMode: 'central-session',
      message:
        'Central MEVO QUANT Identity & Entitlement Service active. Sign in once to unlock all your paid terminals and modules.',
    });
  });

  app.post('/api/v1/auth/register', (req, res) => {
    try {
      const body = req.body ?? {};
      const result = centralAuthStore.register({
        email: String(body.email ?? ''),
        fullName: String(body.fullName ?? ''),
        password: String(body.password ?? ''),
      });
      setSessionCookie(req, res, result.token);
      res.status(201).json({
        user: result.user,
        token: result.token,
        catalog: PAID_MODULE_CATALOG,
      });
    } catch (err) {
      if (err instanceof AuthStoreError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Account registration failed.' });
    }
  });

  app.post('/api/v1/auth/login', (req, res) => {
    try {
      const body = req.body ?? {};
      const result = centralAuthStore.login({
        email: String(body.email ?? ''),
        password: String(body.password ?? ''),
      });
      if (isTrustworthyCookieContext(req)) {
        res.append(
          'Set-Cookie',
          'mevo_logged_out=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned'
        );
      }
      setSessionCookie(req, res, result.token);
      res.json({
        user: result.user,
        token: result.token,
        catalog: PAID_MODULE_CATALOG,
      });
    } catch (err) {
      if (err instanceof AuthStoreError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Sign-in failed.' });
    }
  });

  app.post('/api/v1/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    if (isTrustworthyCookieContext(req)) {
      res.append(
        'Set-Cookie',
        'mevo_logged_out=1; Path=/; Max-Age=86400; HttpOnly; SameSite=None; Secure; Partitioned'
      );
    }
    res.json({ ok: true });
  });

  app.post('/api/v1/auth/dev-admin-session', (req, res) => {
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({ error: 'Dev administrator session only permitted in development.' });
      return;
    }
    if (isTrustworthyCookieContext(req)) {
      res.append(
        'Set-Cookie',
        'mevo_logged_out=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned'
      );
    }
    const admin = centralAuthStore.ensureAdminUser();
    const token = centralAuthStore.issueToken(admin.id);
    setSessionCookie(req, res, token);
    res.json({
      user: admin,
      token,
      catalog: PAID_MODULE_CATALOG,
    });
  });

  app.post('/api/v1/auth/claim-admin', (req, res) => {
    try {
      const body = req.body ?? {};
      const result = centralAuthStore.claimInitialAdmin({
        email: String(body.email ?? ''),
        fullName: String(body.fullName ?? ''),
        password: String(body.password ?? ''),
        passcode: typeof body.passcode === 'string' ? body.passcode : undefined,
      });
      setSessionCookie(req, res, result.token);
      res.status(201).json({
        user: result.user,
        token: result.token,
        catalog: PAID_MODULE_CATALOG,
      });
    } catch (err) {
      if (err instanceof AuthStoreError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Administrator claim failed.' });
    }
  });

  app.get('/api/v1/account/boundary', (req, res) => {
    const user = resolveCentralUser(req);
    res.json({
      authenticated: Boolean(user),
      user: user || undefined,
      protectedRoute: '/api/v1/account/me',
      statusText: user
        ? `Authenticated as ${user.email} (${
            user.role === 'admin'
              ? 'Administrator — Full Ecosystem Access'
              : `${user.entitledModules.length} paid module${user.entitledModules.length === 1 ? '' : 's'} unlocked`
          })`
        : 'Protected — Central website login required (HTTP 401 enforced)',
    });
  });

  app.get('/api/v1/account/me', (req, res) => {
    const user = resolveCentralUser(req);
    if (!user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Sign in on the main MEVO QUANT website to access your account.',
      });
      return;
    }
    const token = centralAuthStore.issueToken(user.id);
    setSessionCookie(req, res, token);
    res.json({
      user,
      token,
      entitledModules: user.entitledModules,
      catalog: PAID_MODULE_CATALOG,
    });
  });

  app.get('/api/v1/entitlements/check/:moduleSlug', (req, res) => {
    const moduleSlug = String(req.params.moduleSlug || '').trim().toLowerCase();
    const user = resolveCentralUser(req);
    if (!user) {
      res.status(401).json({
        authenticated: false,
        entitled: false,
        moduleSlug,
        error: 'Sign in to your MEVO QUANT account on the main website.',
      });
      return;
    }
    if (!isValidModuleSlug(moduleSlug)) {
      res.status(404).json({ error: `Unknown module "${moduleSlug}".` });
      return;
    }
    const entitled = hasModuleEntitlement(user, moduleSlug);
    if (!entitled) {
      res.status(403).json({
        authenticated: true,
        entitled: false,
        moduleSlug,
        error: `Paid access required for ${moduleSlug}. This module is not active on your current plan.`,
      });
      return;
    }
    res.json({
      authenticated: true,
      entitled: true,
      moduleSlug,
      isAdmin: user.role === 'admin',
    });
  });

  app.get('/api/v1/admin/boundary', (req, res) => {
    const user = resolveCentralUser(req);
    const authorized = Boolean(user && user.role === 'admin');
    res.json({
      authorized,
      hasAdmin: centralAuthStore.hasAdmin(),
      passcodeRequired: Boolean((process.env.ADMIN_PASSCODE || '').trim()),
      protectedRoute: '/api/v1/admin/*',
      statusText: authorized
        ? `Authorized Administrator (${user?.email})`
        : 'Protected — Verified administrator role required (HTTP 403 active)',
    });
  });

  app.get('/api/v1/admin/users', requireCentralAdmin, (_req, res) => {
    res.json({
      users: centralAuthStore.listUsers(),
      catalog: PAID_MODULE_CATALOG,
    });
  });

  app.put('/api/v1/admin/users/:id/entitlements', requireCentralAdmin, (req, res) => {
    try {
      const userId = String(req.params.id || '').trim();
      const rawModules = req.body?.entitledModules;
      if (!Array.isArray(rawModules)) {
        res.status(400).json({ error: 'entitledModules array is required.' });
        return;
      }
      const updated = centralAuthStore.updateUserEntitlements(userId, rawModules);
      res.json({ user: updated });
    } catch (err) {
      if (err instanceof AuthStoreError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({ error: 'Failed to update module entitlements.' });
    }
  });

  app.all('/api/v1/admin/*', requireCentralAdmin, (_req, res) => {
    res.status(404).json({
      error: 'Not Found',
      message: 'Admin endpoint not found.',
    });
  });

  // Vite dev middleware vs static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MEVO QUANT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
