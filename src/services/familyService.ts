import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
import {
  BADGES_CATALOG,
  BUDDY_AURAS,
  BUDDY_CHARMS,
  BUDDY_OUTFITS,
  DEFAULT_CHARACTER_LOOK,
  INITIAL_GNOSIS_STATE,
  LESSONS_CATALOG,
} from '../data/lumoData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BuddyAuraId,
  BuddyCharmId,
  BuddyOutfitId,
  CharacterLook,
  CharacterStyle,
  ChildProfile,
  FamilyStoreState,
  GnosisProgressState,
  GradeLevel,
  NotificationItem,
  ParentPassEntitlement,
  SubjectKey,
  SupporterReceipt,
} from '../types/lumo';

export const MAX_FAMILY_CHILDREN = 6;
export const FAMILY_STORAGE_KEY = 'lumo_family_state_v2';
export const LEGACY_STORAGE_KEY_V1 = 'lumo_kids_learning_quest_v1';
export const LEGACY_STORAGE_KEY_V0 = 'gnosis_kids_learning_quest_v1';

// Synchronized with firebase-blueprint.json and firestore.rules
export const CHILD_FIELD_LIMITS = {
  idMin: 3,
  idMax: 64,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nameMin: 1,
  nameMax: 28,
  gradeMin: 3 as GradeLevel,
  gradeMax: 5 as GradeLevel,
} as const;

const VALID_SUBJECTS = new Set<SubjectKey>(['math', 'stories', 'science', 'arts']);
const VALID_BADGE_IDS = new Set<string>(BADGES_CATALOG.map((b) => b.id));
const LESSON_BY_ID = new Map(LESSONS_CATALOG.map((l) => [l.id, l]));

export function formatLevelTitle(level: number): string {
  if (level >= 10) return `Level ${level} Master`;
  if (level >= 5) return `Level ${level} Star Scholar`;
  return `Level ${level} Explorer`;
}

export function sanitizeGrade(raw: unknown, fallback: GradeLevel = 3): GradeLevel {
  if (raw === 3 || raw === 4 || raw === 5) return raw;
  const parsed = typeof raw === 'string' ? Number(raw) : NaN;
  if (parsed === 3 || parsed === 4 || parsed === 5) return parsed;
  return fallback;
}

export function generateChildId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `child-${Date.now().toString(36)}-${rand}`;
}

export function computeUnlockedBadges(
  lessonProgress: Record<string, number>,
  totalLessonsCompleted: number,
  streakDays: number,
  existingUnlocked: string[]
): string[] {
  const unlocked = new Set(existingUnlocked.filter((id) => VALID_BADGE_IDS.has(id)));

  if (totalLessonsCompleted >= 1) {
    unlocked.add('first-steps');
  }

  const mathSteps = LESSONS_CATALOG.filter((l) => l.subject === 'math').reduce(
    (sum, l) => sum + (lessonProgress[l.id] ?? 0),
    0
  );
  if (mathSteps >= 15) {
    unlocked.add('math-genius');
  }

  const completedScience = LESSONS_CATALOG.some(
    (l) => l.subject === 'science' && (lessonProgress[l.id] ?? 0) >= l.totalSteps
  );
  if (completedScience) {
    unlocked.add('science-star');
  }

  const completedStory = LESSONS_CATALOG.some(
    (l) => l.subject === 'stories' && (lessonProgress[l.id] ?? 0) >= l.totalSteps
  );
  if (completedStory) {
    unlocked.add('story-lover');
  }

  if (totalLessonsCompleted >= 3 || streakDays >= 7) {
    unlocked.add('streak-hero');
  }

  const patternLesson = LESSONS_CATALOG.find((l) => l.id === 'patterns-play');
  if (patternLesson && (lessonProgress[patternLesson.id] ?? 0) >= patternLesson.totalSteps) {
    unlocked.add('pattern-pro');
  }

  return Array.from(unlocked).slice(0, 20);
}

function timestampToIso(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value.slice(0, 40);
  }
  return null;
}

