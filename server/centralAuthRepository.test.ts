import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentDatabase, DocumentTransaction, StoredDocument } from './storage/documentDatabase';
import { CentralIdentityRepository, CentralIdentityRepositoryError, type CentralIdentityRecord } from './centralIdentityRepository';

class MemoryDatabase implements DocumentDatabase {
  private collections = new Map<string, Map<string, StoredDocument>>();
  private tail: Promise<void> = Promise.resolve();

  async get(collection: string, id: string): Promise<StoredDocument | null> {
    const value = this.collections.get(collection)?.get(id);
    return value ? structuredClone(value) : null;
  }

  async queryByField(collection: string, field: string, value: unknown, limit = 500): Promise<StoredDocument[]> {
    return structuredClone([...(this.collections.get(collection)?.values() || [])]
      .filter((item) => item[field] === value).slice(0, limit));
  }

  async runTransaction<T>(operation: (tx: DocumentTransaction) => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release = () => {};
    this.tail = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    const draft = new Map<string, Map<string, StoredDocument>>();
    for (const [name, docs] of this.collections) {
      draft.set(name, new Map([...docs].map(([id, value]) => [id, structuredClone(value)])));
    }
    const tx: DocumentTransaction = {
      get: async (collection, id) => {
        const value = draft.get(collection)?.get(id);
        return value ? structuredClone(value) : null;
      },
      create: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        if (docs.has(id)) throw new Error('Document already exists');
        docs.set(id, structuredClone(value));
        draft.set(collection, docs);
      },
      set: (collection, id, value) => {
        const docs = draft.get(collection) || new Map<string, StoredDocument>();
        docs.set(id, structuredClone(value));
        draft.set(collection, docs);
      },
    };
    try {
      const result = await operation(tx);
      this.collections = draft;
      return result;
    } finally {
      release();
    }
  }
}

function user(id: string, email: string, role: 'user' | 'admin' = 'user'): CentralIdentityRecord {
  return {
    id, email, fullName: 'Test User', role, entitledModules: [], createdAt: '2026-12-13T00:00:00.000Z',
    passwordSalt: 'salt', passwordHash: 'hash', recordType: 'central-user',
  };
}

test('central identity repository creates users and resolves normalized email through a private index', async () => {
  const repo = new CentralIdentityRepository(new MemoryDatabase());
  const created = await repo.create(user('u1', 'Trader@Example.com'));
  assert.equal(created.email, 'trader@example.com');
  assert.equal((await repo.getByEmail('TRADER@example.com'))?.id, 'u1');
  assert.equal((await repo.getById('u1'))?.email, 'trader@example.com');
});

test('central identity repository prevents duplicate email registration atomically', async () => {
  const repo = new CentralIdentityRepository(new MemoryDatabase());
  await repo.create(user('u1', 'same@example.com'));
  await assert.rejects(() => repo.create(user('u2', 'SAME@example.com')), CentralIdentityRepositoryError);
});

test('central identity repository updates entitlements and lists only valid central users', async () => {
  const repo = new CentralIdentityRepository(new MemoryDatabase());
  await repo.create(user('u1', 'one@example.com'));
  await repo.update('u1', { entitledModules: ['quant-lab'] });
  const listed = await repo.list();
  assert.equal(listed.length, 1);
  assert.deepEqual(listed[0].entitledModules, ['quant-lab']);
  await assert.rejects(() => repo.update('missing', { role: 'admin' }), /Customer account not found/);
});

test('administrator bootstrap is idempotent and promotes an existing account without changing credentials', async () => {
  const repo = new CentralIdentityRepository(new MemoryDatabase());
  await repo.create(user('u1', 'admin@example.com'));
  const promoted = await repo.ensureAdministrator('ADMIN@example.com', () => user('unused', 'admin@example.com', 'admin'));
  assert.equal(promoted.id, 'u1');
  assert.equal(promoted.role, 'admin');
  assert.equal(promoted.passwordHash, 'hash');
  const second = await repo.ensureAdministrator('admin@example.com', () => user('unused2', 'admin@example.com', 'admin'));
  assert.equal(second.id, 'u1');
  assert.equal(second.role, 'admin');
});

test('administrator bootstrap creates the configured identity once', async () => {
  const repo = new CentralIdentityRepository(new MemoryDatabase());
  const admin = await repo.ensureAdministrator('admin@example.com', () => user('admin-1', 'admin@example.com', 'admin'));
  assert.equal(admin.id, 'admin-1');
  assert.equal((await repo.getByEmail('admin@example.com'))?.role, 'admin');
});
