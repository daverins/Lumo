import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  CloudOff,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getBuddyPreset, GNOSIS_IMAGES, SUBJECT_META } from '../data/lumoData';
import { CHILD_FIELD_LIMITS, MAX_FAMILY_CHILDREN } from '../services/familyService';
import {
  CharacterStyle,
  ChildProfile,
  GradeLevel,
  SubjectKey,
} from '../types/lumo';
import { getGradeButtonClass } from '../utils/boardThemes';
import { playPixelClick, playPixelCoin } from '../utils/pixelAudio';
import { ClayCoin } from './ClayArtIcons';

export interface PendingFamilyMerge {
  parentUid: string;
  parentEmail: string;
  cloudChildren: ChildProfile[];
  cloudActiveChildId: string | null;
  guestChildren: ChildProfile[];
}

interface FamilySwitcherModalProps {
  isOpen: boolean;
  initialMode: 'switch' | 'manage';
  childrenList: ChildProfile[];
  activeChildId: string;
  parentEmail: string | null;
  cloudSyncStatus: 'guest' | 'syncing' | 'synced' | 'error';
  cloudSyncError: string | null;
  pendingMerge: PendingFamilyMerge | null;
  onClose: () => void;
  onSelectChild: (childId: string) => void;
  onAddChild: (input: {
    studentName: string;
    grade: GradeLevel;
    style: CharacterStyle;
    favoriteSubject: SubjectKey;
  }) => Promise<void> | void;
  onUpdateChild: (
    childId: string,
    updates: { studentName: string; grade: GradeLevel }
  ) => Promise<void> | void;
  onDeleteChild: (childId: string) => Promise<void> | void;
  onSignInGoogle: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onResolveMerge: (strategy: 'merge' | 'cloud-only') => Promise<void>;
}

const GRADES: GradeLevel[] = [3, 4, 5];
const SUBJECTS: SubjectKey[] = ['stories', 'math', 'science', 'arts'];

function createMathChallenge() {
  const a = 4 + Math.floor(Math.random() * 6); // 4..9
  const b = 3 + Math.floor(Math.random() * 7); // 3..9
  return { a, b, answer: a * b };
}

function ChildMiniPortrait({ child }: { child: ChildProfile }) {
  const preset = getBuddyPreset(child.characterLook.outfitId, child.characterLook.style);
  const src = preset.avatarImage ?? preset.image;
  const isTransparent = !preset.avatarImage && Boolean(preset.isTransparent);

  return (
    <div
      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-[18px] overflow-hidden border-[1.5px] border-white/25 shrink-0 ${
        isTransparent
          ? 'bg-white/10 flex items-end justify-center pt-0.5'
          : 'bg-purple-soft'
      }`}
    >
      <img
        src={src}
        alt={`${child.studentName}'s 3D explorer buddy`}
        referrerPolicy="no-referrer"
        className={
          isTransparent
            ? 'w-full h-full object-contain'
            : 'w-full h-full object-cover object-top'
        }
      />
    </div>
  );
}

