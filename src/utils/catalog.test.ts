import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterProducts,
  filterResources,
  getProductBySlug,
  summarizeCatalogueCounts,
  validateContactInquiry,
} from './catalog';
import { PRODUCTS } from '../data/products';
import { RESOURCES } from '../data/resources';

test('PRODUCTS includes all 8 required MEVO QUANT ecosystem categories', () => {
  const slugs = PRODUCTS.map((p) => p.slug);
  assert.ok(slugs.includes('quant-lab'));
  assert.ok(slugs.includes('strategy-lab'));
  assert.ok(slugs.includes('trade-copiers'));
  assert.ok(slugs.includes('market-screeners'));
  assert.ok(slugs.includes('expert-advisors'));
  assert.ok(slugs.includes('indicators'));
  assert.ok(slugs.includes('trading-signals'));
  assert.ok(slugs.includes('charting'));
});

test('filterProducts filters accurately by status and edition search query', () => {
  const inDev = filterProducts(PRODUCTS, { status: 'In Development' });
  assert.equal(inDev.length, 2);
  assert.deepEqual(
    inDev.map((p) => p.slug).sort(),
    ['quant-lab', 'strategy-lab']
  );

  const institutionalMatches = filterProducts(PRODUCTS, { query: 'Institutional' });
  assert.ok(institutionalMatches.some((p) => p.slug === 'trade-copiers'));
});

test('getProductBySlug locates Trade Copiers with Starter, Pro, Institutional editions', () => {
  const copier = getProductBySlug(PRODUCTS, 'trade-copiers');
  assert.ok(copier);
  assert.deepEqual(
    copier.editions?.map((e) => e.name),
    ['Starter', 'Pro', 'Institutional']
  );
});

test('summarizeCatalogueCounts reflects honest development statuses', () => {
  const summary = summarizeCatalogueCounts(PRODUCTS);
  assert.equal(summary.total, 8);
  assert.equal(summary.available, 0);
  assert.equal(summary.inDevelopment, 2);
  assert.equal(summary.comingSoon, 6);
  assert.ok(summary.independentApps >= 3);
});

test('filterResources filters by kind and text query', () => {
  const docs = filterResources(RESOURCES, 'Documentation', '');
  assert.ok(docs.length > 0);
  assert.ok(docs.every((r) => r.kind === 'Documentation'));
});

test('validateContactInquiry rejects invalid emails and short messages', () => {
  const errors = validateContactInquiry({
    fullName: 'A',
    email: 'invalid-email',
    organization: '',
    topic: '',
    message: 'Hi',
  });
  assert.ok(errors.fullName);
  assert.ok(errors.email);
  assert.ok(errors.topic);
  assert.ok(errors.message);

  const valid = validateContactInquiry({
    fullName: 'Elena Vance',
    email: 'elena@mevoquant.io',
    organization: 'Vance Capital',
    topic: 'Quant Lab Early Access',
    message: 'Interested in integration details for our quantitative research desk.',
  });
  assert.deepEqual(valid, {});
});
