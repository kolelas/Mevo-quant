import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateProfileAssignment, sanitizeConnectionWorkspaceBackup } from './profileWorkspace';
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
