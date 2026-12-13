import type { Firestore } from 'firebase-admin/firestore';

export type StoredDocument = Record<string, unknown>;

export interface DocumentTransaction {
  get(collection: string, id: string): Promise<StoredDocument | null>;
  create(collection: string, id: string, value: StoredDocument): void;
  set(collection: string, id: string, value: StoredDocument): void;
}

export interface DocumentDatabase {
  get(collection: string, id: string): Promise<StoredDocument | null>;
  queryByField(collection: string, field: string, value: unknown, limit?: number): Promise<StoredDocument[]>;
  runTransaction<T>(operation: (transaction: DocumentTransaction) => Promise<T>): Promise<T>;
}

/** Shared server-side Firestore adapter for domain stores. */
export class FirestoreDocumentDatabase implements DocumentDatabase {
  constructor(protected readonly firestore: Firestore) {}

  async get(collection: string, id: string): Promise<StoredDocument | null> {
    const snapshot = await this.firestore.collection(collection).doc(id).get();
    return snapshot.exists ? snapshot.data() as StoredDocument : null;
  }

  async queryByField(collection: string, field: string, value: unknown, limit = 500): Promise<StoredDocument[]> {
    const snapshot = await this.firestore.collection(collection).where(field, '==', value).limit(limit).get();
    return snapshot.docs.map((doc) => doc.data() as StoredDocument);
  }

  async runTransaction<T>(operation: (transaction: DocumentTransaction) => Promise<T>): Promise<T> {
    return this.firestore.runTransaction(async (native) => operation({
      get: async (collection, id) => {
        const snapshot = await native.get(this.firestore.collection(collection).doc(id));
        return snapshot.exists ? snapshot.data() as StoredDocument : null;
      },
      create: (collection, id, value) => native.create(this.firestore.collection(collection).doc(id), value),
      set: (collection, id, value) => native.set(this.firestore.collection(collection).doc(id), value),
    }));
  }
}
