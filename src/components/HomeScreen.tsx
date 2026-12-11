import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Menu,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getBuddyPreset, GNOSIS_IMAGES, SUBJECT_META } from '../data/lumoData';
import {
  GnosisProgressState,
  GradeLevel,
  LessonItem,
  SubjectKey,
} from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import { getGradeButtonClass } from '../utils/boardThemes';
import {
  ClayBeaker,
  ClayBook,
  ClayNumbers123,
  ClayPalette,
  ClaySmilingStar,
} from './ClayArtIcons';
import { BrandLogo } from './BrandLogo';
import { EXAM_SUBJECT_THEMES } from './ExamPracticeModal';
import { TopWidgets } from './TopWidgets';

interface HomeScreenProps {
  state: GnosisProgressState;
  lessons: LessonItem[];
  unreadCount: number;
  soundEnabled: boolean;
  avatarPaused?: boolean;
  onToggleSound: () => void;
  onSelectSubject: (subject: SubjectKey) => void;
  onOpenSearchModal: () => void;
  onOpenNotifications: () => void;
  onOpenMobileMenu: () => void;
  onGoToRewards: () => void;
  onStartExam: (subject: SubjectKey, grade: GradeLevel) => void;
  onOpenSupport: () => void;
}

function renderSubjectClayIcon(subject: SubjectKey) {
  switch (subject) {
    case 'stories':
      return <ClayBook size={44} />;
    case 'math':
      return <ClayNumbers123 size={46} />;
    case 'science':
      return <ClayBeaker size={44} />;
    case 'arts':
      return <ClayPalette size={44} />;
  }
}

const SUBJECT_DOCK_ART: Record<
  SubjectKey,
  {
    image: string;
    alt: string;
    borderClass: string;
    fallbackBg: string;
    countTextClass: string;
  }
> = {
  stories: {
    image: GNOSIS_IMAGES.subjectBgStories,
    alt: 'Warm storybook watercolor open enchanted book with fireflies and floating golden lanterns',
    borderClass:
      'border-[#FF9BC8]/55 hover:border-[#FFC2DF]/80 shadow-[inset_0_1px_0_rgba(255,220,240,0.35),0_12px_26px_rgba(0,0,0,0.34)]',
    fallbackBg: 'bg-gradient-to-br from-[#4D1E3B] via-[#341428] to-[#1D0B17]',
    countTextClass: 'text-[#FFD0E8]',
  },
  math: {
    image: GNOSIS_IMAGES.subjectBgMath,
    alt: 'Warm storybook watercolor wooden geometric blocks, golden abacus beads, and playful numbers',
    borderClass:
      'border-[#B6DA5E]/60 hover:border-[#D9F58C]/85 shadow-[inset_0_1px_0_rgba(225,255,170,0.35),0_12px_26px_rgba(0,0,0,0.34)]',
    fallbackBg: 'bg-gradient-to-br from-[#274214] via-[#1A2E0D] to-[#101D08]',
    countTextClass: 'text-[#E3F99F]',
  },
  science: {
    image: GNOSIS_IMAGES.subjectBgScience,
    alt: 'Warm storybook watercolor botanical terrarium, brass telescope, planets, and glowing glass beakers',
    borderClass:
      'border-[#7CC4FF]/55 hover:border-[#B2DDFF]/85 shadow-[inset_0_1px_0_rgba(195,232,255,0.35),0_12px_26px_rgba(0,0,0,0.34)]',
    fallbackBg: 'bg-gradient-to-br from-[#133554] via-[#0E263D] to-[#081726]',
    countTextClass: 'text-[#BBE2FF]',
  },
  arts: {
    image: GNOSIS_IMAGES.subjectBgArts,
    alt: 'Warm storybook watercolor wooden easel, paint palette, soft brushes, and terracotta clay jars',
    borderClass:
      'border-[#FFC66E]/58 hover:border-[#FFE0A6]/85 shadow-[inset_0_1px_0_rgba(255,232,185,0.35),0_12px_26px_rgba(0,0,0,0.34)]',
    fallbackBg: 'bg-gradient-to-br from-[#522D0E] via-[#381E09] to-[#211205]',
    countTextClass: 'text-[#FFE2A8]',
  },
};