export function FamilySwitcherModal({
  isOpen,
  initialMode,
  childrenList,
  activeChildId,
  parentEmail,
  cloudSyncStatus,
  cloudSyncError,
  pendingMerge,
  onClose,
  onSelectChild,
  onAddChild,
  onUpdateChild,
  onDeleteChild,
  onSignInGoogle,
  onSignOutGoogle,
  onResolveMerge,
}: FamilySwitcherModalProps) {
  const [view, setView] = useState<'switch' | 'gate' | 'manage'>('switch');
  const [gateUnlocked, setGateUnlocked] = useState(false);
  const [challenge, setChallenge] = useState(createMathChallenge);
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  // Add Child Form
  const [newName, setNewName] = useState('');
  const [newGrade, setNewGrade] = useState<GradeLevel>(4);
  const [newStyle, setNewStyle] = useState<CharacterStyle>('girl');
  const [newSubject, setNewSubject] = useState<SubjectKey>('stories');
  const [addError, setAddError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Edit / Delete inline states
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editGrade, setEditGrade] = useState<GradeLevel>(3);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setGateUnlocked(false);
    setChallenge(createMathChallenge());
    setGateAnswer('');
    setGateError(null);
    setAddError(null);
    setFeedbackMessage(null);
    setEditingChildId(null);
    setConfirmDeleteId(null);
    setNewName('');
    // Suggest a different grade from the first child for convenience
    const activeChild = childrenList.find((c) => c.id === activeChildId);
    setNewGrade(activeChild?.grade === 3 ? 4 : activeChild?.grade === 4 ? 5 : 3);
    setView(initialMode === 'manage' ? 'gate' : 'switch');
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playPixelClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const openManageView = () => {
    playPixelClick();
    setGateError(null);
    if (gateUnlocked) {
      setView('manage');
    } else {
      setChallenge(createMathChallenge());
      setGateAnswer('');
      setView('gate');
    }
  };

  const handleGateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(gateAnswer.trim());
    if (!Number.isFinite(numeric) || numeric !== challenge.answer) {
      setGateError('Not quite right — try the multiplication again.');
      return;
    }
    playPixelClick();
    setGateError(null);
    setGateUnlocked(true);
    setView('manage');
  };

  const handleStartEdit = (child: ChildProfile) => {
    playPixelClick();
    setConfirmDeleteId(null);
    setEditingChildId(child.id);
    setEditName(child.studentName);
    setEditGrade(child.grade);
  };

  const handleSaveEdit = async (childId: string) => {
    const cleanName = editName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax);
    if (!cleanName) return;
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onUpdateChild(childId, { studentName: cleanName, grade: editGrade });
      playPixelCoin();
      setEditingChildId(null);
      setFeedbackMessage(`Updated ${cleanName} to Grade ${editGrade}.`);
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmDelete = async (child: ChildProfile) => {
    if (childrenList.length <= 1) return;
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onDeleteChild(child.id);
      playPixelClick();
      setConfirmDeleteId(null);
      if (editingChildId === child.id) setEditingChildId(null);
      setFeedbackMessage(`Removed ${child.studentName} from this family.`);
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim().slice(0, CHILD_FIELD_LIMITS.nameMax);
    if (!cleanName) {
      setAddError('Please enter a name for this child.');
      return;
    }
    if (childrenList.length >= MAX_FAMILY_CHILDREN) {
      setAddError(`Families can have up to ${MAX_FAMILY_CHILDREN} child profiles.`);
      return;
    }
    setAddError(null);
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onAddChild({
        studentName: cleanName,
        grade: newGrade,
        style: newStyle,
        favoriteSubject: newSubject,
      });
      playPixelCoin();
      setNewName('');
      setFeedbackMessage(`Added ${cleanName} (Grade ${newGrade})! Tap their card anytime to switch.`);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Could not add child profile.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleGoogleSignInClick = async () => {
    playPixelClick();
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onSignInGoogle();
    } finally {
      setBusyAction(false);
    }
  };

  const handleGoogleSignOutClick = async () => {
    playPixelClick();
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onSignOutGoogle();
      setFeedbackMessage('Signed out. Local guest profiles remain available on this device.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleMergeChoice = async (strategy: 'merge' | 'cloud-only') => {
    playPixelClick();
    setBusyAction(true);
    setFeedbackMessage(null);
    try {
      await onResolveMerge(strategy);
      playPixelCoin();
      setFeedbackMessage(
        strategy === 'merge'
          ? 'Local and cloud child profiles are now merged under your Google account.'
          : 'Switched to your saved Google cloud family profiles.'
      );
    } finally {
      setBusyAction(false);
    }
  };

  const syncSummary = parentEmail
    ? cloudSyncStatus === 'syncing'
      ? `Syncing · ${parentEmail}`
      : cloudSyncStatus === 'error'
        ? `Sync paused · ${parentEmail}`
        : `Synced · ${parentEmail}`
    : 'Guest mode · Saved on this device';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lumo-family-modal-title"
      onClick={() => {
        playPixelClick();
        onClose();
      }}
      className="fixed inset-0 z-50 bg-[#040B05]/74 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[640px] max-h-[90dvh] rounded-[28px] sm:rounded-[34px] border-[1.5px] border-white/22 bg-gradient-to-br from-[#132615]/92 via-[#0B170D]/90 to-[#18220E]/92 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_24px_60px_rgba(0,0,0,0.58)] flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-white/12 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {view !== 'switch' ? (
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  setView('switch');
                }}
                aria-label="Back to Who's Learning"
                className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4.5 h-4.5 text-ink" />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-[14px] bg-[#A6DC4A]/20 border border-[#C6EA72]/40 flex items-center justify-center text-[#C6EA72] shrink-0">
                <Users className="w-5 h-5" strokeWidth={2.4} />
              </div>
            )}
            <div className="min-w-0">
              <h2
                id="lumo-family-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-ink leading-tight truncate"
              >
                {view === 'switch'
                  ? "Who's Learning?"
                  : view === 'gate'
                    ? 'Grown-Up Check'
                    : 'Manage Family & Cloud Sync'}
              </h2>
              <p className="text-xs font-semibold text-ink-muted truncate mt-0.5">
                {view === 'switch'
                  ? 'Tap a child to switch grade, coins, and lessons'
                  : view === 'gate'
                    ? 'Quick parent verification before editing kids or sync'
                    : `${childrenList.length} of ${MAX_FAMILY_CHILDREN} child profiles · One parent email`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onClose();
            }}
            aria-label="Close family dialog"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4.5 h-4.5 text-ink" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {view === 'switch' && (
            <>
              {pendingMerge && (
                <div className="rounded-[20px] border border-[#FFCB5C]/45 bg-[#2B1F09]/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-[#FFE099]">
                      Finish linking your cloud family
                    </div>
                    <p className="text-xs font-medium text-ink-muted mt-0.5">
                      Choose whether to merge this device&apos;s child profiles with{' '}
                      {pendingMerge.parentEmail}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openManageView}
                    className="clay-btn-amber min-h-[40px] px-4 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Choose Sync Option
                  </button>
                </div>
              )}

              {/* Child Switcher Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {childrenList.map((child) => {
                  const isActive = child.id === activeChildId;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => {
                        playPixelClick();
                        onSelectChild(child.id);
                        onClose();
                      }}
                      className={`group relative rounded-[24px] border-[1.5px] p-3.5 flex items-center gap-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72] ${
                        isActive
                          ? 'border-[#C6EA72] bg-gradient-to-br from-[#223514]/82 via-[#152512]/78 to-[#111E13]/82 shadow-[0_0_0_2px_rgba(198,234,114,0.28),0_12px_26px_rgba(0,0,0,0.34)]'
                          : 'border-white/16 bg-white/6 hover:bg-white/11 hover:border-white/30'
                      }`}
                    >
                      <ChildMiniPortrait child={child} />
                      <div className="min-w-0 flex-1 pr-6">
                        <div className="font-display text-base font-bold text-ink truncate">
                          {child.studentName}
                        </div>
                        <div className="text-xs font-semibold text-[#D9F58C] mt-0.5 truncate">
                          Grade {child.grade} · Level {child.level}
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted tabular-nums">
                          <ClayCoin size={16} />
                          <span>{child.coins}</span>
                          <span>·</span>
                          <span>{child.totalLessonsCompleted} lessons</span>
                        </div>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                          isActive
                            ? 'bg-[#A6DC4A] border-[#E4FFAA] text-[#0E1E09]'
                            : 'bg-white/6 border-white/18 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sync Summary & Grown-Up Manage Action */}
              <div className="pt-2 border-t border-white/12 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted min-w-0">
                  {parentEmail ? (
                    <Cloud className="w-4 h-4 text-[#C6EA72] shrink-0" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-ink-subtle shrink-0" />
                  )}
                  <span className="truncate">{syncSummary}</span>
                </div>

                <button
                  type="button"
                  onClick={openManageView}
                  className="clay-btn-purple min-h-[44px] px-4 py-2 text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Manage Family &amp; Sync</span>
                </button>
              </div>
            </>
          )}

          {view === 'gate' && (
            <form onSubmit={handleGateSubmit} className="flex flex-col gap-4">
              <div className="rounded-[22px] border border-white/14 bg-white/6 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-display font-bold text-ink">
                    <ShieldCheck className="w-4.5 h-4.5 text-[#C6EA72]" />
                    <span>Solve to manage children &amp; grades</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playPixelClick();
                      setChallenge(createMathChallenge());
                      setGateAnswer('');
                      setGateError(null);
                    }}
                    className="text-xs font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>New Question</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="font-mono text-lg font-bold text-[#D9F58C] bg-[#0B180D]/80 border border-white/14 rounded-[16px] px-4 py-2.5 text-center tabular-nums shrink-0">
                    {challenge.a} × {challenge.b} = ?
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    autoFocus
                    value={gateAnswer}
                    onChange={(e) => {
                      setGateAnswer(e.target.value);
                      if (gateError) setGateError(null);
                    }}
                    placeholder="Type answer"
                    aria-label="Multiplication answer"
                    className="flex-1 h-12 px-4 clay-inset text-base font-bold text-ink focus:outline-none focus:border-[#C6EA72]/70"
                  />
                </div>

                {gateError && (
                  <p className="text-xs font-semibold text-[#FF9BC8]">{gateError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    setView('switch');
                  }}
                  className="clay-btn-white min-h-[44px] px-4 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="clay-btn-purple min-h-[44px] px-5 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                >
                  Unlock Family Manager
                </button>
              </div>
            </form>
          )}

          {view === 'manage' && (
            <>
              {feedbackMessage && (
                <div className="rounded-[18px] border border-[#C6EA72]/40 bg-[#1B2E12]/75 px-4 py-2.5 text-xs font-semibold text-[#E3F99F]">
                  {feedbackMessage}
                </div>
              )}

              {cloudSyncError && (
                <div className="rounded-[18px] border border-[#FF9BC8]/45 bg-[#361324]/75 px-4 py-2.5 text-xs font-semibold text-[#FFD0E8]">
                  {cloudSyncError}
                </div>
              )}

              {/* Pending Guest-to-Cloud Merge Banner */}
              {pendingMerge && (
                <section className="rounded-[22px] border-[1.5px] border-[#FFCB5C]/50 bg-[#2C200B]/75 p-4 flex flex-col gap-3">
                  <div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#FFE2A6]">
                      Merge Local &amp; Cloud Family Profiles?
                    </h3>
                    <p className="text-xs font-medium text-ink-muted mt-1 leading-relaxed">
                      Your Google account ({pendingMerge.parentEmail}) already has{' '}
                      {pendingMerge.cloudChildren.length}{' '}
                      {pendingMerge.cloudChildren.length === 1 ? 'child' : 'children'}, and this
                      device has {pendingMerge.guestChildren.length} local{' '}
                      {pendingMerge.guestChildren.length === 1 ? 'profile' : 'profiles'}.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleMergeChoice('merge')}
                      className="clay-btn-emerald min-h-[42px] px-4 py-2 text-xs whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      Merge Both Families
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleMergeChoice('cloud-only')}
                      className="clay-btn-white min-h-[42px] px-4 py-2 text-xs whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      Use Cloud Family Only
                    </button>
                  </div>
                </section>
              )}

              {/* Section 1: Parent Google Cloud Sync */}
              <section className="rounded-[22px] border border-white/14 bg-white/6 p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-[12px] bg-[#A6DC4A]/18 border border-[#C6EA72]/35 flex items-center justify-center text-[#C6EA72] shrink-0 mt-0.5">
                      {cloudSyncStatus === 'syncing' ? (
                        <Loader2 className="w-4.5 h-4.5 animate-spin" />
                      ) : (
                        <Cloud className="w-4.5 h-4.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                        {parentEmail ? 'Parent Cloud Sync Active' : 'Optional Parent Cloud Sync'}
                      </h3>
                      <p className="text-xs font-medium text-ink-muted mt-0.5 leading-relaxed">
                        {parentEmail
                          ? `Signed in as ${parentEmail}. All child profiles sync automatically under this single email.`
                          : 'Use one Google email to back up and sync all your children across devices. Guest mode always stays free locally.'}
                      </p>
                    </div>
                  </div>

                  {parentEmail ? (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleGoogleSignOutClick}
                      className="clay-btn-white min-h-[42px] px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleGoogleSignInClick}
                      className="clay-btn-purple min-h-[42px] px-4 py-2 text-xs inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>Sign in with Google</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Section 2: Current Children List */}
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                    Children in Your Family
                  </h3>
                  <span className="font-mono text-xs font-bold text-ink-muted tabular-nums">
                    {childrenList.length} / {MAX_FAMILY_CHILDREN}
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {childrenList.map((child) => {
                    const isEditing = editingChildId === child.id;
                    const isConfirmingDelete = confirmDeleteId === child.id;
                    const isActive = child.id === activeChildId;

                    return (
                      <div
                        key={child.id}
                        className="rounded-[20px] border border-white/14 bg-[#0D1C10]/70 p-3.5 flex flex-col gap-3"
                      >
                        {isEditing ? (
                          <div className="flex flex-col gap-3">
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <input
                                type="text"
                                maxLength={CHILD_FIELD_LIMITS.nameMax}
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Child name"
                                aria-label="Edit child name"
                                className="flex-1 h-11 px-3.5 clay-inset text-sm font-bold text-ink focus:outline-none focus:border-[#C6EA72]/70"
                              />
                              <div className="flex items-center gap-1.5" role="group" aria-label="Edit child grade">
                                {GRADES.map((g) => (
                                  <button
                                    key={g}
                                    type="button"
                                    aria-pressed={editGrade === g}
                                    onClick={() => {
                                      playPixelClick();
                                      setEditGrade(g);
                                    }}
                                    className={`min-h-[42px] px-3 py-1 text-xs whitespace-nowrap cursor-pointer ${getGradeButtonClass(
                                      g,
                                      editGrade === g
                                    )}`}
                                  >
                                    Grade {g}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingChildId(null)}
                                className="clay-btn-white min-h-[40px] px-3.5 py-1.5 text-xs whitespace-nowrap cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={busyAction || !editName.trim()}
                                onClick={() => handleSaveEdit(child.id)}
                                className="clay-btn-emerald min-h-[40px] px-4 py-1.5 text-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
                              >
                                Save Changes
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <ChildMiniPortrait child={child} />
                              <div className="min-w-0">
                                <div className="font-display text-sm sm:text-base font-bold text-ink truncate">
                                  {child.studentName}
                                </div>
                                <div className="text-xs font-semibold text-ink-muted truncate">
                                  Grade {child.grade} · Level {child.level} · {child.coins} Coins
                                  {isActive ? ' · Active' : ''}
                                </div>
                              </div>
                            </div>

                            {isConfirmingDelete ? (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => handleConfirmDelete(child)}
                                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-pink-clay text-white border border-pink-dark/40 font-display text-xs font-bold whitespace-nowrap cursor-pointer"
                                >
                                  Confirm Remove
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="clay-btn-white min-h-[40px] px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(child)}
                                  aria-label={`Edit ${child.studentName}`}
                                  className="clay-btn-white min-h-[40px] px-3 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={childrenList.length <= 1}
                                  title={
                                    childrenList.length <= 1
                                      ? 'At least one child profile is required'
                                      : `Remove ${child.studentName}`
                                  }
                                  aria-label={`Remove ${child.studentName}`}
                                  onClick={() => {
                                    playPixelClick();
                                    setConfirmDeleteId(child.id);
                                  }}
                                  className="min-h-[40px] w-10 rounded-full border border-white/14 bg-white/6 hover:bg-pink-clay/25 hover:border-pink-clay/45 text-ink-muted hover:text-pink-soft flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section 3: Add Another Child */}
              {childrenList.length < MAX_FAMILY_CHILDREN && (
                <form
                  onSubmit={handleAddSubmit}
                  className="rounded-[22px] border border-[#C6EA72]/28 bg-[#132410]/65 p-4 flex flex-col gap-3.5"
                >
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#C6EA72]" strokeWidth={2.8} />
                    <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                      Add Another Child
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="lumo-add-child-name"
                        className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted"
                      >
                        Child&apos;s Name
                      </label>
                      <input
                        id="lumo-add-child-name"
                        type="text"
                        maxLength={CHILD_FIELD_LIMITS.nameMax}
                        value={newName}
                        onChange={(e) => {
                          setNewName(e.target.value);
                          if (addError) setAddError(null);
                        }}
                        placeholder="e.g. Maya or Leo"
                        className="h-11 px-3.5 clay-inset text-sm font-bold text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-[#C6EA72]/70"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                        Assigned Grade
                      </span>
                      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="New child grade">
                        {GRADES.map((g) => (
                          <button
                            key={g}
                            type="button"
                            aria-pressed={newGrade === g}
                            onClick={() => {
                              playPixelClick();
                              setNewGrade(g);
                            }}
                            className={`min-h-[44px] px-2 py-1 text-xs whitespace-nowrap cursor-pointer ${getGradeButtonClass(
                              g,
                              newGrade === g
                            )}`}
                          >
                            Grade {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                        3D Buddy
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { style: 'girl' as const, label: 'Girl', img: GNOSIS_IMAGES.gnosisGirlWave },
                            { style: 'boy' as const, label: 'Boy', img: GNOSIS_IMAGES.gnosisBoyWave },
                          ] as const
                        ).map((opt) => {
                          const active = newStyle === opt.style;
                          return (
                            <button
                              key={opt.style}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                playPixelClick();
                                setNewStyle(opt.style);
                              }}
                              className={`min-h-[42px] px-2.5 py-1 rounded-full border text-xs font-display font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all ${
                                active
                                  ? 'clay-btn-purple text-white'
                                  : 'clay-btn-white text-ink-muted'
                              }`}
                            >
                              <img
                                src={opt.img}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-6 h-6 rounded-full object-cover object-top border border-white/35"
                              />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted">
                        Favorite Subject
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SUBJECTS.map((subj) => {
                          const active = newSubject === subj;
                          return (
                            <button
                              key={subj}
                              type="button"
                              aria-pressed={active}
                              onClick={() => {
                                playPixelClick();
                                setNewSubject(subj);
                              }}
                              className={`min-h-[38px] px-2 py-1 text-xs whitespace-nowrap cursor-pointer ${
                                active ? 'clay-btn-amber' : 'clay-btn-white text-ink-muted'
                              }`}
                            >
                              {SUBJECT_META[subj].label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {addError && <p className="text-xs font-semibold text-[#FF9BC8]">{addError}</p>}

                  <button
                    type="submit"
                    disabled={busyAction}
                    className="clay-btn-emerald min-h-[44px] px-5 py-2 text-xs sm:text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Add Child Profile</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
