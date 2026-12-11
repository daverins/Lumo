import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { LumoCursorFirefly } from './components/LumoCursorFirefly';
import { ExamPracticeModal } from './components/ExamPracticeModal';
import { FamilySwitcherModal, PendingFamilyMerge } from './components/FamilySwitcherModal';
import { GamesScreen } from './components/GamesScreen';
import { HomeScreen } from './components/HomeScreen';
import { LearnScreen } from './components/LearnScreen';
import { LessonPlayerModal } from './components/LessonPlayerModal';
import { NavigationShell } from './components/NavigationShell';
import {
  BadgesModal,
  MobileMenuDrawer,
  NotificationsModal,
  SearchModal,
} from './components/OverlayModals';
import { PaystackSupportModal, ParentPortalTab } from './components/PaystackSupportModal';
import { ProfileScreen } from './components/ProfileScreen';
import { RecommendedSection } from './components/RecommendedSection';
import { RewardsScreen } from './components/RewardsScreen';
import { SponsorDetailModal } from './components/SponsorDetailModal';
import { AdminConsoleErrorBoundary, SuperAdminConsole } from './components/SuperAdminConsole';
import { WelcomeAvatarModal } from './components/WelcomeAvatarModal';
import {
  BADGES_CATALOG,
  BUDDY_OUTFITS,
  GNOSIS_IMAGES,
  INITIAL_GNOSIS_STATE,
  LESSONS_CATALOG,
} from './data/lumoData';
import { STARTER_SPONSOR_PROGRAMS } from './data/sponsorDefaults';
import { formatSupportAmount } from './data/supportTiers';
import { auth } from './firebase';
import {
  buildChildSyncFingerprint,
  CHILD_FIELD_LIMITS,
  computeUnlockedBadges,
  createCloudChildProfile,
  createFreshChildProfile,
  deleteCloudChildProfile,
  familyToActiveProgressState,
  fetchCloudFamily,
  formatLevelTitle,
  getActiveChildProfile,
  hasMeaningfulGuestProgress,
  initializeCloudFamilyWithChildren,
  loadLocalFamilyState,
  MAX_FAMILY_CHILDREN,
  mergeGuestChildrenIntoCloud,
  saveLocalFamilyState,
  subscribeCloudChildren,
  updateCloudActiveChildId,
  updateCloudChildProfile,
} from './services/familyService';
import { subscribeActiveSponsors } from './services/sponsorService';
import {
  CharacterLook,
  CharacterStyle,
  ChildProfile,
  FamilyStoreState,
  GradeLevel,
  LessonItem,
  NavTab,
  ParentPassEntitlement,
  SponsorProgram,
  SubjectKey,
  SubscriptionStatus,
  SupporterReceipt,
  TransactionStatus,
} from './types/lumo';
import { setActiveBuddyVoiceStyle, stopKidVoice } from './utils/kidVoice';
import { playPixelClick, setPixelSoundEnabled } from './utils/pixelAudio';

const SYNCED_PARENT_UID_KEY = 'lumo_synced_parent_uid_v1';
let notificationSeq = 0;

function nextNotificationId(prefix: string): string {
  notificationSeq += 1;
  return `${prefix}-${Date.now()}-${notificationSeq}`;
}

function readSyncedParentUid(): string | null {
  try {
    return window.localStorage.getItem(SYNCED_PARENT_UID_KEY);
  } catch {
    return null;
  }
}

