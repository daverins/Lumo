import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_SPONSOR_PROGRAMS } from '../data/sponsorDefaults';
import {
  auth,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { AdminMember, SponsorProgram } from '../types/lumo';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const SPONSOR_FIELD_LIMITS = {
  idMin: 3,
  idMax: 64,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  schoolNameMin: 2,
  schoolNameMax: 60,
  programTitleMin: 3,
  programTitleMax: 72,
  taglineMin: 4,
  taglineMax: 110,
  gradeRangeMin: 2,
  gradeRangeMax: 32,
  posterUrlMin: 8,
  posterUrlMax: 500,
  posterUrlPattern:
    /^(https:\/\/[^\s/@]+\.[^\s/@]+(\/\S*)?|\/api\/sponsor-posters\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|png|jpg)|\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(webp|png|jpg|jpeg)|\/assets\/[a-zA-Z0-9_/-]+\.(webp|png|jpg|jpeg))$/,
  ctaLabelMin: 2,
  ctaLabelMax: 28,
  ctaUrlMin: 10,
  ctaUrlMax: 300,
  ctaUrlPattern: /^https:\/\/[^\s/@]+\.[^\s/@]+(\/\S*)?$/,
  sortOrderMin: 1,
  sortOrderMax: 99,
} as const;

export interface SponsorProgramDraft {
  id: string;
  schoolName: string;
  programTitle: string;
  tagline: string;
  gradeRange: string;
  posterUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  active: boolean;
  sortOrder: number;
}

function timestampToIso(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return null;
}

function mapDocToSponsor(docId: string, raw: Record<string, unknown>): SponsorProgram {
  return {
    id: typeof raw.id === 'string' ? raw.id : docId,
    schoolName: typeof raw.schoolName === 'string' ? raw.schoolName : '',
    programTitle: typeof raw.programTitle === 'string' ? raw.programTitle : '',
    tagline: typeof raw.tagline === 'string' ? raw.tagline : '',
    gradeRange: typeof raw.gradeRange === 'string' ? raw.gradeRange : '',
    posterUrl: typeof raw.posterUrl === 'string' ? raw.posterUrl : '',
    ctaLabel: typeof raw.ctaLabel === 'string' ? raw.ctaLabel : 'Learn More',
    ctaUrl: typeof raw.ctaUrl === 'string' ? raw.ctaUrl : '',
    active: Boolean(raw.active),
    sortOrder:
      typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder)
        ? Math.max(SPONSOR_FIELD_LIMITS.sortOrderMin, Math.min(SPONSOR_FIELD_LIMITS.sortOrderMax, Math.floor(raw.sortOrder)))
        : 10,
    updatedByUid: typeof raw.updatedByUid === 'string' ? raw.updatedByUid : '',
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

function sortSponsorsByOrder(items: SponsorProgram[]): SponsorProgram[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.schoolName.localeCompare(b.schoolName);
  });
}

export function slugifyProgramId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SPONSOR_FIELD_LIMITS.idMax);
  if (cleaned.length >= SPONSOR_FIELD_LIMITS.idMin) {
    return cleaned;
  }
  return `program-${Date.now().toString(36)}`;
}

