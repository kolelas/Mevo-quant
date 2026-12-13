import test from 'node:test';
import assert from 'node:assert/strict';
import { CentralIdentityRepository } from './centralIdentityRepository';
import { CentralAuthService, CentralAuthServiceError } from './centralAuthService';
import type { DocumentDatabase, DocumentTransaction, StoredDocument } from './storage/documentDatabase';

class MemoryDatabase implements DocumentDatabase {
  private collections = new Map<string, Map<string, StoredDocument>>();
  private tail: Promise<void> = Promise.resolve();
  async get(collection: string, id: string): Promise<StoredDocument | null> {
    const value = this.collections.get(collection)?.get(id);
    return value ? structuredClone(value) : null;
  }
  async queryByField(collection: string, field: string, value: unknown, limit = 500): Promise<StoredDocument[]> {
    return structuredClone([...(this.collections.get(collection)?.values() || [])].filter((x) => x[field] === value).slice(0, limit));
  }
  async runTransaction<T>(operation: (tx: DocumentTransaction) => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release = () => {};
    this.tail = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    const draft = new Map<string, Map<string, StoredDocument>>();
    for (const [name, docs] of this.collections) draft.set(name, new Map([...docs].map(([id, value]) => [id, structuredClone(value)])));
    const tx: DocumentTransaction = {
      get: async (collection, id) => {
        const value = draft.get(collection)?.get(id);
        return value ? structuredClone(value) : null;
      },
      create: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        if (docs.has(id)) throw new Error('Document already exists');
        docs.set(id, structuredClone(value)); draft.set(collection, docs);
      },
      set: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        docs.set(id, structuredClone(value)); draft.set(collection, docs);
      },
    };
    try { const result = await operation(tx); this.collections = draft; return result; }
    finally { release(); }
  }
}

test('central auth service registers, logs in and verifies a persistent repository-backed session', async () => {
  const service = new CentralAuthService(new CentralIdentityRepository(new MemoryDatabase()), 'test-session-secret');
  const created = await service.register({ email: 'User@Example.com', fullName: 'Example User', password: 'StrongPassword123!' });
  assert.equal(created.user.email, 'user@example.com');
  assert.deepEqual(created.user.entitledModules, []);
  assert.equal((await service.verifyToken(created.token)).id, created.user.id);
  const login = await service.login({ email: 'USER@example.com', password: 'StrongPassword123!' });
  assert.equal(login.user.id, created.user.id);
  assert.equal((await service.verifyToken(login.token)).email, 'user@example.com');
});

test('central auth service rejects duplicate accounts and invalid credentials', async () => {
  const service = new CentralAuthService(new CentralIdentityRepository(new MemoryDatabase()), 'test-session-secret');
  await service.register({ email: 'same@example.com', fullName: 'Same User', password: 'StrongPassword123!' });
  await assert.rejects(() => service.register({ email: 'SAME@example.com', fullName: 'Other User', password: 'StrongPassword123!' }), (error: unknown) => error instanceof CentralAuthServiceError && error.code === 'EMAIL_IN_USE');
  await assert.rejects(() => service.login({ email: 'same@example.com', password: 'wrong-password' }), (error: unknown) => error instanceof CentralAuthServiceError && error.status === 401);
});

test('central auth service reflects entitlement changes on already-issued tokens', async () => {
  const service = new CentralAuthService(new CentralIdentityRepository(new MemoryDatabase()), 'test-session-secret');
  const created = await service.register({ email: 'user2@example.com', fullName: 'Example User', password: 'StrongPassword123!' });
  await service.updateUserEntitlements(created.user.id, ['strategy-lab', 'invalid-module']);
  assert.deepEqual((await service.verifyToken(created.token)).entitledModules, ['strategy-lab']);
  await service.updateUserEntitlements(created.user.id, []);
  assert.deepEqual((await service.verifyToken(created.token)).entitledModules, []);
});
