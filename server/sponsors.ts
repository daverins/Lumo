import crypto from 'crypto';
import express from 'express';
import type { Express, Request, Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const POSTER_UPLOAD_DIR = path.join(ROOT_DIR, 'data', 'sponsor-posters');
const FIREBASE_CONFIG_PATH = path.join(ROOT_DIR, 'firebase-applet-config.json');

const BOOTSTRAPPED_ADMIN_EMAIL = 'daverins@gmail.com';
const MAX_UPLOAD_BYTES = 1_536 * 1024; // 1.5 MiB
const MIN_UPLOAD_BYTES = 128;
const MAX_RATE_BUCKETS = 500;
const MAX_STORED_POSTERS = 200;
const FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png|jpg)$/;

const uploadRateBuckets = new Map<string, number[]>();

interface FirebaseConfigFile {
  projectId?: string;
  firestoreDatabaseId?: string;
}

interface FirebaseConfigResolved {
  projectId: string;
  databaseId: string;
}

function getAllowedAdminEmails(): Set<string> {
  const allowed = new Set<string>([BOOTSTRAPPED_ADMIN_EMAIL]);
  const extra = process.env.SUPER_ADMIN_EMAILS?.trim();
  if (extra) {
    for (const part of extra.split(',')) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned) {
        allowed.add(cleaned);
      }
    }
  }
  return allowed;
}

function getFirebaseConfig(): FirebaseConfigResolved | null {
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfigFile;
    const projectId = parsed.projectId?.trim();
    if (!projectId || projectId === 'remixed-project-id') {
      return null;
    }
    const databaseId = parsed.firestoreDatabaseId?.trim() || '(default)';
    return { projectId, databaseId };
  } catch {
    return null;
  }
}

function getAdminAuth() {
  const config = getFirebaseConfig();
  if (!config) return null;
  const app = getApps().length ? getApp() : initializeApp({ projectId: config.projectId });
  return getAuth(app);
}

async function isDelegatedFirestoreAdmin(uid: string, idToken: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) return false;
  const config = getFirebaseConfig();
  if (!config) return false;
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}` +
    `/databases/${encodeURIComponent(config.databaseId)}/documents/admins/${encodeURIComponent(uid)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: AbortSignal.timeout(6_000),
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return false;
    const doc = (await res.json().catch(() => null)) as {
      fields?: { uid?: { stringValue?: string } };
    } | null;
    return doc?.fields?.uid?.stringValue === uid;
  } catch {
    return false;
  }
}

function isUploadRateLimited(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'unknown';
  const windowMs = 10 * 60_000;
  const recent = (uploadRateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 25) {
    uploadRateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  uploadRateBuckets.delete(key);
  uploadRateBuckets.set(key, recent);
  while (uploadRateBuckets.size > MAX_RATE_BUCKETS) {
    const oldest = uploadRateBuckets.keys().next().value;
    if (oldest === undefined) break;
    uploadRateBuckets.delete(oldest);
  }
  return false;
}

function detectImageType(buffer: Buffer): { ext: 'webp' | 'png' | 'jpg'; mime: string } | null {
  if (buffer.length < MIN_UPLOAD_BYTES) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }

  return null;
}

function contentTypeForExt(ext: string): string {
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'jpg':
      return 'image/jpeg';
    case 'webp':
    default:
      return 'image/webp';
  }
}

async function requireSuperAdminUpload(
  req: Request,
  res: Response,
  next: express.NextFunction
): Promise<void> {
  if (isUploadRateLimited(req.ip ?? 'unknown')) {
    res.status(429).json({ error: 'Too many poster uploads. Please wait a few minutes.' });
    return;
  }

  const authHeader = req.header('authorization') ?? '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = bearerMatch?.[1]?.trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing Firebase authorization token.' });
    return;
  }

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    res.status(503).json({ error: 'Firebase project is not configured on the server.' });
    return;
  }

  let decodedUid = '';
  let decodedEmail = '';
  let emailVerified = false;
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    decodedUid = decoded.uid ?? '';
    decodedEmail = (decoded.email ?? '').trim().toLowerCase();
    emailVerified = decoded.email_verified === true;
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase session token.' });
    return;
  }

  if (!emailVerified || !decodedUid) {
    res.status(403).json({ error: 'Verified Google account required to upload cover posters.' });
    return;
  }

  const allowedEmails = getAllowedAdminEmails();
  const isStaticSuperAdmin = Boolean(decodedEmail && allowedEmails.has(decodedEmail));
  const isDelegatedAdmin = isStaticSuperAdmin
    ? true
    : await isDelegatedFirestoreAdmin(decodedUid, idToken);

  if (!isDelegatedAdmin) {
    res.status(403).json({ error: 'Super Admin verification required to upload cover posters.' });
    return;
  }

  next();
}

export function registerSponsorPosterRoutes(app: Express): void {
  app.post(
    '/api/admin/sponsor-posters',
    requireSuperAdminUpload,
    express.raw({
      type: ['image/webp', 'image/png', 'image/jpeg'],
      limit: MAX_UPLOAD_BYTES,
    }),
    async (req: Request, res: Response) => {
      const payload = req.body;
      if (!Buffer.isBuffer(payload) || payload.length < MIN_UPLOAD_BYTES) {
        res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP cover poster.' });
        return;
      }

      if (payload.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({ error: 'Poster file exceeds the 1.5 MB upload limit.' });
        return;
      }

      const detected = detectImageType(payload);
      if (!detected) {
        res.status(415).json({
          error: 'Unsupported file content. Only PNG, JPEG, and WebP images are accepted.',
        });
        return;
      }

      try {
        await fs.promises.mkdir(POSTER_UPLOAD_DIR, { recursive: true });
        const existingFiles = await fs.promises.readdir(POSTER_UPLOAD_DIR);
        const validPosterCount = existingFiles.filter((f) => FILENAME_PATTERN.test(f)).length;
        if (validPosterCount >= MAX_STORED_POSTERS) {
          res.status(507).json({
            error: 'Cover poster storage limit reached. Please contact the site administrator.',
          });
          return;
        }
        const filename = `${crypto.randomUUID()}.${detected.ext}`;
        const destPath = path.join(POSTER_UPLOAD_DIR, filename);
        await fs.promises.writeFile(destPath, payload);

        res.status(201).json({
          posterUrl: `/api/sponsor-posters/${filename}`,
          bytes: payload.length,
          contentType: detected.mime,
        });
      } catch {
        res.status(500).json({ error: 'Failed to save uploaded cover poster.' });
      }
    }
  );

  app.get('/api/sponsor-posters/:filename', async (req: Request, res: Response) => {
    const rawFilename = req.params.filename;
    const filename = typeof rawFilename === 'string' ? rawFilename.trim() : '';
    if (!FILENAME_PATTERN.test(filename)) {
      res.status(400).json({ error: 'Invalid poster filename.' });
      return;
    }

    const resolvedPath = path.resolve(POSTER_UPLOAD_DIR, filename);
    if (!resolvedPath.startsWith(POSTER_UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    try {
      const data = await fs.promises.readFile(resolvedPath);
      const ext = filename.split('.').pop() ?? 'webp';
      res
        .status(200)
        .set({
          'Content-Type': contentTypeForExt(ext),
          'Content-Length': String(data.length),
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; sandbox",
          'Cross-Origin-Resource-Policy': 'same-origin',
        })
        .send(data);
    } catch {
      res.status(404).json({ error: 'Cover poster not found.' });
    }
  });
}