function validateSponsorDraft(draft: SponsorProgramDraft): string | null {
  const id = draft.id.trim();
  if (
    id.length < SPONSOR_FIELD_LIMITS.idMin ||
    id.length > SPONSOR_FIELD_LIMITS.idMax ||
    !SPONSOR_FIELD_LIMITS.idPattern.test(id)
  ) {
    return `Program ID must be ${SPONSOR_FIELD_LIMITS.idMin}–${SPONSOR_FIELD_LIMITS.idMax} letters, numbers, hyphens, or underscores.`;
  }

  const schoolName = draft.schoolName.trim();
  if (
    schoolName.length < SPONSOR_FIELD_LIMITS.schoolNameMin ||
    schoolName.length > SPONSOR_FIELD_LIMITS.schoolNameMax
  ) {
    return `School name must be ${SPONSOR_FIELD_LIMITS.schoolNameMin}–${SPONSOR_FIELD_LIMITS.schoolNameMax} characters.`;
  }

  const programTitle = draft.programTitle.trim();
  if (
    programTitle.length < SPONSOR_FIELD_LIMITS.programTitleMin ||
    programTitle.length > SPONSOR_FIELD_LIMITS.programTitleMax
  ) {
    return `Program title must be ${SPONSOR_FIELD_LIMITS.programTitleMin}–${SPONSOR_FIELD_LIMITS.programTitleMax} characters.`;
  }

  const tagline = draft.tagline.trim();
  if (
    tagline.length < SPONSOR_FIELD_LIMITS.taglineMin ||
    tagline.length > SPONSOR_FIELD_LIMITS.taglineMax
  ) {
    return `Description must be ${SPONSOR_FIELD_LIMITS.taglineMin}–${SPONSOR_FIELD_LIMITS.taglineMax} characters.`;
  }

  const gradeRange = draft.gradeRange.trim();
  if (
    gradeRange.length < SPONSOR_FIELD_LIMITS.gradeRangeMin ||
    gradeRange.length > SPONSOR_FIELD_LIMITS.gradeRangeMax
  ) {
    return `Grade or age range must be ${SPONSOR_FIELD_LIMITS.gradeRangeMin}–${SPONSOR_FIELD_LIMITS.gradeRangeMax} characters.`;
  }

  const posterUrl = draft.posterUrl.trim();
  if (
    posterUrl.length < SPONSOR_FIELD_LIMITS.posterUrlMin ||
    posterUrl.length > SPONSOR_FIELD_LIMITS.posterUrlMax ||
    !isSafeSponsorPosterUrl(posterUrl)
  ) {
    return 'Cover poster must be an uploaded poster or a valid https:// image link (max 500 characters).';
  }

  const ctaLabel = draft.ctaLabel.trim();
  if (
    ctaLabel.length < SPONSOR_FIELD_LIMITS.ctaLabelMin ||
    ctaLabel.length > SPONSOR_FIELD_LIMITS.ctaLabelMax
  ) {
    return `Button label must be ${SPONSOR_FIELD_LIMITS.ctaLabelMin}–${SPONSOR_FIELD_LIMITS.ctaLabelMax} characters.`;
  }

  const ctaUrl = draft.ctaUrl.trim();
  if (
    ctaUrl.length < SPONSOR_FIELD_LIMITS.ctaUrlMin ||
    ctaUrl.length > SPONSOR_FIELD_LIMITS.ctaUrlMax ||
    !isSafeSponsorHttpsUrl(ctaUrl)
  ) {
    return 'School website URL must be a valid https:// link without embedded credentials (10–300 characters).';
  }

  const order = Math.floor(Number(draft.sortOrder));
  if (
    !Number.isInteger(order) ||
    order < SPONSOR_FIELD_LIMITS.sortOrderMin ||
    order > SPONSOR_FIELD_LIMITS.sortOrderMax
  ) {
    return `Display order must be a whole number from ${SPONSOR_FIELD_LIMITS.sortOrderMin} to ${SPONSOR_FIELD_LIMITS.sortOrderMax}.`;
  }

  return null;
}