export function createFreshChildProfile(options?: {
  id?: string;
  studentName?: string;
  grade?: GradeLevel;
  style?: CharacterStyle;
  favoriteSubject?: SubjectKey;
  hasChosenAvatar?: boolean;
  avatarLocked?: boolean;
}): ChildProfile {
  const style: CharacterStyle = options?.style === 'boy' ? 'boy' : 'girl';
  const defaultOutfit =
    BUDDY_OUTFITS.find((o) => o.id === `${style}-sit`) ??
    BUDDY_OUTFITS.find((o) => o.style === style) ??
    BUDDY_OUTFITS[0];

  const cleanName = (options?.studentName ?? '').trim().slice(0, CHILD_FIELD_LIMITS.nameMax);
  const nowIso = new Date().toISOString();

  return {
    id:
      options?.id &&
      CHILD_FIELD_LIMITS.idPattern.test(options.id) &&
      options.id.length >= CHILD_FIELD_LIMITS.idMin &&
      options.id.length <= CHILD_FIELD_LIMITS.idMax
        ? options.id
        : generateChildId(),
    studentName: cleanName || INITIAL_GNOSIS_STATE.studentName,
    grade: sanitizeGrade(options?.grade, 3),
    level: 1,
    levelTitle: formatLevelTitle(1),
    coins: 0,
    dailyGoalCompleted: 0,
    dailyGoalTarget: INITIAL_GNOSIS_STATE.dailyGoalTarget,
    totalLessonsCompleted: 0,
    streakDays: 1,
    weeklyChallengeCompleted: 0,
    weeklyChallengeTarget: INITIAL_GNOSIS_STATE.weeklyChallengeTarget,
    lessonProgress: { ...INITIAL_GNOSIS_STATE.lessonProgress },
    unlockedBadgeIds: [],
    favoriteSubject:
      options?.favoriteSubject && VALID_SUBJECTS.has(options.favoriteSubject)
        ? options.favoriteSubject
        : INITIAL_GNOSIS_STATE.favoriteSubject,
    characterLook: {
      style,
      outfitId: defaultOutfit.id,
      charm: DEFAULT_CHARACTER_LOOK.charm,
      aura: defaultOutfit.defaultAura,
    },
    hasChosenAvatar: options?.hasChosenAvatar ?? false,
    avatarLocked: options?.avatarLocked ?? false,
    notifications: INITIAL_GNOSIS_STATE.notifications.map((n) => ({ ...n })),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function sanitizeChildProfile(
  rawInput: unknown,
  fallbackId = 'child-1'
): ChildProfile {
  const parsed =
    typeof rawInput === 'object' && rawInput !== null
      ? (rawInput as Partial<ChildProfile>)
      : {};

  const rawId = typeof parsed.id === 'string' ? parsed.id.trim() : '';
  const safeId =
    rawId.length >= CHILD_FIELD_LIMITS.idMin &&
    rawId.length <= CHILD_FIELD_LIMITS.idMax &&
    CHILD_FIELD_LIMITS.idPattern.test(rawId)
      ? rawId
      : fallbackId;

  const clampedProgress: Record<string, number> = { ...INITIAL_GNOSIS_STATE.lessonProgress };
  if (parsed.lessonProgress && typeof parsed.lessonProgress === 'object') {
    for (const lesson of LESSONS_CATALOG) {
      const storedVal = (parsed.lessonProgress as Record<string, unknown>)[lesson.id];
      if (typeof storedVal === 'number' && Number.isFinite(storedVal)) {
        clampedProgress[lesson.id] = Math.max(0, Math.min(lesson.totalSteps, Math.floor(storedVal)));
      }
    }
  }

  const actualCompletedLessons = LESSONS_CATALOG.filter(
    (l) => (clampedProgress[l.id] ?? 0) >= l.totalSteps
  ).length;

  const safeCoins =
    typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
      ? Math.max(0, Math.min(999_999, Math.floor(parsed.coins)))
      : 0;
  const safeTotalLessons =
    typeof parsed.totalLessonsCompleted === 'number' &&
    Number.isFinite(parsed.totalLessonsCompleted)
      ? Math.max(
          actualCompletedLessons,
          Math.min(LESSONS_CATALOG.length, Math.floor(parsed.totalLessonsCompleted))
        )
      : actualCompletedLessons;
  const safeStreak =
    typeof parsed.streakDays === 'number' && Number.isFinite(parsed.streakDays)
      ? Math.max(1, Math.min(9_999, Math.floor(parsed.streakDays)))
      : 1;
  const safeDaily =
    typeof parsed.dailyGoalCompleted === 'number' && Number.isFinite(parsed.dailyGoalCompleted)
      ? Math.max(0, Math.min(INITIAL_GNOSIS_STATE.dailyGoalTarget, Math.floor(parsed.dailyGoalCompleted)))
      : 0;
  const safeWeekly =
    typeof parsed.weeklyChallengeCompleted === 'number' &&
    Number.isFinite(parsed.weeklyChallengeCompleted)
      ? Math.max(
          0,
          Math.min(
            INITIAL_GNOSIS_STATE.weeklyChallengeTarget,
            Math.floor(parsed.weeklyChallengeCompleted)
          )
        )
      : 0;

  const storedBadges = Array.isArray(parsed.unlockedBadgeIds)
    ? parsed.unlockedBadgeIds.filter(
        (id): id is string => typeof id === 'string' && VALID_BADGE_IDS.has(id)
      )
    : [];
  const safeBadges = computeUnlockedBadges(
    clampedProgress,
    safeTotalLessons,
    safeStreak,
    storedBadges
  );

  const safeFavoriteSubject: SubjectKey =
    typeof parsed.favoriteSubject === 'string' &&
    VALID_SUBJECTS.has(parsed.favoriteSubject as SubjectKey)
      ? (parsed.favoriteSubject as SubjectKey)
      : INITIAL_GNOSIS_STATE.favoriteSubject;

  const rawLook = parsed.characterLook as Partial<CharacterLook> | undefined;
  const safeStyle: CharacterStyle =
    rawLook?.style === 'boy' || rawLook?.style === 'girl'
      ? rawLook.style
      : DEFAULT_CHARACTER_LOOK.style;
  const validOutfit = BUDDY_OUTFITS.find(
    (o) => o.id === rawLook?.outfitId && o.style === safeStyle
  );
  const fallbackOutfit =
    BUDDY_OUTFITS.find((o) => o.id === `${safeStyle}-sit`) ??
    BUDDY_OUTFITS.find((o) => o.style === safeStyle) ??
    BUDDY_OUTFITS[0];
  const safeOutfitId: BuddyOutfitId = validOutfit ? validOutfit.id : fallbackOutfit.id;
  const safeAura: BuddyAuraId = BUDDY_AURAS.some((a) => a.id === rawLook?.aura)
    ? (rawLook!.aura as BuddyAuraId)
    : DEFAULT_CHARACTER_LOOK.aura;
  const safeCharm: BuddyCharmId = BUDDY_CHARMS.some((c) => c.id === rawLook?.charm)
    ? (rawLook!.charm as BuddyCharmId)
    : DEFAULT_CHARACTER_LOOK.charm;

  const safeNotifications: NotificationItem[] = Array.isArray(parsed.notifications)
    ? parsed.notifications
        .filter(
          (n): n is NotificationItem =>
            Boolean(n) &&
            typeof n.id === 'string' &&
            typeof n.title === 'string' &&
            typeof n.message === 'string'
        )
        .slice(0, 12)
        .map((n) => ({
          id: n.id.slice(0, 48),
          title: n.title === 'Welcome to Gnosis!' ? 'Welcome to Lumo!' : n.title.slice(0, 80),
          message: n.message.slice(0, 180),
          timeAgo: typeof n.timeAgo === 'string' ? n.timeAgo.slice(0, 30) : 'Recently',
          read: Boolean(n.read),
        }))
    : INITIAL_GNOSIS_STATE.notifications.map((n) => ({ ...n }));

  const rawStudentName = typeof parsed.studentName === 'string' ? parsed.studentName.trim() : '';
  const safeStudentName =
    rawStudentName && rawStudentName !== 'Genius'
      ? rawStudentName.slice(0, CHILD_FIELD_LIMITS.nameMax)
      : INITIAL_GNOSIS_STATE.studentName;

  const safeGrade = sanitizeGrade(parsed.grade, 3);
  const safeHasChosenAvatar =
    typeof parsed.hasChosenAvatar === 'boolean'
      ? parsed.hasChosenAvatar
      : safeTotalLessons > 0 || safeStudentName !== INITIAL_GNOSIS_STATE.studentName;
  const safeAvatarLocked = typeof parsed.avatarLocked === 'boolean' ? parsed.avatarLocked : false;
  const computedLevel = Math.max(1, 1 + Math.floor(safeTotalLessons / 3));

  return {
    id: safeId,
    studentName: safeStudentName,
    grade: safeGrade,
    level: computedLevel,
    levelTitle: formatLevelTitle(computedLevel),
    coins: safeCoins,
    dailyGoalCompleted: safeDaily,
    dailyGoalTarget: INITIAL_GNOSIS_STATE.dailyGoalTarget,
    totalLessonsCompleted: safeTotalLessons,
    streakDays: safeStreak,
    weeklyChallengeCompleted: safeWeekly,
    weeklyChallengeTarget: INITIAL_GNOSIS_STATE.weeklyChallengeTarget,
    lessonProgress: clampedProgress,
    unlockedBadgeIds: safeBadges,
    favoriteSubject: safeFavoriteSubject,
    characterLook: {
      style: safeStyle,
      outfitId: safeOutfitId,
      charm: safeCharm,
      aura: safeAura,
    },
    hasChosenAvatar: safeHasChosenAvatar,
    avatarLocked: safeAvatarLocked,
    notifications: safeNotifications,
    createdAt: timestampToIso(parsed.createdAt),
    updatedAt: timestampToIso(parsed.updatedAt),
  };
}

function sanitizeReceipts(raw: unknown): SupporterReceipt[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (r): r is SupporterReceipt =>
        Boolean(r) &&
        typeof r.reference === 'string' &&
        /^[a-zA-Z0-9_-]{6,140}$/.test(r.reference) &&
        typeof r.amountSubunit === 'number' &&
        Number.isFinite(r.amountSubunit) &&
        r.amountSubunit > 0 &&
        (r.currency === 'NGN' || r.currency === 'USD')
    )
    .slice(0, 20)
    .map((r) => ({
      reference: r.reference,
      provider:
        r.provider === 'stripe' || r.reference.startsWith('cs_') ? 'stripe' : 'paystack',
      frequency: r.frequency === 'monthly' ? 'monthly' : 'one_time',
      purpose:
        r.purpose === 'parent_pass' || r.reference.startsWith('lumo_pass_')
          ? 'parent_pass'
          : 'voluntary_support',
      planId: r.planId === 'term_90d' || r.planId === 'family_lifetime' ? r.planId : undefined,
      status: r.status === 'reversal_pending' || r.status === 'reversed' ? r.status : 'success',
      subscriptionId:
        typeof r.subscriptionId === 'string' && /^[a-zA-Z0-9_-]{4,120}$/.test(r.subscriptionId)
          ? r.subscriptionId
          : undefined,
      subscriptionStatus:
        r.subscriptionStatus === 'active' ||
        r.subscriptionStatus === 'cancel_at_period_end' ||
        r.subscriptionStatus === 'canceled' ||
        r.subscriptionStatus === 'past_due'
          ? r.subscriptionStatus
          : undefined,
      currentPeriodEnd:
        typeof r.currentPeriodEnd === 'string' ? r.currentPeriodEnd.slice(0, 40) : null,
      amountSubunit: Math.floor(r.amountSubunit),
      currency: r.currency,
      tierId:
        r.tierId === 'helper' ||
        r.tierId === 'champion' ||
        r.tierId === 'patron' ||
        r.tierId === 'term_90d' ||
        r.tierId === 'family_lifetime'
          ? r.tierId
          : 'custom',
      tierName: typeof r.tierName === 'string' ? r.tierName.slice(0, 40) : 'Lumo Supporter',
      paidAt: typeof r.paidAt === 'string' ? r.paidAt.slice(0, 40) : new Date().toISOString(),
      expiresAt: typeof r.expiresAt === 'string' ? r.expiresAt.slice(0, 40) : null,
      refundEligibleUntil:
        typeof r.refundEligibleUntil === 'string' ? r.refundEligibleUntil.slice(0, 40) : undefined,
      refundRequestedAt:
        typeof r.refundRequestedAt === 'string' ? r.refundRequestedAt.slice(0, 40) : undefined,
      channel: typeof r.channel === 'string' ? r.channel.slice(0, 32) : 'card',
      supporterName:
        typeof r.supporterName === 'string' ? r.supporterName.slice(0, 40) : 'Lumo Supporter',
    }));
}

function sanitizeParentPass(rawPass: unknown): ParentPassEntitlement | null {
  if (!rawPass || typeof rawPass !== 'object') return null;
  const p = rawPass as Partial<ParentPassEntitlement>;
  const valid =
    (p.planId === 'term_90d' || p.planId === 'family_lifetime') &&
    typeof p.reference === 'string' &&
    /^lumo_pass_[a-zA-Z0-9_-]{4,70}$/.test(p.reference) &&
    typeof p.amountSubunit === 'number' &&
    Number.isFinite(p.amountSubunit) &&
    p.amountSubunit > 0 &&
    (p.currency === 'NGN' || p.currency === 'USD') &&
    (p.planId === 'family_lifetime'
      ? p.expiresAt === null || typeof p.expiresAt === 'string'
      : typeof p.expiresAt === 'string' && !Number.isNaN(Date.parse(p.expiresAt)));
  if (!valid) return null;
  return {
    planId: p.planId!,
    planName:
      typeof p.planName === 'string'
        ? p.planName.slice(0, 48)
        : p.planId === 'family_lifetime'
          ? 'Family Pass (Lifetime)'
          : 'Term Pass (90 Days)',
    reference: p.reference!,
    status: p.status === 'reversal_pending' || p.status === 'reversed' ? p.status : 'success',
    activatedAt:
      typeof p.activatedAt === 'string' ? p.activatedAt.slice(0, 40) : new Date().toISOString(),
    expiresAt:
      p.planId === 'family_lifetime'
        ? null
        : typeof p.expiresAt === 'string'
          ? p.expiresAt.slice(0, 40)
          : null,
    refundEligibleUntil:
      typeof p.refundEligibleUntil === 'string' ? p.refundEligibleUntil.slice(0, 40) : undefined,
    currency: p.currency!,
    amountSubunit: Math.floor(p.amountSubunit!),
  };
}

export function createDefaultFamilyState(): FamilyStoreState {
  const starterChild = createFreshChildProfile({ id: 'child-1', grade: 3, hasChosenAvatar: false });
  return {
    activeChildId: starterChild.id,
    children: [starterChild],
    supporterReceipts: [],
    parentPass: null,
  };
}

export function loadLocalFamilyState(): FamilyStoreState {
  try {
    const rawV2 = window.localStorage.getItem(FAMILY_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<FamilyStoreState>;
      const rawChildren = Array.isArray(parsed.children) ? parsed.children : [];
      const seenIds = new Set<string>();
      const cleanChildren: ChildProfile[] = [];
      for (let i = 0; i < rawChildren.length && cleanChildren.length < MAX_FAMILY_CHILDREN; i += 1) {
        const sanitized = sanitizeChildProfile(rawChildren[i], `child-${i + 1}`);
        if (!seenIds.has(sanitized.id)) {
          seenIds.add(sanitized.id);
          cleanChildren.push(sanitized);
        }
      }
      if (cleanChildren.length === 0) {
        cleanChildren.push(createFreshChildProfile({ id: 'child-1', grade: 3 }));
      }
      const activeId =
        typeof parsed.activeChildId === 'string' &&
        cleanChildren.some((c) => c.id === parsed.activeChildId)
          ? parsed.activeChildId
          : cleanChildren[0].id;
      return {
        activeChildId: activeId,
        children: cleanChildren,
        supporterReceipts: sanitizeReceipts(parsed.supporterReceipts),
        parentPass: sanitizeParentPass(parsed.parentPass),
      };
    }

    // Seamless backward-compatible migration from v1 / legacy single-child storage
    const rawLegacy =
      window.localStorage.getItem(LEGACY_STORAGE_KEY_V1) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY_V0);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as Partial<GnosisProgressState>;
      const migratedChild = sanitizeChildProfile({ ...legacy, id: 'child-1' }, 'child-1');
      return {
        activeChildId: migratedChild.id,
        children: [migratedChild],
        supporterReceipts: sanitizeReceipts(legacy.supporterReceipts),
        parentPass: sanitizeParentPass(legacy.parentPass),
      };
    }
  } catch {
    // Fallback cleanly to fresh family state
  }
  return createDefaultFamilyState();
}

