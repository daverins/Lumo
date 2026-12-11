import { Component, ErrorInfo, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  ImagePlus,
  Link2,
  LogOut,
  PauseCircle,
  Plus,
  Save,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { STARTER_SPONSOR_PROGRAMS } from '../data/sponsorDefaults';
import { auth, BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../firebase';
import {
  addAdminMember,
  checkIsSuperAdmin,
  deleteSponsorProgram,
  isBootstrappedOwner,
  isSafeSponsorPosterUrl,
  removeAdminMember,
  saveSponsorProgram,
  seedStarterSponsorPrograms,
  slugifyProgramId,
  SPONSOR_FIELD_LIMITS,
  SponsorProgramDraft,
  subscribeAdminMembers,
  subscribeAllSponsorsForAdmin,
  toggleSponsorProgramActive,
  uploadSponsorCoverPoster,
} from '../services/sponsorService';
import { AdminMember, SponsorProgram } from '../types/lumo';
import { SidebarSponsorCard } from './SidebarSponsorCard';

interface SuperAdminConsoleProps {
  user: User | null;
  authReady: boolean;
  onExitAdmin: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class AdminConsoleErrorBoundary extends Component<
  { children: ReactNode; onExitAdmin: () => void },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected admin console error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AdminConsoleErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex items-center justify-center p-6">
          <div className="clay-card max-w-[520px] w-full p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-amber-dark">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-display text-xl font-bold text-ink">
                Sponsor Console Needs Attention
              </h1>
            </div>
            <p className="text-sm text-ink-muted leading-relaxed break-words">
              {this.state.message}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="clay-btn-purple px-4 py-2 text-sm cursor-pointer"
              >
                Retry Console
              </button>
              <button
                type="button"
                onClick={this.props.onExitAdmin}
                className="clay-btn-white px-4 py-2 text-sm cursor-pointer"
              >
                Back to Lumo
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function createEmptyDraft(nextOrder: number): SponsorProgramDraft {
  return {
    id: `school-program-${Date.now().toString(36)}`,
    schoolName: '',
    programTitle: '',
    tagline: '',
    gradeRange: 'Grades 1–5',
    posterUrl: STARTER_SPONSOR_PROGRAMS[0].posterUrl,
    ctaLabel: 'Explore Program',
    ctaUrl: 'https://',
    active: true,
    sortOrder: Math.max(1, Math.min(99, nextOrder)),
  };
}

function programToDraft(program: SponsorProgram): SponsorProgramDraft {
  return {
    id: program.id,
    schoolName: program.schoolName,
    programTitle: program.programTitle,
    tagline: program.tagline,
    gradeRange: program.gradeRange,
    posterUrl: program.posterUrl,
    ctaLabel: program.ctaLabel,
    ctaUrl: program.ctaUrl,
    active: program.active,
    sortOrder: program.sortOrder,
  };
}

export function SuperAdminConsole({ user, authReady, onExitAdmin }: SuperAdminConsoleProps) {
  const [adminCheckState, setAdminCheckState] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [programs, setPrograms] = useState<SponsorProgram[]>([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isNewMode, setIsNewMode] = useState(true);
  const [draft, setDraft] = useState<SponsorProgramDraft>(() => createEmptyDraft(1));
  const [posterSourceMode, setPosterSourceMode] = useState<'upload' | 'url'>('upload');

  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [authActionBusy, setAuthActionBusy] = useState(false);

  // Bootstrapped Super Admin team manager
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);
  const [showTeamDrawer, setShowTeamDrawer] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasAutoSelectedRef = useRef(false);

  const userUid = user?.uid ?? null;
  const userEmail = user?.email ?? null;
  const ownerAccount = isBootstrappedOwner(user);

  // Verify admin membership whenever signed-in user changes
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setAdminCheckState('denied');
      return;
    }
    let cancelled = false;
    setAdminCheckState('checking');
    checkIsSuperAdmin(user)
      .then((allowed) => {
        if (!cancelled) {
          setAdminCheckState(allowed ? 'allowed' : 'denied');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAdminCheckState('denied');
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to verify Super Admin access.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user, userUid]);

  // Subscribe to all sponsor programs only when verified as Super Admin
  useEffect(() => {
    if (!authReady || adminCheckState !== 'allowed' || !userUid) {
      setPrograms([]);
      setProgramsLoading(false);
      return;
    }
    setProgramsLoading(true);
    const unsub = subscribeAllSponsorsForAdmin(
      (items) => {
        setPrograms(items);
        setProgramsLoading(false);
        if (!hasAutoSelectedRef.current && items.length > 0) {
          hasAutoSelectedRef.current = true;
          setSelectedId(items[0].id);
          setIsNewMode(false);
          setDraft(programToDraft(items[0]));
        }
      },
      (err) => {
        setProgramsLoading(false);
        setFeedback({ type: 'error', text: err.message });
      }
    );
    return unsub;
  }, [authReady, adminCheckState, userUid]);

  // Subscribe to optional additional admin directory if signed in as bootstrapped Super Admin
  useEffect(() => {
    if (!authReady || adminCheckState !== 'allowed' || !ownerAccount) {
      setAdminMembers([]);
      return;
    }
    return subscribeAdminMembers(
      (members) => setAdminMembers(members),
      () => {
        // Ignore non-fatal team list error
      }
    );
  }, [authReady, adminCheckState, ownerAccount]);

  const activeCount = useMemo(() => programs.filter((p) => p.active).length, [programs]);
  const pausedCount = programs.length - activeCount;

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return programs.filter((p) => {
      if (statusFilter === 'active' && !p.active) return false;
      if (statusFilter === 'paused' && p.active) return false;
      if (!q) return true;
      return (
        p.schoolName.toLowerCase().includes(q) ||
        p.programTitle.toLowerCase().includes(q) ||
        p.gradeRange.toLowerCase().includes(q)
      );
    });
  }, [programs, statusFilter, searchQuery]);

  const previewSponsor: SponsorProgram = useMemo(
    () => ({
      id: draft.id.trim() || 'preview-sponsor',
      schoolName: draft.schoolName.trim() || 'Partner School Name',
      programTitle: draft.programTitle.trim() || 'School Program Headline',
      tagline:
        draft.tagline.trim() ||
        'Describe this school program so parents know what young learners will explore.',
      gradeRange: draft.gradeRange.trim() || 'Grades 1–5',
      posterUrl: draft.posterUrl.trim(),
      ctaLabel: draft.ctaLabel.trim() || 'Explore Program',
      ctaUrl: draft.ctaUrl.trim() || 'https://example.org',
      active: draft.active,
      sortOrder: draft.sortOrder,
      updatedByUid: userUid || 'preview',
    }),
    [draft, userUid]
  );

  const handleGoogleSignIn = async () => {
    setAuthActionBusy(true);
    setFeedback(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Google Sign-In did not complete.',
      });
    } finally {
      setAuthActionBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthActionBusy(true);
    try {
      await signOut(auth);
      hasAutoSelectedRef.current = false;
      setFeedback(null);
    } finally {
      setAuthActionBusy(false);
    }
  };

  const handleStartNew = () => {
    setSelectedId(null);
    setIsNewMode(true);
    setConfirmDeleteId(null);
    setFeedback(null);
    setDraft(createEmptyDraft(programs.length + 1));
  };

  const handleSelectProgram = (program: SponsorProgram) => {
    setSelectedId(program.id);
    setIsNewMode(false);
    setConfirmDeleteId(null);
    setFeedback(null);
    setDraft(programToDraft(program));
  };

  const handlePosterFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPoster(true);
    setFeedback(null);
    try {
      const uploadedUrl = await uploadSponsorCoverPoster(file);
      setDraft((prev) => ({ ...prev, posterUrl: uploadedUrl }));
      setFeedback({
        type: 'success',
        text: 'Cover poster uploaded and sized to 3:4. Click Save to publish changes.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not upload cover poster.',
      });
    } finally {
      setUploadingPoster(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const finalId = isNewMode
        ? slugifyProgramId(draft.id || draft.schoolName || draft.programTitle)
        : draft.id;
      const nextDraft: SponsorProgramDraft = { ...draft, id: finalId };
      await saveSponsorProgram(nextDraft, { isNew: isNewMode });
      setDraft(nextDraft);
      setSelectedId(finalId);
      setIsNewMode(false);
      setFeedback({
        type: 'success',
        text: nextDraft.active
          ? 'Sponsor program saved and live in the desktop sidebar carousel.'
          : 'Sponsor program saved as paused draft.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save sponsor program.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (program: SponsorProgram) => {
    setFeedback(null);
    try {
      await toggleSponsorProgramActive(program, !program.active);
      if (selectedId === program.id) {
        setDraft((prev) => ({ ...prev, active: !program.active }));
      }
      setFeedback({
        type: 'success',
        text: `${program.schoolName} ${!program.active ? 'activated' : 'paused'}.`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to update visibility.',
      });
    }
  };

  const handleConfirmDelete = async (programId: string) => {
    setFeedback(null);
    try {
      await deleteSponsorProgram(programId);
      setConfirmDeleteId(null);
      if (selectedId === programId) {
        handleStartNew();
      }
      setFeedback({ type: 'success', text: 'Sponsor program removed.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not delete sponsor program.',
      });
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const added = await seedStarterSponsorPrograms(programs.map((p) => p.id));
      setFeedback({
        type: 'success',
        text:
          added > 0
            ? `Loaded ${added} starter school cover poster program${added === 1 ? '' : 's'} into Firestore.`
            : 'All starter school programs are already loaded.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not seed starter programs.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await addAdminMember(newAdminUid, newAdminEmail, newAdminLabel);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminLabel('');
      setFeedback({ type: 'success', text: 'Admin permission granted.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not add admin user.',
      });
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    setFeedback(null);
    try {
      await removeAdminMember(uid);
      setFeedback({ type: 'success', text: 'Admin permission removed.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Could not remove admin user.',
      });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A160B] text-ink font-body">
      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-white/12 bg-[#0D1B0E]/90 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-[12px] bg-[#1D3217] border border-[#B6DA5E]/40 flex items-center justify-center text-[#DDF59C]">
              <Shield className="w-4.5 h-4.5" />
            </div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-ink whitespace-nowrap">
              Lumo Sponsor Console
            </h1>
          </div>

          <div className="flex items-center gap-2.5 text-xs sm:text-[13px] font-medium text-ink-muted tabular-nums">
            {user && adminCheckState === 'allowed' ? (
              <>
                <span>Active: {activeCount}</span>
                <span aria-hidden="true">·</span>
                <span>Paused: {pausedCount}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[220px]">{userEmail}</span>
              </>
            ) : (
              <span>Super Admin Sponsor & Cover Poster Manager</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="clay-btn-white px-4 py-2 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Lumo</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authActionBusy}
                className="px-4 py-2 rounded-full border border-white/18 bg-white/6 hover:bg-white/12 text-xs sm:text-sm font-display font-semibold text-ink inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {/* Auth Readiness Loading */}
        {(!authReady || (user && adminCheckState === 'checking')) && (
          <div className="max-w-[520px] mx-auto mt-12 rounded-[24px] border border-white/14 bg-[#0F1D11] p-6 flex flex-col gap-3">
            <div className="h-5 w-48 rounded bg-white/10 animate-pulse" />
            <div className="h-4 w-full rounded bg-white/8 animate-pulse" />
            <div className="h-10 w-40 rounded-full bg-white/10 animate-pulse mt-2" />
          </div>
        )}

        {/* Signed Out Gate */}
        {authReady && !user && (
          <section className="max-w-[520px] mx-auto mt-10 rounded-[28px] border border-white/16 bg-[#0F1D11] p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-[16px] bg-[#1E3318] border border-[#B6DA5E]/40 flex items-center justify-center text-[#DDF59C] shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Super Admin Sign-In
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Verified Google account required ({BOOTSTRAPPED_SUPER_ADMIN_EMAIL})
                </p>
              </div>
            </div>

            <p className="text-sm text-ink-muted leading-relaxed">
              Sign in with Google to upload school program cover posters, reorder the desktop sidebar carousel, or update sponsor links in Firestore.
            </p>

            {feedback && (
              <div className="rounded-[16px] border border-pink-clay/40 bg-pink-soft px-4 py-3 text-xs font-semibold text-pink-dark">
                {feedback.text}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authActionBusy}
              className="clay-btn-purple px-5 py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{authActionBusy ? 'Opening Google Sign-In…' : 'Sign in with Google'}</span>
            </button>
          </section>
        )}

        {/* Signed In But Not Authorized */}
        {authReady && user && adminCheckState === 'denied' && (
          <section className="max-w-[560px] mx-auto mt-10 rounded-[28px] border border-amber-clay/35 bg-[#0F1D11] p-6 sm:p-8 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-amber-dark">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="font-display text-xl font-bold text-ink">
                Super Admin Access Required
              </h2>
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              You are currently signed in as{' '}
              <span className="font-semibold text-ink">{userEmail || userUid}</span>, which does not hold Super Admin permissions for sponsor editing.
            </p>
            <div className="rounded-[16px] border border-white/12 bg-[#0A140B] px-4 py-3 text-xs font-mono text-ink-muted break-all">
              Account UID: {userUid}
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authActionBusy}
                className="clay-btn-amber px-4 py-2.5 text-sm cursor-pointer"
              >
                Switch Google Account
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="clay-btn-white px-4 py-2.5 text-sm cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </section>
        )}

        {/* Verified Super Admin Workspace */}
        {authReady && user && adminCheckState === 'allowed' && (
          <div className="flex flex-col gap-6">
            {/* Summary Metrics & Quick Actions */}
            <section className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch">
              <div className="rounded-[20px] border border-white/14 bg-[#0F1D11] px-5 py-4 flex flex-col justify-between">
                <span className="text-xs font-semibold text-ink-muted">Active Sidebar Slots</span>
                <span className="font-display text-2xl font-bold text-emerald-dark tabular-nums mt-1">
                  {activeCount}
                </span>
              </div>
              <div className="rounded-[20px] border border-white/14 bg-[#0F1D11] px-5 py-4 flex flex-col justify-between">
                <span className="text-xs font-semibold text-ink-muted">Paused Drafts</span>
                <span className="font-display text-2xl font-bold text-amber-dark tabular-nums mt-1">
                  {pausedCount}
                </span>
              </div>
              <div className="rounded-[20px] border border-white/14 bg-[#0F1D11] px-5 py-4 flex flex-col justify-between">
                <span className="text-xs font-semibold text-ink-muted">Carousel Rotation</span>
                <span className="font-display text-2xl font-bold text-ink tabular-nums mt-1">
                  6.0s
                </span>
              </div>
              <div className="rounded-[20px] border border-white/14 bg-[#0F1D11] px-5 py-4 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="clay-btn-purple px-4 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Sponsor</span>
                </button>
                {ownerAccount && (
                  <button
                    type="button"
                    onClick={() => setShowTeamDrawer((prev) => !prev)}
                    className="clay-btn-white px-3.5 py-2.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Admins ({adminMembers.length})</span>
                  </button>
                )}
              </div>
            </section>

            {/* Optional Owner-Only Co-Admin Management Panel */}
            {ownerAccount && showTeamDrawer && (
              <section className="rounded-[24px] border border-white/15 bg-[#0F1D11] p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">
                      Super Admin Team Registry
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Your verified email ({BOOTSTRAPPED_SUPER_ADMIN_EMAIL}) is permanently authorized. Grant or revoke additional Firebase Auth UIDs below.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleGrantAdmin} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2.5">
                  <input
                    type="text"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Firebase User UID"
                    className="h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-xs font-mono text-ink"
                  />
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Google email address"
                    className="h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-xs text-ink"
                  />
                  <input
                    type="text"
                    value={newAdminLabel}
                    onChange={(e) => setNewAdminLabel(e.target.value)}
                    placeholder="Role label (e.g., School Partnerships)"
                    className="h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-xs text-ink"
                  />
                  <button
                    type="submit"
                    className="clay-btn-emerald px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Grant Access</span>
                  </button>
                </form>

                {adminMembers.length > 0 && (
                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {adminMembers.map((member) => (
                      <div
                        key={member.uid}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">{member.label}</span>
                          <span aria-hidden="true" className="text-ink-subtle">·</span>
                          <span className="text-ink-muted">{member.email}</span>
                          <span aria-hidden="true" className="text-ink-subtle">·</span>
                          <span className="font-mono text-ink-subtle">{member.uid}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRevokeAdmin(member.uid)}
                          className="text-xs font-semibold text-pink-dark hover:underline cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Status Feedback Banner */}
            {feedback && (
              <div
                role="status"
                className={`rounded-[18px] border px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
                  feedback.type === 'success'
                    ? 'border-emerald-clay/40 bg-emerald-soft text-emerald-dark'
                    : 'border-pink-clay/45 bg-pink-soft text-pink-dark'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Main Two-Column Console Split */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1.25fr] gap-6 items-start">
              {/* Left Column: Sponsor Programs Inventory */}
              <section className="rounded-[24px] border border-white/15 bg-[#0F1D11] p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">
                      School Sponsor Programs
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Select any school program to edit its cover poster or carousel order.
                    </p>
                  </div>

                  {programs.length < STARTER_SPONSOR_PROGRAMS.length && (
                    <button
                      type="button"
                      onClick={handleSeedStarters}
                      disabled={seeding}
                      className="clay-btn-amber px-3.5 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{seeding ? 'Loading…' : 'Load Starter Posters'}</span>
                    </button>
                  )}
                </div>

                {/* Search + Segmented Status Filter */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by school, program, or grade…"
                      className="w-full h-10 pl-10 pr-3 rounded-[14px] border border-white/14 bg-[#081209] text-xs sm:text-sm text-ink"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-[14px] border border-white/12 bg-[#081209] shrink-0">
                    {(['all', 'active', 'paused'] as const).map((tab) => {
                      const active = statusFilter === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setStatusFilter(tab)}
                          className={`px-3 py-1.5 text-xs font-display font-semibold rounded-[10px] capitalize transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#B6DA5E] text-[#0D1A0E]'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {tab}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* List States: Loading / Empty / Rows */}
                {programsLoading ? (
                  <div className="flex flex-col gap-2.5">
                    {[1, 2, 3].map((row) => (
                      <div key={row} className="h-[72px] rounded-[16px] bg-white/6 animate-pulse" />
                    ))}
                  </div>
                ) : filteredPrograms.length === 0 ? (
                  <div className="rounded-[18px] border border-white/10 bg-[#09130A] p-6 text-center flex flex-col items-center gap-3">
                    <GraduationCap className="w-7 h-7 text-ink-subtle" />
                    <div className="text-sm font-semibold text-ink">
                      {programs.length === 0
                        ? 'No custom sponsor programs published yet'
                        : 'No sponsor programs match your filter'}
                    </div>
                    <p className="text-xs text-ink-muted max-w-[340px]">
                      {programs.length === 0
                        ? 'Public desktop sidebars currently display the 3 starter school posters. Load them into Firestore to customize or create a brand-new sponsor slot.'
                        : 'Clear your search text or switch tabs to see all saved school programs.'}
                    </p>
                    {programs.length === 0 && (
                      <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleSeedStarters}
                          disabled={seeding}
                          className="clay-btn-amber px-4 py-2 text-xs cursor-pointer"
                        >
                          {seeding ? 'Loading…' : 'Load 3 Starter Programs'}
                        </button>
                        <button
                          type="button"
                          onClick={handleStartNew}
                          className="clay-btn-purple px-4 py-2 text-xs cursor-pointer"
                        >
                          Create From Scratch
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {filteredPrograms.map((program) => {
                      const isSelected = !isNewMode && selectedId === program.id;
                      const isConfirmingDelete = confirmDeleteId === program.id;
                      return (
                        <div
                          key={program.id}
                          className={`py-3 px-2.5 flex items-center gap-3 transition-colors rounded-[14px] ${
                            isSelected ? 'bg-[#172C19]' : 'hover:bg-white/4'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectProgram(program)}
                            className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="w-11 h-14 rounded-[10px] overflow-hidden border border-white/18 bg-[#122214] shrink-0 flex items-center justify-center">
                              {isSafeSponsorPosterUrl(program.posterUrl) ? (
                                <img
                                  src={program.posterUrl}
                                  alt={program.schoolName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <GraduationCap className="w-4 h-4 text-[#DDF59C]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-sm font-bold text-ink truncate">
                                {program.programTitle}
                              </div>
                              <div className="text-xs text-ink-muted truncate mt-0.5">
                                {program.schoolName} · {program.gradeRange}
                              </div>
                              <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums mt-1">
                                <span className="text-ink-subtle">
                                  Order #{String(program.sortOrder).padStart(2, '0')}
                                </span>
                                <span aria-hidden="true" className="text-ink-subtle">·</span>
                                <span
                                  className={`inline-flex items-center gap-1 font-sans font-semibold ${
                                    program.active ? 'text-emerald-dark' : 'text-amber-dark'
                                  }`}
                                >
                                  {program.active ? (
                                    <>
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Active</span>
                                    </>
                                  ) : (
                                    <>
                                      <PauseCircle className="w-3 h-3" />
                                      <span>Paused</span>
                                    </>
                                  )}
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleQuickToggle(program)}
                              title={program.active ? 'Pause from sidebar' : 'Publish to sidebar'}
                              aria-label={program.active ? 'Pause program' : 'Activate program'}
                              className="w-8 h-8 rounded-[10px] border border-white/14 bg-white/6 hover:border-[#B6DA5E]/50 flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
                            >
                              {program.active ? (
                                <Eye className="w-4 h-4 text-emerald-dark" />
                              ) : (
                                <EyeOff className="w-4 h-4 text-amber-dark" />
                              )}
                            </button>

                            {!isConfirmingDelete ? (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(program.id)}
                                title="Delete sponsor program"
                                aria-label="Delete sponsor program"
                                className="w-8 h-8 rounded-[10px] border border-white/14 bg-white/6 hover:border-pink-clay/50 flex items-center justify-center text-ink-muted hover:text-pink-dark cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDelete(program.id)}
                                  className="px-2.5 py-1 rounded-[10px] bg-pink-clay text-[#1A0A12] text-[11px] font-display font-bold cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded-[10px] border border-white/16 text-[11px] text-ink-muted cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Right Column: Live Sidebar Card Preview + Cover Poster Editor Form */}
              <section className="rounded-[24px] border border-white/15 bg-[#0F1D11] p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink">
                      {isNewMode ? 'Create Sponsor Program' : `Edit Cover Poster · ${draft.id}`}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Upload a new 3:4 school cover poster or paste an HTTPS link, then save to publish.
                    </p>
                  </div>
                </div>

                {/* Top Split inside Editor: Live 220px Desktop Sidebar Preview + Cover Poster Uploader */}
                <div className="grid grid-cols-1 md:grid-cols-[224px_1fr] gap-5 items-start pb-4 border-b border-white/10">
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-ink-muted">
                      Live Sidebar Card Preview
                    </span>
                    <SidebarSponsorCard
                      sponsors={[previewSponsor]}
                      onSelectSponsor={() => {}}
                      previewOnly
                    />
                  </div>

                  <div className="flex flex-col gap-3 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">Cover Poster Source</span>
                      <div className="flex items-center gap-1 p-1 rounded-[12px] border border-white/12 bg-[#081209]">
                        <button
                          type="button"
                          onClick={() => setPosterSourceMode('upload')}
                          className={`px-2.5 py-1 text-[11px] font-display font-semibold rounded-[8px] inline-flex items-center gap-1 cursor-pointer ${
                            posterSourceMode === 'upload'
                              ? 'bg-[#B6DA5E] text-[#0D1A0E]'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          <ImagePlus className="w-3 h-3" />
                          <span>Upload Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPosterSourceMode('url')}
                          className={`px-2.5 py-1 text-[11px] font-display font-semibold rounded-[8px] inline-flex items-center gap-1 cursor-pointer ${
                            posterSourceMode === 'url'
                              ? 'bg-[#B6DA5E] text-[#0D1A0E]'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          <Link2 className="w-3 h-3" />
                          <span>HTTPS Link</span>
                        </button>
                      </div>
                    </div>

                    {posterSourceMode === 'upload' ? (
                      <div className="rounded-[18px] border border-dashed border-[#B6DA5E]/40 bg-[#09140A] p-4 flex flex-col gap-2.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => void handlePosterFileChange(e.target.files?.[0])}
                          className="sr-only"
                          id="sponsor-poster-file-input"
                        />
                        <label
                          htmlFor="sponsor-poster-file-input"
                          className="clay-btn-amber px-4 py-2.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>
                            {uploadingPoster
                              ? 'Optimizing & Uploading Poster…'
                              : 'Choose Cover Poster (PNG, JPG, WebP)'}
                          </span>
                        </label>
                        <p className="text-[11px] text-ink-muted leading-relaxed">
                          Automatically center-crops and optimizes to crisp 3:4 sidebar cover proportions (720×960 WebP) and stores safely via verified admin upload.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="poster-url-input"
                          className="flex items-center justify-between text-xs font-semibold text-ink-muted"
                        >
                          <span>Cover Poster Image URL</span>
                          <span className="font-mono tabular-nums text-[11px]">
                            {draft.posterUrl.length}/{SPONSOR_FIELD_LIMITS.posterUrlMax}
                          </span>
                        </label>
                        <input
                          id="poster-url-input"
                          type="text"
                          maxLength={SPONSOR_FIELD_LIMITS.posterUrlMax}
                          value={draft.posterUrl}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, posterUrl: e.target.value }))
                          }
                          placeholder="https://school-domain.org/cover-poster.jpg"
                          className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-xs font-mono text-ink"
                        />
                      </div>
                    )}

                    {/* Quick Starter Poster Picker */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[11px] font-semibold text-ink-muted">
                        Or Pick a Built-In Starter Poster
                      </span>
                      <div className="flex items-center gap-2">
                        {STARTER_SPONSOR_PROGRAMS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({ ...prev, posterUrl: preset.posterUrl }))
                            }
                            title={`Use ${preset.schoolName} poster`}
                            className={`w-12 h-16 rounded-[10px] overflow-hidden border-2 transition-transform cursor-pointer ${
                              draft.posterUrl === preset.posterUrl
                                ? 'border-[#B6DA5E] scale-105'
                                : 'border-white/15 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={preset.posterUrl}
                              alt={preset.schoolName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sponsor Program Details Form */}
                <form onSubmit={handleSave} className="flex flex-col gap-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="sponsor-school-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>School / Academy Name</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.schoolName.length}/{SPONSOR_FIELD_LIMITS.schoolNameMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-school-input"
                        type="text"
                        required
                        maxLength={SPONSOR_FIELD_LIMITS.schoolNameMax}
                        value={draft.schoolName}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, schoolName: e.target.value }))
                        }
                        placeholder="e.g., Cedarbrook STEM Academy"
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sponsor-program-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>Program Title</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.programTitle.length}/{SPONSOR_FIELD_LIMITS.programTitleMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-program-input"
                        type="text"
                        required
                        maxLength={SPONSOR_FIELD_LIMITS.programTitleMax}
                        value={draft.programTitle}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, programTitle: e.target.value }))
                        }
                        placeholder="e.g., Solar Robotics & Rover Lab"
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm text-ink"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sponsor-tagline-input"
                      className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                    >
                      <span>Program Description (Detail Modal)</span>
                      <span className="font-mono tabular-nums text-[11px]">
                        {draft.tagline.length}/{SPONSOR_FIELD_LIMITS.taglineMax}
                      </span>
                    </label>
                    <textarea
                      id="sponsor-tagline-input"
                      required
                      rows={2}
                      maxLength={SPONSOR_FIELD_LIMITS.taglineMax}
                      value={draft.tagline}
                      onChange={(e) => setDraft((prev) => ({ ...prev, tagline: e.target.value }))}
                      placeholder="Short parent summary of what students learn in this school program."
                      className="w-full px-3.5 py-2.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm text-ink resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label
                        htmlFor="sponsor-grade-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>Grades / Ages</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.gradeRange.length}/{SPONSOR_FIELD_LIMITS.gradeRangeMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-grade-input"
                        type="text"
                        required
                        maxLength={SPONSOR_FIELD_LIMITS.gradeRangeMax}
                        value={draft.gradeRange}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, gradeRange: e.target.value }))
                        }
                        placeholder="Grades 2–5"
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sponsor-cta-label-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>Button Label</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.ctaLabel.length}/{SPONSOR_FIELD_LIMITS.ctaLabelMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-cta-label-input"
                        type="text"
                        required
                        maxLength={SPONSOR_FIELD_LIMITS.ctaLabelMax}
                        value={draft.ctaLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, ctaLabel: e.target.value }))
                        }
                        placeholder="Explore Academy"
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sponsor-order-input"
                        className="block text-xs font-semibold text-ink-muted mb-1"
                      >
                        Carousel Order (1–99)
                      </label>
                      <input
                        id="sponsor-order-input"
                        type="number"
                        min={SPONSOR_FIELD_LIMITS.sortOrderMin}
                        max={SPONSOR_FIELD_LIMITS.sortOrderMax}
                        required
                        value={draft.sortOrder}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            sortOrder: Number(e.target.value) || 1,
                          }))
                        }
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-sm font-mono tabular-nums text-ink"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_1fr] gap-3.5">
                    <div>
                      <label
                        htmlFor="sponsor-cta-url-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>School Program HTTPS Link</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.ctaUrl.length}/{SPONSOR_FIELD_LIMITS.ctaUrlMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-cta-url-input"
                        type="url"
                        required
                        maxLength={SPONSOR_FIELD_LIMITS.ctaUrlMax}
                        value={draft.ctaUrl}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, ctaUrl: e.target.value }))
                        }
                        placeholder="https://school-program.org"
                        className="w-full h-10 px-3.5 rounded-[14px] border border-white/14 bg-[#081209] text-xs font-mono text-ink"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sponsor-id-input"
                        className="flex items-center justify-between text-xs font-semibold text-ink-muted mb-1"
                      >
                        <span>Program Slug ID</span>
                        <span className="font-mono tabular-nums text-[11px]">
                          {draft.id.length}/{SPONSOR_FIELD_LIMITS.idMax}
                        </span>
                      </label>
                      <input
                        id="sponsor-id-input"
                        type="text"
                        required
                        disabled={!isNewMode}
                        maxLength={SPONSOR_FIELD_LIMITS.idMax}
                        value={draft.id}
                        onChange={(e) => setDraft((prev) => ({ ...prev, id: e.target.value }))}
                        className={`w-full h-10 px-3.5 rounded-[14px] border border-white/14 text-xs font-mono ${
                          isNewMode
                            ? 'bg-[#081209] text-ink'
                            : 'bg-white/5 text-ink-subtle cursor-not-allowed'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, active: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#B6DA5E] rounded cursor-pointer"
                      />
                      <span className="text-xs sm:text-sm font-semibold text-ink">
                        Publish to Desktop Sidebar Carousel
                      </span>
                    </label>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleStartNew}
                        className="clay-btn-white px-4 py-2.5 text-xs sm:text-sm whitespace-nowrap cursor-pointer"
                      >
                        New Blank
                      </button>
                      <button
                        type="submit"
                        disabled={saving || uploadingPoster}
                        className="clay-btn-emerald px-5 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {saving
                            ? 'Saving…'
                            : isNewMode
                              ? 'Publish Sponsor'
                              : 'Save Changes'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
