import type { Firestore } from 'firebase-admin/firestore';
import { OrchestratorStore, type OrchestratorDatabase, type OrchestratorTransaction, type StoredDocument } from './orchestratorStore';
import { getOrchestratorFirestore } from './firestoreAdmin';

export class FirestoreOrchestratorDatabase implements OrchestratorDatabase {
  constructor(private readonly firestore: Firestore) {}
  async get(collection: string, id: string): Promise<StoredDocument | null> {
    const snapshot = await this.firestore.collection(collection).doc(id).get();
    return snapshot.exists ? snapshot.data() as StoredDocument : null;
  }
  async queryByField(collection: string, field: string, value: unknown, limit = 500): Promise<StoredDocument[]> {
    const snapshot = await this.firestore.collection(collection).where(field, '==', value).limit(limit).get();
    return snapshot.docs.map((doc) => doc.data() as StoredDocument);
  }
  async runTransaction<T>(operation: (tx: OrchestratorTransaction) => Promise<T>): Promise<T> {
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
export function createFirestoreOrchestratorStore(firestore: Firestore = getOrchestratorFirestore()): OrchestratorStore {
  return new OrchestratorStore(new FirestoreOrchestratorDatabase(firestore));
}
