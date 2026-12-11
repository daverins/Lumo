import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock, Sparkles, X } from 'lucide-react';
import { GNOSIS_IMAGES, SUBJECT_META } from '../data/lumoData';
import { CharacterStyle, GradeLevel, LessonItem, SubjectKey } from '../types/lumo';
import { getGradeButtonClass, SUBJECT_BOARD_THEMES } from '../utils/boardThemes';
import { playPixelClick } from '../utils/pixelAudio';
import { BrandLogo } from './BrandLogo';
import { ClayBeaker, ClayBook, ClayNumbers123, ClayPalette } from './ClayArtIcons';

interface WelcomeAvatarModalProps {
  isOpen: boolean;
  initialStyle: CharacterStyle;
  initialName: string;
  initialGrade: GradeLevel;
  initialSubject: SubjectKey;
  lessons: LessonItem[];
  onConfirm: (
    style: CharacterStyle,
    optionalName: string,
    startingSubject: SubjectKey,
    grade: GradeLevel
  ) => void;
  onSkip: () => void;
}

const AVATAR_OPTIONS: {
  style: CharacterStyle;
  title: string;
  subtitle: string;
  image: string;
  alt: string;
  tintIdle: string;
  tintActive: string;
  stageBg: string;
}[] = [
  {
    style: 'girl',
    title: 'Girl Explorer',
    subtitle: 'Lavender Knit & Curls',
    image: GNOSIS_IMAGES.gnosisGirlSit,
    alt: '3D Girl Explorer buddy in lavender sweater',
    tintIdle:
      'border-white/18 bg-[#1A1324]/56 hover:border-[#E4B8FF]/45 hover:bg-[#231932]/66',
    tintActive:
      'border-[#C6EA72] bg-gradient-to-b from-[#233216]/76 via-[#152414]/72 to-[#1D172B]/74 shadow-[0_0_0_2px_rgba(198,234,114,0.34),0_16px_32px_rgba(0,0,0,0.4)] -translate-y-0.5',
    stageBg:
      'bg-gradient-to-b from-[#332248]/55 via-[#1C2A1A]/45 to-[#0D1A10]/65 border-white/14',
  },
  {
    style: 'boy',
    title: 'Boy Explorer',
    subtitle: 'Sky-Blue Hoodie & Curls',
    image: GNOSIS_IMAGES.gnosisBoySit,
    alt: '3D Boy Explorer buddy in sky-blue hoodie',
    tintIdle:
      'border-white/18 bg-[#101E2E]/56 hover:border-[#9AD0FF]/45 hover:bg-[#15273B]/66',
    tintActive:
      'border-[#C6EA72] bg-gradient-to-b from-[#1E3316]/76 via-[#12261C]/72 to-[#112438]/74 shadow-[0_0_0_2px_rgba(198,234,114,0.34),0_16px_32px_rgba(0,0,0,0.4)] -translate-y-0.5',
    stageBg:
      'bg-gradient-to-b from-[#183552]/55 via-[#152B22]/45 to-[#0D1A10]/65 border-white/14',
  },
];

const SUBJECT_KEYS: SubjectKey[] = ['stories', 'math', 'science', 'arts'];

const SUBJECT_TAGLINES: Record<SubjectKey, string> = {
  stories: 'Folk tales, myths & quests',
  math: 'Numbers, patterns & shapes',
  science: 'Space, nature & experiments',
  arts: 'Mosaics, music & crafts',
};

function renderSubjectIcon(subject: SubjectKey) {
  switch (subject) {
    case 'stories':
      return <ClayBook size={40} />;
    case 'math':
      return <ClayNumbers123 size={42} />;
    case 'science':
      return <ClayBeaker size={40} />;
    case 'arts':
      return <ClayPalette size={40} />;
  }
}

