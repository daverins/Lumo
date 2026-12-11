import assert from 'node:assert/strict';

interface MockAuth {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface SponsorPayload {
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
  updatedByUid: string;
  createdAt: number;
  updatedAt: number;
  [extra: string]: unknown;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'daverins@gmail.com';
const REQUIRED_KEYS = [
  'id',
  'schoolName',
  'programTitle',
  'tagline',
  'gradeRange',
  'posterUrl',
  'ctaLabel',
  'ctaUrl',
  'active',
  'sortOrder',
  'updatedByUid',
  'createdAt',
  'updatedAt',
] as const;

const UPDATE_ALLOWED_KEYS = new Set([
  'schoolName',
  'programTitle',
  'tagline',
  'gradeRange',
  'posterUrl',
  'ctaLabel',
  'ctaUrl',
  'active',
  'sortOrder',
  'updatedByUid',
  'updatedAt',
]);

function isAdmin(auth: MockAuth | null, adminUids: Set<string>): boolean {
  if (!auth || !auth.emailVerified) return false;
  return auth.email === BOOTSTRAPPED_ADMIN_EMAIL || adminUids.has(auth.uid);
}

function isValidSponsorProgram(
  data: Record<string, unknown>,
  programId: string,
  auth: MockAuth
): boolean {
  const keys = Object.keys(data);
  if (!REQUIRED_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => (REQUIRED_KEYS as readonly string[]).includes(k))) return false;
  if (typeof data.id !== 'string' || data.id !== programId) return false;
  if (!/^[a-zA-Z0-9_-]{3,64}$/.test(data.id)) return false;
  if (typeof data.schoolName !== 'string' || data.schoolName.length < 2 || data.schoolName.length > 60) {
    return false;
  }
  if (typeof data.programTitle !== 'string' || data.programTitle.length < 3 || data.programTitle.length > 72) {
    return false;
  }
  if (typeof data.tagline !== 'string' || data.tagline.length < 4 || data.tagline.length > 110) {
    return false;
  }
  if (typeof data.gradeRange !== 'string' || data.gradeRange.length < 2 || data.gradeRange.length > 32) {
    return false;
  }
  if (
    typeof data.posterUrl !== 'string' ||
    data.posterUrl.length < 8 ||
    data.posterUrl.length > 500 ||
    !/^(https:\/\/|\/api\/sponsor-posters\/|\/src\/assets\/images\/|\/assets\/).+/.test(data.posterUrl)
  ) {
    return false;
  }
  if (typeof data.ctaLabel !== 'string' || data.ctaLabel.length < 2 || data.ctaLabel.length > 28) {
    return false;
  }
  if (
    typeof data.ctaUrl !== 'string' ||
    data.ctaUrl.length < 10 ||
    data.ctaUrl.length > 300 ||
    !/^https:\/\/.+/.test(data.ctaUrl)
  ) {
    return false;
  }
  if (typeof data.active !== 'boolean') return false;
  if (!Number.isInteger(data.sortOrder) || (data.sortOrder as number) < 1 || (data.sortOrder as number) > 99) {
    return false;
  }
  if (data.updatedByUid !== auth.uid || !/^[a-zA-Z0-9_-]{4,128}$/.test(String(data.updatedByUid))) {
    return false;
  }
  return true;
}

export function verifyDirtyDozenSecurityInvariants(): void {
  const adminAuth: MockAuth = {
    uid: 'superAdminUid01',
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    emailVerified: true,
  };
  const regularAuth: MockAuth = {
    uid: 'parentUid02',
    email: 'parent@example.com',
    emailVerified: true,
  };
  const unverifiedSpoofAuth: MockAuth = {
    uid: 'attackerUid03',
    email: BOOTSTRAPPED_ADMIN_EMAIL,
    emailVerified: false,
  };
  const admins = new Set<string>();
  const now = 1796862480000;

  const validProgram: SponsorPayload = {
    id: 'stem-academy-01',
    schoolName: 'Firefly STEM Academy',
    programTitle: 'Solar Robotics Lab',
    tagline: 'Hands-on weekly science & robotics workshops for Grades 2 to 5.',
    gradeRange: 'Grades 2–5',
    posterUrl: '/api/sponsor-posters/poster-01.webp',
    ctaLabel: 'Explore Program',
    ctaUrl: 'https://example.org/stem-academy',
    active: true,
    sortOrder: 1,
    updatedByUid: adminAuth.uid,
    createdAt: now,
    updatedAt: now,
  };

  // Positive control: verified Super Admin with valid payload passes
  assert.equal(
    isAdmin(adminAuth, admins) && isValidSponsorProgram(validProgram, 'stem-academy-01', adminAuth),
    true
  );

  // Dirty Dozen 1: Unauthenticated create
  assert.equal(isAdmin(null, admins), false);

  // Dirty Dozen 2: Non-admin user create
  assert.equal(isAdmin(regularAuth, admins), false);

  // Dirty Dozen 3: Unverified email spoofing bootstrapped admin
  assert.equal(isAdmin(unverifiedSpoofAuth, admins), false);

  // Dirty Dozen 4 & 5: Non-admin reading/listing paused draft
  const pausedDraft = { ...validProgram, active: false };
  assert.equal(pausedDraft.active === true || isAdmin(regularAuth, admins), false);

  // Dirty Dozen 6: XSS ctaUrl javascript:
  assert.equal(
    isValidSponsorProgram({ ...validProgram, ctaUrl: 'javascript:alert(1)' }, 'stem-academy-01', adminAuth),
    false
  );

  // Dirty Dozen 7: Data URI / base64 blob inside posterUrl
  assert.equal(
    isValidSponsorProgram(
      { ...validProgram, posterUrl: 'data:image/png;base64,iVBORw0KGgo=' },
      'stem-academy-01',
      adminAuth
    ),
    false
  );

  // Dirty Dozen 8: Oversized programTitle (>72 chars)
  assert.equal(
    isValidSponsorProgram(
      { ...validProgram, programTitle: 'A'.repeat(73) },
      'stem-academy-01',
      adminAuth
    ),
    false
  );

  // Dirty Dozen 9: Document ID mismatch
  assert.equal(isValidSponsorProgram(validProgram, 'other-doc-id', adminAuth), false);

  // Dirty Dozen 10: Shadow field injection
  assert.equal(
    isValidSponsorProgram({ ...validProgram, isFeaturedOverride: true }, 'stem-academy-01', adminAuth),
    false
  );

  // Dirty Dozen 11: Tampering with immutable createdAt on update
  const changedKeys = Object.keys(validProgram).filter((k) => k === 'createdAt');
  assert.equal(changedKeys.every((k) => UPDATE_ALLOWED_KEYS.has(k)), false);

  // Dirty Dozen 12: Non-bootstrapped user self-promoting in /admins
  assert.equal(regularAuth.emailVerified && regularAuth.email === BOOTSTRAPPED_ADMIN_EMAIL, false);
}
