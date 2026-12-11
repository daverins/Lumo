import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Heart,
  Lock,
  Palette,
  RotateCcw,
  Save,
  Shield,
  Shuffle,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  BUDDY_AURAS,
  BUDDY_CHARMS,
  BUDDY_OUTFITS,
  GNOSIS_IMAGES,
  INITIAL_GNOSIS_STATE,
  SUBJECT_META,
} from '../data/lumoData';
import {
  BuddyAuraId,
  BuddyCharmId,
  BuddyOutfitId,
  CharacterLook,
  CharacterStyle,
  GnosisProgressState,
  SubjectKey,
} from '../types/lumo';
import { playPixelClick, playPixelCoin } from '../utils/pixelAudio';
import { ClayBeaker, ClayPalette, ClaySmilingStar, ClayTrophy } from './ClayArtIcons';
import { ClayCharacterStage } from './ClayCharacterStage';
import { TopWidgets } from './TopWidgets';

interface ProfileScreenProps {
  state: GnosisProgressState;
  unreadCount: number;
  soundEnabled: boolean;
  avatarPaused?: boolean;
  childCount: number;
  parentEmail: string | null;
  onToggleSound: () => void;
  onUpdateProfile: (studentName: string, favoriteSubject: SubjectKey) => void;
  onChangeStudentName: (studentName: string) => void;
  onUpdateCharacterLook: (look: CharacterLook) => void;
  onResetProgress: () => void;
  onOpenNotifications: () => void;
  onGoToRewards: () => void;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onOpenFamilySwitcher: (startInManage?: boolean) => void;
}

const SUBJECT_KEYS: SubjectKey[] = ['math', 'stories', 'science', 'arts'];

function renderCharmThumb(charm: BuddyCharmId) {
  switch (charm) {
    case 'star':
      return <ClaySmilingStar size={26} />;
    case 'trophy':
      return <ClayTrophy size={24} />;
    case 'beaker':
      return <ClayBeaker size={24} />;
    case 'palette':
      return <ClayPalette size={24} />;
    case 'none':
    default:
      return <span className="text-xs font-bold text-ink-muted">Off</span>;
  }
}

