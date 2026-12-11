import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { GNOSIS_IMAGES, SUBJECT_META } from '../data/lumoData';
import {
  GnosisProgressState,
  GradeLevel,
  LessonItem,
  MathCategory,
  SubjectKey,
} from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import { getGradeButtonClass, SUBJECT_BOARD_THEMES } from '../utils/boardThemes';
import { ClayGiftBox, ClayTrophy } from './ClayArtIcons';
import { ClayImage } from './ClayImage';
import { LessonSymbolArt } from './LessonSymbolArt';
import { TopWidgets } from './TopWidgets';

interface LearnScreenProps {
  state: GnosisProgressState;
  lessons: LessonItem[];
  activeSubject: SubjectKey;
  unreadCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onChangeSubject: (subject: SubjectKey) => void;
  onBackHome: () => void;
  onOpenLesson: (lesson: LessonItem) => void;
  onOpenNotifications: () => void;
  onGoToRewards: () => void;
}

const MATH_TOPICS: MathCategory[] = ['Basics', 'Numbers', 'Shapes'];
const GRADE_FILTERS: GradeLevel[] = [3, 4, 5];
const SUBJECTS: SubjectKey[] = ['stories', 'math', 'science', 'arts'];

export function LearnScreen({
  state,
  lessons,
  activeSubject,
  unreadCount,
  soundEnabled,
  onToggleSound,
  onChangeSubject,
  onBackHome,
  onOpenLesson,
  onOpenNotifications,
  onGoToRewards,
}: LearnScreenProps) {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(state.grade);
  const [selectedMathTopic, setSelectedMathTopic] = useState<MathCategory>('Basics');
  const [visibleRange, setVisibleRange] = useState<{
    start: number;
    end: number;
    atEnd: boolean;
    hasOverflow: boolean;
  }>({ start: 1, end: 3, atEnd: false, hasOverflow: false });

  const lessonsScrollRef = useRef<HTMLDivElement | null>(null);
  const subjectMeta = SUBJECT_META[activeSubject];
  const boardTheme = SUBJECT_BOARD_THEMES[activeSubject];

  useEffect(() => {
    setSelectedGrade(state.grade);
    setSelectedMathTopic('Basics');
  }, [activeSubject, state.grade]);

  // Always sort lessons strictly by grade (Grade 3 -> Grade 4 -> Grade 5)
  const subjectLessons = lessons
    .filter((l) => l.subject === activeSubject)
    .sort((a, b) => a.grade - b.grade);

  const filteredLessons = subjectLessons.filter((l) => {
    if (l.grade !== selectedGrade) return false;
    if (activeSubject === 'math') {
      return l.mathCategories?.includes(selectedMathTopic) ?? false;
    }
    return true;
  });

  const syncVisibleRange = useCallback(() => {
    const container = lessonsScrollRef.current;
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

    const total = filteredLessons.length;
    const start = visibleIndices.length > 0 ? visibleIndices[0] : total > 0 ? 1 : 0;
    const end =
      visibleIndices.length > 0 ? visibleIndices[visibleIndices.length - 1] : Math.min(3, total);
    const atEnd = !hasOverflow || scrollTop + clientHeight >= scrollHeight - 8;

    setVisibleRange((prev) =>
      prev.start === start &&
      prev.end === end &&
      prev.atEnd === atEnd &&
      prev.hasOverflow === hasOverflow
        ? prev
        : { start, end, atEnd, hasOverflow }
    );
  }, [filteredLessons.length]);

  useEffect(() => {
    const container = lessonsScrollRef.current;
    if (container) {
      container.scrollTop = 0;
    }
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
  }, [activeSubject, selectedGrade, selectedMathTopic, filteredLessons.length, syncVisibleRange]);

  const totalSteps = subjectLessons.reduce((sum, l) => sum + l.totalSteps, 0);
  const completedSteps = subjectLessons.reduce(
    (sum, l) => sum + (state.lessonProgress[l.id] ?? l.completedSteps),
    0
  );
  const completedLessonsCount = subjectLessons.filter(
    (l) => (state.lessonProgress[l.id] ?? l.completedSteps) >= l.totalSteps
  ).length;
  const masteryPercent =
    totalSteps > 0 ? Math.max(0, Math.min(100, Math.round((completedSteps / totalSteps) * 100))) : 0;

  const weeklyPercent =
    state.weeklyChallengeTarget > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((state.weeklyChallengeCompleted / state.weeklyChallengeTarget) * 100)
          )
        )
      : 0;

  const bannerSubtitle =
    activeSubject === 'math'
      ? 'Explore Basics, Numbers, and Shapes individually tailored for Grade 3, Grade 4, and Grade 5.'
      : activeSubject === 'science'
      ? 'Investigate space, botany, matter, weather, geology, and human biology across 15 discovery labs.'
      : activeSubject === 'stories'
      ? 'Read Kids Learning Quest adventures, African & world folklore, and inspiring biographies across 15 stories.'
      : 'Create with color theory, mosaics, pottery, watercolor, architecture, and animation in 15 studio lessons.';

  return (
    <div className="flex flex-col gap-5 sm:gap-6 xl:gap-5 xl:grow xl:h-[calc(100dvh-3rem)] xl:min-h-[940px] min-w-0">
      {/* Header */}
      <header className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onBackHome();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-ink" strokeWidth={2.6} />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] leading-none">
              {subjectMeta.label}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-ink-muted drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] mt-1 line-clamp-2">
              {subjectMeta.description}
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

      {/* Subject Switcher with Coordinated Board Colors */}
      <div className="flex flex-wrap gap-2.5 shrink-0">
        {SUBJECTS.map((subj) => {
          const isActive = activeSubject === subj;
          const count = lessons.filter((l) => l.subject === subj).length;
          const subjTheme = SUBJECT_BOARD_THEMES[subj];
          return (
            <button
              key={subj}
              type="button"
              onClick={() => {
                playPixelClick();
                onChangeSubject(subj);
                setSelectedGrade(state.grade);
              }}
              className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-full border-[1.5px] font-display font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                isActive ? subjTheme.activeTabClass : `${subjTheme.dockTileSurface} text-ink`
              }`}
            >
              <span>{SUBJECT_META[subj].label}</span>
              <span
                className={`text-xs font-mono font-bold tabular-nums ${
                  isActive ? 'text-white/90' : subjTheme.countBadgeClass
                }`}
              >
                · {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Top Overview Grid: Subject Banner & Board Mastery (Left) + Weekly Challenge (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.62fr_1fr] gap-5 items-stretch min-w-0 shrink-0">
        {/* Left: Subject Hero Banner + Board Mastery */}
        <div className="flex flex-col gap-4 sm:gap-5 min-w-0">
          <section className={`${subjectMeta.bannerClass} overflow-hidden p-5 sm:p-6`}>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1.15fr] gap-5 items-center">
              <div className="min-w-0">
                <p className="text-xs font-display font-bold tracking-wide text-white/85 mb-2">
                  Grades 3–5 · {subjectLessons.length} Lessons ·{' '}
                  {Math.round(subjectLessons.length / 3)} Per Grade
                </p>
                <h2 className="font-display text-2xl sm:text-[28px] font-bold leading-tight [text-wrap:balance]">
                  {subjectMeta.bannerTitle}
                </h2>
                <p className="text-sm font-medium text-white/90 mt-2">{bannerSubtitle}</p>
                <p className="mt-3 text-xs font-display font-bold text-white/90">
                  Guide: {subjectMeta.heroCharacterName}
                </p>
              </div>
              <ClayImage
                src={subjectMeta.heroImage}
                alt={`${subjectMeta.heroCharacterName} — 3D guide for ${subjectMeta.label}`}
                fallbackIcon="book"
                className="w-full aspect-[16/9] object-cover object-center"
              />
            </div>
          </section>

          {/* Subject Mastery Card */}
          <section
            className={`rounded-[26px] border-[1.5px] overflow-hidden px-5 py-3.5 flex-1 flex flex-col justify-between gap-2.5 min-w-0 ${boardTheme.sidebarCardSurface}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-ink leading-tight">
                  {subjectMeta.label} Board Mastery
                </h2>
                <p className="text-xs font-semibold text-ink-muted tabular-nums mt-0.5">
                  {completedLessonsCount} / {subjectLessons.length} lessons · {completedSteps} /{' '}
                  {totalSteps} steps completed
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className={`font-display text-2xl font-bold tabular-nums ${boardTheme.accentText}`}>
                  {masteryPercent}%
                </span>
                <div
                  className={`w-9 h-9 rounded-[14px] border-[1.5px] flex items-center justify-center ${boardTheme.iconWellSurface}`}
                >
                  <ClayTrophy size={22} />
                </div>
              </div>
            </div>

            <div className={`h-2 w-full rounded-full border overflow-hidden ${boardTheme.progressTrack}`}>
              <div
                className={`h-full rounded-full transition-all duration-300 ${boardTheme.progressFill}`}
                style={{ width: `${masteryPercent}%` }}
              />
            </div>
          </section>
        </div>

        {/* Right: Weekly Challenge Card stretched flush with the left column */}
        <section
          className={`rounded-[28px] border-[1.5px] overflow-hidden p-4 sm:p-4.5 flex flex-col justify-between gap-3 min-h-0 min-w-0 ${boardTheme.secondaryCardSurface}`}
        >
          <div className="flex items-center justify-between shrink-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-ink">Weekly Challenge</h2>
            <ClayGiftBox size={28} />
          </div>

          <div className="relative w-full h-36 lg:h-auto lg:flex-1 lg:min-h-[120px]">
            <ClayImage
              src={GNOSIS_IMAGES.weeklyMonster}
              alt="3D clay smiling green monster next to a pink gift box with purple ribbon"
              fallbackIcon="gift"
              className="w-full h-full lg:absolute lg:inset-0 object-cover"
            />
          </div>

          <div className="shrink-0 flex flex-col gap-2.5">
            <div>
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-ink gap-2">
                <span>Complete {state.weeklyChallengeTarget} lessons this week</span>
                <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${boardTheme.accentText}`}>
                  {state.weeklyChallengeCompleted}/{state.weeklyChallengeTarget}
                </span>
              </div>
              <div className={`h-2.5 w-full mt-1.5 rounded-full border overflow-hidden ${boardTheme.progressTrack}`}>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${boardTheme.progressFill}`}
                  style={{ width: `${weeklyPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onGoToRewards();
              }}
              className="clay-btn-purple min-h-[40px] w-full py-2 text-xs sm:text-sm cursor-pointer"
            >
              View Rewards
            </button>
          </div>
        </section>
      </div>

      {/* Standalone Full-Width Lessons Section */}
      <section
        aria-label={`${subjectMeta.label} Lessons`}
        className={`rounded-[30px] border-[1.5px] overflow-hidden p-4 sm:p-5 flex flex-col gap-3 transition-colors xl:flex-1 xl:min-h-[328px] min-w-0 ${boardTheme.columnSurface}`}
      >
        {/* Lessons Section Header + Integrated Grade & Math Topic Filters */}
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-tight">
              Grade {selectedGrade} {subjectMeta.label} Lessons
              {activeSubject === 'math' ? ` · ${selectedMathTopic}` : ''}
            </h2>
            <p className={`font-mono text-xs font-bold tabular-nums mt-0.5 ${boardTheme.accentText}`}>
              {filteredLessons.length} {filteredLessons.length === 1 ? 'lesson' : 'lessons'} available
            </p>
          </div>

          <div className="flex flex-col items-start xl:flex-row xl:items-center xl:justify-end gap-1.5 xl:gap-2 shrink-0">
            <div
              className="flex flex-wrap items-center justify-start xl:justify-end gap-1.5"
              role="group"
              aria-label="Filter by grade"
            >
              {GRADE_FILTERS.map((grade) => {
                const active = selectedGrade === grade;
                return (
                  <button
                    key={String(grade)}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      playPixelClick();
                      setSelectedGrade(grade);
                    }}
                    className={`min-h-[36px] px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${getGradeButtonClass(
                      grade,
                      active
                    )}`}
                  >
                    <span>Grade {grade}</span>
                  </button>
                );
              })}
            </div>

            {activeSubject === 'math' && (
              <>
                <span aria-hidden="true" className="hidden xl:block w-px h-6 bg-white/15 shrink-0" />
                <div
                  className="flex flex-wrap items-center justify-start xl:justify-end gap-1.5"
                  role="group"
                  aria-label="Filter by Math topic"
                >
                  {MATH_TOPICS.map((cat) => {
                    const active = selectedMathTopic === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          playPixelClick();
                          setSelectedMathTopic(cat);
                        }}
                        className={`min-h-[30px] xl:min-h-[36px] px-3 py-1 xl:py-1.5 text-[11px] xl:text-xs leading-none whitespace-nowrap shrink-0 cursor-pointer ${
                          active ? 'clay-btn-amber' : 'clay-btn-white text-ink-muted'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Auto-Sized Grid on Phones/Tablets · 3-Card Vertical Snap-Scrolling Grid on Desktop */}
        {filteredLessons.length === 0 ? (
          <div className="clay-inset p-5 text-center text-sm font-semibold text-ink-muted">
            Select Grade 3, Grade 4, or Grade 5 to explore lessons.
          </div>
        ) : (
          <div className="flex flex-col gap-2 xl:flex-1 xl:min-h-0 min-w-0 overflow-hidden">
            {visibleRange.hasOverflow && (
              <div className="hidden xl:flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-ink-muted shrink-0">
                <span className="tabular-nums">
                  {visibleRange.start === visibleRange.end ? (
                    <>
                      Lesson{' '}
                      <span className="font-mono font-bold text-ink">{visibleRange.start}</span>{' '}
                      of{' '}
                      <span className="font-mono font-bold text-ink">
                        {filteredLessons.length}
                      </span>
                    </>
                  ) : (
                    <>
                      Lessons{' '}
                      <span className="font-mono font-bold text-ink">
                        {visibleRange.start}–{visibleRange.end}
                      </span>{' '}
                      of{' '}
                      <span className="font-mono font-bold text-ink">
                        {filteredLessons.length}
                      </span>
                    </>
                  )}
                </span>

                <span className="inline-flex items-center gap-1.5 text-ink-subtle">
                  {visibleRange.atEnd ? (
                    <>
                      <span>All {filteredLessons.length} lessons shown · Scroll up</span>
                      <ChevronUp
                        className="w-3.5 h-3.5 text-purple-clay shrink-0"
                        aria-hidden="true"
                      />
                    </>
                  ) : (
                    <>
                      <span>Scroll down for more lessons</span>
                      <ChevronDown
                        className="w-3.5 h-3.5 text-purple-clay shrink-0"
                        aria-hidden="true"
                      />
                    </>
                  )}
                </span>
              </div>
            )}

            <div
              ref={lessonsScrollRef}
              onScroll={syncVisibleRange}
              tabIndex={visibleRange.hasOverflow ? 0 : undefined}
              aria-label="Lesson cards"
              className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 xl:flex-1 xl:min-h-0 xl:py-1 xl:scroll-py-1 xl:overflow-y-auto xl:snap-y xl:snap-mandatory xl:overscroll-contain xl:auto-rows-[minmax(184px,100%)] xl:gap-x-3.5 xl:gap-y-4 focus-visible:outline-none min-w-0"
            >
              {filteredLessons.map((lesson, idx) => {
                const cardNum = idx + 1;
                const done = state.lessonProgress[lesson.id] ?? lesson.completedSteps;
                const pct =
                  lesson.totalSteps > 0
                    ? Math.max(0, Math.min(100, Math.round((done / lesson.totalSteps) * 100)))
                    : 0;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      playPixelClick();
                      onOpenLesson(lesson);
                    }}
                    className={`w-full min-w-0 min-h-[176px] xl:min-h-[184px] xl:h-full xl:snap-start xl:snap-always overflow-hidden rounded-[22px] border-[1.5px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 text-left transition-transform duration-150 cursor-pointer hover:-translate-y-0.5 ${boardTheme.cardSurface}`}
                  >
                    <div className="flex flex-col gap-2 min-h-0 min-w-0">
                      <div className="flex items-start justify-between gap-2.5 shrink-0">
                        <div
                          className={`w-11 h-11 rounded-[14px] border-[1.5px] shrink-0 flex items-center justify-center p-1 ${boardTheme.iconWellSurface}`}
                        >
                          <LessonSymbolArt symbolKey={lesson.symbolKey} size={32} />
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${boardTheme.accentText}`}
                          >
                            {String(cardNum).padStart(2, '0')}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`w-8 h-8 rounded-full border-[1.5px] flex items-center justify-center ${boardTheme.ctaCircleClass}`}
                          >
                            <ChevronRight className="w-4 h-4 text-white" strokeWidth={2.8} />
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] sm:text-base font-bold text-ink leading-snug line-clamp-2">
                          {lesson.title}
                        </h3>
                        <p className="text-xs font-semibold text-ink-muted mt-0.5 line-clamp-2 leading-snug">
                          {lesson.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pt-0.5 shrink-0 min-w-0">
                      <div
                        className={`h-2 flex-1 rounded-full border overflow-hidden ${boardTheme.progressTrack}`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${boardTheme.progressFill}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${boardTheme.accentText}`}
                      >
                        {done} / {lesson.totalSteps}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
