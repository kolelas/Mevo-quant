import assert from 'node:assert/strict';
import test from 'node:test';
import { formatConnectionProfileMappings, sanitizeConnectionProfiles, validateConnectionProfileDraft, type ConnectionProfile } from './connectionProfiles';

const now = '2026-12-14T10:00:00.000Z';
const baseProfile: ConnectionProfile = { id: 'profile-1', name: 'MT5 demo', adapterId: 'mt5-demo', environment: 'DEMO', symbolLabels: { EURUSD: 'EURUSD.DEMO' }, createdAt: now, updatedAt: now };

test('validates local profile metadata and parses symbol labels', () => {
  const result = validateConnectionProfileDraft({ name: 'cTrader Lab', adapterId: 'ctrader-demo', environment: 'SANDBOX', mappingsText: 'EURUSD=EURUSD.DEMO\nXAUUSD=GOLD' }, []);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.symbolLabels, { EURUSD: 'EURUSD.DEMO', XAUUSD: 'GOLD' });
});

test('rejects duplicate names, unsupported adapters and malformed or colliding labels', () => {
  const result = validateConnectionProfileDraft({ name: 'mt5 DEMO', adapterId: 'unknown', environment: 'LIVE', mappingsText: 'EURUSD=EURUSD.DEMO;GBPUSD=EURUSD.DEMO;bad symbol=GBPUSD' }, [baseProfile]);
  assert.ok(result.errors.some(error => error.includes('already exists')));
  assert.ok(result.errors.some(error => error.includes('adapter')));
  assert.ok(result.errors.some(error => error.includes('environment')));
  assert.ok(result.errors.some(error => error.includes('Duplicate demo alias')));
  assert.ok(result.errors.some(error => error.includes('SOURCE=DEMO_ALIAS')));
});

test('sanitizer rejects corrupted records and keeps unique bounded profiles', () => {
  const valid = { ...baseProfile };
  const result = sanitizeConnectionProfiles([valid, valid, { ...valid, id: 'bad', adapterId: 'unknown' }, { ...valid, id: 'bad-date', createdAt: 'yesterday' }, null]);
  assert.deepEqual(result, [valid]);
  assert.equal(sanitizeConnectionProfiles(Array.from({ length: 35 }, (_, index) => ({ ...valid, id: 'p-' + index, name: 'Profile ' + index }))).length, 30);
});

test('sanitizer rejects duplicate aliases and mapping formatter is stable', () => {
  assert.deepEqual(sanitizeConnectionProfiles([{ ...baseProfile, symbolLabels: { EURUSD: 'DUP', GBPUSD: 'DUP' } }]), []);
  assert.equal(formatConnectionProfileMappings(baseProfile), 'EURUSD=EURUSD.DEMO');
});