const WELCOME_HERO_VIDEO = '/assets/aistudio/Lumo_Welcome_video_840bac1d.mp4';

export function HomeScreen({
  state,
  lessons,
  unreadCount,
  soundEnabled,
  avatarPaused = false,
  onToggleSound,
  onSelectSubject,
  onOpenSearchModal,
  onOpenNotifications,
  onOpenMobileMenu,
  onGoToRewards,
  onStartExam,
  onOpenSupport,
}: HomeScreenProps) {
  const [examGrade, setExamGrade] = useState<GradeLevel>(state.grade);

  useEffect(() => {
    setExamGrade(state.grade);
  }, [state.grade]);

  const [failedSubjectArt, setFailedSubjectArt] = useState<Record<SubjectKey, boolean>>({
    stories: false,
    math: false,
    science: false,
    arts: false,
  });

  const activeHeroPreset = getBuddyPreset(state.characterLook.outfitId, state.characterLook.style);
  const heroPoster = activeHeroPreset.avatarImage ?? activeHeroPreset.image;
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const userActivatedPlaybackRef = useRef(false);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  // Sync muted state with global app sound toggle
  useEffect(() => {
    if (!soundEnabled) {
      setIsVideoMuted(true);
    }
  }, [soundEnabled]);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    video.muted = isVideoMuted || !soundEnabled;
  }, [isVideoMuted, soundEnabled]);

  // Pause hero video while an overlay modal is open; respect prefers-reduced-motion on initial load
  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || videoFailed) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (avatarPaused) {
      video.pause();
      return;
    }

    if (prefersReducedMotion && !userActivatedPlaybackRef.current) {
      video.pause();
      return;
    }

    void video.play().catch(() => {
      // Browser autoplay restriction fallback — user can still tap Sound or Replay
    });
  }, [avatarPaused, videoFailed]);

  const handleToggleHeroSound = () => {
    playPixelClick();
    const video = heroVideoRef.current;
    const nextMuted = !isVideoMuted;
    setIsVideoMuted(nextMuted);
    if (!nextMuted && !soundEnabled) {
      onToggleSound();
    }
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted) {
        userActivatedPlaybackRef.current = true;
        void video.play().catch(() => {});
      }
    }
  };

  const handleReplayHeroVideo = () => {
    playPixelClick();
    const video = heroVideoRef.current;
    userActivatedPlaybackRef.current = true;
    setIsVideoMuted(false);
    if (!soundEnabled) {
      onToggleSound();
    }
    if (video) {
      video.currentTime = 0;
      video.muted = false;
      void video.play().catch(() => {});
    }
  };

  const dailyPercent = Math.min(
    100,
    Math.round((state.dailyGoalCompleted / state.dailyGoalTarget) * 100)
  );

  const subjectKeys: SubjectKey[] = ['stories', 'math', 'science', 'arts'];

  return (
    <div className="flex flex-col gap-5 md:gap-6 xl:flex-1">
      {/* Top Bar */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-3">
        {/* Mobile Brand Lockup + Menu/Search Controls (< md) */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onOpenMobileMenu();
            }}
            aria-label="Open Lumo navigation menu"
            className="lumo-brand-trigger inline-flex items-center gap-2 rounded-full bg-[#0B170D]/84 backdrop-blur-xl border-[1.5px] border-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_20px_rgba(0,0,0,0.26)] pl-1.5 pr-3.5 py-1 min-h-[44px] cursor-pointer shrink-0"
          >
            <BrandLogo sizeClass="w-8 h-8" />
            <img
              src={GNOSIS_IMAGES.brandWordmark}
              alt="Lumo"
              draggable={false}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-5 w-auto object-contain drop-shadow-[0_2px_8px_rgba(176,238,76,0.34)] select-none"
            />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onOpenMobileMenu();
              }}
              aria-label="Open navigation menu"
              className="w-11 h-11 clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5 text-ink" strokeWidth={2.4} />
            </button>

            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onOpenSearchModal();
              }}
              aria-label="Search lessons"
              className="w-11 h-11 rounded-full clay-btn-purple flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Search className="w-5 h-5 text-white" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Tablet Wordmark + Tablet/Desktop Search Bar (md+) */}
        <div className="hidden md:flex items-center gap-2.5 min-w-0 flex-1">
          <div className="hidden md:inline-flex xl:hidden items-center justify-center rounded-full bg-[#0B170D]/82 backdrop-blur-xl border-[1.5px] border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_20px_rgba(0,0,0,0.24)] px-3.5 h-12 shrink-0">
            <img
              src={GNOSIS_IMAGES.brandWordmark}
              alt="Lumo"
              draggable={false}
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-6 w-auto object-contain drop-shadow-[0_2px_8px_rgba(176,238,76,0.34)] select-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onOpenSearchModal();
            }}
            className="flex items-center gap-3 w-full max-w-[340px] lg:max-w-[400px] h-12 px-4 clay-card-interactive text-left cursor-pointer min-w-0"
          >
            <span className="w-8 h-8 rounded-full clay-btn-purple flex items-center justify-center shrink-0">
              <Search className="w-4 h-4 text-white" strokeWidth={2.5} />
            </span>
            <span className="text-sm font-semibold text-ink-muted truncate">
              Search lessons, stories, or worlds...
            </span>
          </button>
        </div>

        <div className="flex items-center justify-end shrink-0">
          <TopWidgets
            coins={state.coins}
            unreadCount={unreadCount}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            onOpenNotifications={onOpenNotifications}
            onClickCoins={onGoToRewards}
            onOpenSupport={onOpenSupport}
            isSupporter={state.supporterReceipts.some((r) => (r.status ?? 'success') === 'success')}
          />
        </div>
      </header>

      {/* Main Responsive Upper Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)_auto] xl:flex-1 gap-4 md:gap-5 items-start lg:items-stretch">
        {/* ROW 1 LEFT: Full-Bleed Lumo Welcome Video Hero Card */}
        <section className="relative lg:col-start-1 lg:row-start-1 rounded-[24px] sm:rounded-[32px] border-[1.5px] border-white/22 bg-gradient-to-br from-[#132615] via-[#0C1A0E] to-[#1B220E] shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_14px_34px_rgba(0,0,0,0.34)] overflow-hidden min-h-[260px] sm:min-h-[300px] lg:min-h-0 h-full min-w-0 flex flex-col justify-between">
          {/* Layer 1: Full-Bleed Looping Welcome Video (with Poster & Fallback) */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
            {!videoFailed ? (
              <video
                ref={heroVideoRef}
                src={WELCOME_HERO_VIDEO}
                poster={heroPoster}
                autoPlay
                loop
                muted={isVideoMuted || !soundEnabled}
                playsInline
                preload="auto"
                onError={() => setVideoFailed(true)}
                aria-label="Lumo welcome animation with both explorers greeting you"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
            ) : (
              <img
                src={heroPoster}
                alt="Lumo explorers welcoming you"
                draggable={false}
                decoding="async"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-[50%_18%]"
              />
            )}
          </div>

          {/* Layer 2: Bottom-Weighted Legibility Scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#050E07]/92 via-[#050E07]/44 via-[40%] to-transparent"
          />

          {/* Layer 3A: Top-Right Sound & Replay Controls */}
          {!videoFailed && (
            <div className="relative z-10 p-4 sm:p-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleToggleHeroSound}
                aria-pressed={!isVideoMuted && soundEnabled}
                aria-label={isVideoMuted || !soundEnabled ? 'Unmute welcome video' : 'Mute welcome video'}
                className="min-h-[40px] px-3 py-1.5 rounded-full border border-white/24 bg-[#09150B]/68 hover:bg-[#09150B]/86 backdrop-blur-xl text-white font-display text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
              >
                {isVideoMuted || !soundEnabled ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                    <span>Sound Off</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#D9F58C] shrink-0" strokeWidth={2.4} />
                    <span>Sound On</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplayHeroVideo}
                aria-label="Replay welcome video with sound"
                className="min-h-[40px] px-3 py-1.5 rounded-full border border-white/24 bg-[#09150B]/68 hover:bg-[#09150B]/86 backdrop-blur-xl text-white font-display text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                <span>Replay</span>
              </button>
            </div>
          )}

          {/* Layer 3B: Full-Caps Welcome Message */}
          <div className="relative z-10 mt-auto p-5 sm:p-7 min-w-0">
            <div className="max-w-[560px] min-w-0">
              <h1 className="font-display text-[clamp(1.5rem,3.4vw,2.2rem)] xl:text-[clamp(1.7rem,2.2vw,2.35rem)] font-extrabold uppercase tracking-[0.03em] text-white leading-[1.12] [text-wrap:balance] drop-shadow-[0_3px_14px_rgba(0,0,0,0.8)]">
                WELCOME TO LUMO, {state.studentName.toUpperCase()}!
              </h1>
              <p className="mt-2 font-display text-xs sm:text-sm md:text-[15px] font-bold uppercase tracking-[0.07em] text-white/92 leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                READY TO LEARN SOMETHING AWESOME TODAY?
              </p>
            </div>
          </div>
        </section>

        {/* ROW 2 FULL-WIDTH: 4-Subject Illustrated Watercolor Dock */}
        <section
          aria-label="Subjects"
          className="lg:col-span-2 lg:row-start-2 rounded-[24px] sm:rounded-[32px] border-[1.5px] border-white/18 bg-[#0C1A0F]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_28px_rgba(0,0,0,0.28)] overflow-hidden p-3 sm:p-4 min-w-0"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            {subjectKeys.map((key) => {
              const boardCount = lessons.filter((l) => l.subject === key).length;
              const art = SUBJECT_DOCK_ART[key];
              const showImg = !failedSubjectArt[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    playPixelClick();
                    onSelectSubject(key);
                  }}
                  className={`group relative overflow-hidden min-h-[132px] sm:min-h-[150px] xl:min-h-[164px] p-3.5 sm:p-4 rounded-[20px] sm:rounded-[24px] border-[1.5px] flex flex-col justify-end text-left transition-all duration-200 cursor-pointer min-w-0 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72] ${art.fallbackBg} ${art.borderClass}`}
                >
                  {showImg && (
                    <img
                      src={art.image}
                      alt={art.alt}
                      decoding="async"
                      onError={() =>
                        setFailedSubjectArt((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.06] select-none pointer-events-none"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#050C06]/92 via-[#050C06]/42 to-[#050C06]/8 transition-opacity duration-200 group-hover:from-[#050C06]/88 pointer-events-none"
                  />
                  <div className="relative z-10 flex flex-col gap-0.5 min-w-0">
                    <span className="font-display text-xl sm:text-2xl xl:text-[26px] font-bold text-white leading-tight tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] truncate">
                      {SUBJECT_META[key].label}
                    </span>
                    <span
                      className={`font-mono text-xs sm:text-[13px] font-bold whitespace-nowrap tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] ${art.countTextClass}`}
                    >
                      {boardCount} lessons
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ROW 1 RIGHT: Expanded Daily Goal + Compact Exam Practice */}
        <div className="lg:col-start-2 lg:row-start-1 flex flex-col gap-3.5 md:gap-4 h-full min-w-0">
          {/* Daily Goal Card (Medium-Compact Height, Matching Rounded Corners) */}
          <section className="clay-banner-violet !rounded-[24px] sm:!rounded-[32px] shrink-0 min-h-[104px] sm:min-h-[116px] px-4 py-3 sm:px-5 sm:py-3.5 text-white flex items-center justify-between gap-3 overflow-hidden">
            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="flex items-baseline justify-between gap-2.5 min-w-0">
                <h2 className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                  Daily Goal
                </h2>
                <span className="font-mono text-[11px] sm:text-xs font-bold text-white/95 whitespace-nowrap tabular-nums shrink-0">
                  {state.dailyGoalCompleted} / {state.dailyGoalTarget} Lessons
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-white/90 leading-snug mt-0.5 truncate">
                Keep it up! You’re doing great.
              </p>
              <div className="mt-2 h-2.5 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full clay-progress-fill-white transition-all duration-300"
                  style={{ width: `${dailyPercent}%` }}
                />
              </div>
            </div>
            <ClaySmilingStar size={48} className="shrink-0 sm:w-[56px] sm:h-[56px]" />
          </section>

          {/* Colorful Exam Practice Hub (Compact 2x2 Grid Aligned to Hero Bottom) */}
          <section
            aria-label="Exam Practice"
            className="rounded-[24px] sm:rounded-[32px] border-[1.5px] border-[#80C2FF]/30 bg-[#0C1B2D]/60 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(180,220,255,0.2),0_14px_34px_rgba(0,0,0,0.32)] overflow-hidden p-3 sm:p-3.5 flex flex-col gap-2.5 xl:flex-1 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#4A9BF0]/22 border-[1.5px] border-[#82C3FF]/35 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4 text-[#99CEFF]" strokeWidth={2.4} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-bold text-ink leading-tight">
                    Exam Practice
                  </h2>
                  <p className="text-[11px] font-semibold text-ink-muted truncate">
                    Earn bonus Gold Coins!
                  </p>
                </div>
              </div>

              {/* Grade Selector */}
              <div className="flex items-center gap-1.5" role="group" aria-label="Exam Practice grade">
                {([3, 4, 5] as GradeLevel[]).map((g) => {
                  const active = examGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playPixelClick();
                        setExamGrade(g);
                      }}
                      className={`min-h-[40px] px-2.5 py-1 text-xs whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${getGradeButtonClass(
                        g,
                        active
                      )}`}
                    >
                      <span>Grade {g}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 xl:flex-1 min-h-0">
              {subjectKeys.map((key) => {
                const theme = EXAM_SUBJECT_THEMES[key];
                const gradeQCount = lessons
                  .filter((l) => l.subject === key && l.grade === examGrade)
                  .reduce((sum, l) => sum + l.questions.length, 0);
                const examQuestionCount = Math.min(8, gradeQCount);
                return (
                  <div
                    key={key}
                    className={`relative overflow-hidden rounded-[18px] border-[1.5px] p-2.5 text-white flex flex-col justify-between gap-1.5 transition-transform hover:-translate-y-0.5 min-w-0 ${theme.cardBg} ${theme.cardBorder}`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-7 -right-7 w-16 h-16 rounded-full bg-white/15"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-8 right-4 w-14 h-14 rounded-full bg-white/10"
                    />

                    <div className="relative z-10 flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-white/16 border border-white/25 backdrop-blur-md flex items-center justify-center shrink-0 overflow-hidden">
                        <span className="scale-[0.62] flex items-center justify-center">
                          {renderSubjectClayIcon(key)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold leading-tight truncate">
                          {SUBJECT_META[key].label}
                        </h3>
                        <p className="font-mono text-[10px] font-bold text-white/90 mt-0.5 truncate tabular-nums">
                          G{examGrade} · {examQuestionCount} Qs
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-white/95 tabular-nums whitespace-nowrap">
                        +{examQuestionCount * 5} coins
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playPixelClick();
                          onStartExam(key, examGrade);
                        }}
                        className="min-h-[40px] rounded-full bg-white/18 hover:bg-white/28 border border-white/32 text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] px-3 py-1 font-display text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <span>Start</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
