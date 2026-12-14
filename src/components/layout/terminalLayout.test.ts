import assert from 'node:assert/strict';
import test from 'node:test';
import { isChartingTerminalPath, isScreeningTerminalPath, isStandaloneTerminalPath, isTradeCopierTerminalPath } from './terminalLayout';

test('standalone terminal routes bypass the marketing-site shell', () => {
  for (const pathname of [
    '/strategy-lab',
    '/strategy-lab/project-123',
    '/integration/strategy-lab',
    '/quant-lab',
    '/integration/quant-lab',
    '/charting',
    '/charting/news',
    '/screeners',
    '/screeners/stocks',
    '/screeners/crypto',
    '/screeners/forex',\n    '/trade-copier',
  ]) {
    assert.equal(isStandaloneTerminalPath(pathname), true, pathname);
  }
});

test('charting routes retain the charting terminal background classification', () => {
  assert.equal(isChartingTerminalPath('/charting'), true);
  assert.equal(isChartingTerminalPath('/charting/news'), true);
  assert.equal(isChartingTerminalPath('/quant-lab'), false);
  assert.equal(isChartingTerminalPath('/'), false);
});

test('marketing and product routes retain the main website shell', () => {
  for (const pathname of ['/', '/products', '/products/charting', '/company', '/admin']) {
    assert.equal(isStandaloneTerminalPath(pathname), false, pathname);
  }
});


test('trade copier route is standalone', () => {\n  assert.equal(isTradeCopierTerminalPath('/trade-copier'), true);\n  assert.equal(isTradeCopierTerminalPath('/trade-copier/'), true);\n  assert.equal(isTradeCopierTerminalPath('/products/trade-copier'), false);\n});\n\ntest('screening routes are standalone and distinct from charting routes', () => {
  assert.equal(isScreeningTerminalPath('/screeners'), true);
  assert.equal(isScreeningTerminalPath('/screeners/stocks'), true);
  assert.equal(isScreeningTerminalPath('/screeners/forex'), true);
  assert.equal(isScreeningTerminalPath('/products/screeners/stocks'), false);
  assert.equal(isChartingTerminalPath('/screeners/stocks'), false);
});
