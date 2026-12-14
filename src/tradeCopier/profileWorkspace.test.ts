import assert from 'node:assert/strict';
import test from 'node:test';
import { createConnectionWorkspaceBackup, createImportedDestinationMapping, evaluateProfileAssignment, sanitizeConnectionWorkspaceBackup } from './profileWorkspace';
import type { ConnectionProfile } from './connectionProfiles';

const profile: ConnectionProfile = { id:'p1', name:'MT5 Demo', adapterId:'mt5-demo', environment:'DEMO', symbolLabels:{EURUSD:'EURUSD.DEMO'}, createdAt:'2026-12-14T10:00:00.000Z', updatedAt:'2026-12-14T10:00:00.000Z' };
const account = { id:'a1', name:'Account', role:'Destination' as const, status:'Ready' as const, venue:'Demo MT5 · London', balance:10000, connectionProfileId:'p1' };

test('classifies local profile assignments and compatibility', () => {
  assert.equal(evaluateProfileAssignment({ venue:account.venue, connectionProfileId:undefined }, [profile]).status, 'UNASSIGNED');
  assert.equal(evaluateProfileAssignment({ venue:account.venue, connectionProfileId:'gone' }, [profile]).status, 'MISSING');
  assert.equal(evaluateProfileAssignment(account, [profile]).status, 'COMPATIBLE');
  assert.equal(evaluateProfileAssignment({ ...account, venue:'Demo cTrader' }, [profile]).status, 'REVIEW');
});

test('imports only bounded, valid local profiles and clears dangling assignments', () => {
  const result = sanitizeConnectionWorkspaceBackup({ version:1, accounts:[account, { ...account, id:'a2', connectionProfileId:'missing' }], connectionProfiles:[profile] });
  assert.ok(result);
  assert.equal(result.accounts.length, 2);
  assert.equal(result.accounts[0].connectionProfileId, 'p1');
  assert.equal(result.accounts[1].connectionProfileId, null);
  assert.equal(sanitizeConnectionWorkspaceBackup({ version:2, accounts:[], connectionProfiles:[] }), null);
});


test('rejects malformed account rows and refuses an empty replacement workspace', () => {
  const result = sanitizeConnectionWorkspaceBackup({
    version: 1,
    accounts: [
      { ...account, id: '   ' },
      { ...account, id: 'x'.repeat(81) },
      { ...account, name: '   ' },
      { ...account, venue: '' },
      { ...account, balance: Number.MAX_VALUE },
      { ...account, balance: -1 },
      { ...account, id: 'valid-2', connectionProfileId: '  ' },
    ],
    connectionProfiles: [profile],
  });
  assert.ok(result);
  assert.equal(result.accounts.length, 1);
  assert.equal(result.accounts[0].id, 'valid-2');
  assert.equal(result.accounts[0].connectionProfileId, null);
  assert.equal(sanitizeConnectionWorkspaceBackup({ version: 1, accounts: [{ ...account, id: '' }], connectionProfiles: [] }), null);
});

test('limits imported account profiles and strips unrecognized fields', () => {
  const imported = Array.from({ length: 55 }, (_, index) => ({ ...account, id: 'a-' + index, unexpected: 'discard me' }));
  const result = sanitizeConnectionWorkspaceBackup({ version: 1, accounts: imported, connectionProfiles: [] });
  assert.ok(result);
  assert.equal(result.accounts.length, 50);
  assert.equal('unexpected' in result.accounts[0], false);
});

test('normalizes account IDs before duplicate detection during import', () => {
  const result = sanitizeConnectionWorkspaceBackup({
    version: 1,
    accounts: [
      { ...account, id: 'account-1' },
      { ...account, id: ' account-1 ' },
    ],
    connectionProfiles: [profile],
  });
  assert.ok(result);
  assert.equal(result.accounts.length, 1);
  assert.equal(result.accounts[0].id, 'account-1');
});

test('imported destination mappings start disabled and exclude source profiles', () => {
  assert.deepEqual(createImportedDestinationMapping([
    { id: 'source-1', role: 'Source' },
    { id: 'dest-1', role: 'Destination' },
    { id: 'dest-2', role: 'Destination' },
  ]), { 'dest-1': false, 'dest-2': false });
});


test('builds a sanitized backup that survives a JSON export/import round-trip', () => {
  const accountWithUnexpectedFields = { ...account, secret: 'must-not-export', endpoint: 'https://private.invalid' };
  const backup = createConnectionWorkspaceBackup(
    [accountWithUnexpectedFields as typeof account],
    [profile],
    '2026-12-14T12:00:00.000Z',
  );
  assert.equal(backup.version, 1);
  assert.equal(backup.exportedAt, '2026-12-14T12:00:00.000Z');
  assert.equal('secret' in backup.accounts[0], false);
  assert.equal('endpoint' in backup.accounts[0], false);
  const serialized = JSON.stringify(backup);
  assert.equal(serialized.includes('must-not-export'), false);
  assert.equal(serialized.includes('private.invalid'), false);
  const restored = sanitizeConnectionWorkspaceBackup(JSON.parse(serialized));
  assert.ok(restored);
  assert.deepEqual(restored.accounts, [{
    id: account.id, name: account.name, role: account.role, status: account.status,
    venue: account.venue, balance: account.balance, connectionProfileId: account.connectionProfileId,
  }]);
  assert.deepEqual(restored.connectionProfiles, [profile]);
});
