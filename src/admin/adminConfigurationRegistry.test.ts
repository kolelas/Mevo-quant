import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_CONFIGURATION_REGISTER,
  getAdminConfiguration,
  listAdminConfigurations,
  validateAdminConfigurationRegister,
} from './adminConfigurationRegistry';

test('admin configuration register has unique, valid, audited definitions', () => {
  assert.deepEqual(validateAdminConfigurationRegister(), []);
  assert.equal(new Set(ADMIN_CONFIGURATION_REGISTER.map((item) => item.id)).size, ADMIN_CONFIGURATION_REGISTER.length);
});

test('configuration lookup and filters return only matching definitions', () => {
  assert.equal(getAdminConfiguration('global.platform.maintenance-mode')?.defaultValue, false);
  assert.equal(getAdminConfiguration('missing'), undefined);
  assert.ok(listAdminConfigurations({ scope: 'terminal' }).length >= 3);
  assert.ok(listAdminConfigurations({ product: 'strategy-lab' }).every((item) => item.product === 'strategy-lab'));
  assert.ok(listAdminConfigurations({ area: 'accounts' }).every((item) => item.area === 'accounts'));
});

test('development access and purchase gates are recorded as disabled and non-editable', () => {
  const registration = getAdminConfiguration('accounts.registration.enabled');
  const entitlements = getAdminConfiguration('accounts.entitlements.enforcement');
  const payments = getAdminConfiguration('finance.billing.provider');
  assert.equal(registration?.defaultValue, false);
  assert.equal(registration?.editable, false);
  assert.equal(entitlements?.defaultValue, false);
  assert.equal(entitlements?.editable, false);
  assert.equal(payments?.defaultValue, 'disabled');
  assert.equal(payments?.editable, false);
  assert.equal(payments?.activationRequiresSystemAdmin, true);
});

test('sensitive integration configuration cannot expose editable secret values', () => {
  const credentials = getAdminConfiguration('global.integrations.credentials');
  assert.equal(credentials?.sensitive, true);
  assert.equal(credentials?.editable, false);
});
