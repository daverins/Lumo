import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Gamepad2,
  Mic,
  Music,
  Orbit,
  PieChart,
  Play,
  Shapes,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GnosisProgressState, GradeLevel } from '../types/lumo';
import { getGradeButtonClass } from '../utils/boardThemes';
import { speakAsKid, stopKidVoice } from '../utils/kidVoice';
import { playPixelClick } from '../utils/pixelAudio';
import {
  ClayBeaker,
  ClayBook,
  ClayMathOperators,
  ClayPatternWheel,
} from './ClayArtIcons';
import { TopWidgets } from './TopWidgets';
import {
  BalloonPopGame,
  MemoryMatchGame,
  SimonEchoGame,
  SpeedMathGame,
  WordScrambleGame,
} from './games/ArcadeGamesPackA';
import {
  FractionChefGame,
  ScienceSorterGame,
  ShapeDetectiveGame,
  TreasureGridGame,
  VoiceTriviaGame,
} from './games/ArcadeGamesPackB';
import {
  PlanetExplorerGame,
  TimeTravelerClockGame,
} from './games/ArcadeGamesPackC';
import { ARCADE_GAMES, ArcadeGameId } from './games/types';

interface GamesScreenProps {
  state: GnosisProgressState;
  unreadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAwardCoins: (coins: number, gameName: string) => void;
  onOpenNotifications: () => void;
  onGoToRewards: () => void;
}

const GRADES: GradeLevel[] = [3, 4, 5];

function renderGameEmblem(id: ArcadeGameId) {
  switch (id) {
    case 'speed-math':
      return <ClayMathOperators size={38} />;
    case 'memory-match':
      return <ClayPatternWheel size={36} />;
    case 'word-scramble':
      return <ClayBook size={38} />;
    case 'simon-echo':
      return <Music className="w-8 h-8 text-pink-dark" strokeWidth={2.2} />;
    case 'balloon-pop':
      return (
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <ellipse cx="18" cy="14" rx="10" ry="12" fill="#56A8F5" stroke="#2C78C4" strokeWidth="2" />
          <path d="M18 26 Q15 30 19 34" stroke="#2C78C4" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="14.5" cy="10.5" rx="2.5" ry="4" fill="#FFFFFF" opacity="0.55" />
        </svg>
      );
    case 'shape-detective':
      return <Shapes className="w-8 h-8 text-purple-dark" strokeWidth={2.2} />;
    case 'science-sorter':
      return <ClayBeaker size={38} />;
    case 'fraction-chef':
      return <PieChart className="w-8 h-8 text-amber-dark" strokeWidth={2.2} />;
    case 'voice-trivia':
      return <Mic className="w-8 h-8 text-pink-dark" strokeWidth={2.2} />;
    case 'treasure-grid':
      return <Compass className="w-8 h-8 text-mint-dark" strokeWidth={2.2} />;
    case 'clock-master':
      return <Clock className="w-8 h-8 text-amber-dark" strokeWidth={2.2} />;
    case 'planet-explorer':
      return <Orbit className="w-8 h-8 text-mint-dark" strokeWidth={2.2} />;
  }
}

