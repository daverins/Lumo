import { useEffect, useState } from 'react';
import { SUBJECT_META } from '../data/lumoData';
import { GnosisProgressState, GradeLevel, LessonItem } from '../types/lumo';
import {
  getGradeButtonClass,
  RECOMMENDED_BY_GRADE,
  SUBJECT_BOARD_THEMES,
} from '../utils/boardThemes';
import { playPixelClick } from '../utils/pixelAudio';
import { ClayImage } from './ClayImage';

interface RecommendedSectionProps {
  state: GnosisProgressState;
  lessons: LessonItem[];
  onOpenLesson: (lesson: LessonItem) => void;
  onSeeAllLessons: () => void;
}

export function RecommendedSection({
  state,
  lessons,
  onOpenLesson,
  onSeeAllLessons,
}: RecommendedSectionProps) {
  const [recommendedGrade, setRecommendedGrade] = useState<GradeLevel>(state.grade);

  useEffect(() => {
    setRecommendedGrade(state.grade);
  }, [state.grade]);

  const recommendedSpecs = RECOMMENDED_BY_GRADE[recommendedGrade];

  return (
    <section
      aria-label="Recommended for You"
      className="w-full rounded-[24px] sm:rounded-[32px] border-[1.5px] border-white/18 bg-[#0C1A0F]/58 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_12px_28px_rgba(0,0,0,0.28)] overflow-hidden p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 mb-3 px-1">
        <h2 className="font-display text-lg sm:text-xl font-bold text-ink drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
          Recommended for You
        </h2>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 ml-auto">
          <div className="flex items-center gap-1.5" role="group" aria-label="Recommended lesson grade">
            {([3, 4, 5] as GradeLevel[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  playPixelClick();
                  setRecommendedGrade(g);
                }}
                aria-pressed={recommendedGrade === g}
                className={`min-h-[40px] px-3.5 py-1.5 text-xs whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${getGradeButtonClass(
                  g,
                  recommendedGrade === g
                )}`}
              >
                <span>Grade {g}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onSeeAllLessons();
            }}
            className="min-h-[40px] min-w-[44px] px-2.5 rounded-full font-display text-sm font-bold text-purple-dark hover:bg-white/10 hover:underline inline-flex items-center justify-center whitespace-nowrap cursor-pointer drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
          >
            See all
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
        {recommendedSpecs.map((spec) => {
          const lesson =
            lessons.find((l) => l.id === spec.lessonId) ??
            lessons.find((l) => l.subject === spec.subject && l.grade === recommendedGrade) ??
            lessons[0];
          const theme = SUBJECT_BOARD_THEMES[lesson.subject];
          const done = state.lessonProgress[lesson.id] ?? lesson.completedSteps;
          const pct =
            lesson.totalSteps > 0 ? Math.min(100, Math.round((done / lesson.totalSteps) * 100)) : 0;

          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => {
                playPixelClick();
                onOpenLesson(lesson);
              }}
              className={`rounded-[20px] sm:rounded-[22px] border-[1.5px] p-3.5 flex flex-col justify-between text-left transition-all cursor-pointer hover:-translate-y-0.5 min-w-0 ${theme.cardSurface}`}
            >
              <ClayImage
                src={spec.image}
                alt={spec.alt}
                fallbackIcon={
                  lesson.subject === 'science'
                    ? 'science'
                    : lesson.subject === 'arts'
                      ? 'palette'
                      : lesson.subject === 'math'
                        ? 'star'
                        : 'book'
                }
                className="w-full aspect-[16/9] object-cover object-center mb-3"
              />
              <div className="px-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-bold text-ink leading-snug truncate">
                      {lesson.title}
                    </h3>
                    <p className={`text-xs font-bold mt-0.5 truncate ${theme.accentText}`}>
                      {SUBJECT_META[lesson.subject].label} · Grade {lesson.grade}
                    </p>
                  </div>
                  <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${theme.accentText}`}>
                    {done}/{lesson.totalSteps}
                  </span>
                </div>
                <div className={`h-2 w-full rounded-full border overflow-hidden ${theme.progressTrack}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
