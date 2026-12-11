import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { LessonItem, LessonQuestion } from '../types/lumo';
import {
  playPixelClick,
  playPixelCorrect,
  playPixelVictory,
  playPixelWrong,
} from '../utils/pixelAudio';
import {
  ClayBook,
  ClayCoin,
  ClaySingleShape,
  ClaySmilingStar,
  ClayTrophy,
} from './ClayArtIcons';
import { LessonSceneIllustration } from './LessonSceneIllustration';
import { LessonSymbolArt } from './LessonSymbolArt';

interface LessonPlayerModalProps {
  lesson: LessonItem | null;
  currentProgress: number;
  onClose: () => void;
  onStepProgress: (lessonId: string, completedStepCount: number) => void;
  onCompleteLesson: (lessonId: string) => void;
}

const PATTERN_CLAY_COLORS = [
  'clay-badge-blue text-white',
  'clay-badge-orange text-[#16200D]',
  'clay-badge-green text-white',
  'clay-badge-pink text-white',
];

function VisualQuestionBlock({ visual }: { visual: NonNullable<LessonQuestion['visualItems']> }) {
  if (visual.type === 'pattern' && visual.sequence) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 py-2">
        {visual.sequence.map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            className={`w-13 h-13 flex items-center justify-center font-display text-xl font-bold ${
              item === '?'
                ? 'clay-icon-well text-purple-clay !border-[1.5px] !border-dashed !border-purple-clay'
                : PATTERN_CLAY_COLORS[idx % PATTERN_CLAY_COLORS.length]
            }`}
          >
            {item}
          </div>
        ))}
      </div>
    );
  }

  if (visual.type === 'shapes' && visual.shapeType) {
    return (
      <div className="flex items-center justify-center py-2">
        <div className="w-24 h-24 clay-icon-well flex items-center justify-center">
          <ClaySingleShape shape={visual.shapeType} size={74} />
        </div>
      </div>
    );
  }

  const renderGroup = (count: number, kind: 'stars' | 'apples' | 'blocks') => (
    <div className="flex flex-wrap items-center justify-center gap-2 max-w-[280px]">
      {Array.from({ length: count }).map((_, i) => {
        if (kind === 'stars') {
          return <ClaySmilingStar key={i} size={40} />;
        }
        if (kind === 'apples') {
          return <ClayCoin key={i} size={36} />;
        }
        return (
          <div
            key={i}
            className="w-10 h-10 clay-badge-orange"
            aria-hidden="true"
          />
        );
      })}
    </div>
  );

  const kind =
    visual.type === 'stars' ? 'stars' : visual.type === 'apples' ? 'apples' : 'blocks';

  if (visual.leftCount !== undefined && visual.rightCount !== undefined && visual.operator) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-4 py-2">
        {renderGroup(visual.leftCount, kind)}
        <span className="w-11 h-11 clay-btn-purple flex items-center justify-center font-display text-2xl font-bold">
          {visual.operator}
        </span>
        {renderGroup(visual.rightCount, kind)}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-2">
      {renderGroup(visual.count ?? 5, kind)}
    </div>
  );
}

