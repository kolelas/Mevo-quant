import type { Firestore } from 'firebase-admin/firestore';
import { FirestoreDocumentDatabase } from '../storage/documentDatabase';
import { OrchestratorStore, type OrchestratorDatabase } from './orchestratorStore';
import { getOrchestratorFirestore } from './firestoreAdmin';

export class FirestoreOrchestratorDatabase extends FirestoreDocumentDatabase implements OrchestratorDatabase {
  constructor(firestore: Firestore) {
    super(firestore);
  }
}

export function createFirestoreOrchestratorStore(firestore: Firestore = getOrchestratorFirestore()): OrchestratorStore {
  return new OrchestratorStore(new FirestoreOrchestratorDatabase(firestore));
}
