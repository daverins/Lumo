import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { SUBJECT_META } from '../data/lumoData';
import { GradeLevel, LessonItem, LessonQuestion, SubjectKey } from '../types/lumo';
import {
  playPixelClick,
  playPixelCorrect,
  playPixelVictory,
  playPixelWrong,
} from '../utils/pixelAudio';
import {
  ClayBeaker,
  ClayBook,
  ClayCoin,
  ClayNumbers123,
  ClayPalette,
  ClayTrophy,
} from './ClayArtIcons';

interface ExamSubjectTheme {
  subject: SubjectKey;
  title: string;
  subtitle: string;
  cardBg: string;
  cardBorder: string;
  headerBg: string;
  ctaText: string;
  progressFill: string;
  softBg: string;
  softText: string;
}

export const EXAM_SUBJECT_THEMES: Record<SubjectKey, ExamSubjectTheme> = {
  stories: {
    subject: 'stories',
    title: 'Stories Exam',
    subtitle: 'World tales, comprehension & vocabulary',
    cardBg: 'bg-[#1D173A]/62 backdrop-blur-xl',
    cardBorder: 'border-[#A794FF]/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]',
    headerBg: 'bg-gradient-to-r from-[#5D44DC]/82 to-[#4531B2]/82 backdrop-blur-xl border-b border-white/18',
    ctaText: 'text-[#D4CAFF]',
    progressFill: 'bg-[#9480FF]',
    softBg: 'bg-[#9480FF]/22',
    softText: 'text-[#C8BFFF]',
  },
  math: {
    subject: 'math',
    title: 'Math Exam',
    subtitle: 'Basics, Numbers & Shapes mastery test',
    cardBg: 'bg-[#0C2925]/62 backdrop-blur-xl',
    cardBorder: 'border-[#5CE0CC]/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]',
    headerBg: 'bg-gradient-to-r from-[#229889]/82 to-[#176E64]/82 backdrop-blur-xl border-b border-white/18',
    ctaText: 'text-[#9DF5E7]',
    progressFill: 'bg-[#48D2BD]',
    softBg: 'bg-[#48D2BD]/22',
    softText: 'text-[#93F5E6]',
  },
  science: {
    subject: 'science',
    title: 'Science Exam',
    subtitle: 'Space, earth, biology & energy labs',
    cardBg: 'bg-[#0C2138]/62 backdrop-blur-xl',
    cardBorder: 'border-[#6BBBFF]/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]',
    headerBg: 'bg-gradient-to-r from-[#2A80D2]/82 to-[#1B5C9B]/82 backdrop-blur-xl border-b border-white/18',
    ctaText: 'text-[#A6D7FF]',
    progressFill: 'bg-[#56A8F5]',
    softBg: 'bg-[#56A8F5]/22',
    softText: 'text-[#A5D7FF]',
  },
  arts: {
    subject: 'arts',
    title: 'Arts Exam',
    subtitle: 'Color theory, design, craft & rhythm',
    cardBg: 'bg-[#341610]/62 backdrop-blur-xl',
    cardBorder: 'border-[#FF967A]/38 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]',
    headerBg: 'bg-gradient-to-r from-[#D9593E]/82 to-[#A83F29]/82 backdrop-blur-xl border-b border-white/18',
    ctaText: 'text-[#FFC0B0]',
    progressFill: 'bg-[#F07A60]',
    softBg: 'bg-[#F07A60]/22',
    softText: 'text-[#FFC0B0]',
  },
};

interface ExamQuestionItem {
  id: string;
  lessonTitle: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  hint: string;
}

interface AnswerRecord {
  question: ExamQuestionItem;
  selected: string;
  isCorrect: boolean;
}

interface ExamPracticeModalProps {
  subject: SubjectKey | null;
  grade: GradeLevel;
  lessons: LessonItem[];
  onClose: () => void;
  onCompleteExam: (coins: number, examLabel: string) => void;
}

const EXAM_LENGTH = 8;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildExamQuestions(
  lessons: LessonItem[],
  subject: SubjectKey,
  grade: GradeLevel
): ExamQuestionItem[] {
  const gradeLessons = lessons.filter((l) => l.subject === subject && l.grade === grade);
  const poolLessons =
    gradeLessons.length > 0 ? gradeLessons : lessons.filter((l) => l.subject === subject);

  const allQuestions: ExamQuestionItem[] = poolLessons.flatMap((lesson) =>
    lesson.questions.map((q: LessonQuestion) => ({
      id: `${lesson.id}-${q.id}`,
      lessonTitle: lesson.title,
      prompt: q.prompt,
      options: shuffle(q.options),
      correctAnswer: q.correctAnswer,
      hint: q.hint,
    }))
  );

  return shuffle(allQuestions).slice(0, Math.min(EXAM_LENGTH, allQuestions.length));
}