export function saveLocalFamilyState(family: FamilyStoreState): void {
  try {
    window.localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(family));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveChildProfile(family: FamilyStoreState): ChildProfile {
  return family.children.find((c) => c.id === family.activeChildId) ?? family.children[0];
}

export function familyToActiveProgressState(family: FamilyStoreState): GnosisProgressState {
  const child = getActiveChildProfile(family);
  return {
    studentName: child.studentName,
    grade: child.grade,
    level: child.level,
    levelTitle: child.levelTitle,
    coins: child.coins,
    dailyGoalCompleted: child.dailyGoalCompleted,
    dailyGoalTarget: child.dailyGoalTarget,
    totalLessonsCompleted: child.totalLessonsCompleted,
    streakDays: child.streakDays,
    weeklyChallengeCompleted: child.weeklyChallengeCompleted,
    weeklyChallengeTarget: child.weeklyChallengeTarget,
    lessonProgress: child.lessonProgress,
    unlockedBadgeIds: child.unlockedBadgeIds,
    favoriteSubject: child.favoriteSubject,
    characterLook: child.characterLook,
    hasChosenAvatar: child.hasChosenAvatar,
    avatarLocked: child.avatarLocked,
    notifications: child.notifications,
    supporterReceipts: family.supporterReceipts,
    parentPass: family.parentPass,
  };
}

export function hasMeaningfulGuestProgress(children: ChildProfile[]): boolean {
  if (children.length > 1) return true;
  const first = children[0];
  if (!first) return false;
  return (
    first.coins > 0 ||
    first.totalLessonsCompleted > 0 ||
    first.hasChosenAvatar ||
    first.studentName !== INITIAL_GNOSIS_STATE.studentName ||
    Object.values(first.lessonProgress).some((steps) => steps > 0)
  );
}

// ============================================================================
// Cloud Firestore Family Sync (Optional Parent Account under One Google Email)
// ============================================================================

function compactLessonProgressForCloud(progress: Record<string, number>): Record<string, number> {
  const compact: Record<string, number> = {};
  let count = 0;
  for (const [lessonId, steps] of Object.entries(progress)) {
    const spec = LESSON_BY_ID.get(lessonId);
    if (!spec) continue;
    const bounded = Math.max(0, Math.min(spec.totalSteps, Math.floor(Number(steps) || 0)));
    if (bounded > 0 && count < 100) {
      compact[lessonId] = bounded;
      count += 1;
    }
  }
  return compact;
}

function buildChildFirestorePayload(parentUid: string, child: ChildProfile) {
  const cleanName =
    child.studentName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax) ||
    INITIAL_GNOSIS_STATE.studentName;
  return {
    id: child.id,
    parentUid,
    studentName: cleanName,
    grade: sanitizeGrade(child.grade, 3),
    level: Math.max(1, Math.min(99, Math.floor(child.level))),
    coins: Math.max(0, Math.min(999_999, Math.floor(child.coins))),
    dailyGoalCompleted: Math.max(0, Math.min(20, Math.floor(child.dailyGoalCompleted))),
    totalLessonsCompleted: Math.max(0, Math.min(200, Math.floor(child.totalLessonsCompleted))),
    streakDays: Math.max(1, Math.min(9_999, Math.floor(child.streakDays))),
    weeklyChallengeCompleted: Math.max(0, Math.min(50, Math.floor(child.weeklyChallengeCompleted))),
    favoriteSubject: VALID_SUBJECTS.has(child.favoriteSubject)
      ? child.favoriteSubject
      : INITIAL_GNOSIS_STATE.favoriteSubject,
    characterLook: {
      style: child.characterLook.style,
      outfitId: child.characterLook.outfitId,
      charm: child.characterLook.charm,
      aura: child.characterLook.aura,
    },
    hasChosenAvatar: Boolean(child.hasChosenAvatar),
    avatarLocked: Boolean(child.avatarLocked),
    lessonProgress: compactLessonProgressForCloud(child.lessonProgress),
    unlockedBadgeIds: child.unlockedBadgeIds
      .filter((id) => VALID_BADGE_IDS.has(id))
      .slice(0, 20),
  };
}

