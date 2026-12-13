import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  filterProducts,
  filterResources,
  getProductByCanonicalPath,
  getProductBySlug,
  getProductCanonicalPath,
  getRelatedProducts,
  resolveProductRoute,
  summarizeCatalogueCounts,
  validateContactInquiry,
} from './catalog';
import {
  LEGACY_PRODUCT_ROUTE_REDIRECTS,
  PRODUCT_FAMILIES,
  PRODUCTS,
} from '../data/products';
import { RESOURCES } from '../data/resources';

const REQUIRED_DEDICATED_PRODUCT_ROUTES = [
  '/products/quant-lab',
  '/products/strategy-lab',
  '/products/trade-copier/starter',
  '/products/trade-copier/pro',
  '/products/trade-copier/institutional',
  '/products/screeners/stocks',
  '/products/screeners/crypto',
  '/products/screeners/forex',
  '/products/expert-advisors/directional',
  '/products/expert-advisors/grid',
  '/products/indicators',
  '/products/signals',
  '/products/charting',
] as const;

test('PRODUCTS defines all 13 dedicated MEVO QUANT product pages with unique URLs and complete content sections', () => {
  const canonicalPaths = PRODUCTS.map((p) => p.canonicalPath);
  assert.equal(PRODUCTS.length, 13);
  assert.equal(new Set(canonicalPaths).size, 13);

  for (const requiredPath of REQUIRED_DEDICATED_PRODUCT_ROUTES) {
    assert.ok(
      canonicalPaths.includes(requiredPath),
      `Missing required canonical path: ${requiredPath}`
    );

    const resolved = resolveProductRoute(
      PRODUCTS,
      PRODUCT_FAMILIES,
      requiredPath,
      LEGACY_PRODUCT_ROUTE_REDIRECTS
    );
    assert.equal(resolved.kind, 'product', `Route ${requiredPath} must resolve to a product page`);
    if (resolved.kind === 'product') {
      assert.ok(resolved.product.introduction.positioning.length > 0);
      assert.ok(resolved.product.features.length >= 3);
      assert.ok(resolved.product.workflowSteps.length >= 3);
      assert.ok(resolved.product.modules.length >= 3);
      assert.ok(resolved.product.useCases.length >= 1);
      assert.ok(resolved.product.specs.length >= 4);
      assert.ok(resolved.product.systemRequirements.length >= 2);
      assert.ok(resolved.product.faqs.length >= 1);
      assert.ok(resolved.product.nextAction.primaryPath.startsWith('/'));
    }
  }
});

test('Trade Copier Starter, Pro, and Institutional are separated into distinct products and URLs', () => {
  const starter = getProductByCanonicalPath(PRODUCTS, '/products/trade-copier/starter');
  const pro = getProductByCanonicalPath(PRODUCTS, '/products/trade-copier/pro');
  const institutional = getProductByCanonicalPath(PRODUCTS, '/products/trade-copier/institutional');

  assert.ok(starter && pro && institutional);
  assert.notEqual(starter.id, pro.id);
  assert.notEqual(pro.id, institutional.id);
  assert.equal(starter.entitlementCode, 'COPIER_STARTER');
  assert.equal(pro.entitlementCode, 'COPIER_PRO');
  assert.equal(institutional.entitlementCode, 'COPIER_INSTITUTIONAL');
  assert.ok(starter.shortDescription.includes('3 follower'));
  assert.ok(pro.shortDescription.toLowerCase().includes('multi-master'));
  assert.ok(institutional.shortDescription.toLowerCase().includes('prop'));
});

test('Stock, Crypto, and Forex Screeners resolve independently with domain-specific metrics', () => {
  const stocks = getProductByCanonicalPath(PRODUCTS, '/products/screeners/stocks');
  const crypto = getProductByCanonicalPath(PRODUCTS, '/products/screeners/crypto');
  const forex = getProductByCanonicalPath(PRODUCTS, '/products/screeners/forex');

  assert.ok(stocks && crypto && forex);
  assert.ok(stocks.highlights.join(' ').toLowerCase().includes('relative volume'));
  assert.ok(crypto.highlights.join(' ').toLowerCase().includes('24/7'));
  assert.ok(forex.highlights.join(' ').toLowerCase().includes('currency strength'));
});

