import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INTEGRATION_CONTRACTS, PRODUCT_CATEGORIES, PRODUCTS } from './src/data/products';
import { RESOURCES } from './src/data/resources';
import { getProductBySlug, validateContactInquiry } from './src/utils/catalog';
import { createStrategyLabRouter } from './server/strategyLabRoutes';
import { StrategyLabStore } from './server/strategyLabStore';

const PORT = 3000;

interface StoredInquiry {
  referenceId: string;
  fullName: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
  createdAt: string;
}

const inquiries: StoredInquiry[] = [];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  const strategyLabStore = new StrategyLabStore();
  app.use('/api/v1/strategy-lab', createStrategyLabRouter(strategyLabStore));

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

  app.get('/api/v1/ecosystem/products/:slug', (req, res) => {
    const product = getProductBySlug(PRODUCTS, req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  });

  app.get('/api/v1/ecosystem/resources', (_req, res) => {
    res.json({ resources: RESOURCES });
  });

  // Independent App Integration Boundary Manifest (Phase 5 readiness)
  app.get('/api/v1/integration/boundary', (_req, res) => {
    res.json({
      architecture: 'decoupled-multi-app',
      identityProtocol: 'MEVO OIDC / Signed Entitlement JWT (Phase 3)',
      contracts: INTEGRATION_CONTRACTS,
    });
  });

  // Contact & Early Access Inquiry Endpoint
  app.post('/api/v1/contact', (req, res) => {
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

    const referenceId = `MQ-${Date.now().toString(36).toUpperCase()}`;
    inquiries.push({
      referenceId,
      ...input,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      referenceId,
      status: 'recorded',
    });
  });

  // Phase 3 / Phase 4 Server-Side Auth & RBAC Boundaries (No fake auth bypass)
  app.get('/api/v1/auth/status', (_req, res) => {
    res.json({
      provisioned: false,
      phase: 'Phase 3 Pending',
      message: 'Central MEVO identity & password hashing service activates in Phase 3.',
    });
  });

  app.get('/api/v1/account/boundary', (_req, res) => {
    res.json({
      authenticated: false,
      protectedRoute: '/api/v1/account/me',
      statusText: 'Protected — Server-side session required (HTTP 401 enforced)',
    });
  });

  app.get('/api/v1/account/me', (_req, res) => {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Valid server-verified session required (Phase 3 identity pending).',
    });
  });

  app.get('/api/v1/admin/boundary', (_req, res) => {
    res.json({
      authorized: false,
      protectedRoute: '/api/v1/admin/*',
      statusText: 'Protected — Server-side admin RBAC enforced (HTTP 403 active)',
    });
  });

  app.all('/api/v1/admin/*', (_req, res) => {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Server-side RBAC enforcement active: verified administrator role required.',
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