export function buildChildSyncFingerprint(child: ChildProfile): string {
  return JSON.stringify({
    id: child.id,
    studentName: child.studentName,
    grade: child.grade,
    level: child.level,
    coins: child.coins,
    dailyGoalCompleted: child.dailyGoalCompleted,
    totalLessonsCompleted: child.totalLessonsCompleted,
    streakDays: child.streakDays,
    weeklyChallengeCompleted: child.weeklyChallengeCompleted,
    favoriteSubject: child.favoriteSubject,
    characterLook: child.characterLook,
    hasChosenAvatar: child.hasChosenAvatar,
    avatarLocked: child.avatarLocked,
    lessonProgress: compactLessonProgressForCloud(child.lessonProgress),
    unlockedBadgeIds: child.unlockedBadgeIds,
  });
}

export interface CloudFamilySnapshot {
  exists: boolean;
  activeChildId: string | null;
  children: ChildProfile[];
}

export async function fetchCloudFamily(parentUid: string): Promise<CloudFamilySnapshot> {
  const familyPath = `families/${parentUid}`;
  const childrenPath = `families/${parentUid}/children`;

  let familySnap;
  try {
    familySnap = await getDoc(doc(db, 'families', parentUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, familyPath);
  }

  if (!familySnap.exists()) {
    return { exists: false, activeChildId: null, children: [] };
  }

  const familyData = familySnap.data() as Record<string, unknown>;
  const activeChildId =
    typeof familyData.activeChildId === 'string' ? familyData.activeChildId : null;

  try {
    const childrenSnap = await getDocs(
      query(collection(db, childrenPath), where('parentUid', '==', parentUid), limit(10))
    );
    const children = childrenSnap.docs
      .map((d) => sanitizeChildProfile({ ...d.data(), id: d.id }, d.id))
      .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
      .slice(0, MAX_FAMILY_CHILDREN);

    return { exists: true, activeChildId, children };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, childrenPath);
  }
}