test('Directional EA and Grid EA resolve separately with distinct risk profiles', () => {
  const directional = getProductByCanonicalPath(PRODUCTS, '/products/expert-advisors/directional');
  const grid = getProductByCanonicalPath(PRODUCTS, '/products/expert-advisors/grid');

  assert.ok(directional && grid);
  assert.ok(directional.tagline.toLowerCase().includes('stop-loss'));
  assert.ok(grid.tagline.toLowerCase().includes('level caps'));
  assert.ok((grid.limitations ?? []).length > 0);
});

test('Strategy Lab public info page (/products/strategy-lab) is distinct from app launch & MEVO Charting', () => {
  const resolved = resolveProductRoute(
    PRODUCTS,
    PRODUCT_FAMILIES,
    '/products/strategy-lab',
    LEGACY_PRODUCT_ROUTE_REDIRECTS
  );
  assert.equal(resolved.kind, 'product');
  if (resolved.kind === 'product') {
    assert.equal(resolved.product.slug, 'strategy-lab');
    assert.ok(resolved.product.shortDescription.toLowerCase().includes('non-charting'));
    assert.equal(resolved.product.nextAction.primaryPath, '/strategy-lab');
  }

  const charting = resolveProductRoute(
    PRODUCTS,
    PRODUCT_FAMILIES,
    '/products/charting',
    LEGACY_PRODUCT_ROUTE_REDIRECTS
  );
  assert.equal(charting.kind, 'product');
  if (charting.kind === 'product') {
    assert.equal(charting.product.status, 'In Development');
    assert.equal(charting.product.integrationEntryPath, '/charting');
    assert.ok(charting.product.tagline.toLowerCase().includes('independent'));
  }
});

test('Product family overview pages resolve and link to their exact separated child products', () => {
  const copierFamily = resolveProductRoute(PRODUCTS, PRODUCT_FAMILIES, '/products/trade-copiers');
  assert.equal(copierFamily.kind, 'family');
  if (copierFamily.kind === 'family') {
    assert.deepEqual(
      copierFamily.members.map((m) => m.canonicalPath),
      [
        '/products/trade-copier/starter',
        '/products/trade-copier/pro',
        '/products/trade-copier/institutional',
      ]
    );
  }

  const screenerFamily = resolveProductRoute(PRODUCTS, PRODUCT_FAMILIES, '/products/market-screeners');
  assert.equal(screenerFamily.kind, 'family');
  if (screenerFamily.kind === 'family') {
    assert.deepEqual(
      screenerFamily.members.map((m) => m.canonicalPath),
      [
        '/products/screeners/stocks',
        '/products/screeners/crypto',
        '/products/screeners/forex',
      ]
    );
  }

  const eaFamily = resolveProductRoute(PRODUCTS, PRODUCT_FAMILIES, '/products/expert-advisors');
  assert.equal(eaFamily.kind, 'family');
  if (eaFamily.kind === 'family') {
    assert.deepEqual(
      eaFamily.members.map((m) => m.canonicalPath),
      [
        '/products/expert-advisors/directional',
        '/products/expert-advisors/grid',
      ]
    );
  }
});

test('Legacy aliases redirect cleanly and unknown product routes resolve to not-found', () => {
  const legacySignals = resolveProductRoute(
    PRODUCTS,
    PRODUCT_FAMILIES,
    '/products/trading-signals',
    LEGACY_PRODUCT_ROUTE_REDIRECTS
  );
  assert.deepEqual(legacySignals, { kind: 'redirect', to: '/products/signals' });

  const legacyCopier = resolveProductRoute(
    PRODUCTS,
    PRODUCT_FAMILIES,
    '/products/trade-copiers/starter',
    LEGACY_PRODUCT_ROUTE_REDIRECTS
  );
  assert.deepEqual(legacyCopier, { kind: 'redirect', to: '/products/trade-copier/starter' });

  const unknown1 = resolveProductRoute(PRODUCTS, PRODUCT_FAMILIES, '/products/non-existent');
  assert.equal(unknown1.kind, 'not-found');

  const unknown2 = resolveProductRoute(PRODUCTS, PRODUCT_FAMILIES, '/products/trade-copier/unknown');
  assert.equal(unknown2.kind, 'not-found');
});