export function ProfileScreen({
  state,
  unreadCount,
  soundEnabled,
  avatarPaused = false,
  childCount,
  parentEmail,
  onToggleSound,
  onUpdateProfile,
  onChangeStudentName,
  onUpdateCharacterLook,
  onResetProgress,
  onOpenNotifications,
  onGoToRewards,
  onOpenSupport,
  onOpenAdmin,
  onOpenFamilySwitcher,
}: ProfileScreenProps) {
  const [nameInput, setNameInput] = useState(state.studentName);
  const [favSubject, setFavSubject] = useState<SubjectKey>(state.favoriteSubject);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [stageMode, setStageMode] = useState<'video' | 'pose'>('video');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setNameInput((prev) => {
      const normalizedPrev = prev.trim().slice(0, 28) || INITIAL_GNOSIS_STATE.studentName;
      return normalizedPrev === state.studentName ? prev : state.studentName;
    });
  }, [state.studentName]);

  useEffect(() => {
    setFavSubject(state.favoriteSubject);
  }, [state.favoriteSubject]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const currentOutfits = BUDDY_OUTFITS.filter((o) => o.style === state.characterLook.style);
  const displayName = nameInput.trim().slice(0, 28) || INITIAL_GNOSIS_STATE.studentName;
  const hasRegisteredUsername = displayName !== INITIAL_GNOSIS_STATE.studentName;

  const handleNameChange = (value: string) => {
    setNameInput(value);
    onChangeStudentName(value);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 28) || INITIAL_GNOSIS_STATE.studentName;
    onUpdateProfile(cleaned, favSubject);
    setNameInput(cleaned);
    setSavedNotice(true);
    playPixelCoin();
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setSavedNotice(false);
    }, 2200);
  };

  const handleStylePick = (style: CharacterStyle) => {
    if (state.avatarLocked && style !== state.characterLook.style) {
      return;
    }
    playPixelClick();
    setStageMode('video');
    const firstOutfit = BUDDY_OUTFITS.find((o) => o.style === style) ?? BUDDY_OUTFITS[0];
    onUpdateCharacterLook({
      ...state.characterLook,
      style,
      outfitId: firstOutfit.id,
      aura: firstOutfit.defaultAura,
    });
  };

  const handleOutfitPick = (outfitId: BuddyOutfitId, defaultAura: BuddyAuraId) => {
    playPixelClick();
    setStageMode('pose');
    onUpdateCharacterLook({
      ...state.characterLook,
      outfitId,
      aura: defaultAura,
    });
  };

  const handleAuraPick = (aura: BuddyAuraId) => {
    playPixelClick();
    onUpdateCharacterLook({
      ...state.characterLook,
      aura,
    });
  };

  const handleCharmPick = (charm: BuddyCharmId) => {
    playPixelClick();
    onUpdateCharacterLook({
      ...state.characterLook,
      charm,
    });
  };

  const handleSurpriseLook = () => {
    const randomOutfit =
      currentOutfits[Math.floor(Math.random() * currentOutfits.length)] ?? currentOutfits[0];
    const randomCharm =
      BUDDY_CHARMS[Math.floor(Math.random() * (BUDDY_CHARMS.length - 1))].id;
    const randomAura = BUDDY_AURAS[Math.floor(Math.random() * BUDDY_AURAS.length)].id;
    setStageMode('pose');
    onUpdateCharacterLook({
      ...state.characterLook,
      outfitId: randomOutfit.id,
      charm: randomCharm,
      aura: randomAura,
    });
    playPixelCoin();
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6 min-w-0">
      {/* Header */}
      <header className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 clay-btn-purple flex items-center justify-center shrink-0">
            <User className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] leading-none truncate">
              {hasRegisteredUsername ? `${displayName}’s 3D Buddy Studio` : '3D Buddy Studio'}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-ink-muted drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] mt-1">
              {hasRegisteredUsername
                ? `Style ${displayName}’s 3D adventure look and explorer profile!`
                : 'Choose your realistic 3D Boy or Girl explorer and style their adventure look!'}
            </p>
          </div>
        </div>

        <TopWidgets
          coins={state.coins}
          unreadCount={unreadCount}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenNotifications={onOpenNotifications}
          onClickCoins={onGoToRewards}
          isSupporter={state.supporterReceipts.some((r) => (r.status ?? 'success') === 'success')}
        />
      </header>

      {/* Main Studio Grid: Row 1 (3D Buddy Stage + Compact 3D Character Panel), Row 2 (Full-Width Explorer Profile Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.18fr] gap-4 sm:gap-5 items-start lg:items-stretch min-w-0">
        {/* Row 1 Left: Live Interactive Realistic 3D Buddy Portrait Stage */}
        <section className="rounded-[32px] border-[1.5px] border-[#78D0F5]/30 bg-[#0D1F2E]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-4 sm:p-5 flex flex-col justify-between gap-3 lg:h-full min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-ink leading-tight truncate">
                {displayName}’s 3D Buddy
              </h2>
              <p className="text-xs font-semibold text-[#D9F58C]">
                Grade {state.grade} · {state.levelTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSurpriseLook}
              className="clay-btn-amber px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>Surprise Look</span>
            </button>
          </div>

          <ClayCharacterStage
            characterStyle={state.characterLook.style}
            outfitId={state.characterLook.outfitId}
            charm={state.characterLook.charm}
            aura={state.characterLook.aura}
            soundEnabled={soundEnabled}
            paused={avatarPaused}
            displayMode={stageMode}
            onPlayVideo={() => setStageMode('video')}
            onToggleSound={onToggleSound}
            className="w-full h-[260px] sm:h-[290px] lg:flex-1 lg:min-h-[290px] mx-auto"
          />

          <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="rounded-[20px] border-[1.5px] border-[#B6DA5E]/30 bg-[#19260D]/55 backdrop-blur-md p-2 text-center min-w-0">
              <div className="font-display text-base font-bold text-purple-dark tabular-nums leading-tight">
                LVL {state.level}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted truncate">
                {hasRegisteredUsername ? displayName : 'Explorer'}
              </div>
            </div>
            <div className="rounded-[20px] border-[1.5px] border-[#5BE0CC]/30 bg-[#0D2622]/55 backdrop-blur-md p-2 text-center">
              <div className="font-display text-base font-bold text-mint-dark tabular-nums leading-tight">
                {state.totalLessonsCompleted}
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">Lessons</div>
            </div>
            <div className="rounded-[20px] border-[1.5px] border-[#FFCB5C]/30 bg-[#281E0A]/55 backdrop-blur-md p-2 text-center">
              <div className="font-display text-base font-bold text-amber-dark tabular-nums leading-tight">
                {state.streakDays}d
              </div>
              <div className="text-[11px] font-semibold text-ink-muted">Streak</div>
            </div>
          </div>
        </section>

        {/* Row 1 Right: Compacted 3D Character Panel (Bottom-Aligned with 3D Buddy Stage) */}
        <section className="rounded-[32px] border-[1.5px] border-[#FA85C4]/30 bg-[#26111D]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-4 flex flex-col justify-between gap-2.5 lg:h-full min-w-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[12px] bg-pink-soft border-[1.5px] border-pink-clay/40 flex items-center justify-center text-pink-dark shrink-0">
              <Palette className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-ink leading-tight truncate">
                {state.avatarLocked
                  ? hasRegisteredUsername
                    ? `${displayName}’s Locked 3D Character`
                    : 'Your Locked 3D Character'
                  : hasRegisteredUsername
                    ? `${displayName}’s 3D Character`
                    : 'Choose Your 3D Character'}
              </h2>
              <p className="text-[11px] font-semibold text-ink-muted truncate">
                {state.avatarLocked
                  ? 'Boy or Girl explorer is locked — customize poses, charms & backdrop below.'
                  : 'Switch between Boy & Girl explorers and pick their pose.'}
              </p>
            </div>
          </div>

          {/* Boy vs Girl Visual Portrait Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(
              [
                {
                  style: 'girl' as const,
                  label: 'Girl Explorer',
                  sub: 'Lavender Knit & Curls',
                  img: GNOSIS_IMAGES.gnosisGirlWave,
                },
                {
                  style: 'boy' as const,
                  label: 'Boy Explorer',
                  sub: 'Sky-Blue Hoodie & Curls',
                  img: GNOSIS_IMAGES.gnosisBoyWave,
                },
              ]
            ).map((choice) => {
              const selected = state.characterLook.style === choice.style;
              const lockedOut = state.avatarLocked && !selected;
              return (
                <button
                  key={choice.style}
                  type="button"
                  disabled={lockedOut}
                  aria-disabled={lockedOut}
                  title={
                    lockedOut
                      ? 'Explorer locked — use Reset Progress to switch Boy or Girl'
                      : choice.label
                  }
                  onClick={() => handleStylePick(choice.style)}
                  className={`p-2 !rounded-[20px] flex items-center gap-2 text-left transition-all ${
                    selected
                      ? 'clay-btn-purple cursor-pointer'
                      : lockedOut
                        ? 'rounded-[20px] border-[1.5px] border-white/12 bg-white/5 text-ink-muted opacity-45 cursor-not-allowed'
                        : 'clay-card-interactive text-ink cursor-pointer'
                  }`}
                >
                  <div className="w-10 h-10 rounded-[12px] overflow-hidden shrink-0 border-[1.5px] border-white/70">
                    <img
                      src={choice.img}
                      alt={choice.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs sm:text-sm font-bold leading-tight truncate">
                      {choice.label}
                    </div>
                    <div
                      className={`text-[11px] font-semibold mt-0.5 truncate ${
                        selected ? 'text-white/85' : 'text-ink-muted'
                      }`}
                    >
                      {choice.sub}
                    </div>
                  </div>
                  {state.avatarLocked && (
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-white/18 text-white'
                          : 'bg-white/8 text-ink-muted'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Compact 2×2 Realistic 3D Poses */}
          <div>
            <div className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1.5">
              3D Buddy Poses
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(() => {
                const activeAura =
                  BUDDY_AURAS.find((item) => item.id === state.characterLook.aura) ??
                  BUDDY_AURAS[0];
                return currentOutfits.map((outfit) => {
                  const selected = state.characterLook.outfitId === outfit.id;
                  return (
                    <button
                      key={outfit.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleOutfitPick(outfit.id, outfit.defaultAura)}
                      className={`relative p-1.5 rounded-[18px] flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left gap-2 transition-all duration-300 cursor-pointer ${
                        selected ? activeAura.activeCardClass : 'clay-card-interactive'
                      }`}
                    >
                      <div className="relative w-full aspect-square sm:w-14 sm:h-14 sm:shrink-0 rounded-[12px] overflow-hidden bg-white border border-white/20">
                        <img
                          src={outfit.image}
                          alt={outfit.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0 flex-1 px-0.5 pr-4 sm:pr-5">
                        <div className="font-display text-xs font-bold text-ink leading-tight truncate">
                          {outfit.name}
                        </div>
                        <div className="text-[10px] font-semibold text-ink-muted truncate mt-0.5">
                          {outfit.tagline}
                        </div>
                      </div>
                      {selected && (
                        <span
                          className={`absolute top-1.5 right-1.5 w-4.5 h-4.5 rounded-full flex items-center justify-center transition-colors duration-300 ${activeAura.badgeClass}`}
                        >
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                });
              })()}
            </div>
          </div>

          {/* Floating Companion Charm Picker */}
          <div>
            <div className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1.5">
              Floating Buddy Charm
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {BUDDY_CHARMS.map((item) => {
                const selected = state.characterLook.charm === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCharmPick(item.id)}
                    className={`py-1 px-1 !rounded-[16px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                      selected
                        ? 'bg-purple-soft border-[1.5px] border-purple-clay'
                        : 'clay-btn-white'
                    }`}
                  >
                    <span className="h-5 flex items-center justify-center scale-80">
                      {renderCharmThumb(item.id)}
                    </span>
                    <span className="font-display text-[11px] font-bold text-ink leading-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Studio Backdrop Aura */}
          <div>
            <div className="text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1.5">
              Studio Backdrop Tint
            </div>
            <div className="grid grid-cols-5 gap-2">
              {BUDDY_AURAS.map((aura) => {
                const selected = state.characterLook.aura === aura.id;
                return (
                  <button
                    key={aura.id}
                    type="button"
                    onClick={() => handleAuraPick(aura.id)}
                    aria-label={`Studio tint: ${aura.name}`}
                    title={aura.name}
                    className={`h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform border-[1.5px] ${
                      selected ? 'border-ink scale-105' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: aura.hex }}
                  >
                    {selected && (
                      <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Row 2 Full-Width: Explorer Profile Form (Two Balanced Columns, Aligned Flush Right) */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 rounded-[32px] border-[1.5px] border-[#B6DA5E]/28 bg-[#121F0E]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1.02fr_1.18fr] gap-4 sm:gap-5 items-stretch min-w-0"
        >
          {/* Left Column: Explorer Name, Favorite Subject & Save/Reset Controls */}
          <div className="flex flex-col justify-between gap-3 min-w-0">
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-ink truncate">
                  {hasRegisteredUsername ? `${displayName}’s Profile` : 'Explorer Profile'}
                </h2>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-dark bg-emerald-soft px-3 py-0.5 rounded-full shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                    Saved!
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="explorer-name-input"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1"
                >
                  Explorer Name
                </label>
                <input
                  id="explorer-name-input"
                  type="text"
                  maxLength={28}
                  value={nameInput}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full h-10 px-3.5 clay-inset text-sm font-bold text-ink focus:bg-white/12"
                  placeholder="Enter your username (defaults to Friend)"
                />
              </div>

              <div>
                <span className="block text-[11px] font-display font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  Favorite Subject
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SUBJECT_KEYS.map((key) => {
                    const active = favSubject === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          playPixelClick();
                          setFavSubject(key);
                        }}
                        className={`py-2 px-2 text-xs whitespace-nowrap cursor-pointer ${
                          active ? 'clay-btn-purple' : 'clay-btn-white text-ink-muted'
                        }`}
                      >
                        {SUBJECT_META[key].label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="submit"
                className="clay-btn-emerald px-4 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Save className="w-4 h-4" strokeWidth={2.5} />
                <span>Save Explorer</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-bold text-ink-muted hover:text-pink-dark inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer py-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{childCount > 1 ? 'Reset This Child' : 'Reset Progress'}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setNameInput(INITIAL_GNOSIS_STATE.studentName);
                      setFavSubject(INITIAL_GNOSIS_STATE.favoriteSubject);
                      setConfirmReset(false);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-pink-clay text-white border-[1.5px] border-pink-dark/30 font-display text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="clay-btn-white px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Family Profiles, Support Lumo & School Sponsor Admin */}
          <div className="flex flex-col justify-between gap-3 min-w-0 pt-3 border-t border-white/12 lg:pt-0 lg:border-t-0 lg:border-l lg:border-white/12 lg:pl-5">
            {/* Family Profiles & Multi-Child Cloud Sync */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="w-9 h-9 rounded-[12px] border bg-[#A6DC4A]/18 border-[#C6EA72]/40 text-[#C6EA72] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold text-ink leading-tight truncate">
                    Family Profiles ({childCount})
                  </div>
                  <div className="text-[11px] font-semibold text-ink-muted truncate">
                    {parentEmail
                      ? `Synced · ${parentEmail}`
                      : 'Guest mode · Add siblings & grades'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    onOpenFamilySwitcher(false);
                  }}
                  className="clay-btn-white min-h-[38px] px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer"
                >
                  Switch Child
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    onOpenFamilySwitcher(true);
                  }}
                  className="clay-btn-purple min-h-[38px] px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer"
                >
                  Manage Family
                </button>
              </div>
            </div>

            {/* Voluntary Support Lumo & Receipts (Paystack · NGN & USD) */}
            {(() => {
              const activeSupportCount = state.supporterReceipts.filter(
                (r) => (r.status ?? 'success') === 'success'
              ).length;
              const isSupporter = activeSupportCount > 0;
              return (
                <div className="pt-3 border-t border-white/12 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-9 h-9 rounded-[12px] border flex items-center justify-center shrink-0 ${
                        isSupporter
                          ? 'bg-emerald-clay/20 border-emerald-clay/45 text-emerald-dark'
                          : 'bg-amber-clay/18 border-amber-clay/40 text-amber-dark'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-xs sm:text-sm font-bold text-ink leading-tight truncate">
                        {isSupporter
                          ? `Lumo Supporter (${activeSupportCount})`
                          : 'Support Lumo'}
                      </div>
                      <div className="text-[11px] font-semibold text-ink-muted truncate">
                        100% Free Forever · Voluntary parent gifts &amp; verified receipts
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playPixelClick();
                      onOpenSupport();
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                      isSupporter ? 'clay-btn-emerald' : 'clay-btn-amber'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5 fill-current" />
                    <span>{isSupporter ? 'Receipts & Support' : 'Support Lumo'}</span>
                  </button>
                </div>
              );
            })()}

            {/* Subtle Super Admin Console Link */}
            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-ink-subtle">
              <span>School Sponsor Programs</span>
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-1 font-semibold text-ink-muted hover:text-[#DDF59C] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Shield className="w-3 h-3" />
                <span>Sponsor Admin</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