export function GamesScreen({
  state,
  unreadCount,
  soundEnabled,
  onToggleSound,
  onAwardCoins,
  onOpenNotifications,
  onGoToRewards,
}: GamesScreenProps) {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(3);
  const [activeGameId, setActiveGameId] = useState<ArcadeGameId | null>(null);
  const [kidVoiceEnabled, setKidVoiceEnabled] = useState(true);
  const [visibleRange, setVisibleRange] = useState<{
    start: number;
    end: number;
    atEnd: boolean;
  }>({ start: 1, end: 6, atEnd: false });

  const pendingLaunchTitleRef = useRef<string | null>(null);
  const arcadeScrollRef = useRef<HTMLDivElement | null>(null);
  const effectiveVoiceEnabled = soundEnabled && kidVoiceEnabled;

  const syncVisibleRange = useCallback(() => {
    const container = arcadeScrollRef.current;
    if (!container) return;

    const { scrollTop, clientHeight, scrollHeight } = container;
    const isDesktopScrollable = window.matchMedia('(min-width: 1280px)').matches;
    const hasOverflow = isDesktopScrollable && scrollHeight > clientHeight + 8;
    const cards = Array.from(container.children) as HTMLElement[];
    const visibleIndices: number[] = [];

    if (hasOverflow) {
      cards.forEach((card, index) => {
        const cardMid = card.offsetTop + card.offsetHeight / 2;
        if (cardMid >= scrollTop && cardMid <= scrollTop + clientHeight) {
          visibleIndices.push(index + 1);
        }
      });
    }

    const start = visibleIndices.length > 0 ? visibleIndices[0] : 1;
    const end =
      visibleIndices.length > 0 ? visibleIndices[visibleIndices.length - 1] : Math.min(6, ARCADE_GAMES.length);
    const atEnd = !hasOverflow || scrollTop + clientHeight >= scrollHeight - 8;

    setVisibleRange((prev) =>
      prev.start === start && prev.end === end && prev.atEnd === atEnd
        ? prev
        : { start, end, atEnd }
    );
  }, []);

  useEffect(() => {
    if (activeGameId !== null) return;
    const container = arcadeScrollRef.current;
    syncVisibleRange();
    window.addEventListener('resize', syncVisibleRange);
    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => syncVisibleRange());
      observer.observe(container);
    }
    return () => {
      window.removeEventListener('resize', syncVisibleRange);
      observer?.disconnect();
    };
  }, [activeGameId, syncVisibleRange]);

  useEffect(() => {
    if (!effectiveVoiceEnabled) {
      stopKidVoice();
    }
  }, [effectiveVoiceEnabled]);

  useEffect(() => {
    return () => stopKidVoice();
  }, []);

  // Speak launch greeting AFTER any previous game finishes unmounting so its cleanup doesn't cut speech off
  useEffect(() => {
    const titleToSpeak = pendingLaunchTitleRef.current;
    if (!activeGameId || !titleToSpeak) return;
    pendingLaunchTitleRef.current = null;
    if (!effectiveVoiceEnabled) return;
    const timer = window.setTimeout(() => {
      speakAsKid(`Yay! Let's play ${titleToSpeak} for Grade ${selectedGrade}!`, {
        enabled: true,
        mood: 'excited',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeGameId, selectedGrade, effectiveVoiceEnabled]);

  const handleSelectGrade = (g: GradeLevel) => {
    if (soundEnabled) playPixelClick();
    setSelectedGrade(g);
    speakAsKid(`Awesome! Grade ${g} fun games are ready!`, {
      enabled: effectiveVoiceEnabled,
      mood: 'friendly',
    });
  };

  const handleLaunchGame = (gameId: ArcadeGameId, title: string) => {
    if (soundEnabled) playPixelClick();
    stopKidVoice();
    pendingLaunchTitleRef.current = title;
    setActiveGameId(gameId);
  };

  const handleBackToArcade = () => {
    if (soundEnabled) playPixelClick();
    stopKidVoice();
    pendingLaunchTitleRef.current = null;
    setActiveGameId(null);
  };

  const handleTestKidVoice = () => {
    if (soundEnabled) playPixelClick();
    if (!kidVoiceEnabled) setKidVoiceEnabled(true);
    speakAsKid(
      `Hi ${state.studentName}! I am your learning buddy! Pick any of our twelve fun games for Grade ${selectedGrade} and talk or tap to play!`,
      { enabled: true, mood: 'excited' }
    );
  };

  const renderActiveGame = () => {
    const commonProps = {
      grade: selectedGrade,
      soundEnabled,
      voiceEnabled: effectiveVoiceEnabled,
      onAwardCoins,
    };

    switch (activeGameId) {
      case 'speed-math':
        return <SpeedMathGame {...commonProps} />;
      case 'memory-match':
        return <MemoryMatchGame {...commonProps} />;
      case 'word-scramble':
        return <WordScrambleGame {...commonProps} />;
      case 'simon-echo':
        return <SimonEchoGame {...commonProps} />;
      case 'balloon-pop':
        return <BalloonPopGame {...commonProps} />;
      case 'shape-detective':
        return <ShapeDetectiveGame {...commonProps} />;
      case 'science-sorter':
        return <ScienceSorterGame {...commonProps} />;
      case 'fraction-chef':
        return <FractionChefGame {...commonProps} />;
      case 'voice-trivia':
        return <VoiceTriviaGame {...commonProps} />;
      case 'treasure-grid':
        return <TreasureGridGame {...commonProps} />;
      case 'clock-master':
        return <TimeTravelerClockGame {...commonProps} />;
      case 'planet-explorer':
        return <PlanetExplorerGame {...commonProps} />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`flex flex-col gap-5 sm:gap-6 min-w-0 ${
        activeGameId === null ? 'xl:grow xl:h-[calc(100dvh-3rem)] xl:min-h-[760px]' : 'xl:flex-1'
      }`}
    >
      {/* Header */}
      <header className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 clay-btn-purple flex items-center justify-center shrink-0">
            <Gamepad2 className="w-5 h-5 text-white" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] leading-none">
              Fun Games Arcade
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-ink-muted drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] mt-1">
              12 voice-interactive games tailored for Grades 3, 4 &amp; 5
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

      {/* Grade Switcher + Kid Voice Controls on one clean bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Filter games by grade">
          {GRADES.map((g) => {
            const active = selectedGrade === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectGrade(g)}
                className={`min-h-[44px] px-5 py-2 text-sm cursor-pointer ${getGradeButtonClass(
                  g,
                  active
                )}`}
              >
                Grade {g}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playPixelClick();
              setKidVoiceEnabled((v) => !v);
            }}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              effectiveVoiceEnabled ? 'clay-btn-emerald' : 'clay-btn-white text-ink-muted'
            }`}
          >
            {effectiveVoiceEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>Kid Voice: {effectiveVoiceEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleTestKidVoice}
            className="clay-btn-amber min-h-[44px] px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Say Hi, Kid Voice!</span>
          </button>
        </div>
      </div>

      {activeGameId === null ? (
        /* 12-Game Colorful Arcade Lobby — Natural Flow on Mobile/Tablet, 6-Card Vertical Snap Scroll on Desktop */
        <section
          aria-label="12 Fun Games for Grades 3 to 5"
          className="rounded-[30px] border-[1.5px] border-white/18 bg-[#0B170D]/56 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] overflow-hidden p-4 flex flex-col gap-3 xl:flex-1 xl:min-h-[520px] min-w-0"
        >
          <div className="hidden xl:flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-ink-muted shrink-0">
            <span className="tabular-nums">
              {visibleRange.start === visibleRange.end ? (
                <>
                  Game{' '}
                  <span className="font-mono font-bold text-ink">{visibleRange.start}</span>{' '}
                  of{' '}
                  <span className="font-mono font-bold text-ink">{ARCADE_GAMES.length}</span>
                </>
              ) : (
                <>
                  Games{' '}
                  <span className="font-mono font-bold text-ink">
                    {visibleRange.start}–{visibleRange.end}
                  </span>{' '}
                  of{' '}
                  <span className="font-mono font-bold text-ink">{ARCADE_GAMES.length}</span>
                </>
              )}
            </span>

            <span className="inline-flex items-center gap-1.5 text-ink-subtle">
              {visibleRange.atEnd ? (
                <>
                  <span>All {ARCADE_GAMES.length} games shown · Scroll up</span>
                  <ChevronUp className="w-3.5 h-3.5 text-purple-clay shrink-0" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Scroll down for more games</span>
                  <ChevronDown className="w-3.5 h-3.5 text-purple-clay shrink-0" aria-hidden="true" />
                </>
              )}
            </span>
          </div>

          <div
            ref={arcadeScrollRef}
            onScroll={syncVisibleRange}
            tabIndex={0}
            aria-label="Game cards"
            className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 xl:flex-1 xl:min-h-0 xl:py-1 xl:scroll-py-1 xl:overflow-y-auto xl:snap-y xl:snap-mandatory xl:overscroll-contain xl:auto-rows-[minmax(216px,calc((100%-1rem)/2))] xl:gap-x-3 xl:gap-y-4 focus-visible:outline-none min-w-0"
          >
            {ARCADE_GAMES.map((game, idx) => (
                <article
                  key={game.id}
                  className={`w-full min-w-0 min-h-[216px] xl:min-h-[216px] xl:h-full xl:snap-start xl:snap-always overflow-hidden rounded-[22px] border-[1.5px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 transition-transform duration-150 hover:-translate-y-0.5 ${game.cardSurface}`}
                >
                  <div className="flex flex-col gap-2 min-h-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-[14px] border-[1.5px] flex items-center justify-center shrink-0 ${game.accentBg} ${game.accentBorder}`}
                      >
                        <span className="scale-85 flex items-center justify-center">
                          {renderGameEmblem(game.id)}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-base font-bold text-ink leading-tight truncate">
                          {game.title}
                        </h2>
                        <div className={`text-[11px] font-bold mt-0.5 truncate ${game.accentText}`}>
                          <span className="font-mono text-ink-subtle tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>{' '}
                          · {game.category} · {game.coinsLabel}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs font-semibold text-ink-muted leading-snug line-clamp-2">
                      {game.tagline}
                    </p>

                    <div className="pt-1.5 border-t border-white/12 flex flex-col gap-0.5 text-[11px] font-semibold text-ink-muted">
                      <div className="truncate">
                        <span className="text-ink font-bold">Grade {selectedGrade}:</span>{' '}
                        {game.gradeFocus[selectedGrade]}
                      </div>
                      <div className={`flex items-center gap-1.5 font-bold min-w-0 ${game.accentText}`}>
                        <Mic className="w-3 h-3 shrink-0" />
                        <span className="truncate">Voice: {game.voiceCue}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLaunchGame(game.id, game.title)}
                    className="clay-btn-purple min-h-[38px] w-full py-1.5 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Now</span>
                  </button>
                </article>
            ))}
          </div>
        </section>
      ) : (
        /* Focused Interactive Game Arena */
        <div className="flex flex-col gap-4 xl:flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToArcade}
              className="clay-btn-white min-h-[44px] px-4 py-2 text-xs font-bold text-ink inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All 12 Fun Games</span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
              {ARCADE_GAMES.map((g, i) => {
                const isCurrent = g.id === activeGameId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleLaunchGame(g.id, g.title)}
                    title={g.title}
                    className={`min-h-[38px] min-w-[38px] px-2.5 text-xs font-mono font-bold tabular-nums inline-flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
                      isCurrent ? 'clay-btn-purple' : 'clay-btn-white text-ink-muted'
                    }`}
                  >
                    <span>{i + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <section className="rounded-[32px] border-[1.5px] border-[#74B9FF]/30 bg-[#0C1B2D]/60 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] p-5 sm:p-7 max-w-[820px] xl:flex-1 flex flex-col justify-center">
            {renderActiveGame()}
          </section>
        </div>
      )}
    </div>
  );
}
