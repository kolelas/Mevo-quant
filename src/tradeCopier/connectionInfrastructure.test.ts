import assert from 'node:assert/strict';
import test from 'node:test';
import { assertOfflineConnectionPolicy, OFFLINE_CONNECTION_ADAPTERS, OFFLINE_CONNECTION_POLICY, runOfflineConnectionCheck } from './connectionInfrastructure';

test('offline policy denies network, credentials, account data and transmission', () => {
  assert.deepEqual(assertOfflineConnectionPolicy(), OFFLINE_CONNECTION_POLICY);
  assert.equal(OFFLINE_CONNECTION_POLICY.networkAllowed, false);
  assert.equal(OFFLINE_CONNECTION_POLICY.credentialsAllowed, false);
  assert.equal(OFFLINE_CONNECTION_POLICY.accountDataAllowed, false);
  assert.equal(OFFLINE_CONNECTION_POLICY.orderTransmissionAllowed, false);
});
test('each provider adapter only performs a local contract check', () => {
  for (const adapter of OFFLINE_CONNECTION_ADAPTERS) {
    const result = runOfflineConnectionCheck(adapter.id, new Date('2026-12-14T10:00:00.000Z'));
    assert.equal(result.providerId, adapter.id);
    assert.equal(result.status, 'SIMULATED_ONLY');
    assert.equal(result.transport, 'LOCAL_ADAPTER');
    assert.equal(result.networkRequests, 0);
    assert.equal(result.accountDataRead, false);
    assert.equal(result.orderChannelAvailable, false);
  }
});
test('unknown providers are rejected', () => {
  assert.throws(() => runOfflineConnectionCheck('unknown'), /Unknown offline adapter/);
});
