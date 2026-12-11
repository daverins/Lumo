import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Compass,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { GradeLevel } from '../../types/lumo';
import {
  matchSpokenOption,
  normalizeSpokenText,
  parseSpokenNumber,
  speakAsKid,
  speakKidCheer,
  speakKidTryAgain,
  speakKidVictory,
  stopKidVoice,
} from '../../utils/kidVoice';
import {
  playPixelClick,
  playPixelCorrect,
  playPixelVictory,
  playPixelWrong,
} from '../../utils/pixelAudio';
import { ClayTrophy } from '../ClayArtIcons';
import { KidVoiceBar } from './KidVoiceBar';
import { ArcadeGameProps } from './types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// 6. SHAPE DETECTIVE (Interactive SVG Geometry Blueprint + Voice Naming)
// ============================================================================

interface ShapeCase {
  id: string;
  name: string;
  clue: string;
  options: string[];
}

const SHAPE_CASES: Record<GradeLevel, ShapeCase[]> = {
  3: [
    { id: 'triangle', name: 'Triangle', clue: 'I have 3 straight sides and 3 corners!', options: ['Triangle', 'Square', 'Pentagon', 'Hexagon'] },
    { id: 'pentagon', name: 'Pentagon', clue: 'Count carefully — I have 5 straight sides!', options: ['Hexagon', 'Pentagon', 'Octagon', 'Square'] },
    { id: 'hexagon', name: 'Hexagon', clue: 'Honeybees love my 6 equal sides!', options: ['Pentagon', 'Octagon', 'Hexagon', 'Triangle'] },
    { id: 'octagon', name: 'Octagon', clue: 'Stop signs are shaped just like my 8 sides!', options: ['Hexagon', 'Pentagon', 'Octagon', 'Rhombus'] },
    { id: 'right-angle', name: 'Right Angle', clue: 'I form a crisp 90-degree square corner!', options: ['Right Angle', 'Acute Angle', 'Circle', 'Triangle'] },
  ],
  4: [
    { id: 'acute', name: 'Acute Angle', clue: 'I am smaller and sharper than 90 degrees!', options: ['Acute Angle', 'Right Angle', 'Obtuse Angle', 'Straight Angle'] },
    { id: 'obtuse', name: 'Obtuse Angle', clue: 'I open wider than 90 degrees, up to 179 degrees!', options: ['Acute Angle', 'Obtuse Angle', 'Right Angle', 'Triangle'] },
    { id: 'trapezoid', name: 'Trapezoid', clue: 'I am a quadrilateral with exactly one pair of parallel sides!', options: ['Trapezoid', 'Square', 'Hexagon', 'Triangle'] },
    { id: 'rhombus', name: 'Rhombus', clue: 'All 4 of my sides are equal, tilted like a diamond!', options: ['Trapezoid', 'Rhombus', 'Pentagon', 'Octagon'] },
    { id: 'parallelogram', name: 'Parallelogram', clue: 'Both pairs of my opposite sides are parallel!', options: ['Triangle', 'Parallelogram', 'Pentagon', 'Circle'] },
  ],
  5: [
    { id: 'cube', name: 'Cube', clue: 'I am a 3D solid with 6 square faces and 12 equal edges!', options: ['Cube', 'Cylinder', 'Cone', 'Pyramid'] },
    { id: 'cylinder', name: 'Cylinder', clue: 'I have 2 circular flat bases and a curved tube side!', options: ['Cone', 'Cube', 'Cylinder', 'Sphere'] },
    { id: 'cone', name: 'Cone', clue: 'I have 1 circular base that tapers up to a single point!', options: ['Pyramid', 'Cylinder', 'Cone', 'Cube'] },
    { id: 'pyramid', name: 'Pyramid', clue: 'My triangular faces meet at an apex above a square base!', options: ['Pyramid', 'Cone', 'Cylinder', 'Cube'] },
    { id: 'diameter', name: 'Diameter', clue: 'I pass straight through the center from one edge of a circle to the other!', options: ['Radius', 'Diameter', 'Chord', 'Right Angle'] },
  ],
};

