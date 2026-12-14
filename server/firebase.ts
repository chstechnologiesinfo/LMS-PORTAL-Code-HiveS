import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

let cachedDb: Firestore | null = null;
let initAttempted = false;
let initStatusReason = 'Not initialized';

function findServiceAccountPath(): string | null {
  const configured =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

  if (configured) {
    const resolved = path.isAbsolute(configured)
      ? configured
      : path.resolve(ROOT_DIR, configured);
    if (existsSync(resolved)) return resolved;
  }

  const defaultPath = path.join(__dirname, 'firebase-service-account.json');
  if (existsSync(defaultPath)) return defaultPath;

  for (const dir of [__dirname, ROOT_DIR]) {
    try {
      const files = readdirSync(dir);
      const match = files.find(
        (f) => f.includes('firebase-adminsdk') && f.endsWith('.json')
      );
      if (match) return path.join(dir, match);
    } catch {
      // ignore unreadable directories
    }
  }

  return null;
}

export function getFirestoreDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  if (initAttempted) return null;
  initAttempted = true;

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || 'code-hives';
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();

  if (rawJson) {
    try {
      const serviceAccount = JSON.parse(rawJson);
      if (getApps().length === 0) {
        initializeApp({
          credential: cert(serviceAccount),
          projectId: serviceAccount.project_id || projectId,
        });
      }
      cachedDb = getFirestore();
      initStatusReason = `Connected to Cloud Firestore (${serviceAccount.project_id || projectId})`;
      return cachedDb;
    } catch (err) {
      initStatusReason = `Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON: ${String(err)}`;
      return null;
    }
  }

  const keyPath = findServiceAccountPath();

  if (!keyPath) {
    initStatusReason =
      'Service account JSON not found. Place it at server/firebase-service-account.json to enable Cloud Firestore.';
    return null;
  }

  try {
    const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf-8'));
    if (getApps().length === 0) {
      initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.project_id || projectId,
      });
    }
    cachedDb = getFirestore();
    initStatusReason = `Connected to Cloud Firestore (${serviceAccount.project_id || projectId})`;
    return cachedDb;
  } catch (err) {
    initStatusReason = `Failed to initialize Firebase Admin: ${String(err)}`;
    return null;
  }
}

export function getFirestoreStatus(): {
  connected: boolean;
  projectId: string;
  reason: string;
} {
  const db = getFirestoreDb();
  return {
    connected: Boolean(db),
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || 'code-hives',
    reason: initStatusReason,
  };
}