export function LessonPlayerModal({
  lesson,
  currentProgress,
  onClose,
  onStepProgress,
  onCompleteLesson,
}: LessonPlayerModalProps) {
  const storyPages = lesson?.storyPages ?? [];
  const totalStepsCount = (lesson?.storyPages?.length ?? 0) + (lesson?.questions.length ?? 0);

  // Resume cleanly from saved step if mid-lesson (1..totalSteps-1); otherwise always start from step 0 (Step 1 of 5)
  const initialStepOffset =
    lesson && currentProgress > 0 && currentProgress < totalStepsCount ? currentProgress : 0;
  const initialStoryIdx = Math.min(initialStepOffset, storyPages.length);
  const initialQuestionIdx = Math.max(0, initialStepOffset - storyPages.length);

  const [storyIndex, setStoryIndex] = useState(initialStoryIdx);
  const [questionIndex, setQuestionIndex] = useState(initialQuestionIdx);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const completedRef = useRef(false);
  const [wasAlreadyCompleted] = useState(
    Boolean(lesson && currentProgress >= totalStepsCount)
  );

  useEffect(() => {
    if (!lesson) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lesson, onClose]);

  if (!lesson) return null;

  const inStoryPhase = storyPages.length > 0 && storyIndex < storyPages.length;
  const currentQuestion = lesson.questions[questionIndex];

  // Completed step count in this session starts at 0 on Step 1 and climbs 0 -> 1 -> 2 -> 3 -> 4 -> 5
  const completedInSession = finished
    ? totalStepsCount
    : inStoryPhase
    ? storyIndex
    : storyPages.length + questionIndex;
  const currentStepNum = Math.min(totalStepsCount, completedInSession + 1);
  const progressPercent =
    totalStepsCount > 0 ? Math.round((completedInSession / totalStepsCount) * 100) : 0;

  const handleSelectOption = (option: string) => {
    if (status === 'correct' || finished) return;
    setSelectedOption(option);

    if (option === currentQuestion.correctAnswer) {
      setStatus('correct');
      playPixelCorrect();
    } else {
      setStatus('wrong');
      setShowHint(true);
      playPixelWrong();
    }
  };

  const handleNext = () => {
    if (finished) return;
    if (!inStoryPhase && status !== 'correct') return;
    playPixelClick();

    if (inStoryPhase) {
      const nextStoryIdx = storyIndex + 1;
      setStoryIndex(nextStoryIdx);
      onStepProgress(lesson.id, nextStoryIdx);
      return;
    }

    const completedAfterThisQuestion = storyPages.length + questionIndex + 1;
    if (questionIndex + 1 < lesson.questions.length) {
      setQuestionIndex((q) => q + 1);
      setSelectedOption(null);
      setStatus('idle');
      setShowHint(false);
      onStepProgress(lesson.id, completedAfterThisQuestion);
    } else {
      if (completedRef.current) return;
      completedRef.current = true;
      setFinished(true);
      playPixelVictory();
      onCompleteLesson(lesson.id);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="clay-card w-full max-w-[660px] max-h-[90dvh] overflow-y-auto p-4 sm:p-7 flex flex-col gap-5">
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 clay-icon-well shrink-0 flex items-center justify-center p-1.5">
              <LessonSymbolArt symbolKey={lesson.symbolKey} size={48} />
            </div>
            <div className="min-w-0">
              <span className="font-display text-xs font-bold text-purple-clay bg-purple-soft px-3 py-1 rounded-full">
                {finished
                  ? `Completed · ${totalStepsCount}/${totalStepsCount}`
                  : `Step ${currentStepNum} of ${totalStepsCount} · ${completedInSession}/${totalStepsCount} done`}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1.5 leading-snug">
                {lesson.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playPixelClick();
              onClose();
            }}
            aria-label="Close lesson"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5 text-ink" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="clay-progress-track h-3 w-full">
          <div
            className="h-full clay-progress-fill-purple transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Body */}
        {finished ? (
          <div className="clay-inset p-6 flex flex-col items-center text-center gap-4">
            <div className="w-20 h-20 clay-icon-well flex items-center justify-center">
              <ClayTrophy size={54} />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-ink">Great Job, You’re a Star!</h3>
              <p className="text-sm font-semibold text-ink-muted mt-1">
                You completed {lesson.title} ({totalStepsCount}/{totalStepsCount} steps).
              </p>
            </div>
            <div className="inline-flex items-center gap-2 clay-btn-white px-5 py-2.5 font-display text-base font-bold text-ink">
              <ClayCoin size={24} />
              <span>
                +{wasAlreadyCompleted ? 5 : lesson.coinReward}{' '}
                {wasAlreadyCompleted ? 'Practice Bonus Coins' : 'Coins Earned'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onClose();
              }}
              className="clay-btn-purple px-6 py-3 text-sm cursor-pointer mt-1"
            >
              Continue Learning
            </button>
          </div>
        ) : inStoryPhase ? (
          <div className="flex flex-col gap-4">
            <LessonSceneIllustration
              lesson={lesson}
              stepIndex={storyIndex}
              stepKind="story"
              stepTitle={storyPages[storyIndex].title}
              stepTopicText={storyPages[storyIndex].text}
            />
            <div className="clay-inset p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2.5 text-purple-clay font-display text-lg font-bold">
                <ClayBook size={28} />
                <span>{storyPages[storyIndex].title}</span>
              </div>
              <p className="text-[15px] leading-relaxed font-medium text-ink">
                {storyPages[storyIndex].text}
              </p>
              <div className="bg-amber-soft border border-amber-clay/30 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs font-semibold text-amber-dark">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-amber-clay" />
                <span>
                  <strong>Fun Fact:</strong> {storyPages[storyIndex].funFact}
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="clay-btn-purple px-5 py-3 text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {storyIndex + 1 < storyPages.length ? 'Next Chapter' : 'Start Quick Quiz'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <LessonSceneIllustration
              lesson={lesson}
              stepIndex={storyPages.length + questionIndex}
              stepKind="quiz"
              stepTitle={`Challenge ${questionIndex + 1}`}
              stepTopicText={`${currentQuestion.prompt} ${currentQuestion.hint}`}
              visualItems={currentQuestion.visualItems}
              compact
            />
            <div className="clay-inset p-5 flex flex-col gap-3">
              <h3 className="font-display text-lg font-bold text-ink text-center">
                {currentQuestion.prompt}
              </h3>
              {currentQuestion.visualItems && (
                <VisualQuestionBlock visual={currentQuestion.visualItems} />
              )}
            </div>

            {/* Answer Choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOption === opt;
                const isCorrectChoice = status === 'correct' && isSelected;
                const isWrongChoice = status === 'wrong' && isSelected;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={`min-h-[56px] px-4 py-3 text-base font-display font-bold cursor-pointer ${
                      isCorrectChoice
                        ? 'clay-btn-emerald'
                        : isWrongChoice
                        ? 'rounded-full bg-pink-soft text-pink-dark border-[1.5px] border-pink-clay'
                        : 'clay-btn-white text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {/* Feedback & Hint */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {status === 'correct' ? (
                <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-dark">
                  <CheckCircle2 className="w-5 h-5 text-emerald-clay" />
                  <span>Awesome! You nailed it!</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="text-xs font-bold text-purple-clay inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>{showHint ? currentQuestion.hint : 'Need a hint?'}</span>
                </button>
              )}

              {status === 'correct' && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="clay-btn-purple px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>
                    {questionIndex + 1 < lesson.questions.length ? 'Next Question' : 'Finish Lesson'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