function renderExamIcon(subject: SubjectKey, size = 36) {
  switch (subject) {
    case 'stories':
      return <ClayBook size={size} />;
    case 'math':
      return <ClayNumbers123 size={size} />;
    case 'science':
      return <ClayBeaker size={size} />;
    case 'arts':
      return <ClayPalette size={size} />;
  }
}

function getGradeLetter(percent: number): { letter: string; praise: string } {
  if (percent >= 90) return { letter: 'A+', praise: 'Outstanding Genius Score!' };
  if (percent >= 80) return { letter: 'A', praise: 'Awesome Mastery!' };
  if (percent >= 70) return { letter: 'B', praise: 'Great Job! Almost Perfect!' };
  if (percent >= 50) return { letter: 'C', praise: 'Solid Effort! Keep Practicing!' };
  return { letter: 'Try Again', praise: 'Good practice run — review and try once more!' };
}

export function ExamPracticeModal({
  subject,
  grade,
  lessons,
  onClose,
  onCompleteExam,
}: ExamPracticeModalProps) {
  const [attemptSeed, setAttemptSeed] = useState(0);
  const questions = useMemo(() => {
    if (!subject) return [];
    // attemptSeed triggers a freshly shuffled exam on Retake
    void attemptSeed;
    return buildExamQuestions(lessons, subject, grade);
  }, [subject, grade, lessons, attemptSeed]);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const awardedRef = useRef(false);

  // Reset exam cleanly whenever subject/grade/attempt changes
  useEffect(() => {
    setCurrentIdx(0);
    setSelectedOpt(null);
    setRecords([]);
    setFinished(false);
    awardedRef.current = false;
  }, [subject, grade, attemptSeed]);

  // Allow Escape key to close modal
  useEffect(() => {
    if (!subject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subject, onClose]);

  if (!subject || questions.length === 0) return null;

  const theme = EXAM_SUBJECT_THEMES[subject];
  const safeIdx = Math.min(currentIdx, questions.length - 1);
  const currentQ = questions[safeIdx];
  const correctCount = records.filter((r) => r.isCorrect).length;
  const percent = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const earnedCoins = correctCount * 5;
  const progressPct = Math.round(((finished ? questions.length : safeIdx) / questions.length) * 100);

  const handleSelectOption = (option: string) => {
    if (selectedOpt !== null || finished) return;
    const isCorrect = option === currentQ.correctAnswer;
    setSelectedOpt(option);
    if (isCorrect) {
      playPixelCorrect();
    } else {
      playPixelWrong();
    }
    setRecords((prev) => [...prev, { question: currentQ, selected: option, isCorrect }]);
  };

  const handleNext = () => {
    if (selectedOpt === null || finished) return;
    playPixelClick();
    if (safeIdx + 1 < questions.length) {
      setCurrentIdx((idx) => idx + 1);
      setSelectedOpt(null);
    } else {
      setFinished(true);
      if (!awardedRef.current) {
        awardedRef.current = true;
        const finalCorrect = records.filter((r) => r.isCorrect).length;
        const coins = finalCorrect * 5;
        if (coins > 0) {
          playPixelVictory();
          onCompleteExam(coins, `${SUBJECT_META[subject].label} Exam (G${grade})`);
        }
      }
    }
  };

  const handleRetake = () => {
    playPixelClick();
    setAttemptSeed((s) => s + 1);
  };

  const { letter, praise } = getGradeLetter(percent);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${theme.title} — Grade ${grade}`}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="clay-card w-full max-w-[680px] max-h-[90dvh] overflow-y-auto overflow-x-hidden flex flex-col">
        {/* Subject-Colored Exam Header */}
        <div className={`${theme.headerBg} text-white px-5 py-4 sm:px-7 sm:py-5 flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-13 h-13 rounded-2xl bg-white/16 border border-white/25 backdrop-blur-md flex items-center justify-center shrink-0">
              {renderExamIcon(subject, 38)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-white/90">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>
                  Grade {grade} · {SUBJECT_META[subject].label} Board Exam
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight mt-0.5">
                {theme.title} Practice
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playPixelClick();
                onClose();
              }}
              aria-label="Close exam"
              className="w-10 h-10 clay-btn-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 flex flex-col gap-5">
          {/* Progress Meter */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-ink-muted tabular-nums">
              <span>
                {finished
                  ? `Exam Completed · ${questions.length} of ${questions.length} answered`
                  : `Question ${safeIdx + 1} of ${questions.length}`}
              </span>
              <span>Score so far: {correctCount}/{records.length}</span>
            </div>
            <div className="clay-progress-track h-3 w-full">
              <div
                className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {finished ? (
            /* Scorecard & Review Summary */
            <div className="flex flex-col gap-5">
              <div className="clay-inset p-6 flex flex-col items-center text-center gap-3">
                <ClayTrophy size={58} />
                <div className={`font-display text-3xl sm:text-4xl font-bold ${theme.softText}`}>
                  {letter} · {percent}%
                </div>
                <h3 className="font-display text-xl font-bold text-ink">{praise}</h3>
                <p className="text-sm font-semibold text-ink-muted tabular-nums">
                  You got {correctCount} out of {questions.length} right.
                </p>

                {earnedCoins > 0 ? (
                  <div className="inline-flex items-center gap-2 clay-btn-white px-5 py-2.5 font-display text-sm font-bold text-ink mt-1">
                    <ClayCoin size={22} />
                    <span>+{earnedCoins} Gold Coins Awarded!</span>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-pink-dark mt-1">
                    Answer at least 1 question right to win Exam Gold Coins!
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="clay-btn-purple min-h-[44px] px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retake Fresh Exam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playPixelClick();
                      onClose();
                    }}
                    className="clay-btn-white min-h-[44px] px-5 py-2.5 text-sm cursor-pointer"
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>

              {/* Answer Breakdown */}
              <div className="flex flex-col gap-2.5">
                <h4 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-clay" />
                  <span>Exam Answer Review</span>
                </h4>
                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                  {records.map((rec, i) => (
                    <div
                      key={`${rec.question.id}-${i}`}
                      className={`rounded-2xl border-[1.5px] p-3 text-xs flex items-start gap-2.5 ${
                        rec.isCorrect
                          ? 'bg-emerald-soft/60 border-emerald-clay/35'
                          : 'bg-pink-soft/60 border-pink-clay/35'
                      }`}
                    >
                      {rec.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-dark shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-pink-dark shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-ink leading-snug">
                          Q{i + 1}. {rec.question.prompt}
                        </p>
                        <p className="font-semibold text-ink-muted mt-0.5">
                          Your answer: <span className="text-ink">{rec.selected}</span>
                          {!rec.isCorrect && (
                            <>
                              {' '}· Correct:{' '}
                              <span className="text-emerald-dark font-bold">
                                {rec.question.correctAnswer}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Active Exam Question */
            <div className="flex flex-col gap-4">
              <div className="clay-inset p-5 sm:p-6">
                <div className={`text-xs font-bold uppercase tracking-wider mb-2 ${theme.softText}`}>
                  Topic · {currentQ.lessonTitle}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                  {currentQ.prompt}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.map((opt, optIdx) => {
                  const letterOpt = ['A', 'B', 'C', 'D'][optIdx] ?? String(optIdx + 1);
                  const answered = selectedOpt !== null;
                  const isChosen = selectedOpt === opt;
                  const isCorrectOpt = opt === currentQ.correctAnswer;

                  let btnClass = 'clay-btn-white text-ink hover:border-purple-clay';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass = 'clay-btn-emerald text-white';
                    } else if (isChosen) {
                      btnClass = 'rounded-full bg-pink-soft text-pink-dark border-[1.5px] border-pink-clay font-display font-bold';
                    } else {
                      btnClass = 'clay-btn-white text-ink-subtle opacity-65';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() => handleSelectOption(opt)}
                      className={`min-h-[56px] px-4 py-3 flex items-center gap-3 text-left cursor-pointer disabled:cursor-default ${btnClass}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                          answered && isCorrectOpt
                            ? 'bg-white/25 text-white'
                            : `${theme.softBg} ${theme.softText}`
                        }`}
                      >
                        {letterOpt}
                      </span>
                      <span className="font-display text-sm sm:text-base font-bold leading-snug">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs font-bold flex items-center gap-2 ${
                      selectedOpt === currentQ.correctAnswer
                        ? 'bg-emerald-soft text-emerald-dark'
                        : 'bg-amber-soft text-amber-dark'
                    }`}
                  >
                    {selectedOpt === currentQ.correctAnswer ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {selectedOpt === currentQ.correctAnswer
                        ? `Correct! ${currentQ.hint}`
                        : `Answer: ${currentQ.correctAnswer} — ${currentQ.hint}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="clay-btn-purple min-h-[44px] px-6 py-2.5 text-sm shrink-0 cursor-pointer"
                  >
                    {currentIdx + 1 < questions.length ? 'Next Question' : 'See Exam Results'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