export async function initializeCloudFamilyWithChildren(params: {
  parentUid: string;
  parentEmail: string;
  children: ChildProfile[];
  activeChildId: string;
  existingFamilyDoc: boolean;
}): Promise<ChildProfile[]> {
  const { parentUid, parentEmail, activeChildId, existingFamilyDoc } = params;
  const normalizedEmail = parentEmail.trim().toLowerCase();
  const boundedChildren = params.children.slice(0, MAX_FAMILY_CHILDREN);
  const safeActiveId = boundedChildren.some((c) => c.id === activeChildId)
    ? activeChildId
    : boundedChildren[0]?.id ?? 'child-1';

  const batch = writeBatch(db);
  const familyRef = doc(db, 'families', parentUid);

  if (existingFamilyDoc) {
    batch.update(familyRef, {
      email: normalizedEmail,
      activeChildId: safeActiveId,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(familyRef, {
      uid: parentUid,
      email: normalizedEmail,
      activeChildId: safeActiveId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const child of boundedChildren) {
    const childRef = doc(db, 'families', parentUid, 'children', child.id);
    batch.set(childRef, {
      ...buildChildFirestorePayload(parentUid, child),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return boundedChildren;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `families/${parentUid}`);
  }
}

export async function mergeGuestChildrenIntoCloud(params: {
  parentUid: string;
  parentEmail: string;
  guestChildren: ChildProfile[];
  cloudChildren: ChildProfile[];
  preferredActiveChildId: string;
}): Promise<{ children: ChildProfile[]; activeChildId: string }> {
  const { parentUid, parentEmail, guestChildren, cloudChildren, preferredActiveChildId } = params;
  const remainingSlots = Math.max(0, MAX_FAMILY_CHILDREN - cloudChildren.length);
  const existingIds = new Set(cloudChildren.map((c) => c.id));

  const toUpload: ChildProfile[] = [];
  for (const guest of guestChildren) {
    if (toUpload.length >= remainingSlots) break;
    const uniqueId = existingIds.has(guest.id) ? generateChildId() : guest.id;
    existingIds.add(uniqueId);
    toUpload.push({ ...guest, id: uniqueId });
  }

  const combined = [...cloudChildren, ...toUpload];
  const nextActiveId = combined.some((c) => c.id === preferredActiveChildId)
    ? preferredActiveChildId
    : combined[0]?.id ?? 'child-1';

  const batch = writeBatch(db);
  batch.update(doc(db, 'families', parentUid), {
    email: parentEmail.trim().toLowerCase(),
    activeChildId: nextActiveId,
    updatedAt: serverTimestamp(),
  });

  for (const child of toUpload) {
    batch.set(doc(db, 'families', parentUid, 'children', child.id), {
      ...buildChildFirestorePayload(parentUid, child),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return { children: combined, activeChildId: nextActiveId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `families/${parentUid}/children`);
  }
}

export async function createCloudChildProfile(
  parentUid: string,
  child: ChildProfile
): Promise<void> {
  const docPath = `families/${parentUid}/children/${child.id}`;
  try {
    await setDoc(doc(db, 'families', parentUid, 'children', child.id), {
      ...buildChildFirestorePayload(parentUid, child),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function updateCloudChildProfile(
  parentUid: string,
  child: ChildProfile
): Promise<void> {
  const docPath = `families/${parentUid}/children/${child.id}`;
  const payload = buildChildFirestorePayload(parentUid, child);
  const { id: _ignoredId, parentUid: _ignoredParent, ...mutableFields } = payload;
  try {
    await updateDoc(doc(db, 'families', parentUid, 'children', child.id), {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateCloudActiveChildId(
  parentUid: string,
  activeChildId: string
): Promise<void> {
  const docPath = `families/${parentUid}`;
  try {
    await updateDoc(doc(db, 'families', parentUid), {
      activeChildId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteCloudChildProfile(
  parentUid: string,
  childId: string,
  nextActiveChildId: string
): Promise<void> {
  const docPath = `families/${parentUid}/children/${childId}`;
  try {
    await deleteDoc(doc(db, 'families', parentUid, 'children', childId));
    await updateDoc(doc(db, 'families', parentUid), {
      activeChildId: nextActiveChildId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export function subscribeCloudChildren(
  parentUid: string,
  onData: (children: ChildProfile[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `families/${parentUid}/children`;
  const q = query(collection(db, path), where('parentUid', '==', parentUid), limit(10));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => sanitizeChildProfile({ ...d.data(), id: d.id }, d.id))
        .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
        .slice(0, MAX_FAMILY_CHILDREN);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