export function WelcomeAvatarModal({
  isOpen,
  initialStyle,
  initialName,
  initialGrade,
  initialSubject,
  lessons,
  onConfirm,
  onSkip,
}: WelcomeAvatarModalProps) {
  const [step, setStep] = useState<'avatar' | 'subject'>('avatar');
  const [selectedStyle, setSelectedStyle] = useState<CharacterStyle>(initialStyle);
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(initialGrade);
  const [selectedSubject, setSelectedSubject] = useState<SubjectKey>(initialSubject);
  const [nameInput, setNameInput] = useState(
    initialName && initialName !== 'Friend' && initialName !== 'Genius' ? initialName : ''
  );

  useEffect(() => {
    if (!isOpen) return;
    setStep('avatar');
    setSelectedStyle(initialStyle);
    setSelectedGrade(initialGrade);
    setSelectedSubject(initialSubject);
    setNameInput(
      initialName && initialName !== 'Friend' && initialName !== 'Genius' ? initialName : ''
    );

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playPixelClick();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, initialStyle, initialName, initialGrade, initialSubject, onSkip]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    playPixelClick();
    if (step === 'avatar') {
      setStep('subject');
      return;
    }
    onConfirm(selectedStyle, nameInput, selectedSubject, selectedGrade);
  };

  const chosenLabel = selectedStyle === 'boy' ? 'Boy Explorer' : 'Girl Explorer';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lumo-welcome-title"
      className="fixed inset-0 z-50 bg-[#040B05]/72 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto"
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[600px] rounded-[28px] sm:rounded-[34px] border-[1.5px] border-white/22 bg-gradient-to-br from-[#132615]/86 via-[#0B170D]/84 to-[#18220E]/86 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_24px_60px_rgba(0,0,0,0.55)] p-5 sm:p-7 flex flex-col gap-5 my-auto"
      >
        {/* Top-right Skip / Close Button */}
        <button
          type="button"
          onClick={() => {
            playPixelClick();
            onSkip();
          }}
          aria-label="Skip welcome setup"
          className="absolute top-4 right-4 w-10 h-10 rounded-full clay-btn-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4.5 h-4.5 text-ink" />
        </button>

        {/* Brand Header & Step Progress Text */}
        <div className="flex flex-col items-center text-center gap-2 pt-1 px-6">
          <div className="lumo-brand-trigger">
            <BrandLogo sizeClass="w-14 h-14 sm:w-16 sm:h-16" />
          </div>
          <p className="text-xs font-semibold text-[#C6EA72] tracking-wide">
            {step === 'avatar'
              ? 'Step 1 of 2 · Choose Explorer & Grade'
              : `Step 2 of 2 · ${chosenLabel} · Grade ${selectedGrade}`}
          </p>
          <div>
            <h2
              id="lumo-welcome-title"
              className="font-display text-2xl sm:text-[28px] font-bold text-ink leading-tight [text-wrap:balance]"
            >
              {step === 'avatar'
                ? 'Welcome to Lumo!'
                : 'Which Subject Board would you like to start with?'}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-ink-muted mt-1 max-w-[42ch] mx-auto">
              {step === 'avatar'
                ? 'Pick your Boy or Girl explorer buddy to lock in your adventure companion.'
                : 'Choose a Subject Board below and we will jump straight into your first quest.'}
            </p>
          </div>
        </div>

        {step === 'avatar' ? (
          <>
            {/* Step 1: Boy / Girl Avatar Choice Grid */}
            <div
              role="radiogroup"
              aria-label="Choose your explorer avatar"
              className="grid grid-cols-2 gap-3 sm:gap-4"
            >
              {AVATAR_OPTIONS.map((option) => {
                const isSelected = selectedStyle === option.style;
                return (
                  <button
                    key={option.style}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      playPixelClick();
                      setSelectedStyle(option.style);
                    }}
                    className={`group relative rounded-[24px] border-[1.5px] p-3 sm:p-4 flex flex-col items-center gap-2.5 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72] ${
                      isSelected ? option.tintActive : option.tintIdle
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                        isSelected
                          ? 'bg-[#A6DC4A] border-[#E4FFAA] text-[#0E1E09] scale-100'
                          : 'bg-white/8 border-white/20 text-transparent scale-90'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>

                    <div
                      className={`w-full h-[126px] sm:h-[156px] rounded-[18px] border flex items-end justify-center overflow-hidden px-2 pt-2 ${option.stageBg}`}
                    >
                      <img
                        src={option.image}
                        alt={option.alt}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-contain object-bottom transition-transform duration-200 ${
                          isSelected ? 'scale-105' : 'group-hover:scale-103'
                        }`}
                      />
                    </div>

                    <div className="min-w-0 w-full">
                      <div className="font-display text-sm sm:text-base font-bold text-ink truncate">
                        {option.title}
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-ink-muted truncate mt-0.5">
                        {option.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Optional Explorer Name & Grade Picker */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="lumo-welcome-name"
                  className="font-display text-xs sm:text-sm font-semibold text-ink flex items-center justify-between gap-2 px-1"
                >
                  <span>Explorer Name</span>
                  <span className="text-[11px] font-medium text-ink-muted">Optional</span>
                </label>
                <input
                  id="lumo-welcome-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={28}
                  placeholder="Type your name (or leave blank for Friend)"
                  className="w-full h-11 sm:h-12 px-4 clay-inset text-sm font-semibold text-ink placeholder:text-ink-muted/75 focus:outline-none focus:border-[#C6EA72]/70 focus:bg-white/12 transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="font-display text-xs sm:text-sm font-semibold text-ink flex items-center justify-between gap-2 px-1">
                  <span>Starting Grade</span>
                  <span className="text-[11px] font-medium text-ink-muted">
                    You can still explore all grades
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Choose starting grade"
                  className="grid grid-cols-3 gap-2"
                >
                  {([3, 4, 5] as GradeLevel[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={selectedGrade === g}
                      onClick={() => {
                        playPixelClick();
                        setSelectedGrade(g);
                      }}
                      className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm whitespace-nowrap cursor-pointer ${getGradeButtonClass(
                        g,
                        selectedGrade === g
                      )}`}
                    >
                      Grade {g}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] font-medium text-ink-muted flex items-center gap-1.5 px-1">
                <Lock className="w-3 h-3 shrink-0 text-[#C6EA72]" />
                <span>Add more children in different grades anytime from the Explorer Switcher.</span>
              </p>
            </div>

            {/* Step 1 Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-0.5">
              <button
                type="submit"
                className="clay-btn-purple min-h-[48px] px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer flex-1"
              >
                <span>Next: Choose Subject Board</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  onSkip();
                }}
                className="clay-btn-white min-h-[44px] px-4 py-2 text-xs sm:text-sm text-ink-muted hover:text-ink whitespace-nowrap cursor-pointer"
              >
                Skip for now
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Step 2: Starting Subject Board Picker */}
            <div
              role="radiogroup"
              aria-label="Choose your starting Subject Board"
              className="grid grid-cols-2 gap-3 sm:gap-3.5"
            >
              {SUBJECT_KEYS.map((subjectKey) => {
                const isSelected = selectedSubject === subjectKey;
                const theme = SUBJECT_BOARD_THEMES[subjectKey];
                const lessonCount = lessons.filter((l) => l.subject === subjectKey).length;
                return (
                  <button
                    key={subjectKey}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      playPixelClick();
                      setSelectedSubject(subjectKey);
                    }}
                    className={`group relative rounded-[22px] sm:rounded-[24px] border-[1.5px] p-3.5 sm:p-4 flex flex-col items-center gap-2 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72] ${
                      theme.dockTileSurface
                    } ${
                      isSelected
                        ? '!border-[#C6EA72] shadow-[0_0_0_2px_rgba(198,234,114,0.34),0_14px_28px_rgba(0,0,0,0.38)] -translate-y-0.5'
                        : 'hover:-translate-y-0.5'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                        isSelected
                          ? 'bg-[#A6DC4A] border-[#E4FFAA] text-[#0E1E09] scale-100'
                          : 'bg-white/8 border-white/20 text-transparent scale-90'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>

                    <div
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-[18px] border-[1.5px] flex items-center justify-center shrink-0 transition-transform group-hover:-translate-y-0.5 ${theme.dockIconWell}`}
                    >
                      {renderSubjectIcon(subjectKey)}
                    </div>

                    <div className="min-w-0 w-full">
                      <div className="font-display text-sm sm:text-base font-bold text-ink truncate">
                        {SUBJECT_META[subjectKey].label}
                      </div>
                      <div className="text-[11px] font-medium text-ink-muted truncate mt-0.5">
                        {SUBJECT_TAGLINES[subjectKey]}
                      </div>
                      <div
                        className={`font-mono text-[11px] font-bold mt-1 tabular-nums ${theme.dockSubText}`}
                      >
                        {lessonCount} lessons
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Step 2 Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  playPixelClick();
                  setStep('avatar');
                }}
                className="clay-btn-white min-h-[44px] px-4 py-2 text-xs sm:text-sm text-ink inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                className="clay-btn-purple min-h-[48px] px-6 py-2.5 text-sm sm:text-base inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer flex-1"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Start {SUBJECT_META[selectedSubject].label} Board</span>
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
