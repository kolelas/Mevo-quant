import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeWorkspaceSnapshot, validateWorkspace, type WorkspaceSnapshot } from './workspace';

const profiles = [
  { id: 'SRC-1', name: 'Source', role: 'Source' as const, status: 'Ready' as const },
  { id: 'DST-1', name: 'Destination', role: 'Destination' as const, status: 'Ready' as const },
];
const valid = { profiles, mapping: { 'DST-1': true }, maxDestinations: 3, dailyLimit: 2 };
const defaults: WorkspaceSnapshot = {
  accounts: [
    { ...profiles[0], venue: 'Demo', balance: 25000 },
    { ...profiles[1], venue: 'Demo', balance: 10000 },
  ],
  events: [{ id: 'EVT-1', time: '09:00:00', type: 'Workspace', detail: 'Loaded', status: 'INFO' }],
  dailyLimit: 2, maxProfiles: 3, requireReview: true, paused: false, mapping: { 'DST-1': true },
};

test('accepts a ready source and an enabled ready destination', () => {
  assert.deepEqual(validateWorkspace(valid), []);
});
test('requires an active source profile', () => {
  assert.ok(validateWorkspace({ ...valid, profiles: profiles.map(p => ({ ...p, status: 'Paused' as const })) }).some(x => x.includes('source')));
});
test('requires an enabled ready destination', () => {
  assert.ok(validateWorkspace({ ...valid, mapping: {} }).some(x => x.includes('destination')));
});
test('rejects destination count above configured cap', () => {
  const many = [...profiles, { id: 'DST-2', name: 'Destination 2', role: 'Destination' as const, status: 'Ready' as const }];
  assert.ok(validateWorkspace({ ...valid, profiles: many, maxDestinations: 1 }).some(x => x.includes('profile cap')));
});
test('rejects invalid, infinite and out-of-range thresholds', () => {
  for (const dailyLimit of [Number.NaN, Number.POSITIVE_INFINITY, 0, 5.1]) {
    assert.ok(validateWorkspace({ ...valid, dailyLimit }).some(x => x.includes('Daily limit')));
  }
});
test('returns defaults for invalid persisted JSON shapes', () => {
  assert.deepEqual(sanitizeWorkspaceSnapshot(null, defaults), defaults);
  assert.deepEqual(sanitizeWorkspaceSnapshot(['not', 'an', 'object'], defaults), defaults);
});
test('filters malformed records and duplicate account identifiers from persisted data', () => {
  const restored = sanitizeWorkspaceSnapshot({
    accounts: [
      { ...defaults.accounts[0] },
      { ...defaults.accounts[0], name: 'Duplicate ID' },
      { id: 'bad', name: '', role: 'Source', venue: 'Demo', balance: 100, status: 'Ready' },
      { ...defaults.accounts[1], balance: Number.POSITIVE_INFINITY },
    ],
    events: [{ id: 'ok', time: '10:00', type: 'Test', detail: 'Valid event', status: 'INFO' }, { id: {}, time: '', type: 'x', detail: 'bad', status: 'INFO' }],
  }, defaults);
  assert.equal(restored.accounts.length, 1);
  assert.equal(restored.accounts[0].id, 'SRC-1');
  assert.equal(restored.events.length, 1);
});
test('keeps only boolean mappings for current destination IDs', () => {
  const restored = sanitizeWorkspaceSnapshot({ mapping: { 'DST-1': false, unknown: true, 'SRC-1': true, 'DST-2': 'yes' } }, defaults);
  assert.deepEqual(restored.mapping, { 'DST-1': false });
});
test('uses safe defaults for invalid settings and bounds stored collections', () => {
  const restored = sanitizeWorkspaceSnapshot({ dailyLimit: 999, maxProfiles: 2, requireReview: 'yes', paused: 0 }, defaults);
  assert.equal(restored.dailyLimit, 2);
  assert.equal(restored.maxProfiles, 3);
  assert.equal(restored.requireReview, true);
  assert.equal(restored.paused, false);
});


test('preserves valid local connection profile assignments and drops malformed values', () => {
  const restored = sanitizeWorkspaceSnapshot({ accounts: [
    { ...defaults.accounts[0], connectionProfileId: 'conn-1' },
    { ...defaults.accounts[1], connectionProfileId: { secret: true } },
  ] }, defaults);
  assert.equal(restored.accounts[0].connectionProfileId, 'conn-1');
  assert.equal(restored.accounts[1].connectionProfileId, undefined);
});

test('normalizes persisted account IDs before duplicate checks and trims profile metadata', () => {
  const restored = sanitizeWorkspaceSnapshot({ accounts: [
    { ...defaults.accounts[0], id: 'source-1', name: '  Source One  ', venue: '  Demo Venue  ', connectionProfileId: ' conn-1 ' },
    { ...defaults.accounts[1], id: ' source-1 ' },
  ] }, defaults);
  assert.equal(restored.accounts.length, 1);
  assert.equal(restored.accounts[0].id, 'source-1');
  assert.equal(restored.accounts[0].name, 'Source One');
  assert.equal(restored.accounts[0].venue, 'Demo Venue');
  assert.equal(restored.accounts[0].connectionProfileId, 'conn-1');
});

test('drops persisted account balances above the supported reference ceiling', () => {
  const restored = sanitizeWorkspaceSnapshot({ accounts: [
    { ...defaults.accounts[0], balance: 1_000_000_000_001 },
    { ...defaults.accounts[1], id: 'valid-destination' },
  ] }, defaults);
  assert.deepEqual(restored.accounts.map(account => account.id), ['valid-destination']);
});

test('caps persisted account collections and clears whitespace-only provider assignments', () => {
  const accounts = Array.from({ length: 55 }, (_, index) => ({
    ...defaults.accounts[0], id: 'source-' + index,
    connectionProfileId: index === 0 ? '   ' : undefined,
  }));
  const restored = sanitizeWorkspaceSnapshot({ accounts }, defaults);
  assert.equal(restored.accounts.length, 50);
  assert.equal(restored.accounts[0].connectionProfileId, undefined);
});
