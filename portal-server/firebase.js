import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const WEBSITE_SERVER_DIR = path.resolve(ROOT_DIR, 'server');

export const TABLES = {
  websiteApplications: 'applications',
  superAdminUsers: 'super_admin_users',
  colleges: 'super_admin_colleges',
  students: 'super_admin_students',
  courses: 'super_admin_courses',
  trainers: 'super_admin_trainers',
  certifications: 'super_admin_certifications',
  liveSessions: 'super_admin_live_sessions',
  contactQueries: 'super_admin_contact_queries',
  adminInquiries: 'super_admin_admin_inquiries',
  notifications: 'super_admin_notifications',
  trainerMessages: 'super_admin_trainer_messages',
  trainerVideos: 'super_admin_trainer_videos',
  financials: 'super_admin_financials',
  websiteConfig: 'super_admin_website_config',
};

let cachedDb = null;
let initAttempted = false;
let initStatusReason = 'Not initialized';
let syncChain = Promise.resolve();

function findServiceAccountPath() {
  const configured =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim() ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

  if (configured) {
    const resolved = path.isAbsolute(configured)
      ? configured
      : path.resolve(ROOT_DIR, configured);
    if (existsSync(resolved)) return resolved;
  }

  for (const candidate of [
    path.join(__dirname, 'firebase-service-account.json'),
    path.join(WEBSITE_SERVER_DIR, 'firebase-service-account.json'),
  ]) {
    if (existsSync(candidate)) return candidate;
  }

  for (const dir of [__dirname, ROOT_DIR, WEBSITE_SERVER_DIR]) {
    try {
      const files = readdirSync(dir);
      const match = files.find(
        (f) => f.includes('firebase-adminsdk') && f.endsWith('.json')
      );
      if (match) return path.join(dir, match);
    } catch {
      // ignore missing/unreadable directories
    }
  }

  return null;
}

export function getFirestoreDb() {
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
      'Service account JSON not found. Using local data.json fallback.';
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

export function getFirestoreStatus() {
  const db = getFirestoreDb();
  return {
    connected: Boolean(db),
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || 'code-hives',
    tables: TABLES,
    reason: initStatusReason,
  };
}

function stripUndefined(value) {
  return JSON.parse(JSON.stringify(value));
}

function sanitizeFirestoreDoc(obj) {
  const clean = stripUndefined(obj);
  if (typeof clean === 'string' && Buffer.byteLength(clean, 'utf8') > 900000) {
    return '[omitted-large-data-uri]';
  }
  if (Array.isArray(clean)) {
    return clean.map((item) =>
      Array.isArray(item)
        ? { items: sanitizeFirestoreDoc(item) }
        : sanitizeFirestoreDoc(item)
    );
  }
  if (clean && typeof clean === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(clean)) {
      out[k] = sanitizeFirestoreDoc(v);
    }
    return out;
  }
  return clean;
}

