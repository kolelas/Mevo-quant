import fs from 'node:fs';
import path from 'node:path';
import { cert, getApp, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

interface FirebaseProjectConfig { projectId?: string; firestoreDatabaseId?: string; }

export function getOrchestratorFirestore(): Firestore {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) throw new Error('Firebase project configuration is missing; durable MEVO project storage is unavailable.');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseProjectConfig;
  const projectId = (config.projectId || '').trim();
  const databaseId = (config.firestoreDatabaseId || '').trim();
  if (!projectId || projectId === 'remixed-project-id' || !databaseId) throw new Error('Firebase project ID or Firestore database ID is not configured.');
  let app;
  if (getApps().length) {
    app = getApp();
  } else {
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    if (serviceAccountJson) {
      let serviceAccount: ServiceAccount;
      try {
        serviceAccount = JSON.parse(serviceAccountJson) as ServiceAccount;
      } catch {
        throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.');
      }
      app = initializeApp({ projectId, credential: cert(serviceAccount) });
    } else {
      app = initializeApp({ projectId });
    }
  }
  return getFirestore(app, databaseId);
}
