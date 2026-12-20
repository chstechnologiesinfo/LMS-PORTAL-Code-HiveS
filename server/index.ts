import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendApplicationEmails } from './mailer.ts';
import { getFirestoreDb, getFirestoreStatus } from './firebase.ts';
import chsBotRoutes from './routes/chsBot.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.resolve(__dirname, '..', '.env');
if (existsSync(ENV_FILE) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(ENV_FILE);
}

interface ApplicationPayload {
  name: string;
  email: string;
  phone: string;
  graduationYear: string;
  course: string;
}

interface StoredApplication extends ApplicationPayload {
  id: string;
  submittedAt: string;
}

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'applications.json');

const NAME_REGEX = /^[A-Za-z.\s]+$/;
const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.(com|edu|org|net|in|co\.in|ac\.in|io|dev|gov)$/i;
const PHONE_REGEX = /^\d{10}$/;

async function readLocalApplications(): Promise<StoredApplication[]> {
  try {
    const raw = await readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveLocalApplications(items: StoredApplication[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

function validateApplication(body: Partial<ApplicationPayload>): string | null {
  const name = (body.name ?? '').trim();
  const email = (body.email ?? '').trim();
  const phone = (body.phone ?? '').trim();
  const graduationYear = (body.graduationYear ?? '').trim();
  const course = (body.course ?? '').trim();

  if (!name || !NAME_REGEX.test(name) || name.replace(/[\s.]+/g, '').length < 2) {
    return 'Invalid full name. Use letters, spaces, and periods only (at least 2 letters).';
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return 'Invalid email ID. Use a valid domain (e.g. name@gmail.com).';
  }
  if (!PHONE_REGEX.test(phone)) {
    return 'Invalid phone number. Must be exactly 10 digits.';
  }
  const yearNum = Number(graduationYear);
  if (!/^\d{4}$/.test(graduationYear) || yearNum < 2000 || yearNum > 2040) {
    return 'Invalid graduation year. Must be between 2000 and 2040.';
  }
  if (!course) {
    return 'Please select a certification track.';
  }

  return null;
}

const server = Fastify({ logger: true });

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173,https://code-hives-web.onrender.com,https://chstechnologiesinfo.github.io'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

await server.register(cors, {
  origin(origin, callback) {
    // Allow same-origin / server-to-server requests with no Origin header
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Origin not allowed by CORS'), false);
  },
});

await server.register(rateLimit, {
  global: true,
  max: 60,
  timeWindow: '1 minute',
  errorResponseBuilder: (_request, context) => ({
    statusCode: 429,
    error: 'Too many requests. Please wait a moment and try again.',
    retryAfter: context.after,
  }),
});

await server.register(chsBotRoutes);

server.get('/api/health', async () => {
  return {
    status: 'ok',
    service: 'codehives-fastify-api',
    firestore: getFirestoreStatus(),
  };
});

function isAuthorizedAdmin(headers: Record<string, string | string[] | undefined>): boolean {
  const expectedKey = process.env.ADMIN_API_KEY?.trim();
  if (!expectedKey) return false;

  const headerKey =
    typeof headers['x-admin-key'] === 'string'
      ? headers['x-admin-key'].trim()
      : typeof headers.authorization === 'string' &&
          headers.authorization.startsWith('Bearer ')
        ? headers.authorization.slice(7).trim()
        : '';

  if (!headerKey) return false;

  const expectedBuf = Buffer.from(expectedKey, 'utf-8');
  const providedBuf = Buffer.from(headerKey, 'utf-8');
  if (expectedBuf.length !== providedBuf.length) return false;

  return timingSafeEqual(expectedBuf, providedBuf);
}

server.get('/api/applications', async (request, reply) => {
  if (!isAuthorizedAdmin(request.headers)) {
    return reply.status(401).send({
      error: 'Unauthorized. Valid x-admin-key header or Bearer token required.',
    });
  }

  const db = getFirestoreDb();
  if (db) {
    const snapshot = await db
      .collection('applications')
      .orderBy('submittedAt', 'desc')
      .get();
    const applications = snapshot.docs.map((doc) => doc.data() as StoredApplication);
    return {
      storage: 'firestore',
      count: applications.length,
      applications,
    };
  }

  const applications = await readLocalApplications();
  return {
    storage: 'local-json',
    count: applications.length,
    applications,
  };
});

server.post<{ Body: ApplicationPayload }>(
  '/api/applications',
  {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: '1 minute',
      },
    },
    schema: {
      body: {
        type: 'object',
        required: ['name', 'email', 'phone', 'graduationYear', 'course'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          graduationYear: { type: 'string' },
          course: { type: 'string' },
        },
      },
    },
  },
  async (request, reply) => {
    const validationError = validateApplication(request.body);
    if (validationError) {
      return reply.status(400).send({ error: validationError });
    }

    const db = getFirestoreDb();
    let storage: 'firestore' | 'local-json' = 'local-json';
    let newEntry: StoredApplication;

    if (db) {
      const countSnapshot = await db.collection('applications').count().get();
      const nextNum = countSnapshot.data().count + 1001;
      newEntry = {
        id: `CHS-2026-${String(nextNum)}`,
        name: request.body.name.trim(),
        email: request.body.email.trim(),
        phone: request.body.phone.trim(),
        graduationYear: request.body.graduationYear.trim(),
        course: request.body.course.trim(),
        submittedAt: new Date().toISOString(),
      };
      await db.collection('applications').doc(newEntry.id).set(newEntry);
      storage = 'firestore';
    } else {
      const applications = await readLocalApplications();
      newEntry = {
        id: `CHS-2026-${String(applications.length + 1001)}`,
        name: request.body.name.trim(),
        email: request.body.email.trim(),
        phone: request.body.phone.trim(),
        graduationYear: request.body.graduationYear.trim(),
        course: request.body.course.trim(),
        submittedAt: new Date().toISOString(),
      };
      applications.push(newEntry);
      await saveLocalApplications(applications);
    }

    // Dispatch Gmail notifications asynchronously so slow/blocked SMTP never blocks the form response
    void sendApplicationEmails(newEntry)
      .then((emailStatus) => {
        if (!emailStatus.sent && emailStatus.reason) {
          server.log.warn(
            { emailStatus },
            'Application saved, but Gmail notification was not sent'
          );
        } else {
          server.log.info({ id: newEntry.id }, 'Gmail notifications sent');
        }
      })
      .catch((err) => {
        server.log.error({ err, id: newEntry.id }, 'Unexpected email dispatch error');
      });

    return reply.status(201).send({
      message: 'Application submitted successfully.',
      storage,
      application: newEntry,
    });
  }
);

const PORT = Number(process.env.PORT ?? 3001);

try {
  const fsStatus = getFirestoreStatus();
  server.log.info({ firestore: fsStatus }, 'Firebase initialization status');
  await server.listen({ port: PORT, host: '0.0.0.0' });
} catch (err) {
  server.log.error(err);
  process.exit(1);
}