function stripPhoneCountryCode(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

async function syncCollection(firestore, collectionName, items) {
  const list = Array.isArray(items) ? items : [];
  const colRef = firestore.collection(collectionName);
  const existingSnap = await colRef.get();
  const nextIds = new Set();
  const batch = firestore.batch();

  list.forEach((item, idx) => {
    const docId =
      collectionName === TABLES.colleges
        ? String(item?.collegeId || item?.id || `col-${idx + 1}`)
        : String(item?.id || `item-${idx + 1}`);
    nextIds.add(docId);
    let payload = { ...item };
    if (collectionName === TABLES.colleges) {
      payload.collegeId = docId;
      if (payload.phone) payload.phone = stripPhoneCountryCode(payload.phone);
      delete payload.id;
      delete payload.password;
      delete payload.department;
      delete payload.role;
      delete payload.status;
    } else {
      payload.id = docId;
      if (collectionName === TABLES.students) {
        if (payload.phone) payload.phone = stripPhoneCountryCode(payload.phone);
        delete payload.resumeData;
      }
      if (collectionName === TABLES.courses) {
        delete payload.discount;
        delete payload.postedBy;
        delete payload.isSelfPaced;
        delete payload.rating;
      }
      if (collectionName === TABLES.trainers) {
        delete payload.password;
        delete payload.role;
      }
    }
    batch.set(colRef.doc(docId), sanitizeFirestoreDoc(payload));
  });

  existingSnap.docs.forEach((docSnap) => {
    if (!nextIds.has(docSnap.id)) {
      batch.delete(docSnap.ref);
    }
  });

  await batch.commit();
}

export async function loadOrSeedFirestore(fallbackData) {
  const firestore = getFirestoreDb();
  if (!firestore) return fallbackData;

  try {
    const [
      superAdminDoc,
      collegesSnap,
      studentsSnap,
      coursesSnap,
      trainersSnap,
      certificationsSnap,
      liveSessionsSnap,
      contactQueriesSnap,
      adminInquiriesSnap,
      notificationsSnap,
      trainerMessagesSnap,
      trainerVideosSnap,
      financialsDoc,
      websiteConfigDoc,
      portalSettingsDoc,
    ] = await Promise.all([
      firestore.collection(TABLES.superAdminUsers).doc('profile').get(),
      firestore.collection(TABLES.colleges).get(),
      firestore.collection(TABLES.students).get(),
      firestore.collection(TABLES.courses).get(),
      firestore.collection(TABLES.trainers).get(),
      firestore.collection(TABLES.certifications).get(),
      firestore.collection(TABLES.liveSessions).get(),
      firestore.collection(TABLES.contactQueries).get(),
      firestore.collection(TABLES.adminInquiries).get(),
      firestore.collection(TABLES.notifications).get(),
      firestore.collection(TABLES.trainerMessages).get(),
      firestore.collection(TABLES.trainerVideos).get(),
      firestore.collection(TABLES.financials).doc('summary').get(),
      firestore.collection(TABLES.websiteConfig).doc('config').get(),
      firestore.collection(TABLES.websiteConfig).doc('portal_settings').get(),
    ]);

    const base = fallbackData ? { ...fallbackData } : {};
    const mergedData = {
      ...base,
      ...(superAdminDoc.exists ? { superAdmin: superAdminDoc.data() } : {}),
      admins: collegesSnap.empty ? base.admins || [] : collegesSnap.docs.map((d) => d.data()),
      students: studentsSnap.empty ? base.students || [] : studentsSnap.docs.map((d) => d.data()),
      courses: coursesSnap.empty ? base.courses || [] : coursesSnap.docs.map((d) => d.data()),
      trainers: trainersSnap.empty ? base.trainers || [] : trainersSnap.docs.map((d) => d.data()),
      certifications: certificationsSnap.docs.map((d) => d.data()),
      liveSessions: liveSessionsSnap.docs.map((d) => d.data()),
      contactQueries: contactQueriesSnap.docs.map((d) => d.data()),
      adminInquiries: adminInquiriesSnap.docs.map((d) => d.data()),
      notifications: notificationsSnap.docs.map((d) => d.data()),
      trainerMessages: trainerMessagesSnap.docs.map((d) => d.data()),
      trainerVideos: trainerVideosSnap.docs.map((d) => d.data()),
      ...(financialsDoc.exists ? { financials: financialsDoc.data() } : {}),
      ...(websiteConfigDoc.exists ? { websiteConfig: websiteConfigDoc.data() } : {}),
      ...(portalSettingsDoc.exists ? { portalSettings: portalSettingsDoc.data() } : {}),
    };

    const needsSeed =
      !superAdminDoc.exists ||
      collegesSnap.empty ||
      coursesSnap.empty ||
      trainersSnap.empty ||
      !financialsDoc.exists ||
      !websiteConfigDoc.exists;

    if (needsSeed) {
      await persistToFirestore(mergedData);
    }

    return mergedData;
  } catch (err) {
    console.error('Failed to load structured Firestore tables, using local data.json:', err);
    return fallbackData;
  }
}

export async function persistToFirestore(data) {
  const firestore = getFirestoreDb();
  if (!firestore || !data) return;

  const results = await Promise.allSettled([
    data.superAdmin
      ? firestore
          .collection(TABLES.superAdminUsers)
          .doc('profile')
          .set(sanitizeFirestoreDoc(data.superAdmin))
      : Promise.resolve(),
    syncCollection(firestore, TABLES.colleges, data.admins || []),
    syncCollection(firestore, TABLES.students, data.students || []),
    syncCollection(firestore, TABLES.courses, data.courses || []),
    syncCollection(firestore, TABLES.trainers, data.trainers || []),
    syncCollection(firestore, TABLES.certifications, data.certifications || []),
    syncCollection(firestore, TABLES.liveSessions, data.liveSessions || []),
    syncCollection(firestore, TABLES.contactQueries, data.contactQueries || []),
    syncCollection(firestore, TABLES.adminInquiries, data.adminInquiries || []),
    syncCollection(firestore, TABLES.notifications, data.notifications || []),
    syncCollection(firestore, TABLES.trainerMessages, data.trainerMessages || []),
    syncCollection(firestore, TABLES.trainerVideos, data.trainerVideos || []),
    data.financials
      ? firestore
          .collection(TABLES.financials)
          .doc('summary')
          .set(sanitizeFirestoreDoc(data.financials))
      : Promise.resolve(),
    data.websiteConfig
      ? firestore
          .collection(TABLES.websiteConfig)
          .doc('config')
          .set(sanitizeFirestoreDoc(data.websiteConfig))
      : Promise.resolve(),
    data.portalSettings
      ? firestore
          .collection(TABLES.websiteConfig)
          .doc('portal_settings')
          .set(sanitizeFirestoreDoc(data.portalSettings))
      : Promise.resolve(),
  ]);
  results.forEach((r, idx) => {
    if (r.status === 'rejected') {
      console.error(`Firestore table sync #${idx} failed:`, r.reason?.message || r.reason);
    }
  });
}

export function queueFirestoreSync(data) {
  const snapshot = stripUndefined(data);
  syncChain = syncChain
    .then(() => persistToFirestore(snapshot))
    .catch((err) => {
      console.error('Firestore sync error:', err);
    });
  return syncChain;
}