function writeSyncedParentUid(uid: string | null): void {
  try {
    if (uid) {
      window.localStorage.setItem(SYNCED_PARENT_UID_KEY, uid);
    } else {
      window.localStorage.removeItem(SYNCED_PARENT_UID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [family, setFamily] = useState<FamilyStoreState>(loadLocalFamilyState);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeSubject, setActiveSubject] = useState<SubjectKey>('math');
  const [activeLesson, setActiveLesson] = useState<LessonItem | null>(null);
  const [activeExam, setActiveExam] = useState<{ subject: SubjectKey; grade: GradeLevel } | null>(
    null
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [badgesModalState, setBadgesModalState] = useState<{
    open: boolean;
    selectedBadgeId: string | null;
  }>({ open: false, selectedBadgeId: null });
  const [supportModalState, setSupportModalState] = useState<{
    open: boolean;
    initialTab: ParentPortalTab;
    pendingStripeSessionId?: string | null;
    stripeCanceledNotice?: boolean;
  }>({ open: false, initialTab: 'support', pendingStripeSessionId: null, stripeCanceledNotice: false });
  const [familyModalState, setFamilyModalState] = useState<{
    open: boolean;
    initialMode: 'switch' | 'manage';
  }>({ open: false, initialMode: 'switch' });

  // Firebase Auth, Family Cloud Sync, Sponsor Carousel & /admin Console Routing
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [hydratedParentUid, setHydratedParentUid] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'guest' | 'syncing' | 'synced' | 'error'>(
    'guest'
  );
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [pendingMerge, setPendingMerge] = useState<PendingFamilyMerge | null>(null);

  const [firestoreSponsors, setFirestoreSponsors] = useState<SponsorProgram[]>([]);
  const [sponsorsLoading, setSponsorsLoading] = useState(true);
  const [selectedSponsor, setSelectedSponsor] = useState<SponsorProgram | null>(null);
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => typeof window !== 'undefined' && /^\/admin\/?$/i.test(window.location.pathname)
  );

  const familyRef = useRef<FamilyStoreState>(family);
  familyRef.current = family;

  const lastSyncedFingerprintsRef = useRef<Map<string, string>>(new Map());
  const syncDebounceTimerRef = useRef<number | null>(null);

  const activeChild = useMemo(() => getActiveChildProfile(family), [family]);
  const state = useMemo(() => familyToActiveProgressState(family), [family]);

  const verifiedParentUser =
    firebaseUser && firebaseUser.emailVerified && firebaseUser.email ? firebaseUser : null;

  // Always keep local storage up to date for instant offline/guest persistence
  useEffect(() => {
    saveLocalFamilyState(family);
  }, [family]);

  // Helper to update only the active child immutably
  const updateActiveChild = useCallback((updater: (child: ChildProfile) => ChildProfile) => {
    setFamily((prev) => {
      const current = getActiveChildProfile(prev);
      const nextChild = updater(current);
      if (nextChild === current) return prev;
      const stamped: ChildProfile = {
        ...nextChild,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        children: prev.children.map((c) => (c.id === current.id ? stamped : c)),
      };
    });
  }, []);

  // Keep Firebase Auth state & browser /admin history navigation synced
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(/^\/admin\/?$/i.test(window.location.pathname));
    };
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  // Handle return from Stripe Hosted Checkout (?stripe_session_id=... or ?stripe_canceled=1)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('stripe_session_id')?.trim() ?? '';
    const canceled = params.get('stripe_canceled') === '1';
    if (!sessionId && !canceled) return;

    params.delete('stripe_session_id');
    params.delete('stripe_canceled');
    const remaining = params.toString();
    const cleanUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    if (sessionId && /^cs_(?:test_|live_)?[a-zA-Z0-9]{10,120}$/.test(sessionId)) {
      setSupportModalState({
        open: true,
        initialTab: 'support',
        pendingStripeSessionId: sessionId,
        stripeCanceledNotice: false,
      });
    } else if (canceled) {
      setSupportModalState({
        open: true,
        initialTab: 'support',
        pendingStripeSessionId: null,
        stripeCanceledNotice: true,
      });
    }
  }, []);

  // Hydrate Cloud Family when a verified parent is signed in
  useEffect(() => {
    if (!authReady) return;
    if (!verifiedParentUser) {
      setHydratedParentUid(null);
      setPendingMerge(null);
      setCloudSyncStatus('guest');
      setCloudSyncError(null);
      lastSyncedFingerprintsRef.current.clear();
      return;
    }

    let cancelled = false;
    const parentUid = verifiedParentUser.uid;
    const parentEmail = verifiedParentUser.email!.trim().toLowerCase();

    const hydrate = async () => {
      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      try {
        const snapshot = await fetchCloudFamily(parentUid);
        if (cancelled) return;

        const localFamily = familyRef.current;
        const alreadyLinkedThisBrowser = readSyncedParentUid() === parentUid;

        if (!snapshot.exists || snapshot.children.length === 0) {
          const uploaded = await initializeCloudFamilyWithChildren({
            parentUid,
            parentEmail,
            children: localFamily.children,
            activeChildId: localFamily.activeChildId,
            existingFamilyDoc: snapshot.exists,
          });
          if (cancelled) return;

          lastSyncedFingerprintsRef.current.clear();
          uploaded.forEach((child) => {
            lastSyncedFingerprintsRef.current.set(child.id, buildChildSyncFingerprint(child));
          });
          writeSyncedParentUid(parentUid);
          setPendingMerge(null);
          setHydratedParentUid(parentUid);
          setCloudSyncStatus('synced');
          return;
        }

        // Cloud family exists with children
        const localHasNewGuestData =
          !alreadyLinkedThisBrowser && hasMeaningfulGuestProgress(localFamily.children);

        if (localHasNewGuestData) {
          setPendingMerge({
            parentUid,
            parentEmail,
            cloudChildren: snapshot.children,
            cloudActiveChildId: snapshot.activeChildId,
            guestChildren: localFamily.children,
          });
          setCloudSyncStatus('synced');
          return;
        }

        // Cleanly hydrate from cloud family
        const nextActiveId =
          snapshot.activeChildId && snapshot.children.some((c) => c.id === snapshot.activeChildId)
            ? snapshot.activeChildId
            : snapshot.children[0].id;

        lastSyncedFingerprintsRef.current.clear();
        snapshot.children.forEach((child) => {
          lastSyncedFingerprintsRef.current.set(child.id, buildChildSyncFingerprint(child));
        });

        setFamily((prev) => {
          const prevById = new Map(prev.children.map((c) => [c.id, c]));
          return {
            ...prev,
            activeChildId: nextActiveId,
            children: snapshot.children.map((c) => ({
              ...c,
              notifications: prevById.get(c.id)?.notifications ?? c.notifications,
            })),
          };
        });
        writeSyncedParentUid(parentUid);
        setPendingMerge(null);
        setHydratedParentUid(parentUid);
        setCloudSyncStatus('synced');
      } catch {
        if (cancelled) return;
        setCloudSyncStatus('error');
        setCloudSyncError(
          'Could not connect to cloud family sync right now. Changes stay saved on this device.'
        );
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [authReady, verifiedParentUser?.uid, verifiedParentUser?.email]);

  // Live subscription to cloud family children once hydrated
  useEffect(() => {
    if (!hydratedParentUid || pendingMerge) return;

    const unsubscribe = subscribeCloudChildren(
      hydratedParentUid,
      (cloudChildren) => {
        if (cloudChildren.length === 0) return;

        cloudChildren.forEach((child) => {
          lastSyncedFingerprintsRef.current.set(child.id, buildChildSyncFingerprint(child));
        });

        setFamily((prev) => {
          const prevById = new Map(prev.children.map((c) => [c.id, c]));
          const mergedChildren = cloudChildren.map((c) => ({
            ...c,
            notifications: prevById.get(c.id)?.notifications ?? c.notifications,
          }));
          const nextActiveId = mergedChildren.some((c) => c.id === prev.activeChildId)
            ? prev.activeChildId
            : mergedChildren[0].id;

          // Skip state churn if fingerprints and active ID match exactly
          const unchanged =
            prev.activeChildId === nextActiveId &&
            prev.children.length === mergedChildren.length &&
            prev.children.every(
              (child, idx) =>
                buildChildSyncFingerprint(child) ===
                buildChildSyncFingerprint(mergedChildren[idx])
            );
          if (unchanged) return prev;

          return {
            ...prev,
            activeChildId: nextActiveId,
            children: mergedChildren,
          };
        });
        setCloudSyncStatus('synced');
      },
      () => {
        setCloudSyncStatus('error');
      }
    );

    return unsubscribe;
  }, [hydratedParentUid, pendingMerge]);

  // Debounced cloud sync of active child progress (1.5s, skipping no-op writes)
  useEffect(() => {
    if (!hydratedParentUid || pendingMerge) return;

    const fingerprint = buildChildSyncFingerprint(activeChild);
    if (lastSyncedFingerprintsRef.current.get(activeChild.id) === fingerprint) {
      return;
    }

    if (syncDebounceTimerRef.current !== null) {
      window.clearTimeout(syncDebounceTimerRef.current);
    }

    const childSnapshot = activeChild;
    const parentUid = hydratedParentUid;

    syncDebounceTimerRef.current = window.setTimeout(async () => {
      syncDebounceTimerRef.current = null;
      setCloudSyncStatus('syncing');
      try {
        await updateCloudChildProfile(parentUid, childSnapshot);
        lastSyncedFingerprintsRef.current.set(childSnapshot.id, fingerprint);
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
      } catch {
        setCloudSyncStatus('error');
        setCloudSyncError('Could not save latest progress to cloud — still saved on this device.');
      }
    }, 1500);

    return () => {
      if (syncDebounceTimerRef.current !== null) {
        window.clearTimeout(syncDebounceTimerRef.current);
        syncDebounceTimerRef.current = null;
      }
    };
  }, [hydratedParentUid, pendingMerge, activeChild]);

  // Subscribe to Active School Sponsors
  useEffect(() => {
    if (!authReady) return;
    setSponsorsLoading(true);
    const unsubscribe = subscribeActiveSponsors(
      (items) => {
        setFirestoreSponsors(items);
        setSponsorsLoading(false);
      },
      () => {
        setSponsorsLoading(false);
      }
    );
    return unsubscribe;
  }, [authReady]);

  const visibleSponsors =
    firestoreSponsors.length > 0 ? firestoreSponsors : STARTER_SPONSOR_PROGRAMS;

  const navigateToAdmin = () => {
    stopKidVoice();
    setSelectedSponsor(null);
    if (!/^\/admin\/?$/i.test(window.location.pathname)) {
      window.history.pushState({}, '', '/admin');
    }
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToHome = () => {
    if (/^\/admin\/?$/i.test(window.location.pathname)) {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Keep the shared human neural voice persona synced to the active Girl or Boy Explorer
  useEffect(() => {
    setActiveBuddyVoiceStyle(state.characterLook.style);
  }, [state.characterLook.style]);

  const isHome = activeTab === 'home';
  const welcomeAvatarOpen = !isAdminRoute && isHome && !state.hasChosenAvatar;

  // Lock background page scroll on mobile & desktop whenever any modal or drawer is open
  const anyOverlayOpen = Boolean(
    !isAdminRoute &&
      (welcomeAvatarOpen ||
        activeLesson ||
        activeExam ||
        searchModalOpen ||
        notificationsOpen ||
        mobileMenuOpen ||
        badgesModalState.open ||
        supportModalState.open ||
        familyModalState.open ||
        selectedSponsor)
  );
  useEffect(() => {
    if (!anyOverlayOpen) return;
    stopKidVoice();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyOverlayOpen]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setPixelSoundEnabled(next);
    if (!next) {
      stopKidVoice();
    } else {
      playPixelClick();
    }
  };

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const handleSelectSubject = (subject: SubjectKey) => {
    setActiveSubject(subject);
    setActiveTab('learn');
  };

  const handleStepProgress = (lessonId: string, completedStepCount: number) => {
    const lesson = LESSONS_CATALOG.find((l) => l.id === lessonId);
    if (!lesson) return;

    updateActiveChild((prev) => {
      const currentDone = prev.lessonProgress[lessonId] ?? 0;
      const bounded = Math.max(0, Math.min(lesson.totalSteps, completedStepCount));
      const nextDone = Math.max(currentDone, bounded);
      if (nextDone === currentDone) return prev;

      const nextProgress = {
        ...prev.lessonProgress,
        [lessonId]: nextDone,
      };
      const nextUnlocked = computeUnlockedBadges(
        nextProgress,
        prev.totalLessonsCompleted,
        prev.streakDays,
        prev.unlockedBadgeIds
      );

      return {
        ...prev,
        lessonProgress: nextProgress,
        unlockedBadgeIds: nextUnlocked,
      };
    });
  };

  const handleCompleteLesson = (lessonId: string) => {
    const lesson = LESSONS_CATALOG.find((l) => l.id === lessonId);
    if (!lesson) return;

    updateActiveChild((prev) => {
      const currentDone = prev.lessonProgress[lessonId] ?? 0;
      const alreadyCompleted = currentDone >= lesson.totalSteps;
      const nextProgress = {
        ...prev.lessonProgress,
        [lessonId]: lesson.totalSteps,
      };

      const nextTotalLessons = alreadyCompleted
        ? prev.totalLessonsCompleted
        : prev.totalLessonsCompleted + 1;
      const nextDaily = alreadyCompleted
        ? prev.dailyGoalCompleted
        : Math.min(prev.dailyGoalTarget, prev.dailyGoalCompleted + 1);
      const nextWeekly = alreadyCompleted
        ? prev.weeklyChallengeCompleted
        : Math.min(prev.weeklyChallengeTarget, prev.weeklyChallengeCompleted + 1);
      const awardedCoins = alreadyCompleted ? 5 : lesson.coinReward;
      const nextLevel = Math.max(1, 1 + Math.floor(nextTotalLessons / 3));

      const nextUnlocked = computeUnlockedBadges(
        nextProgress,
        nextTotalLessons,
        prev.streakDays,
        prev.unlockedBadgeIds
      );

      return {
        ...prev,
        level: nextLevel,
        levelTitle: formatLevelTitle(nextLevel),
        coins: Math.min(999_999, prev.coins + awardedCoins),
        dailyGoalCompleted: nextDaily,
        totalLessonsCompleted: nextTotalLessons,
        weeklyChallengeCompleted: nextWeekly,
        lessonProgress: nextProgress,
        unlockedBadgeIds: nextUnlocked,
        notifications: [
          {
            id: nextNotificationId('n'),
            title: alreadyCompleted
              ? `${lesson.title} Practice Bonus!`
              : `${lesson.title} Completed!`,
            message: alreadyCompleted
              ? `Great review! Earned +${awardedCoins} bonus Gold Coins.`
              : `Earned +${awardedCoins} Gold Coins (${lesson.totalSteps}/${lesson.totalSteps} steps).`,
            timeAgo: 'Just now',
            read: false,
          },
          ...prev.notifications.slice(0, 6),
        ],
      };
    });
  };

  const handleAwardGameCoins = (coins: number, gameName: string) => {
    const safeCoins = Number.isFinite(coins) ? Math.min(100, Math.floor(coins)) : 0;
    if (safeCoins <= 0) return;
    const cleanGameName = gameName.trim().slice(0, 48) || 'Arcade';
    updateActiveChild((prev) => ({
      ...prev,
      coins: Math.min(999_999, prev.coins + safeCoins),
      notifications: [
        {
          id: nextNotificationId('g'),
          title: `${cleanGameName} Victory!`,
          message: `Awesome play! You won +${safeCoins} Gold Coins.`,
          timeAgo: 'Just now',
          read: false,
        },
        ...prev.notifications.slice(0, 6),
      ],
    }));
  };

  const handleMarkAllRead = () => {
    updateActiveChild((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleUpdateProfile = (studentName: string, favoriteSubject: SubjectKey) => {
    const cleanName =
      studentName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax) || INITIAL_GNOSIS_STATE.studentName;
    updateActiveChild((prev) => ({
      ...prev,
      studentName: cleanName,
      favoriteSubject,
    }));
  };

  const handleChangeStudentName = (studentName: string) => {
    const cleanName =
      studentName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax) || INITIAL_GNOSIS_STATE.studentName;
    updateActiveChild((prev) =>
      prev.studentName === cleanName
        ? prev
        : {
            ...prev,
            studentName: cleanName,
          }
    );
  };

  const handleUpdateCharacterLook = (characterLook: CharacterLook) => {
    updateActiveChild((prev) => {
      if (prev.avatarLocked && characterLook.style !== prev.characterLook.style) {
        return prev;
      }
      return {
        ...prev,
        characterLook,
        hasChosenAvatar: true,
        avatarLocked: true,
      };
    });
  };

  const handleCompleteWelcomeAvatar = (
    style: CharacterStyle,
    optionalName: string,
    startingSubject: SubjectKey,
    grade: GradeLevel
  ) => {
    const cleanName = optionalName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax);
    const preferredOutfit =
      BUDDY_OUTFITS.find((o) => o.id === `${style}-sit`) ??
      BUDDY_OUTFITS.find((o) => o.style === style) ??
      BUDDY_OUTFITS[0];

    updateActiveChild((prev) => ({
      ...prev,
      studentName: cleanName || prev.studentName,
      grade,
      favoriteSubject: startingSubject,
      hasChosenAvatar: true,
      avatarLocked: true,
      characterLook: {
        ...prev.characterLook,
        style,
        outfitId: preferredOutfit.id,
      },
    }));
    setActiveSubject(startingSubject);
    setActiveTab('learn');
  };

  const handleSkipWelcomeAvatar = () => {
    updateActiveChild((prev) => ({
      ...prev,
      hasChosenAvatar: true,
    }));
  };

  // Multi-Child Family Actions
  const handleOpenFamilySwitcher = (startInManage = false) => {
    setFamilyModalState({
      open: true,
      initialMode: startInManage ? 'manage' : 'switch',
    });
  };

  const handleSelectChild = (childId: string) => {
    const target = family.children.find((c) => c.id === childId);
    if (!target) return;
    stopKidVoice();
    setActiveLesson(null);
    setActiveExam(null);
    setFamily((prev) =>
      prev.activeChildId === childId ? prev : { ...prev, activeChildId: childId }
    );
    setActiveSubject(target.favoriteSubject);

    if (hydratedParentUid && !pendingMerge) {
      void updateCloudActiveChildId(hydratedParentUid, childId).catch(() => {
        // Local active child still persisted cleanly
      });
    }
  };

  const handleAddChild = async (input: {
    studentName: string;
    grade: GradeLevel;
    style: CharacterStyle;
    favoriteSubject: SubjectKey;
  }) => {
    if (familyRef.current.children.length >= MAX_FAMILY_CHILDREN) {
      throw new Error(`Families can have up to ${MAX_FAMILY_CHILDREN} child profiles.`);
    }
    const newChild = createFreshChildProfile({
      studentName: input.studentName,
      grade: input.grade,
      style: input.style,
      favoriteSubject: input.favoriteSubject,
      hasChosenAvatar: true,
      avatarLocked: true,
    });

    setFamily((prev) => {
      if (prev.children.length >= MAX_FAMILY_CHILDREN) return prev;
      return {
        ...prev,
        children: [...prev.children, newChild],
      };
    });

    if (hydratedParentUid && !pendingMerge) {
      setCloudSyncStatus('syncing');
      try {
        await createCloudChildProfile(hydratedParentUid, newChild);
        lastSyncedFingerprintsRef.current.set(newChild.id, buildChildSyncFingerprint(newChild));
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
      } catch {
        setCloudSyncStatus('error');
        setCloudSyncError('Added child locally, but cloud sync failed. Please try again later.');
      }
    }
  };

  const handleUpdateChildDetails = async (
    childId: string,
    updates: { studentName: string; grade: GradeLevel }
  ) => {
    const cleanName =
      updates.studentName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax) ||
      INITIAL_GNOSIS_STATE.studentName;
    let updatedChild: ChildProfile | null = null;

    setFamily((prev) => ({
      ...prev,
      children: prev.children.map((child) => {
        if (child.id !== childId) return child;
        updatedChild = {
          ...child,
          studentName: cleanName,
          grade: updates.grade,
          updatedAt: new Date().toISOString(),
        };
        return updatedChild;
      }),
    }));

    if (updatedChild && hydratedParentUid && !pendingMerge) {
      setCloudSyncStatus('syncing');
      try {
        await updateCloudChildProfile(hydratedParentUid, updatedChild);
        lastSyncedFingerprintsRef.current.set(
          (updatedChild as ChildProfile).id,
          buildChildSyncFingerprint(updatedChild)
        );
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
      } catch {
        setCloudSyncStatus('error');
        setCloudSyncError('Updated locally, but cloud sync encountered an error.');
      }
    }
  };

  const handleDeleteChild = async (childId: string) => {
    const currentChildren = familyRef.current.children;
    if (currentChildren.length <= 1) return;

    const remaining = currentChildren.filter((c) => c.id !== childId);
    const nextActiveId =
      familyRef.current.activeChildId === childId
        ? remaining[0].id
        : familyRef.current.activeChildId;

    setFamily((prev) => {
      if (prev.children.length <= 1) return prev;
      const nextList = prev.children.filter((c) => c.id !== childId);
      const nextId = prev.activeChildId === childId ? nextList[0].id : prev.activeChildId;
      return {
        ...prev,
        activeChildId: nextId,
        children: nextList,
      };
    });

    lastSyncedFingerprintsRef.current.delete(childId);

    if (hydratedParentUid && !pendingMerge) {
      setCloudSyncStatus('syncing');
      try {
        await deleteCloudChildProfile(hydratedParentUid, childId, nextActiveId);
        setCloudSyncStatus('synced');
        setCloudSyncError(null);
      } catch {
        setCloudSyncStatus('error');
        setCloudSyncError('Removed locally, but could not remove from cloud right now.');
      }
    }
  };

  const handleSignInFamilyGoogle = async () => {
    setCloudSyncError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setCloudSyncError('Google sign-in could not complete. Please allow popups and try again.');
    }
  };

  const handleSignOutFamilyGoogle = async () => {
    writeSyncedParentUid(null);
    setHydratedParentUid(null);
    setPendingMerge(null);
    setCloudSyncStatus('guest');
    setCloudSyncError(null);
    lastSyncedFingerprintsRef.current.clear();
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
  };

  const handleResolveFamilyMerge = async (strategy: 'merge' | 'cloud-only') => {
    if (!pendingMerge) return;
    const { parentUid, parentEmail, cloudChildren, cloudActiveChildId, guestChildren } =
      pendingMerge;

    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    try {
      if (strategy === 'merge') {
        const merged = await mergeGuestChildrenIntoCloud({
          parentUid,
          parentEmail,
          guestChildren,
          cloudChildren,
          preferredActiveChildId: familyRef.current.activeChildId,
        });
        lastSyncedFingerprintsRef.current.clear();
        merged.children.forEach((child) => {
          lastSyncedFingerprintsRef.current.set(child.id, buildChildSyncFingerprint(child));
        });
        setFamily((prev) => ({
          ...prev,
          activeChildId: merged.activeChildId,
          children: merged.children,
        }));
      } else {
        const nextActiveId =
          cloudActiveChildId && cloudChildren.some((c) => c.id === cloudActiveChildId)
            ? cloudActiveChildId
            : cloudChildren[0].id;
        lastSyncedFingerprintsRef.current.clear();
        cloudChildren.forEach((child) => {
          lastSyncedFingerprintsRef.current.set(child.id, buildChildSyncFingerprint(child));
        });
        setFamily((prev) => ({
          ...prev,
          activeChildId: nextActiveId,
          children: cloudChildren,
        }));
      }
      writeSyncedParentUid(parentUid);
      setPendingMerge(null);
      setHydratedParentUid(parentUid);
      setCloudSyncStatus('synced');
    } catch {
      setCloudSyncStatus('error');
      setCloudSyncError('Could not complete cloud family merge. Please try again.');
    }
  };

  const openSupportPortal = (initialTab: ParentPortalTab = 'support') => {
    setSupportModalState({
      open: true,
      initialTab,
      pendingStripeSessionId: null,
      stripeCanceledNotice: false,
    });
  };

  const handleOpenLesson = (lesson: LessonItem) => {
    setActiveLesson(lesson);
  };

  const handleStartExam = (subject: SubjectKey, grade: GradeLevel) => {
    setActiveExam({ subject, grade });
  };

  const handleRecordPayment = ({
    receipt,
  }: {
    receipt: SupporterReceipt;
    entitlement: ParentPassEntitlement | null;
  }) => {
    setFamily((prev) => {
      const existingIdx = prev.supporterReceipts.findIndex((r) => r.reference === receipt.reference);
      const nextReceipts =
        existingIdx >= 0
          ? prev.supporterReceipts.map((r, i) => (i === existingIdx ? receipt : r))
          : [receipt, ...prev.supporterReceipts].slice(0, 20);

      const providerLabel = receipt.provider === 'stripe' ? 'Stripe' : 'Paystack';
      const freq = receipt.frequency === 'monthly' ? 'monthly' : 'one_time';
      const formattedAmt = formatSupportAmount(receipt.amountSubunit, receipt.currency, freq);

      const current = getActiveChildProfile(prev);
      const nextChildren = prev.children.map((c) =>
        c.id === current.id
          ? {
              ...c,
              notifications: [
                {
                  id: nextNotificationId('pay'),
                  title:
                    freq === 'monthly'
                      ? 'Thank You, Monthly Supporter!'
                      : 'Thank You, Lumo Supporter!',
                  message: `Verified ${formattedAmt} ${providerLabel} ${
                    freq === 'monthly' ? 'monthly supporter plan' : 'support receipt'
                  } saved on this device.`,
                  timeAgo: 'Just now',
                  read: false,
                },
                ...c.notifications.slice(0, 6),
              ],
            }
          : c
      );

      return {
        ...prev,
        supporterReceipts: nextReceipts,
        children: nextChildren,
      };
    });
  };

  const handleUpdateReceiptSubscription = (
    reference: string,
    patch: {
      subscriptionId?: string;
      subscriptionStatus?: SubscriptionStatus;
      currentPeriodEnd?: string | null;
    }
  ) => {
    setFamily((prev) => ({
      ...prev,
      supporterReceipts: prev.supporterReceipts.map((r) =>
        r.reference === reference
          ? {
              ...r,
              subscriptionId: patch.subscriptionId ?? r.subscriptionId,
              subscriptionStatus: patch.subscriptionStatus ?? r.subscriptionStatus,
              currentPeriodEnd:
                patch.currentPeriodEnd !== undefined ? patch.currentPeriodEnd : r.currentPeriodEnd,
            }
          : r
      ),
    }));
  };

  const handleMarkRefunded = (
    reference: string,
    status: TransactionStatus,
    requestedAt?: string
  ) => {
    setFamily((prev) => {
      const current = getActiveChildProfile(prev);
      return {
        ...prev,
        supporterReceipts: prev.supporterReceipts.map((r) =>
          r.reference === reference
            ? { ...r, status, refundRequestedAt: requestedAt ?? r.refundRequestedAt }
            : r
        ),
        children: prev.children.map((c) =>
          c.id === current.id
            ? {
                ...c,
                notifications: [
                  {
                    id: nextNotificationId('ref'),
                    title:
                      status === 'reversal_pending'
                        ? 'Refund Queued'
                        : 'Transaction Refunded',
                    message: `Reference ${reference} marked as ${
                      status === 'reversal_pending' ? 'refund pending' : 'refunded'
                    }.`,
                    timeAgo: 'Just now',
                    read: false,
                  },
                  ...c.notifications.slice(0, 6),
                ],
              }
            : c
        ),
      };
    });
  };

  // Resets only the active child's progress so siblings remain intact
  const handleResetProgress = () => {
    stopKidVoice();
    setActiveLesson(null);
    setActiveExam(null);
    setSearchModalOpen(false);
    setNotificationsOpen(false);
    setMobileMenuOpen(false);
    setBadgesModalState({ open: false, selectedBadgeId: null });
    setSupportModalState({ open: false, initialTab: 'support' });
    setActiveSubject('math');

    updateActiveChild((prev) =>
      createFreshChildProfile({
        id: prev.id,
        grade: prev.grade,
        hasChosenAvatar: false,
        avatarLocked: false,
      })
    );
    setActiveTab('home');
  };

  if (isAdminRoute) {
    return (
      <AdminConsoleErrorBoundary onExitAdmin={navigateToHome}>
        <SuperAdminConsole
          user={firebaseUser}
          authReady={authReady}
          onExitAdmin={navigateToHome}
        />
      </AdminConsoleErrorBoundary>
    );
  }

  return (
    <div className="relative isolate text-ink font-body min-h-[100dvh] flex flex-col overflow-x-hidden">
      {/* Fixed full-bleed Lumo enchanted firefly forest backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#0A160B]"
      >
        <img
          src={GNOSIS_IMAGES.pageBackground}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="w-full h-full object-cover object-[56%_center] md:object-center"
        />
      </div>

      <div className="relative z-10 w-full max-w-[1536px] mx-auto flex-1 flex flex-col">
        <div className="flex flex-1 min-w-0">
          <NavigationShell
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            studentName={state.studentName}
            grade={state.grade}
            levelTitle={state.levelTitle}
            childCount={family.children.length}
            characterLook={state.characterLook}
            stretchToRow={isHome}
            sponsors={visibleSponsors}
            sponsorsLoading={sponsorsLoading}
            onSelectSponsor={setSelectedSponsor}
            onOpenFamilySwitcher={() => handleOpenFamilySwitcher(false)}
          />

          {/* Main Responsive Workspace Container across Mobile, Phablet, Tablet & Desktop */}
          <div
            className={`flex-1 min-w-0 flex justify-center items-stretch ${
              isHome
                ? 'pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-5 pt-3.5 sm:pt-4 pb-5 md:px-6 md:pt-6 md:pb-6 lg:px-7 lg:pt-7 xl:px-8 xl:pt-8 xl:pb-6'
                : 'pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-5 pt-3.5 sm:pt-4 pb-[calc(88px+env(safe-area-inset-bottom))] md:p-6 lg:p-7 xl:px-8 xl:pt-8 xl:pb-4'
            }`}
          >
            <div className="w-full max-w-[680px] md:max-w-[1240px] min-w-0 flex flex-col">
              {isHome && (
                <HomeScreen
                  state={state}
                  lessons={LESSONS_CATALOG}
                  unreadCount={unreadCount}
                  soundEnabled={soundEnabled}
                  avatarPaused={anyOverlayOpen}
                  onToggleSound={handleToggleSound}
                  onSelectSubject={handleSelectSubject}
                  onOpenSearchModal={() => setSearchModalOpen(true)}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onOpenMobileMenu={() => setMobileMenuOpen(true)}
                  onGoToRewards={() => setActiveTab('rewards')}
                  onStartExam={handleStartExam}
                  onOpenSupport={() => openSupportPortal('support')}
                />
              )}

              {activeTab === 'learn' && (
                <LearnScreen
                  state={state}
                  lessons={LESSONS_CATALOG}
                  activeSubject={activeSubject}
                  unreadCount={unreadCount}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                  onChangeSubject={setActiveSubject}
                  onBackHome={() => setActiveTab('home')}
                  onOpenLesson={handleOpenLesson}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onGoToRewards={() => setActiveTab('rewards')}
                />
              )}

              {activeTab === 'games' && (
                <GamesScreen
                  state={state}
                  unreadCount={unreadCount}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                  onAwardCoins={handleAwardGameCoins}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onGoToRewards={() => setActiveTab('rewards')}
                />
              )}

              {activeTab === 'rewards' && (
                <RewardsScreen
                  state={state}
                  badges={BADGES_CATALOG}
                  unreadCount={unreadCount}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
                  onBackHome={() => setActiveTab('home')}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onOpenAllBadges={(badgeId) =>
                    setBadgesModalState({ open: true, selectedBadgeId: badgeId ?? null })
                  }
                />
              )}

              {activeTab === 'profile' && (
                <ProfileScreen
                  state={state}
                  unreadCount={unreadCount}
                  soundEnabled={soundEnabled}
                  avatarPaused={anyOverlayOpen}
                  childCount={family.children.length}
                  parentEmail={verifiedParentUser?.email ?? null}
                  onToggleSound={handleToggleSound}
                  onUpdateProfile={handleUpdateProfile}
                  onChangeStudentName={handleChangeStudentName}
                  onUpdateCharacterLook={handleUpdateCharacterLook}
                  onResetProgress={handleResetProgress}
                  onOpenNotifications={() => setNotificationsOpen(true)}
                  onGoToRewards={() => setActiveTab('rewards')}
                  onOpenSupport={() => openSupportPortal('support')}
                  onOpenAdmin={navigateToAdmin}
                  onOpenFamilySwitcher={handleOpenFamilySwitcher}
                />
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Recommended Shelf aligned flush with the left sidebar/rail edge */}
        {isHome && (
          <div className="w-full pl-[max(0.875rem,env(safe-area-inset-left))] pr-[max(0.875rem,env(safe-area-inset-right))] sm:px-5 pb-[calc(88px+env(safe-area-inset-bottom))] md:px-6 md:pb-7 lg:px-7 xl:pl-4 xl:pr-8 xl:pb-8">
            <div className="w-full max-w-[680px] md:max-w-none mx-auto">
              <RecommendedSection
                state={state}
                lessons={LESSONS_CATALOG}
                onOpenLesson={handleOpenLesson}
                onSeeAllLessons={() => setActiveTab('learn')}
              />
            </div>
          </div>
        )}
      </div>

      {/* Interactive Roaming Lumo Firefly Companion */}
      <LumoCursorFirefly />

      {/* Interactive Modals & Drawers */}
      <LessonPlayerModal
        key={activeLesson ? `${activeChild.id}-${activeLesson.id}` : 'closed'}
        lesson={activeLesson}
        currentProgress={activeLesson ? state.lessonProgress[activeLesson.id] ?? 0 : 0}
        onClose={() => setActiveLesson(null)}
        onStepProgress={handleStepProgress}
        onCompleteLesson={handleCompleteLesson}
      />

      <ExamPracticeModal
        key={
          activeExam ? `${activeChild.id}-${activeExam.subject}-${activeExam.grade}` : 'exam-closed'
        }
        subject={activeExam?.subject ?? null}
        grade={activeExam?.grade ?? state.grade}
        lessons={LESSONS_CATALOG}
        onClose={() => setActiveExam(null)}
        onCompleteExam={handleAwardGameCoins}
      />

      <SearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        lessons={LESSONS_CATALOG}
        lessonProgress={state.lessonProgress}
        onOpenLesson={handleOpenLesson}
      />

      <NotificationsModal
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={state.notifications}
        onMarkAllRead={handleMarkAllRead}
      />

      <MobileMenuDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        studentName={state.studentName}
        grade={state.grade}
        levelTitle={state.levelTitle}
        childCount={family.children.length}
        coins={state.coins}
        isSupporter={state.supporterReceipts.some((r) => (r.status ?? 'success') === 'success')}
        onOpenSupport={() => openSupportPortal('support')}
        onOpenFamilySwitcher={() => handleOpenFamilySwitcher(false)}
      />

      <BadgesModal
        isOpen={badgesModalState.open}
        onClose={() => setBadgesModalState({ open: false, selectedBadgeId: null })}
        badges={BADGES_CATALOG}
        unlockedIds={state.unlockedBadgeIds}
        selectedBadgeId={badgesModalState.selectedBadgeId}
      />

      <PaystackSupportModal
        isOpen={supportModalState.open}
        onClose={() =>
          setSupportModalState((prev) => ({
            ...prev,
            open: false,
            pendingStripeSessionId: null,
            stripeCanceledNotice: false,
          }))
        }
        studentName={state.studentName}
        supporterReceipts={state.supporterReceipts}
        initialTab={supportModalState.initialTab}
        pendingStripeSessionId={supportModalState.pendingStripeSessionId ?? null}
        stripeCanceledNotice={Boolean(supportModalState.stripeCanceledNotice)}
        onRecordPayment={handleRecordPayment}
        onMarkRefunded={handleMarkRefunded}
        onUpdateReceiptSubscription={handleUpdateReceiptSubscription}
      />

      <FamilySwitcherModal
        isOpen={familyModalState.open}
        initialMode={familyModalState.initialMode}
        childrenList={family.children}
        activeChildId={activeChild.id}
        parentEmail={verifiedParentUser?.email ?? null}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        pendingMerge={pendingMerge}
        onClose={() => setFamilyModalState((prev) => ({ ...prev, open: false }))}
        onSelectChild={handleSelectChild}
        onAddChild={handleAddChild}
        onUpdateChild={handleUpdateChildDetails}
        onDeleteChild={handleDeleteChild}
        onSignInGoogle={handleSignInFamilyGoogle}
        onSignOutGoogle={handleSignOutFamilyGoogle}
        onResolveMerge={handleResolveFamilyMerge}
      />

      <WelcomeAvatarModal
        isOpen={welcomeAvatarOpen}
        initialStyle={state.characterLook.style}
        initialName={state.studentName}
        initialGrade={state.grade}
        initialSubject={state.favoriteSubject}
        lessons={LESSONS_CATALOG}
        onConfirm={handleCompleteWelcomeAvatar}
        onSkip={handleSkipWelcomeAvatar}
      />

      <SponsorDetailModal
        sponsor={selectedSponsor}
        onClose={() => setSelectedSponsor(null)}
      />
    </div>
  );
}