test('getProductBySlug, getProductCanonicalPath, and getRelatedProducts handle separated products accurately', () => {
  const starterByPath = getProductBySlug(PRODUCTS, 'trade-copier/starter');
  assert.equal(starterByPath?.slug, 'trade-copier-starter');

  assert.equal(getProductCanonicalPath(PRODUCTS, 'trading-signals'), '/products/signals');
  assert.equal(getProductCanonicalPath(PRODUCTS, 'strategy-lab'), '/products/strategy-lab');

  if (starterByPath) {
    const related = getRelatedProducts(PRODUCTS, starterByPath, 3);
    assert.equal(related.length, 3);
    assert.ok(related.some((p) => p.canonicalPath === '/products/trade-copier/pro'));
    assert.ok(related.some((p) => p.canonicalPath === '/products/trade-copier/institutional'));
  }
});

test('filterProducts and summarizeCatalogueCounts accurately reflect all 13 products', () => {
  const summary = summarizeCatalogueCounts(PRODUCTS);
  assert.equal(summary.total, 13);
  assert.equal(summary.available, 0);
  assert.equal(summary.inDevelopment, 6);
  assert.equal(summary.comingSoon, 7);
  for (const slug of ['screener-stocks', 'screener-crypto', 'screener-forex']) {
    const screener = PRODUCTS.find((product) => product.slug === slug);
    assert.equal(screener?.status, 'In Development');
    assert.ok(screener?.integrationEntryPath?.startsWith('/screeners/'));
  }
  assert.ok(summary.independentApps >= 3);

  const institutionalMatches = filterProducts(PRODUCTS, { query: 'Institutional' });
  assert.ok(institutionalMatches.some((p) => p.canonicalPath === '/products/trade-copier/institutional'));
});

test('Source navigation & routing audit: no homepage anchor links or /products/strategy-lab app misroutes', () => {
  const readSrc = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const appSource = readSrc('src/App.tsx');
  assert.ok(appSource.includes('path="/products/*"'));
  assert.equal(appSource.includes('<Route path="/products/strategy-lab" element={<Navigate'), false);

  const homeSource = readSrc('src/pages/HomePage.tsx');
  assert.equal(homeSource.includes('to="/#'), false);
  assert.equal(homeSource.includes('to="#'), false);
  assert.ok(homeSource.includes('to="/products/quant-lab"'));
  assert.ok(homeSource.includes('to="/products/strategy-lab"'));
  assert.ok(homeSource.includes('to="/products/charting"'));
  assert.equal(homeSource.includes('systemRequirements'), false);

  const navbarSource = readSrc('src/components/layout/Navbar.tsx');
  assert.ok(navbarSource.includes('to={product.canonicalPath}'));
  for (const product of PRODUCTS) {
    assert.ok(
      navbarSource.includes(`'${product.slug}'`),
      `Navbar NAV_PRODUCT_GROUPS must include slug ${product.slug}`
    );
  }

  const resourcesSource = readSrc('src/pages/ResourcesPage.tsx');
  assert.equal(resourcesSource.includes("relatedProductSlug === 'strategy-lab'"), false);
});

test('filterResources and validateContactInquiry behave accurately', () => {
  const docs = filterResources(RESOURCES, 'Documentation', '');
  assert.ok(docs.length > 0);
  assert.ok(docs.every((r) => r.kind === 'Documentation'));

  const errors = validateContactInquiry({
    fullName: 'A',
    email: 'invalid-email',
    organization: '',
    topic: '',
    message: 'Hi',
  });
  assert.ok(errors.fullName && errors.email && errors.topic && errors.message);

  const valid = validateContactInquiry({
    fullName: 'Elena Vance',
    email: 'elena@mevoquant.io',
    organization: 'Vance Capital',
    topic: 'Quant Lab Early Access',
    message: 'Interested in integration details for our quantitative research desk.',
  });
  assert.deepEqual(valid, {});
});