function renderShapeBlueprint(id: string) {
  switch (id) {
    case 'triangle':
      return (
        <polygon points="110,24 185,154 35,154" fill="#EEF4DA" stroke="#7A942E" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'pentagon':
      return (
        <polygon points="110,20 184,74 156,156 64,156 36,74" fill="#FFF5DB" stroke="#C27710" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'hexagon':
      return (
        <polygon points="110,20 176,56 176,126 110,162 44,126 44,56" fill="#E3F8F4" stroke="#2C9688" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'octagon':
      return (
        <polygon points="82,22 138,22 178,62 178,118 138,158 82,158 42,118 42,62" fill="#FCE7F3" stroke="#BE2E7C" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'right-angle':
      return (
        <g>
          <path d="M55 30 L55 145 L175 145" fill="none" stroke="#7A942E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="55" y="117" width="28" height="28" fill="#EEF4DA" stroke="#7A942E" strokeWidth="3.5" />
          <text x="95" y="110" fill="#556A1B" fontSize="18" fontWeight="700">90°</text>
        </g>
      );
    case 'acute':
      return (
        <g>
          <path d="M150 40 L55 145 L178 145" fill="none" stroke="#2C9688" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 113 A42 42 0 0 1 97 145" fill="none" stroke="#42C49A" strokeWidth="4" />
          <text x="108" y="128" fill="#2C9688" fontSize="18" fontWeight="700">45°</text>
        </g>
      );
    case 'obtuse':
      return (
        <g>
          <path d="M40 50 L102 142 L188 142" fill="none" stroke="#BE2E7C" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M82 110 A38 38 0 0 1 138 142" fill="none" stroke="#F472B6" strokeWidth="4" />
          <text x="115" y="106" fill="#BE2E7C" fontSize="18" fontWeight="700">130°</text>
        </g>
      );
    case 'trapezoid':
      return (
        <polygon points="70,40 150,40 185,146 35,146" fill="#E4F2FE" stroke="#2C78C4" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'rhombus':
      return (
        <polygon points="110,20 175,90 110,160 45,90" fill="#FCE7F3" stroke="#BE2E7C" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'parallelogram':
      return (
        <polygon points="65,42 185,42 155,142 35,142" fill="#E1FAEA" stroke="#238F51" strokeWidth="5" strokeLinejoin="round" />
      );
    case 'cube':
      return (
        <g stroke="#556A1B" strokeWidth="4" strokeLinejoin="round">
          <polygon points="62,62 142,62 142,142 62,142" fill="#EEF4DA" />
          <polygon points="62,62 94,34 174,34 142,62" fill="#DCE8B6" />
          <polygon points="142,62 174,34 174,114 142,142" fill="#C4D88A" />
        </g>
      );
    case 'cylinder':
      return (
        <g stroke="#2C78C4" strokeWidth="4">
          <path d="M62,48 L62,132 A48,18 0 0,0 158,132 L158,48 Z" fill="#E4F2FE" />
          <ellipse cx="110" cy="48" rx="48" ry="18" fill="#B9DDFC" />
        </g>
      );
    case 'cone':
      return (
        <g stroke="#C27710" strokeWidth="4" strokeLinejoin="round">
          <path d="M110,24 L162,136 A52,18 0 0,1 58,136 Z" fill="#FFF5DB" />
          <ellipse cx="110" cy="136" rx="52" ry="18" fill="#FDE1A0" />
        </g>
      );
    case 'pyramid':
      return (
        <g stroke="#238F51" strokeWidth="4" strokeLinejoin="round">
          <polygon points="110,22 46,136 124,154" fill="#E1FAEA" />
          <polygon points="110,22 124,154 178,124" fill="#A9EBC2" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="110" cy="90" r="64" fill="#EEF4DA" stroke="#7A942E" strokeWidth="4.5" />
          <line x1="46" y1="90" x2="174" y2="90" stroke="#BE2E7C" strokeWidth="5" strokeLinecap="round" />
          <circle cx="110" cy="90" r="5" fill="#BE2E7C" />
        </g>
      );
  }
}

export function ShapeDetectiveGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [cases, setCases] = useState<ShapeCase[]>(() => shuffle(SHAPE_CASES[grade]));
  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(cases[0].clue);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetCases = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const fresh = shuffle(SHAPE_CASES[g]);
    setCases(fresh);
    setIdx(0);
    setWon(false);
    setBuddyMsg(fresh[0].clue);
    if (announce) speakAsKid(`Geometry case 1! ${fresh[0].clue}`, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetCases(grade, false);
  }, [grade, resetCases]);

  useEffect(() => () => stopKidVoice(), []);

  const current = cases[idx];

  const pickOption = (choice: string) => {
    if (won || wonGuardRef.current) return;
    if (choice === current.name) {
      if (soundEnabled) playPixelCorrect();
      const next = idx + 1;
      if (next >= cases.length) {
        wonGuardRef.current = true;
        setWon(true);
        if (soundEnabled) playPixelVictory();
        onAwardCoins(25, `Shape Detective (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 25));
      } else {
        setIdx(next);
        const nextMsg = `Spot on! That is a ${current.name}! Next clue: ${cases[next].clue}`;
        setBuddyMsg(nextMsg);
        speakAsKid(nextMsg, { enabled: voiceEnabled, pitch: 1.6 });
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setBuddyMsg(speakKidTryAgain(voiceEnabled));
    }
  };

  const handleVoiceShape = (transcript: string) => {
    if (won) return;
    const match = matchSpokenOption(transcript, current.options);
    if (match) {
      pickOption(match);
    } else {
      const msg = `Say one of the shape names on screen!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Shape Detective</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Case {Math.min(idx + 1, cases.length)} of {cases.length} · Solve all 5 for +25 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetCases(grade, true)}
          className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Cases</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={current.clue}
        micHint="Say the shape or angle name!"
        micDisabled={won}
        onVoiceInput={handleVoiceShape}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">Master Geometry Detective!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            All 5 Grade {grade} blueprints solved! +25 Gold Coins added to your vault!
          </p>
          <button
            type="button"
            onClick={() => resetCases(grade, true)}
            className="clay-btn-purple min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="clay-inset p-5 flex flex-col items-center justify-center">
            <svg viewBox="0 0 220 180" className="w-full max-w-[260px] h-44" role="img" aria-label="Mystery geometry shape">
              {renderShapeBlueprint(current.id)}
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {current.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pickOption(opt)}
                className="clay-btn-white min-h-[58px] px-4 py-3 font-display text-base sm:text-lg font-bold text-ink hover:text-purple-clay cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 7. SCIENCE LAB SORTER (Interactive Lab Specimens + Voice Bin Sorting)
// ============================================================================

interface ScienceDeck {
  topic: string;
  bins: { id: string; label: string; colorClass: string }[];
  items: { name: string; emoji: string; bin: string; fact: string }[];
}

const SCIENCE_DECKS: Record<GradeLevel, ScienceDeck> = {
  3: {
    topic: 'States of Matter',
    bins: [
      { id: 'Solid', label: 'Solid', colorClass: 'bg-purple-soft border-[#B6DA5E]/40 text-purple-dark' },
      { id: 'Liquid', label: 'Liquid', colorClass: 'bg-sky-soft border-[#6BBBFF]/40 text-sky-dark' },
      { id: 'Gas', label: 'Gas', colorClass: 'bg-amber-soft border-[#FFCB5C]/40 text-amber-dark' },
    ],
    items: [
      { name: 'Ice Cube', emoji: '🧊', bin: 'Solid', fact: 'Ice keeps its own solid shape!' },
      { name: 'Orange Juice', emoji: '🍊', bin: 'Liquid', fact: 'Juice flows and takes the shape of its cup!' },
      { name: 'Kettle Steam', emoji: '💨', bin: 'Gas', fact: 'Steam spreads out to fill the air!' },
      { name: 'Wooden Block', emoji: '🪵', bin: 'Solid', fact: 'Wood is firm and keeps its volume!' },
      { name: 'Fresh Milk', emoji: '🥛', bin: 'Liquid', fact: 'Milk pours smoothly as a liquid!' },
      { name: 'Helium Balloon Air', emoji: '🎈', bin: 'Gas', fact: 'Helium is a light gas that floats upward!' },
      { name: 'Granite Rock', emoji: '🪨', bin: 'Solid', fact: 'Rocks are tightly packed solids!' },
      { name: 'Raindrop', emoji: '💧', bin: 'Liquid', fact: 'Raindrops are liquid water!' },
    ],
  },
  4: {
    topic: 'Animal Diets',
    bins: [
      { id: 'Herbivore', label: 'Herbivore', colorClass: 'bg-emerald-soft border-[#5CE092]/40 text-emerald-dark' },
      { id: 'Carnivore', label: 'Carnivore', colorClass: 'bg-pink-soft border-[#FA85C4]/40 text-pink-dark' },
      { id: 'Omnivore', label: 'Omnivore', colorClass: 'bg-amber-soft border-[#FFCB5C]/40 text-amber-dark' },
    ],
    items: [
      { name: 'Giraffe', emoji: '🦒', bin: 'Herbivore', fact: 'Giraffes munch tall tree leaves!' },
      { name: 'Lion', emoji: '🦁', bin: 'Carnivore', fact: 'Lions are meat-eating hunters!' },
      { name: 'Grizzly Bear', emoji: '🐻', bin: 'Omnivore', fact: 'Bears eat both berries and salmon!' },
      { name: 'Rabbit', emoji: '🐰', bin: 'Herbivore', fact: 'Rabbits love carrots and clover!' },
      { name: 'Great White Shark', emoji: '🦈', bin: 'Carnivore', fact: 'Sharks hunt fish in the ocean!' },
      { name: 'Raccoon', emoji: '🦝', bin: 'Omnivore', fact: 'Raccoons eat fruits, nuts, and insects!' },
      { name: 'Elephant', emoji: '🐘', bin: 'Herbivore', fact: 'Elephants eat grass, fruit, and bark!' },
      { name: 'Bald Eagle', emoji: '🦅', bin: 'Carnivore', fact: 'Eagles swoop down to catch fish!' },
    ],
  },
  5: {
    topic: 'Electricity: Conductors vs. Insulators',
    bins: [
      { id: 'Conductor', label: 'Conductor', colorClass: 'bg-sky-soft border-[#6BBBFF]/40 text-sky-dark' },
      { id: 'Insulator', label: 'Insulator', colorClass: 'bg-amber-soft border-[#FFCB5C]/40 text-amber-dark' },
    ],
    items: [
      { name: 'Copper Wire', emoji: '🔌', bin: 'Conductor', fact: 'Copper lets electricity zip right through!' },
      { name: 'Rubber Boot', emoji: '🥾', bin: 'Insulator', fact: 'Rubber blocks electrical current safely!' },
      { name: 'Gold Coin', emoji: '🪙', bin: 'Conductor', fact: 'Gold is one of the best metal conductors!' },
      { name: 'Plastic Spoon', emoji: '🥄', bin: 'Insulator', fact: 'Plastic does not let electricity flow!' },
      { name: 'Aluminum Foil', emoji: '🥫', bin: 'Conductor', fact: 'Aluminum metal conducts electricity easily!' },
      { name: 'Wooden Pencil', emoji: '✏️', bin: 'Insulator', fact: 'Dry wood is an electrical insulator!' },
      { name: 'Iron Paperclip', emoji: '📎', bin: 'Conductor', fact: 'Iron paperclips complete a circuit!' },
      { name: 'Glass Cup', emoji: '🥛', bin: 'Insulator', fact: 'Glass stops electricity from passing through!' },
    ],
  },
};

export function ScienceSorterGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const deck = SCIENCE_DECKS[grade];
  const [queue, setQueue] = useState(() => shuffle(deck.items));
  const [idx, setIdx] = useState(0);
  const [streak, setStreak] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(
    `Sort ${queue[0].name} into the right ${deck.topic} bin! Tap a bin or say its name!`
  );
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetSorter = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const d = SCIENCE_DECKS[g];
    const nextQ = shuffle(d.items);
    setQueue(nextQ);
    setIdx(0);
    setStreak(0);
    setWon(false);
    const intro = `Which bin does ${nextQ[0].name} belong in?`;
    setBuddyMsg(intro);
    if (announce) speakAsKid(intro, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetSorter(grade, false);
  }, [grade, resetSorter]);

  useEffect(() => () => stopKidVoice(), []);

  const currentItem = queue[idx];

  const dropIntoBin = (binId: string) => {
    if (won || wonGuardRef.current) return;
    if (binId === currentItem.bin) {
      if (soundEnabled) playPixelCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const nextIdx = idx + 1;
      if (nextIdx >= queue.length) {
        wonGuardRef.current = true;
        setWon(true);
        if (soundEnabled) playPixelVictory();
        onAwardCoins(25, `Science Lab Sorter (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 25));
      } else {
        setIdx(nextIdx);
        const msg = `${currentItem.fact} Now sort: ${queue[nextIdx].name}!`;
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.58 });
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setStreak(0);
      setBuddyMsg(speakKidTryAgain(voiceEnabled));
    }
  };

  const handleVoiceBin = (transcript: string) => {
    if (won) return;
    const match = matchSpokenOption(
      transcript,
      deck.bins.map((b) => b.id)
    );
    if (match) {
      dropIntoBin(match);
    } else {
      const binNames = deck.bins.map((b) => b.label).join(' or ');
      const msg = `Say ${binNames}!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Science Lab Sorter</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · {deck.topic} · Item {Math.min(idx + 1, queue.length)} of {queue.length} · +25 Gold Coins
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="clay-inset px-3.5 py-2 font-mono text-sm font-bold text-emerald-dark tabular-nums">
            Streak: {streak}
          </span>
          <button
            type="button"
            onClick={() => resetSorter(grade, true)}
            className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={`Which bin does ${currentItem.name} belong in?`}
        micHint={`Say ${deck.bins.map((b) => b.label).join(', ')}!`}
        micDisabled={won}
        onVoiceInput={handleVoiceBin}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">Lab Sorting Champion!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            You sorted every {deck.topic} specimen accurately and earned +25 Gold Coins!
          </p>
          <button
            type="button"
            onClick={() => resetSorter(grade, true)}
            className="clay-btn-emerald min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Sort Again
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Active Specimen Card */}
          <div className="clay-inset p-7 flex flex-col items-center text-center gap-2">
            <span className="text-6xl leading-none" role="img" aria-label={currentItem.name}>
              {currentItem.emoji}
            </span>
            <h3 className="font-display text-2xl font-bold text-ink mt-1">{currentItem.name}</h3>
            <p className="text-xs font-semibold text-ink-muted">
              Choose the right {deck.topic} bin below!
            </p>
          </div>

          {/* Lab Bins */}
          <div className={`grid gap-3.5 ${deck.bins.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
            {deck.bins.map((bin) => (
              <button
                key={bin.id}
                type="button"
                onClick={() => dropIntoBin(bin.id)}
                className={`min-h-[68px] rounded-[24px] border-2 px-5 py-4 font-display text-lg font-bold cursor-pointer hover:-translate-y-0.5 active:scale-95 transition-transform ${bin.colorClass}`}
              >
                {bin.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 8. FRACTION PIZZA CHEF (Interactive Clickable SVG Pizza + Voice Slice Count)
// ============================================================================

interface PizzaOrder {
  customer: string;
  orderText: string;
  spokenOrder: string;
  totalSlices: number;
  targetSlices: number;
  topping: string;
  toppingColor: string;
}

const PIZZA_ORDERS: Record<GradeLevel, PizzaOrder[]> = {
  3: [
    { customer: 'Chef Leo', orderText: 'Top 3/4 of this 4-slice pizza!', spokenOrder: 'Hi Chef! Please put pepperoni on three fourths of this 4-slice pizza!', totalSlices: 4, targetSlices: 3, topping: 'Pepperoni', toppingColor: '#E11D48' },
    { customer: 'Maya', orderText: 'Top 1/2 of this 6-slice pizza!', spokenOrder: 'Yay! Can I have veggies on one half of this 6-slice pizza?', totalSlices: 6, targetSlices: 3, topping: 'Green Peppers', toppingColor: '#16A34A' },
    { customer: 'Sammy', orderText: 'Top 2/3 of this 6-slice pizza!', spokenOrder: 'Please add olives to two thirds of this 6-slice pizza!', totalSlices: 6, targetSlices: 4, topping: 'Olives', toppingColor: '#4338CA' },
    { customer: 'Zoe', orderText: 'Top 1/4 of this 4-slice pizza!', spokenOrder: 'Just one fourth of this 4-slice pizza with golden pineapple, please!', totalSlices: 4, targetSlices: 1, topping: 'Pineapple', toppingColor: '#D97706' },
  ],
  4: [
    { customer: 'Coach Nina', orderText: 'Serve 1/2 of this 8-slice pizza!', spokenOrder: 'Make an equivalent fraction! Top one half of this 8-slice pizza!', totalSlices: 8, targetSlices: 4, topping: 'Pepperoni', toppingColor: '#E11D48' },
    { customer: 'Toby', orderText: 'Serve 3/4 of this 8-slice pizza!', spokenOrder: 'Please top three fourths of this 8-slice pizza!', totalSlices: 8, targetSlices: 6, topping: 'Basil & Tomato', toppingColor: '#16A34A' },
    { customer: 'Priya', orderText: 'Serve 2/3 of this 6-slice pizza!', spokenOrder: 'Can you top two thirds of this 6-slice pizza?', totalSlices: 6, targetSlices: 4, topping: 'Mushroom', toppingColor: '#7C3AED' },
    { customer: 'Kai', orderText: 'Serve 1/4 of this 8-slice pizza!', spokenOrder: 'Just one fourth of this 8-slice pizza, please!', totalSlices: 8, targetSlices: 2, topping: 'Sweet Corn', toppingColor: '#D97706' },
  ],
  5: [
    { customer: 'Captain Ava', orderText: 'Serve 1/4 + 1/2 of this 8-slice pizza!', spokenOrder: 'Add the fractions! Top one fourth plus one half of this 8-slice pizza!', totalSlices: 8, targetSlices: 6, topping: 'Pepperoni', toppingColor: '#E11D48' },
    { customer: 'Prof. Ben', orderText: 'Serve 1/3 + 1/6 of this 6-slice pizza!', spokenOrder: 'Please top one third plus one sixth of this 6-slice pizza!', totalSlices: 6, targetSlices: 3, topping: 'Spinach', toppingColor: '#16A34A' },
    { customer: 'Luna', orderText: 'Serve 3/8 + 2/8 of this 8-slice pizza!', spokenOrder: 'I would love three eighths plus two eighths of this 8-slice pizza!', totalSlices: 8, targetSlices: 5, topping: 'Olives', toppingColor: '#4338CA' },
    { customer: 'Omar', orderText: 'Serve 1/2 + 3/8 of this 8-slice pizza!', spokenOrder: 'Top one half plus three eighths of this 8-slice pizza, Chef!', totalSlices: 8, targetSlices: 7, topping: 'Golden Cheese', toppingColor: '#D97706' },
  ],
};

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad1 = ((startDeg - 90) * Math.PI) / 180;
  const rad2 = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  const x2 = cx + r * Math.cos(rad2);
  const y2 = cy + r * Math.sin(rad2);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export function FractionChefGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [orders, setOrders] = useState<PizzaOrder[]>(() => PIZZA_ORDERS[grade]);
  const [orderIdx, setOrderIdx] = useState(0);
  const [topped, setTopped] = useState<boolean[]>(() =>
    Array(PIZZA_ORDERS[grade][0].totalSlices).fill(false)
  );
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(PIZZA_ORDERS[grade][0].spokenOrder);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetChef = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const list = PIZZA_ORDERS[g];
    setOrders(list);
    setOrderIdx(0);
    setTopped(Array(list[0].totalSlices).fill(false));
    setWon(false);
    setBuddyMsg(list[0].spokenOrder);
    if (announce) speakAsKid(list[0].spokenOrder, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetChef(grade, false);
  }, [grade, resetChef]);

  useEffect(() => () => stopKidVoice(), []);

  const currentOrder = orders[orderIdx];
  const selectedCount = topped.filter(Boolean).length;

  const toggleSlice = (sliceIndex: number) => {
    if (won || wonGuardRef.current) return;
    if (soundEnabled) playPixelClick();
    setTopped((prev) => prev.map((v, idx) => (idx === sliceIndex ? !v : v)));
  };

  const servePizza = () => {
    if (won || wonGuardRef.current) return;
    if (selectedCount === currentOrder.targetSlices) {
      if (soundEnabled) playPixelCorrect();
      const next = orderIdx + 1;
      if (next >= orders.length) {
        wonGuardRef.current = true;
        setWon(true);
        if (soundEnabled) playPixelVictory();
        onAwardCoins(30, `Fraction Pizza Chef (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 30));
      } else {
        setOrderIdx(next);
        setTopped(Array(orders[next].totalSlices).fill(false));
        const msg = `Yum! Perfect pizza for ${currentOrder.customer}! Next order: ${orders[next].spokenOrder}`;
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.6 });
      }
    } else {
      if (soundEnabled) playPixelWrong();
      const msg = `Hmm, you topped ${selectedCount} of ${currentOrder.totalSlices} slices! Check the fraction again!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  const handleVoiceSlices = (transcript: string) => {
    if (won) return;
    const norm = normalizeSpokenText(transcript);
    if (norm.includes('serve') || norm.includes('done') || norm.includes('ready')) {
      servePizza();
      return;
    }
    const count = parseSpokenNumber(transcript);
    if (count !== null && count >= 0 && count <= currentOrder.totalSlices) {
      if (soundEnabled) playPixelClick();
      setTopped(
        Array.from({ length: currentOrder.totalSlices }, (_, idx) => idx < count)
      );
      const msg = `Topped ${count} slices! Tap Serve Pizza or say "Serve"!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    } else {
      const msg = `Say a slice count from 1 to ${currentOrder.totalSlices}, or say "Serve"!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Fraction Pizza Chef</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Order {Math.min(orderIdx + 1, orders.length)} of {orders.length} · Fill all 4 for +30 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetChef(grade, true)}
          className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Orders</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={currentOrder.spokenOrder}
        micHint={`Say how many slices (1–${currentOrder.totalSlices}) or "Serve"!`}
        micDisabled={won}
        onVoiceInput={handleVoiceSlices}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">5-Star Fraction Chef!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            Every customer loved their pizza! You earned +30 Gold Coins!
          </p>
          <button
            type="button"
            onClick={() => resetChef(grade, true)}
            className="clay-btn-amber min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Open Kitchen Again
          </button>
        </div>
      ) : (
        <div className="clay-inset p-6 flex flex-col md:flex-row items-center justify-center gap-6">
          {/* Interactive SVG Pizza */}
          <svg viewBox="0 0 240 240" className="w-56 h-56 sm:w-64 sm:h-64 shrink-0 select-none" role="img" aria-label="Interactive fraction pizza">
            <circle cx="120" cy="120" r="110" fill="#E8A95B" stroke="#C27710" strokeWidth="4" />
            <circle cx="120" cy="120" r="96" fill="#FDE68A" />
            {Array.from({ length: currentOrder.totalSlices }, (_, sliceIdx) => {
              const step = 360 / currentOrder.totalSlices;
              const start = sliceIdx * step;
              const end = start + step;
              const midRad = (((start + step / 2) - 90) * Math.PI) / 180;
              const topX = 120 + 54 * Math.cos(midRad);
              const topY = 120 + 54 * Math.sin(midRad);
              const isTopped = topped[sliceIdx];
              return (
                <g
                  key={sliceIdx}
                  onClick={() => toggleSlice(sliceIdx)}
                  className="cursor-pointer"
                >
                  <path
                    d={slicePath(120, 120, 96, start, end)}
                    fill={isTopped ? '#FDBA74' : '#FEF3C7'}
                    stroke="#C27710"
                    strokeWidth="3"
                  />
                  {isTopped && (
                    <>
                      <circle cx={topX} cy={topY} r="10" fill={currentOrder.toppingColor} />
                      <circle
                        cx={120 + 30 * Math.cos(midRad + 0.16)}
                        cy={120 + 30 * Math.sin(midRad + 0.16)}
                        r="6.5"
                        fill={currentOrder.toppingColor}
                      />
                    </>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Ticket & Serve Bell */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left gap-3 max-w-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-dark">
              Order Ticket · {currentOrder.customer}
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-ink">
              {currentOrder.orderText}
            </h3>
            <p className="text-sm font-semibold text-ink-muted">
              Topping: {currentOrder.topping} · Selected:{' '}
              <span className="font-mono font-bold text-purple-clay tabular-nums">
                {selectedCount}/{currentOrder.totalSlices}
              </span>
            </p>
            <p className="text-xs font-semibold text-ink-subtle">
              Tap slices directly on the pizza or speak the slice count!
            </p>
            <button
              type="button"
              onClick={servePizza}
              className="clay-btn-emerald min-h-[48px] px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer mt-1"
            >
              <Bell className="w-4 h-4" />
              <span>Serve Pizza!</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9. VOICE TRIVIA SPRINT (Kid-Hosted Quiz Show across All Subjects)
// ============================================================================

interface TriviaItem {
  subject: string;
  question: string;
  options: string[];
  answer: string;
  fact: string;
}

const TRIVIA_PACKS: Record<GradeLevel, TriviaItem[]> = {
  3: [
    { subject: 'Science', question: 'Which planet is famous for its bright icy rings?', options: ['Mars', 'Saturn', 'Venus', 'Mercury'], answer: 'Saturn', fact: 'Saturn has dazzling rings made of ice and rock!' },
    { subject: 'Math', question: 'How many minutes are in one full hour?', options: ['30', '45', '60', '100'], answer: '60', fact: 'Every hour has 60 minutes!' },
    { subject: 'Arts', question: 'What color do you get when you mix blue and yellow paint?', options: ['Purple', 'Orange', 'Green', 'Pink'], answer: 'Green', fact: 'Blue plus yellow makes leafy green!' },
    { subject: 'Stories', question: 'Which wise animal won the race against the speedy hare?', options: ['Fox', 'Tortoise', 'Owl', 'Bear'], answer: 'Tortoise', fact: 'Slow and steady won the race!' },
    { subject: 'Science', question: 'What part of a plant drinks water from the soil?', options: ['Petals', 'Roots', 'Seeds', 'Thorns'], answer: 'Roots', fact: 'Roots anchor the plant and soak up water!' },
  ],
  4: [
    { subject: 'Science', question: 'Which force pulls objects toward the center of Earth?', options: ['Magnetism', 'Friction', 'Gravity', 'Static'], answer: 'Gravity', fact: 'Gravity keeps oceans, kids, and the Moon in place!' },
    { subject: 'Math', question: 'What is the perimeter of a square whose sides are each 7 cm?', options: ['14 cm', '21 cm', '28 cm', '49 cm'], answer: '28 cm', fact: 'Four sides times 7 centimeters equals 28 centimeters!' },
    { subject: 'Stories', question: 'What explorer tool uses Earth’s magnetic field to point North?', options: ['Telescope', 'Compass', 'Lantern', 'Sundial'], answer: 'Compass', fact: 'A compass needle aligns with Earth’s magnetic north!' },
    { subject: 'Arts', question: 'What is the art of making pictures out of small colored tiles?', options: ['Origami', 'Mosaic', 'Pottery', 'Sketching'], answer: 'Mosaic', fact: 'Ancient artists crafted mosaics from colorful glass and stone!' },
    { subject: 'Science', question: 'What gas do green plants release during photosynthesis?', options: ['Helium', 'Oxygen', 'Neon', 'Argon'], answer: 'Oxygen', fact: 'Plants give us fresh oxygen to breathe!' },
  ],
  5: [
    { subject: 'Science', question: 'Which organ pumps oxygen-rich blood through your entire body?', options: ['Lungs', 'Liver', 'Heart', 'Stomach'], answer: 'Heart', fact: 'Your heart beats around 100,000 times every single day!' },
    { subject: 'Math', question: 'What is the volume of a box that is 4 cm long, 3 cm wide, and 2 cm tall?', options: ['9', '18', '24', '36'], answer: '24', fact: '4 times 3 times 2 equals 24 cubic centimeters!' },
    { subject: 'Arts', question: 'In drawing, what point on the horizon do parallel lines appear to meet at?', options: ['Vanishing Point', 'Midpoint', 'Center Dot', 'Color Wheel'], answer: 'Vanishing Point', fact: 'Perspective drawings use vanishing points to create 3D depth!' },
    { subject: 'Stories', question: 'Which ancient civilization built the Great Pyramids along the Nile?', options: ['Egypt', 'Greece', 'Peru', 'Japan'], answer: 'Egypt', fact: 'Ancient Egyptian engineers built pyramids over 4,500 years ago!' },
    { subject: 'Science', question: 'What bends white sunlight into a rainbow of colors?', options: ['Magnet', 'Prism', 'Battery', 'Pulley'], answer: 'Prism', fact: 'A glass prism refracts light into every rainbow wavelength!' },
  ],
};

export function VoiceTriviaGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [questions, setQuestions] = useState<TriviaItem[]>(() => shuffle(TRIVIA_PACKS[grade]));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(questions[0].question);
  const doneGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetShow = useCallback((g: GradeLevel, announce = false) => {
    doneGuardRef.current = false;
    const fresh = shuffle(TRIVIA_PACKS[g]);
    setQuestions(fresh);
    setIdx(0);
    setScore(0);
    setDone(false);
    setBuddyMsg(fresh[0].question);
    if (announce) {
      speakAsKid(`Welcome to Voice Trivia! Question 1: ${fresh[0].question}`, {
        enabled: voiceEnabledRef.current,
      });
    }
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetShow(grade, false);
  }, [grade, resetShow]);

  useEffect(() => () => stopKidVoice(), []);

  const current = questions[idx];

  const chooseAnswer = (option: string) => {
    if (done || doneGuardRef.current) return;
    const isRight = option === current.answer;
    const nextScore = isRight ? score + 1 : score;
    setScore(nextScore);

    if (isRight) {
      if (soundEnabled) playPixelCorrect();
    } else {
      if (soundEnabled) playPixelWrong();
    }

    const nextIdx = idx + 1;
    if (nextIdx >= questions.length) {
      doneGuardRef.current = true;
      setDone(true);
      const coins = nextScore * 6;
      if (coins > 0) {
        if (soundEnabled) playPixelVictory();
        onAwardCoins(coins, `Voice Trivia Sprint (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, coins));
      } else {
        const msg = 'Nice try! Play again and get at least one right to win Gold Coins!';
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled });
      }
    } else {
      setIdx(nextIdx);
      const lead = isRight ? `Correct! ${current.fact}` : `Good try! The answer was ${current.answer}.`;
      const msg = `${lead} Next question: ${questions[nextIdx].question}`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.58 });
    }
  };

  const handleVoiceAnswer = (transcript: string) => {
    if (done) return;
    const match = matchSpokenOption(transcript, current.options);
    if (match) {
      chooseAnswer(match);
    } else {
      const msg = `Say A, B, C, D, or the answer word aloud!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Voice Trivia Sprint</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Question {Math.min(idx + 1, questions.length)} of {questions.length} · Score: {score}/{questions.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetShow(grade, true)}
          className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Show</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={current.question}
        micHint="Say A, B, C, D, or speak the answer!"
        micDisabled={done}
        onVoiceInput={handleVoiceAnswer}
      />

      {done ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">
            Trivia Score: {score} / {questions.length}!
          </h3>
          <p className="text-sm font-semibold text-ink-muted">
            {score > 0
              ? `You earned +${score * 6} Gold Coins on the Grade ${grade} Quiz Show!`
              : 'Answer at least 1 question right to earn Gold Coins — try another round!'}
          </p>
          <button
            type="button"
            onClick={() => resetShow(grade, true)}
            className="clay-btn-purple min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Play Another Show
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="clay-inset p-6">
            <div className="text-xs font-bold uppercase tracking-wider text-pink-dark mb-2">
              {current.subject} Spotlight
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
              {current.question}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {current.options.map((opt, optIdx) => {
              const letter = ['A', 'B', 'C', 'D'][optIdx];
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => chooseAnswer(opt)}
                  className="clay-btn-white min-h-[58px] px-5 py-3 flex items-center gap-3 text-left cursor-pointer hover:text-purple-clay"
                >
                  <span className="w-8 h-8 rounded-full bg-purple-soft text-purple-dark font-display font-bold text-sm flex items-center justify-center shrink-0">
                    {letter}
                  </span>
                  <span className="font-display text-base sm:text-lg font-bold text-ink">{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 10. TREASURE GRID QUEST (Coordinate Map + Voice Directions Up/Down/Left/Right)
// ============================================================================

interface GridCoord {
  x: number;
  y: number;
}

interface GridBoard {
  size: number;
  gems: GridCoord[];
  mud: GridCoord[];
}

function allGemsReachable(size: number, gems: GridCoord[], mud: GridCoord[]): boolean {
  const blocked = new Set(mud.map((m) => `${m.x},${m.y}`));
  const visited = new Set<string>(['0,0']);
  const queue: GridCoord[] = [{ x: 0, y: 0 }];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      if (blocked.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny });
    }
  }

  return gems.every((g) => visited.has(`${g.x},${g.y}`));
}

function createTreasureBoard(grade: GradeLevel): GridBoard {
  const size = grade === 3 ? 5 : grade === 4 ? 6 : 7;
  const mudCount = grade === 3 ? 3 : grade === 4 ? 5 : 7;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const taken = new Set<string>(['0,0']);
    const pickSpot = (): GridCoord => {
      for (let tries = 0; tries < 80; tries += 1) {
        const x = Math.floor(Math.random() * size);
        const y = Math.floor(Math.random() * size);
        const key = `${x},${y}`;
        if (!taken.has(key)) {
          taken.add(key);
          return { x, y };
        }
      }
      return { x: size - 1, y: size - 1 };
    };

    const gems = [pickSpot(), pickSpot(), pickSpot()];
    const mud = Array.from({ length: mudCount }, () => pickSpot());
    if (allGemsReachable(size, gems, mud)) {
      return { size, gems, mud };
    }
  }

  // Deterministic guaranteed-solvable fallback
  return {
    size,
    gems: [
      { x: size - 1, y: 0 },
      { x: 0, y: size - 1 },
      { x: size - 1, y: size - 1 },
    ],
    mud: [{ x: 1, y: 1 }],
  };
}

export function TreasureGridGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [board, setBoard] = useState<GridBoard>(() => createTreasureBoard(grade));
  const [pos, setPos] = useState<GridCoord>({ x: 0, y: 0 });
  const [collected, setCollected] = useState<string[]>([]);
  const [steps, setSteps] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(
    `Welcome Explorer! Move with arrows or say Up, Down, Left, or Right to grab all 3 sparkling gems!`
  );
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetMap = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const fresh = createTreasureBoard(g);
    setBoard(fresh);
    setPos({ x: 0, y: 0 });
    setCollected([]);
    setSteps(0);
    setWon(false);
    const firstGem = fresh.gems[0];
    const intro = `Treasure map ready! First gem is at column ${firstGem.x + 1}, row ${firstGem.y + 1}! Say Up, Down, Left, or Right!`;
    setBuddyMsg(intro);
    if (announce) speakAsKid(intro, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetMap(grade, false);
  }, [grade, resetMap]);

  useEffect(() => () => stopKidVoice(), []);

  const moveExplorer = useCallback(
    (dx: number, dy: number) => {
      if (won || wonGuardRef.current) return;
      const nx = pos.x + dx;
      const ny = pos.y + dy;
      if (nx < 0 || ny < 0 || nx >= board.size || ny >= board.size) {
        if (soundEnabled) playPixelWrong();
        const msg = 'Whoa, edge of the island! Try another direction!';
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled });
        return;
      }

      const key = `${nx},${ny}`;
      if (board.mud.some((m) => m.x === nx && m.y === ny)) {
        if (soundEnabled) playPixelWrong();
        const msg = 'Splish! Mud puddle blocking the path — go around it!';
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled });
        return;
      }

      if (soundEnabled) playPixelClick();
      setPos({ x: nx, y: ny });
      setSteps((s) => s + 1);

      const hitGem = board.gems.find((g) => g.x === nx && g.y === ny);
      if (hitGem && !collected.includes(key)) {
        const nextCollected = [...collected, key];
        setCollected(nextCollected);
        if (soundEnabled) playPixelCorrect();

        if (nextCollected.length >= board.gems.length) {
          wonGuardRef.current = true;
          setWon(true);
          if (soundEnabled) playPixelVictory();
          onAwardCoins(30, `Treasure Grid Quest (G${grade})`);
          setBuddyMsg(speakKidVictory(voiceEnabled, 30));
        } else {
          const remaining = board.gems.find((g) => !nextCollected.includes(`${g.x},${g.y}`));
          const msg = remaining
            ? `Gem collected! Head to column ${remaining.x + 1}, row ${remaining.y + 1} next!`
            : speakKidCheer(voiceEnabled);
          setBuddyMsg(msg);
          speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.62 });
        }
      }
    },
    [board, collected, grade, onAwardCoins, pos, soundEnabled, voiceEnabled, won]
  );

  // Keyboard arrow navigation (ignored while typing inside any input/modal field)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveExplorer(0, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveExplorer(0, 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveExplorer(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveExplorer(1, 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveExplorer]);

  const handleVoiceMove = (transcript: string) => {
    if (won) return;
    const norm = normalizeSpokenText(transcript);
    if (norm.includes('up') || norm.includes('north')) {
      moveExplorer(0, -1);
    } else if (norm.includes('down') || norm.includes('south')) {
      moveExplorer(0, 1);
    } else if (norm.includes('left') || norm.includes('west')) {
      moveExplorer(-1, 0);
    } else if (norm.includes('right') || norm.includes('east')) {
      moveExplorer(1, 0);
    } else {
      const msg = 'Say Up, Down, Left, or Right to move your explorer!';
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Treasure Grid Quest</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · {board.size}×{board.size} Coordinate Map · Gems: {collected.length}/3 · +30 Gold Coins
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="clay-inset px-3.5 py-2 font-mono text-xs sm:text-sm font-bold text-purple-clay tabular-nums">
            Pos ({pos.x + 1}, {pos.y + 1}) · {steps} steps
          </span>
          <button
            type="button"
            onClick={() => resetMap(grade, true)}
            className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Map</span>
          </button>
        </div>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        micHint="Say Up, Down, Left, or Right!"
        micDisabled={won}
        onVoiceInput={handleVoiceMove}
      />

      <div className="clay-inset p-5 flex flex-col lg:flex-row items-center justify-center gap-6">
        {/* Coordinate Map */}
        <div
          className="grid gap-1.5 w-full max-w-[360px]"
          style={{ gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: board.size * board.size }, (_, cellIdx) => {
            const x = cellIdx % board.size;
            const y = Math.floor(cellIdx / board.size);
            const key = `${x},${y}`;
            const isPlayer = pos.x === x && pos.y === y;
            const isGem = board.gems.some((g) => g.x === x && g.y === y) && !collected.includes(key);
            const isMud = board.mud.some((m) => m.x === x && m.y === y);
            return (
              <div
                key={key}
                className={`aspect-square rounded-xl border-[1.5px] flex flex-col items-center justify-center text-lg sm:text-xl select-none ${
                  isPlayer
                    ? 'bg-purple-clay border-purple-dark text-[#16200D]'
                    : isGem
                      ? 'bg-amber-soft border-amber-clay/50'
                      : isMud
                        ? 'bg-white/10 border-white/20'
                        : 'bg-mint-soft/45 border-mint-clay/30'
                }`}
                aria-label={`Column ${x + 1}, Row ${y + 1}`}
              >
                {isPlayer ? (
                  <Compass className="w-5 h-5 sm:w-6 sm:h-6 text-[#16200D]" />
                ) : isGem ? (
                  <Sparkles className="w-5 h-5 text-amber-dark" />
                ) : isMud ? (
                  <span className="text-sm font-bold text-ink-muted">≈</span>
                ) : (
                  <span className="font-mono text-[9px] font-bold text-mint-dark/65 tabular-nums">
                    {x + 1},{y + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Directional Controls or Victory */}
        <div className="flex flex-col items-center gap-3">
          {won ? (
            <div className="flex flex-col items-center text-center gap-3 p-4">
              <ClayTrophy size={56} />
              <h3 className="font-display text-xl font-bold text-ink">All Gems Found!</h3>
              <p className="text-xs font-semibold text-emerald-dark">
                Cleared in {steps} moves · +30 Gold Coins awarded!
              </p>
              <button
                type="button"
                onClick={() => resetMap(grade, true)}
                className="clay-btn-emerald min-h-[44px] px-6 py-2.5 text-sm cursor-pointer"
              >
                Explore New Island
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Tap Arrows · Use Keys · Or Speak!
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div />
                <button
                  type="button"
                  onClick={() => moveExplorer(0, -1)}
                  aria-label="Move Up"
                  className="clay-btn-purple w-14 h-14 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-6 h-6" />
                </button>
                <div />
                <button
                  type="button"
                  onClick={() => moveExplorer(-1, 0)}
                  aria-label="Move Left"
                  className="clay-btn-purple w-14 h-14 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => moveExplorer(0, 1)}
                  aria-label="Move Down"
                  className="clay-btn-purple w-14 h-14 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => moveExplorer(1, 0)}
                  aria-label="Move Right"
                  className="clay-btn-purple w-14 h-14 flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="w-6 h-6" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