export function isSafeSponsorHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!SPONSOR_FIELD_LIMITS.ctaUrlPattern.test(trimmed)) return false;
  if (/[\x00-\x1f\x7f\s]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      !parsed.username &&
      !parsed.password &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export function isSafeSponsorPosterUrl(url: string): boolean {
  const trimmed = url.trim();
  if (
    trimmed.length < SPONSOR_FIELD_LIMITS.posterUrlMin ||
    trimmed.length > SPONSOR_FIELD_LIMITS.posterUrlMax ||
    /[\x00-\x1f\x7f\s]/.test(trimmed) ||
    trimmed.includes('..')
  ) {
    return false;
  }
  if (!SPONSOR_FIELD_LIMITS.posterUrlPattern.test(trimmed)) return false;
  if (trimmed.startsWith('https://')) {
    return isSafeSponsorHttpsUrl(trimmed);
  }
  return true;
}

export function subscribeActiveSponsors(
  onData: (items: SponsorProgram[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'sponsorPrograms';
  const activeQuery = query(collection(db, path), where('active', '==', true), limit(12));
  return onSnapshot(
    activeQuery,
    (snapshot) => {
      const parsed = snapshot.docs.map((d) =>
        mapDocToSponsor(d.id, d.data() as Record<string, unknown>)
      );
      onData(sortSponsorsByOrder(parsed));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export function subscribeAllSponsorsForAdmin(
  onData: (items: SponsorProgram[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'sponsorPrograms';
  const adminQuery = query(collection(db, path), limit(50));
  return onSnapshot(
    adminQuery,
    (snapshot) => {
      const parsed = snapshot.docs.map((d) =>
        mapDocToSponsor(d.id, d.data() as Record<string, unknown>)
      );
      onData(sortSponsorsByOrder(parsed));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function checkIsSuperAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if ((user.email ?? '').trim().toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function isBootstrappedOwner(user: User | null): boolean {
  return Boolean(
    user?.emailVerified &&
      (user.email ?? '').trim().toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL
  );
}

export async function saveSponsorProgram(
  draft: SponsorProgramDraft,
  options: { isNew: boolean }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in with Google before saving sponsor programs.');
  }

  const validationError = validateSponsorDraft(draft);
  if (validationError) {
    throw new Error(validationError);
  }

  const id = draft.id.trim();
  const cleanFields = {
    schoolName: draft.schoolName.trim().slice(0, SPONSOR_FIELD_LIMITS.schoolNameMax),
    programTitle: draft.programTitle.trim().slice(0, SPONSOR_FIELD_LIMITS.programTitleMax),
    tagline: draft.tagline.trim().slice(0, SPONSOR_FIELD_LIMITS.taglineMax),
    gradeRange: draft.gradeRange.trim().slice(0, SPONSOR_FIELD_LIMITS.gradeRangeMax),
    posterUrl: draft.posterUrl.trim().slice(0, SPONSOR_FIELD_LIMITS.posterUrlMax),
    ctaLabel: draft.ctaLabel.trim().slice(0, SPONSOR_FIELD_LIMITS.ctaLabelMax),
    ctaUrl: draft.ctaUrl.trim().slice(0, SPONSOR_FIELD_LIMITS.ctaUrlMax),
    active: Boolean(draft.active),
    sortOrder: Math.max(
      SPONSOR_FIELD_LIMITS.sortOrderMin,
      Math.min(SPONSOR_FIELD_LIMITS.sortOrderMax, Math.floor(Number(draft.sortOrder)))
    ),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  const docPath = `sponsorPrograms/${id}`;
  const ref = doc(db, 'sponsorPrograms', id);

  try {
    if (options.isNew) {
      await setDoc(ref, {
        id,
        ...cleanFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, cleanFields);
    }
  } catch (error) {
    handleFirestoreError(error, options.isNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
  }
}

export async function toggleSponsorProgramActive(
  program: SponsorProgram,
  active: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in required to change sponsor status.');
  }
  const docPath = `sponsorPrograms/${program.id}`;
  try {
    await updateDoc(doc(db, 'sponsorPrograms', program.id), {
      active,
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteSponsorProgram(programId: string): Promise<void> {
  const docPath = `sponsorPrograms/${programId}`;
  try {
    await deleteDoc(doc(db, 'sponsorPrograms', programId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function seedStarterSponsorPrograms(existingIds: string[]): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Sign in required to load starter sponsor programs.');
  }
  const existingSet = new Set(existingIds);
  const toCreate = STARTER_SPONSOR_PROGRAMS.filter((item) => !existingSet.has(item.id));
  if (toCreate.length === 0) return 0;

  const batch = writeBatch(db);
  for (const item of toCreate) {
    const ref = doc(db, 'sponsorPrograms', item.id);
    batch.set(ref, {
      id: item.id,
      schoolName: item.schoolName,
      programTitle: item.programTitle,
      tagline: item.tagline,
      gradeRange: item.gradeRange,
      posterUrl: item.posterUrl,
      ctaLabel: item.ctaLabel,
      ctaUrl: item.ctaUrl,
      active: item.active,
      sortOrder: item.sortOrder,
      updatedByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return toCreate.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sponsorPrograms');
  }
}

export function subscribeAdminMembers(
  onData: (admins: AdminMember[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'admins';
  const q = query(collection(db, path), limit(25));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          uid: typeof raw.uid === 'string' ? raw.uid : d.id,
          email: typeof raw.email === 'string' ? raw.email : '',
          label: typeof raw.label === 'string' ? raw.label : 'Admin',
          grantedByUid: typeof raw.grantedByUid === 'string' ? raw.grantedByUid : '',
          createdAt: timestampToIso(raw.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function addAdminMember(uidInput: string, emailInput: string, labelInput: string): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Sign in required.');
  const uid = uidInput.trim();
  const email = emailInput.trim().toLowerCase();
  const label = labelInput.trim();

  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
    throw new Error('Firebase UID must be 4–128 alphanumeric, hyphen, or underscore characters.');
  }
  if (email.length < 5 || email.length > 120 || !email.includes('@')) {
    throw new Error('Enter a valid Google email address.');
  }
  if (label.length < 2 || label.length > 60) {
    throw new Error('Admin display label must be 2–60 characters.');
  }

  const docPath = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email,
      label,
      grantedByUid: currentUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function removeAdminMember(uid: string): Promise<void> {
  const docPath = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

async function prepareCoverPosterBlob(file: File): Promise<{ blob: Blob; contentType: string }> {
  const accepted = new Set(['image/png', 'image/jpeg', 'image/webp']);
  if (!accepted.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, or WebP image file.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Source image must be under 12 MB.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    const targetWidth = 720;
    const targetHeight = 960;
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, contentType: file.type };
    }

    // Center-crop image smoothly to crisp 3:4 cover poster framing
    const targetRatio = targetWidth / targetHeight;
    const sourceRatio = bitmap.width / bitmap.height;
    let sx = 0;
    let sy = 0;
    let sw = bitmap.width;
    let sh = bitmap.height;
    if (sourceRatio > targetRatio) {
      sw = bitmap.height * targetRatio;
      sx = (bitmap.width - sw) / 2;
    } else if (sourceRatio < targetRatio) {
      sh = bitmap.width / targetRatio;
      sy = (bitmap.height - sh) / 2;
    }

    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.88)
    );
    if (webpBlob && webpBlob.size > 0 && webpBlob.size <= 1_450 * 1024) {
      return { blob: webpBlob, contentType: 'image/webp' };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.86)
    );
    if (jpegBlob && jpegBlob.size > 0 && jpegBlob.size <= 1_450 * 1024) {
      return { blob: jpegBlob, contentType: 'image/jpeg' };
    }

    throw new Error('Processed cover poster exceeded size budget. Please choose a smaller image.');
  } finally {
    bitmap.close();
  }
}

export async function uploadSponsorCoverPoster(file: File): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in with Google before uploading a cover poster.');
  }

  const idToken = await currentUser.getIdToken();
  const { blob, contentType } = await prepareCoverPosterBlob(file);

  const response = await fetch('/api/admin/sponsor-posters', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': contentType,
    },
    body: blob,
  });

  const payload = (await response.json().catch(() => null)) as {
    posterUrl?: string;
    error?: string;
  } | null;

  if (!response.ok || !payload?.posterUrl) {
    throw new Error(payload?.error || 'Could not upload cover poster. Please try again.');
  }

  return payload.posterUrl;
}
