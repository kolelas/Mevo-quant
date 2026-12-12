import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CentralAuthStore, hasModuleEntitlement } from './centralAuthStore';

function withTempAuthStore(fn: (store: CentralAuthStore) => void) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mevo-central-auth-'));
  try {
    const store = new CentralAuthStore(dir);
    fn(store);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('Newly registered central accounts have zero paid terminals/modules unlocked by default', () => {
  withTempAuthStore((store) => {
    const { user, token } = store.register({
      email: 'Trader@Firm.com',
      fullName: 'Alex Mercer',
      password: 'StrongPassword123!',
    });

    assert.equal(user.email, 'trader@firm.com');
    assert.equal(user.role, 'user');
    assert.deepEqual(user.entitledModules, []);
    assert.equal(hasModuleEntitlement(user, 'quant-lab'), false);
    assert.equal(hasModuleEntitlement(user, 'strategy-lab'), false);

    const verified = store.verifyToken(token);
    assert.equal(verified.id, user.id);
    assert.deepEqual(verified.entitledModules, []);
  });
});

test('Central login validates hashed passwords and rejects wrong credentials', () => {
  withTempAuthStore((store) => {
    store.register({
      email: 'alice@mevo.io',
      fullName: 'Alice Quant',
      password: 'CorrectHorseBattery9!',
    });

    const ok = store.login({
      email: 'ALICE@mevo.io',
      password: 'CorrectHorseBattery9!',
    });
    assert.equal(ok.user.email, 'alice@mevo.io');

    assert.throws(
      () =>
        store.login({
          email: 'alice@mevo.io',
          password: 'WrongPassword!',
        }),
      /Invalid email address or password/
    );
  });
});

test('Paid module entitlements grant access only to explicitly entitled modules', () => {
  withTempAuthStore((store) => {
    const { user, token } = store.register({
      email: 'bob@desk.io',
      fullName: 'Bob Desk',
      password: 'SecurePassword99!',
    });

    const updated = store.updateUserEntitlements(user.id, [
      'quant-lab',
      'unknown-bogus-module',
      'quant-lab',
    ]);
    assert.deepEqual(updated.entitledModules, ['quant-lab']);
    assert.equal(hasModuleEntitlement(updated, 'quant-lab'), true);
    assert.equal(hasModuleEntitlement(updated, 'strategy-lab'), false);
    assert.equal(hasModuleEntitlement(updated, 'trade-copiers'), false);

    // Re-verifying the existing token reflects live server entitlements immediately
    const verified = store.verifyToken(token);
    assert.equal(hasModuleEntitlement(verified, 'quant-lab'), true);
    assert.equal(hasModuleEntitlement(verified, 'strategy-lab'), false);

    // Revoking removes access immediately
    store.updateUserEntitlements(user.id, []);
    const revoked = store.verifyToken(token);
    assert.equal(hasModuleEntitlement(revoked, 'quant-lab'), false);
  });
});

test('First-run admin claim locks permanently once an administrator exists (without env passcode)', () => {
  const prevPasscode = process.env.ADMIN_PASSCODE;
  delete process.env.ADMIN_PASSCODE;
  try {
    withTempAuthStore((store) => {
      // By default in temp store, syncDesignatedAdmin establishes the designated admin
      assert.equal(store.hasAdmin(), true);
      const admin = store.getAdminUser();
      assert.ok(admin);
      assert.equal(admin.role, 'admin');

      assert.throws(
        () =>
          store.claimInitialAdmin({
            email: 'attacker@evil.io',
            fullName: 'Attacker',
            password: 'AttackerPassword!',
          }),
        /already been established/
      );
    });
  } finally {
    if (prevPasscode !== undefined) process.env.ADMIN_PASSCODE = prevPasscode;
  }
});

test('Server-authorized administrator role has full access across all 13 modules and terminals', () => {
  withTempAuthStore((store) => {
    const admin = store.ensureAdminUser();
    assert.equal(admin.role, 'admin');

    // Admin has access to all terminals and modules without paywalls or manual grants
    assert.equal(hasModuleEntitlement(admin, 'quant-lab'), true);
    assert.equal(hasModuleEntitlement(admin, 'strategy-lab'), true);
    assert.equal(hasModuleEntitlement(admin, 'trade-copiers'), true);
    assert.equal(hasModuleEntitlement(admin, 'market-screeners'), true);
    assert.equal(hasModuleEntitlement(admin, 'expert-advisors'), true);
    assert.equal(hasModuleEntitlement(admin, 'indicators'), true);
    assert.equal(hasModuleEntitlement(admin, 'trading-signals'), true);
    assert.equal(hasModuleEntitlement(admin, 'charting'), true);

    // Even if an admin account has empty entitledModules, server-side RBAC still grants access
    const strippedAdmin = { ...admin, entitledModules: [] };
    assert.equal(hasModuleEntitlement(strippedAdmin, 'quant-lab'), true);
    assert.equal(hasModuleEntitlement(strippedAdmin, 'strategy-lab'), true);

    // Regular users without entitlements are still strictly blocked
    const regularUser = { id: 'usr_reg', email: 'user@test.com', fullName: 'User', role: 'user' as const, entitledModules: [], createdAt: '' };
    assert.equal(hasModuleEntitlement(regularUser, 'quant-lab'), false);
    assert.equal(hasModuleEntitlement(regularUser, 'strategy-lab'), false);
  });
});
