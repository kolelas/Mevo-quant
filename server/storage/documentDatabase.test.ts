import test from 'node:test';
import assert from 'node:assert/strict';
import type { Firestore } from 'firebase-admin/firestore';
import { FirestoreDocumentDatabase, type StoredDocument } from './documentDatabase';

function createFakeFirestore() {
  const records = new Map<string, Map<string, StoredDocument>>();
  const collection = (name: string) => ({
    doc: (id: string) => ({
      get: async () => {
        const value = records.get(name)?.get(id);
        return { exists: Boolean(value), data: () => value };
      },
    }),
    where: (field: string, operator: string, expected: unknown) => {
      assert.equal(operator, '==');
      return {
        limit: (max: number) => ({
          get: async () => ({
            docs: [...(records.get(name)?.entries() || [])]
              .filter(([, value]) => value[field] === expected)
              .slice(0, max)
              .map(([id, value]) => ({ id, data: () => value })),
          }),
        }),
      };
    },
  });
  const wrappedCollection = (name: string) => {
    const base = collection(name);
    return {
      ...base,
      doc: (id: string) => ({ collectionName: name, id, get: base.doc(id).get }),
    };
  };
  const runTransaction = async <T>(operation: (native: {
    get: (reference: { get: () => Promise<{ exists: boolean; data: () => StoredDocument | undefined }> }) => Promise<{ exists: boolean; data: () => StoredDocument | undefined }>;
    create: (reference: { collectionName: string; id: string }, value: StoredDocument) => void;
    set: (reference: { collectionName: string; id: string }, value: StoredDocument) => void;
  }) => Promise<T>) => operation({
    get: async (reference) => reference.get(),
    create: (reference, value) => {
      const docs = records.get(reference.collectionName) || new Map<string, StoredDocument>();
      if (docs.has(reference.id)) throw new Error('Document already exists');
      docs.set(reference.id, structuredClone(value));
      records.set(reference.collectionName, docs);
    },
    set: (reference, value) => {
      const docs = records.get(reference.collectionName) || new Map<string, StoredDocument>();
      docs.set(reference.id, structuredClone(value));
      records.set(reference.collectionName, docs);
    },
  });
  return { firestore: { collection: wrappedCollection, runTransaction } as unknown as Firestore };
}

test('shared Firestore adapter reads documents and returns null for missing IDs', async () => {
  const { firestore } = createFakeFirestore();
  const db = new FirestoreDocumentDatabase(firestore);
  assert.equal(await db.get('users', 'missing'), null);
  await db.runTransaction(async (tx) => tx.create('users', 'user-1', { email: 'one@example.com', role: 'admin' }));
  assert.deepEqual(await db.get('users', 'user-1'), { email: 'one@example.com', role: 'admin' });
});

test('shared Firestore adapter filters queries and respects the requested limit', async () => {
  const { firestore } = createFakeFirestore();
  const db = new FirestoreDocumentDatabase(firestore);
  await db.runTransaction(async (tx) => {
    tx.create('projects', 'p1', { ownerId: 'a', name: 'One' });
    tx.create('projects', 'p2', { ownerId: 'a', name: 'Two' });
    tx.create('projects', 'p3', { ownerId: 'b', name: 'Three' });
  });
  assert.deepEqual(await db.queryByField('projects', 'ownerId', 'a', 1), [{ ownerId: 'a', name: 'One' }]);
});

test('shared Firestore adapter transaction supports reads and updates', async () => {
  const { firestore } = createFakeFirestore();
  const db = new FirestoreDocumentDatabase(firestore);
  await db.runTransaction(async (tx) => tx.create('projects', 'p1', { revision: 1 }));
  await db.runTransaction(async (tx) => {
    assert.deepEqual(await tx.get('projects', 'p1'), { revision: 1 });
    tx.set('projects', 'p1', { revision: 2 });
  });
  assert.deepEqual(await db.get('projects', 'p1'), { revision: 2 });
});
