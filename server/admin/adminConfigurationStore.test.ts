import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentDatabase, DocumentTransaction, StoredDocument } from '../storage/documentDatabase';
import { FirestoreAdminConfigurationStore, AdminConfigurationStoreError } from './adminConfigurationStore';

class MemoryDatabase implements DocumentDatabase {
  private records = new Map<string, Map<string, StoredDocument>>();
  async get(collection: string, id: string) { return structuredClone(this.records.get(collection)?.get(id) ?? null); }
  async queryByField(collection: string, field: string, value: unknown, limit = 500) {
    return [...(this.records.get(collection)?.values() ?? [])]
      .filter((item) => item[field] === value).slice(0, limit).map((item) => structuredClone(item));
  }
  async runTransaction<T>(operation: (tx: DocumentTransaction) => Promise<T>): Promise<T> {
    const staged: Array<{ kind: 'create' | 'set'; collection: string; id: string; value: StoredDocument }> = [];
    const tx: DocumentTransaction = {
      get: async (collection, id) => {
        const pending = [...staged].reverse().find((item) => item.collection === collection && item.id === id);
        return pending ? structuredClone(pending.value) : this.get(collection, id);
      },
      create: (collection, id, value) => staged.push({ kind: 'create', collection, id, value: structuredClone(value) }),
      set: (collection, id, value) => staged.push({ kind: 'set', collection, id, value: structuredClone(value) }),
    };
    const result = await operation(tx);
    for (const item of staged) {
      const docs = this.records.get(item.collection) ?? new Map<string, StoredDocument>();
      if (item.kind === 'create' && docs.has(item.id)) throw new Error('Document already exists');
      docs.set(item.id, structuredClone(item.value));
      this.records.set(item.collection, docs);
    }
    return result;
  }
}

test('configuration values default to registry values and can be persisted with an audit record', async () => {
  const store = new FirestoreAdminConfigurationStore(new MemoryDatabase());
  const initial = await store.get('website.branding.site-name');
  assert.equal(initial.effectiveValue, 'MEVO');
  const updated = await store.update({
    configurationId: 'website.branding.site-name', value: 'MEVO Quant',
    actorId: 'admin-1', actorRole: 'website-admin', expectedRevision: 0,
  });
  assert.equal(updated.revision, 1);
  assert.equal((await store.get('website.branding.site-name')).effectiveValue, 'MEVO Quant');
  const history = await store.history('website.branding.site-name');
  assert.equal(history.length, 1);
  assert.equal(history[0].actorId, 'admin-1');
});

test('configuration updates enforce role, immutable gates and value types', async () => {
  const store = new FirestoreAdminConfigurationStore(new MemoryDatabase());
  await assert.rejects(() => store.update({
    configurationId: 'website.branding.site-name', value: 'Nope',
    actorId: 'sales-1', actorRole: 'sales-admin', expectedRevision: 0,
  }), (error: unknown) => error instanceof AdminConfigurationStoreError && error.code === 'FORBIDDEN');
  await assert.rejects(() => store.update({
    configurationId: 'accounts.entitlements.enforcement', value: true,
    actorId: 'root', actorRole: 'system-admin', expectedRevision: 0,
  }), (error: unknown) => error instanceof AdminConfigurationStoreError && error.code === 'FORBIDDEN');
  await assert.rejects(() => store.update({
    configurationId: 'global.platform.maintenance-mode', value: 'yes',
    actorId: 'root', actorRole: 'system-admin', expectedRevision: 0,
  }), (error: unknown) => error instanceof AdminConfigurationStoreError && error.code === 'INVALID_VALUE');
});

test('optimistic revision prevents stale writes and history records successful changes only', async () => {
  const store = new FirestoreAdminConfigurationStore(new MemoryDatabase());
  await store.update({
    configurationId: 'global.platform.maintenance-mode', value: true,
    actorId: 'root', actorRole: 'system-admin', expectedRevision: 0,
  });
  await assert.rejects(() => store.update({
    configurationId: 'global.platform.maintenance-mode', value: false,
    actorId: 'root', actorRole: 'system-admin', expectedRevision: 0,
  }), (error: unknown) => error instanceof AdminConfigurationStoreError && error.code === 'REVISION_CONFLICT');
  assert.equal((await store.history('global.platform.maintenance-mode')).length, 1);
});

test('listing returns filtered configuration definitions with persisted effective values', async () => {
  const store = new FirestoreAdminConfigurationStore(new MemoryDatabase());
  const results = await store.list({ product: 'strategy-lab' });
  assert.equal(results.length, 1);
  assert.equal(results[0].definition.id, 'strategy-lab.resources.project-limits');
});
