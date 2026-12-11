import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Play, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { GradeLevel } from '../../types/lumo';
import {
  matchSpokenOption,
  normalizeSpokenText,
  parseSpokenNumber,
  playMusicalTone,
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
import {
  ClayBeaker,
  ClayBook,
  ClayCoin,
  ClayGiftBox,
  ClayNumbers123,
  ClayPalette,
  ClaySmilingStar,
  ClayTrophy,
} from '../ClayArtIcons';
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
// 1. SPEED MATH BLITZ (Grade 3, 4, 5 + Voice Number Answer)
// ============================================================================

interface MathProblem {
  prompt: string;
  spokenPrompt: string;
  answer: number;
  options: number[];
}

function generateGradeMathProblem(grade: GradeLevel): MathProblem {
  let prompt = '';
  let spokenPrompt = '';
  let answer = 0;

  if (grade === 3) {
    const roll = Math.random();
    if (roll < 0.4) {
      const a = Math.floor(Math.random() * 8) + 2;
      const b = Math.floor(Math.random() * 8) + 2;
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      spokenPrompt = `What is ${a} times ${b}?`;
    } else if (roll < 0.72) {
      const a = Math.floor(Math.random() * 28) + 12;
      const b = Math.floor(Math.random() * 24) + 6;
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      spokenPrompt = `What is ${a} plus ${b}?`;
    } else {
      const a = Math.floor(Math.random() * 35) + 20;
      const b = Math.floor(Math.random() * 18) + 4;
      answer = a - b;
      prompt = `${a} − ${b} = ?`;
      spokenPrompt = `What is ${a} minus ${b}?`;
    }
  } else if (grade === 4) {
    const roll = Math.random();
    if (roll < 0.38) {
      const a = Math.floor(Math.random() * 11) + 4;
      const b = Math.floor(Math.random() * 8) + 3;
      answer = a * b;
      prompt = `${a} × ${b} = ?`;
      spokenPrompt = `What is ${a} times ${b}?`;
    } else if (roll < 0.7) {
      const b = Math.floor(Math.random() * 8) + 3;
      const q = Math.floor(Math.random() * 9) + 3;
      const a = b * q;
      answer = q;
      prompt = `${a} ÷ ${b} = ?`;
      spokenPrompt = `What is ${a} divided by ${b}?`;
    } else {
      const a = Math.floor(Math.random() * 60) + 35;
      const b = Math.floor(Math.random() * 35) + 15;
      answer = a + b;
      prompt = `${a} + ${b} = ?`;
      spokenPrompt = `What is ${a} plus ${b}?`;
    }
  } else {
    const roll = Math.random();
    if (roll < 0.35) {
      const base = Math.floor(Math.random() * 9) + 3;
      answer = base * base;
      prompt = `${base}² = ?`;
      spokenPrompt = `What is ${base} squared?`;
    } else if (roll < 0.7) {
      const a = Math.floor(Math.random() * 6) + 2;
      const b = Math.floor(Math.random() * 5) + 2;
      const c = Math.floor(Math.random() * 6) + 3;
      answer = (a + b) * c;
      prompt = `(${a} + ${b}) × ${c} = ?`;
      spokenPrompt = `What is ${a} plus ${b}, all times ${c}?`;
    } else {
      const a = (Math.floor(Math.random() * 9) + 1) * 1.5;
      const b = (Math.floor(Math.random() * 5) + 1) * 0.5;
      answer = Number((a + b).toFixed(1));
      prompt = `${a} + ${b} = ?`;
      spokenPrompt = `What is ${a} plus ${b}?`;
    }
  }

  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const step = Number.isInteger(answer) ? 1 : 0.5;
    const offset = (Math.floor(Math.random() * 9) - 4) * step;
    const candidate = Number(Math.max(step, answer + (offset === 0 ? step * 2 : offset)).toFixed(1));
    opts.add(candidate);
  }

  return {
    prompt,
    spokenPrompt,
    answer,
    options: shuffle(Array.from(opts)),
  };
}

export function SpeedMathGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [score, setScore] = useState(0);
  const [problem, setProblem] = useState<MathProblem>(() => generateGradeMathProblem(grade));
  const [buddyMsg, setBuddyMsg] = useState(
    `Ready for Grade ${grade} Math Challenge? Take your time — tap Start Practice whenever you’re ready!`
  );
  const scoreRef = useRef(0);
  const roundAwardedRef = useRef(false);
  const onAwardRef = useRef(onAwardCoins);
  onAwardRef.current = onAwardCoins;

  useEffect(() => {
    setRunning(false);
    setDone(false);
    setScore(0);
    scoreRef.current = 0;
    roundAwardedRef.current = false;
    const fresh = generateGradeMathProblem(grade);
    setProblem(fresh);
    setBuddyMsg(`Switched to Grade ${grade} Math Challenge! Tap Start Practice when you are ready!`);
  }, [grade]);

  useEffect(() => () => stopKidVoice(), []);

  const startRound = () => {
    if (soundEnabled) playPixelClick();
    scoreRef.current = 0;
    roundAwardedRef.current = false;
    setScore(0);
    setDone(false);
    const first = generateGradeMathProblem(grade);
    setProblem(first);
    setRunning(true);
    setBuddyMsg(first.spokenPrompt);
    speakAsKid(`Take your time! ${first.spokenPrompt}`, { enabled: voiceEnabled });
  };

  const finishAndCollect = () => {
    if (!running || roundAwardedRef.current) return;
    roundAwardedRef.current = true;
    setRunning(false);
    setDone(true);
    const finalScore = scoreRef.current;
    if (finalScore > 0) {
      if (soundEnabled) playPixelVictory();
      const coins = finalScore * 3;
      onAwardRef.current(coins, `Math Challenge (G${grade})`);
      setBuddyMsg(speakKidVictory(voiceEnabled, coins));
    } else {
      if (soundEnabled) playPixelClick();
      const msg = "Nice warm-up! Tap Play Again whenever you're ready to solve more math!";
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  const submitAnswer = (choice: number) => {
    if (!running) return;
    if (Math.abs(choice - problem.answer) < 0.01) {
      if (soundEnabled) playPixelCorrect();
      scoreRef.current += 1;
      setScore((s) => s + 1);
      const next = generateGradeMathProblem(grade);
      setProblem(next);
      setBuddyMsg(`Nice! Next: ${next.spokenPrompt}`);
      speakAsKid(`Yes! ${next.spokenPrompt}`, { enabled: voiceEnabled, pitch: 1.6, rate: 1.12 });
    } else {
      if (soundEnabled) playPixelWrong();
      setBuddyMsg(speakKidTryAgain(voiceEnabled));
    }
  };

  const handleVoiceAnswer = (transcript: string) => {
    if (!running) return;
    const num = parseSpokenNumber(transcript);
    if (num !== null) {
      submitAnswer(num);
    } else {
      const matched = matchSpokenOption(
        transcript,
        problem.options.map((o) => String(o))
      );
      if (matched !== null) {
        submitAnswer(Number(matched));
      } else {
        const msg = `I heard "${transcript}". Say the number clearly!`;
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled });
      }
    }
  };

  const earnedCoins = score * 3;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Math Challenge</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · No timer — take your time · +3 Gold Coins per correct answer
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="clay-inset px-3.5 py-2 flex items-center gap-1.5 font-mono text-sm font-bold text-emerald-dark tabular-nums whitespace-nowrap">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Score: {score}</span>
          </div>
          <div className="clay-inset px-3.5 py-2 flex items-center gap-1.5 font-mono text-sm font-bold text-amber-dark tabular-nums whitespace-nowrap">
            <ClayCoin size={18} />
            <span>+{earnedCoins} Coins</span>
          </div>
        </div>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={running ? problem.spokenPrompt : buddyMsg}
        micHint="Say the answer number!"
        micDisabled={!running}
        onVoiceInput={handleVoiceAnswer}
      />

      {!running ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          {done ? (
            <>
              <ClayTrophy size={60} />
              <h3 className="font-display text-2xl font-bold text-ink">
                {score > 0 ? `Great Work! Final Score: ${score}` : 'Nice Warm-Up!'}
              </h3>
              <p className="text-sm font-semibold text-ink-muted">
                {score > 0
                  ? `You solved ${score} ${score === 1 ? 'problem' : 'problems'} at your own pace and earned +${earnedCoins} Gold Coins!`
                  : 'Tap Play Again whenever you’re ready to solve math at your own pace!'}
              </p>
            </>
          ) : (
            <>
              <ClayNumbers123 size={68} />
              <h3 className="font-display text-xl font-bold text-ink">
                Grade {grade} Untimed Math Challenge
              </h3>
              <p className="text-sm font-semibold text-ink-muted max-w-md">
                Take all the time you need to think! Tap an answer button or use the Speak Answer mic, then finish whenever you’re ready to collect your coins.
              </p>
            </>
          )}
          <button
            type="button"
            onClick={startRound}
            className="clay-btn-purple min-h-[48px] px-7 py-3 text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{done ? 'Play Again' : 'Start Practice'}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="clay-inset p-8 text-center">
            <div className="font-display text-4xl sm:text-5xl font-bold text-ink tabular-nums">
              {problem.prompt}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            {problem.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => submitAnswer(opt)}
                className="clay-btn-white min-h-[64px] font-display text-2xl font-bold text-ink hover:text-purple-clay cursor-pointer tabular-nums"
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={finishAndCollect}
              className="clay-btn-emerald min-h-[48px] px-6 py-2.5 text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" strokeWidth={2.8} />
              <span>
                {score > 0
                  ? `Finish & Collect +${earnedCoins} Coins`
                  : 'Finish Practice'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. CLAY MEMORY MATCH (Grade 3 Clay Icons · Grade 4 Fractions · Grade 5 Science)
// ============================================================================

interface MemoryTile {
  uid: number;
  pairId: string;
  faceText?: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

function buildMemoryDeck(grade: GradeLevel): MemoryTile[] {
  if (grade === 3) {
    const items = [
      { pairId: 'book', label: 'Story Book' },
      { pairId: 'star', label: 'Lumo Firefly' },
      { pairId: 'beaker', label: 'Science Beaker' },
      { pairId: 'palette', label: 'Art Palette' },
      { pairId: 'gift', label: 'Gift Box' },
      { pairId: 'trophy', label: 'Golden Trophy' },
    ];
    return shuffle([...items, ...items]).map((it, idx) => ({
      uid: idx,
      ...it,
      flipped: false,
      matched: false,
    }));
  }

  if (grade === 4) {
    const pairs = [
      { pairId: 'half', a: '1/2', b: '2/4', label: 'One half equals two fourths' },
      { pairId: 'third', a: '1/3', b: '2/6', label: 'One third equals two sixths' },
      { pairId: 'threeq', a: '3/4', b: '6/8', label: 'Three fourths equals six eighths' },
      { pairId: 'quarter', a: '1/4', b: '2/8', label: 'One fourth equals two eighths' },
      { pairId: 'twothird', a: '2/3', b: '4/6', label: 'Two thirds equals four sixths' },
      { pairId: 'fifth', a: '1/5', b: '2/10', label: 'One fifth equals two tenths' },
    ];
    const cards = pairs.flatMap((p) => [
      { pairId: p.pairId, faceText: p.a, label: p.label },
      { pairId: p.pairId, faceText: p.b, label: p.label },
    ]);
    return shuffle(cards).map((it, idx) => ({
      uid: idx,
      ...it,
      flipped: false,
      matched: false,
    }));
  }

  const pairs = [
    { pairId: 'h2o', a: 'H₂O', b: 'Water', label: 'H 2 O is Water' },
    { pairId: 'o2', a: 'O₂', b: 'Oxygen', label: 'O 2 is Oxygen' },
    { pairId: 'pi', a: 'π', b: '3.14', label: 'Pi is 3.14' },
    { pairId: 'right', a: '90°', b: 'Right Angle', label: '90 degrees is a Right Angle' },
    { pairId: 'sq10', a: '10²', b: '100', label: '10 squared equals 100' },
    { pairId: 'km', a: '1 km', b: '1000 m', label: '1 kilometer equals 1000 meters' },
    { pairId: 'circle', a: '360°', b: 'Full Turn', label: '360 degrees is a Full Turn' },
    { pairId: 'co2', a: 'CO₂', b: 'Carbon Gas', label: 'C O 2 is Carbon Dioxide' },
  ];
  const cards = pairs.flatMap((p) => [
    { pairId: p.pairId, faceText: p.a, label: p.label },
    { pairId: p.pairId, faceText: p.b, label: p.label },
  ]);
  return shuffle(cards).map((it, idx) => ({
    uid: idx,
    ...it,
    flipped: false,
    matched: false,
  }));
}

function renderMemoryIcon(pairId: string) {
  switch (pairId) {
    case 'book':
      return <ClayBook size={44} />;
    case 'star':
      return <ClaySmilingStar size={46} />;
    case 'beaker':
      return <ClayBeaker size={44} />;
    case 'palette':
      return <ClayPalette size={44} />;
    case 'gift':
      return <ClayGiftBox size={44} />;
    default:
      return <ClayTrophy size={42} />;
  }
}

export function MemoryMatchGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [deck, setDeck] = useState<MemoryTile[]>(() => buildMemoryDeck(grade));
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(
    grade === 3
      ? 'Flip two clay cards to find matching treasures! Or say a card number!'
      : grade === 4
        ? 'Match equivalent fractions like 1/2 and 2/4! Tap or say a card number!'
        : 'Match Grade 5 science and math pairs! Tap or say a card number!'
  );
  const timerRef = useRef<number | null>(null);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetDeck = useCallback((g: GradeLevel, announce = false) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    wonGuardRef.current = false;
    setDeck(buildMemoryDeck(g));
    setSelected([]);
    setMoves(0);
    setWon(false);
    const intro =
      g === 3
        ? 'Flip two cards to match the clay icons! You can also say a card number!'
        : g === 4
          ? 'Match equivalent fractions like one half and two fourths!'
          : 'Match all 8 Grade 5 math and science pairs!';
    setBuddyMsg(intro);
    if (announce) speakAsKid(intro, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetDeck(grade, false);
  }, [grade, resetDeck]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      stopKidVoice();
    };
  }, []);

  const flipTile = (uid: number) => {
    if (selected.length >= 2 || won || wonGuardRef.current) return;
    const card = deck.find((t) => t.uid === uid);
    if (!card || card.flipped || card.matched) return;

    if (soundEnabled) playPixelClick();
    const nextDeck = deck.map((t) => (t.uid === uid ? { ...t, flipped: true } : t));
    const nextSelected = [...selected, uid];
    setDeck(nextDeck);
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      const [idA, idB] = nextSelected;
      const first = nextDeck.find((t) => t.uid === idA);
      const second = nextDeck.find((t) => t.uid === idB);

      if (first && second && first.pairId === second.pairId) {
        if (soundEnabled) playPixelCorrect();
        const matchedDeck = nextDeck.map((t) =>
          t.uid === idA || t.uid === idB ? { ...t, matched: true } : t
        );
        setDeck(matchedDeck);
        setSelected([]);

        if (matchedDeck.every((t) => t.matched)) {
          if (wonGuardRef.current) return;
          wonGuardRef.current = true;
          setWon(true);
          if (soundEnabled) playPixelVictory();
          onAwardCoins(25, `Clay Memory Match (G${grade})`);
          setBuddyMsg(speakKidVictory(voiceEnabled, 25));
        } else {
          const msg = `Yay! Match found: ${first.label}!`;
          setBuddyMsg(msg);
          speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.62 });
        }
      } else {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          setDeck((prev) =>
            prev.map((t) => (t.uid === idA || t.uid === idB ? { ...t, flipped: false } : t))
          );
          setSelected([]);
        }, 700);
      }
    }
  };

  const handleVoiceFlip = (transcript: string) => {
    const num = parseSpokenNumber(transcript);
    if (num !== null && num >= 1 && num <= deck.length) {
      flipTile(num - 1);
    } else {
      const msg = `Say a card number from 1 to ${deck.length} to flip it!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Clay Memory Match</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · {grade === 5 ? '8 pairs' : '6 pairs'} · Clear board for +25 Gold Coins
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="clay-inset px-3.5 py-2 font-mono text-sm font-bold text-purple-clay tabular-nums">
            Moves: {moves}
          </span>
          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playPixelClick();
              resetDeck(grade, true);
            }}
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
        micHint={`Say a card number (1–${deck.length})!`}
        micDisabled={won}
        onVoiceInput={handleVoiceFlip}
      />

      {won && (
        <div className="bg-emerald-soft border-[1.5px] border-emerald-clay/35 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-emerald-dark font-display font-bold text-sm">
            <ClayCoin size={24} />
            <span>Board Cleared in {moves} moves! +25 Gold Coins awarded!</span>
          </div>
          <button
            type="button"
            onClick={() => resetDeck(grade, true)}
            className="clay-btn-emerald min-h-[44px] px-5 py-2 text-xs cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}

      <div className={`grid gap-3 ${grade === 5 ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4'}`}>
        {deck.map((tile, index) => {
          const revealed = tile.flipped || tile.matched;
          return (
            <button
              key={tile.uid}
              type="button"
              onClick={() => flipTile(tile.uid)}
              aria-label={revealed ? tile.label : `Card ${index + 1}`}
              className={`h-24 sm:h-28 flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform ${
                revealed
                  ? `clay-icon-well ${tile.matched ? '!border-emerald-clay bg-emerald-soft/60' : ''}`
                  : 'clay-btn-purple !rounded-[22px]'
              }`}
            >
              {revealed ? (
                tile.faceText ? (
                  <span className="font-display text-lg sm:text-xl font-bold text-ink px-2 text-center leading-tight">
                    {tile.faceText}
                  </span>
                ) : (
                  renderMemoryIcon(tile.pairId)
                )
              ) : (
                <>
                  <ClaySmilingStar size={32} className="opacity-90" />
                  <span className="font-mono text-[11px] font-bold text-white/90 tabular-nums">
                    #{index + 1}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 3. WORD SCRAMBLE POP (Grade 3, 4, 5 + Voice Word Solution)
// ============================================================================

interface ScrambleWord {
  word: string;
  clue: string;
  category: string;
}

const SCRAMBLE_BANKS: Record<GradeLevel, ScrambleWord[]> = {
  3: [
    { word: 'PLANET', clue: 'Earth and Mars are each one of these in space!', category: 'Science' },
    { word: 'MAGNET', clue: 'Pulls paperclips and iron objects right toward it!', category: 'Science' },
    { word: 'FOREST', clue: 'A huge woodland full of tall trees and wildlife.', category: 'Nature' },
    { word: 'RHYTHM', clue: 'The steady beat you clap along to in music!', category: 'Arts' },
    { word: 'ISLAND', clue: 'Land completely surrounded by sparkling water.', category: 'Stories' },
    { word: 'BRIDGE', clue: 'Helps people and trains cross over a river.', category: 'Math' },
  ],
  4: [
    { word: 'COMPASS', clue: 'An explorer tool whose needle always points North!', category: 'Stories' },
    { word: 'VOLCANO', clue: 'A mountain that can erupt with glowing lava!', category: 'Science' },
    { word: 'GRAVITY', clue: 'The invisible force that keeps our feet on Earth.', category: 'Science' },
    { word: 'HABITAT', clue: 'The natural home where an animal lives and grows.', category: 'Nature' },
    { word: 'POLYGON', clue: 'A flat closed shape made of straight line sides.', category: 'Math' },
    { word: 'ORIGAMI', clue: 'The Japanese art of folding paper into cool shapes!', category: 'Arts' },
  ],
  5: [
    { word: 'SYMMETRY', clue: 'When both halves of a shape mirror each other exactly.', category: 'Math' },
    { word: 'MOLECULE', clue: 'Tiny atoms bonded together, like H 2 O for water!', category: 'Science' },
    { word: 'ECOSYSTEM', clue: 'A community of living things and their shared environment.', category: 'Science' },
    { word: 'FRACTION', clue: 'Shows equal parts of a whole, like three fourths.', category: 'Math' },
    { word: 'SCULPTOR', clue: 'An artist who carves or shapes statues from clay or stone.', category: 'Arts' },
    { word: 'TELESCOPE', clue: 'An instrument that lets scientists see distant planets and stars.', category: 'Science' },
  ],
};

function scrambleLetters(word: string): string[] {
  const letters = word.split('');
  let mixed = shuffle(letters);
  let tries = 0;
  while (mixed.join('') === word && tries < 8) {
    mixed = shuffle(letters);
    tries += 1;
  }
  return mixed;
}

export function WordScrambleGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [words, setWords] = useState<ScrambleWord[]>(() => shuffle(SCRAMBLE_BANKS[grade]).slice(0, 5));
  const [wordIdx, setWordIdx] = useState(0);
  const [pool, setPool] = useState<{ id: number; ch: string; used: boolean }[]>(() =>
    scrambleLetters(words[0].word).map((ch, id) => ({ id, ch, used: false }))
  );
  const [picked, setPicked] = useState<{ id: number; ch: string }[]>([]);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(`Clue: ${words[0].clue}`);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const setupRound = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const nextWords = shuffle(SCRAMBLE_BANKS[g]).slice(0, 5);
    setWords(nextWords);
    setWordIdx(0);
    setPool(scrambleLetters(nextWords[0].word).map((ch, id) => ({ id, ch, used: false })));
    setPicked([]);
    setWon(false);
    const clue = `Clue: ${nextWords[0].clue}`;
    setBuddyMsg(clue);
    if (announce) speakAsKid(`Unscramble the word! ${clue}`, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    setupRound(grade, false);
  }, [grade, setupRound]);

  useEffect(() => () => stopKidVoice(), []);

  const currentWord = words[wordIdx];

  const advanceWord = (solvedWord: string) => {
    if (wonGuardRef.current) return;
    if (soundEnabled) playPixelCorrect();
    const nextIdx = wordIdx + 1;
    if (nextIdx >= words.length) {
      wonGuardRef.current = true;
      setWon(true);
      if (soundEnabled) playPixelVictory();
      onAwardCoins(25, `Word Scramble Pop (G${grade})`);
      setBuddyMsg(speakKidVictory(voiceEnabled, 25));
    } else {
      const upcoming = words[nextIdx];
      setWordIdx(nextIdx);
      setPool(scrambleLetters(upcoming.word).map((ch, id) => ({ id, ch, used: false })));
      setPicked([]);
      const msg = `Yes! ${solvedWord}! Next clue: ${upcoming.clue}`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.6 });
    }
  };

  const tapPoolLetter = (tileId: number) => {
    if (won || wonGuardRef.current) return;
    const tile = pool.find((p) => p.id === tileId);
    if (!tile || tile.used) return;
    if (soundEnabled) playPixelClick();

    const nextPool = pool.map((p) => (p.id === tileId ? { ...p, used: true } : p));
    const nextPicked = [...picked, { id: tile.id, ch: tile.ch }];
    setPool(nextPool);
    setPicked(nextPicked);

    if (nextPicked.length === currentWord.word.length) {
      const guess = nextPicked.map((p) => p.ch).join('');
      if (guess === currentWord.word) {
        advanceWord(currentWord.word);
      } else {
        if (soundEnabled) playPixelWrong();
        setBuddyMsg(speakKidTryAgain(voiceEnabled));
      }
    }
  };

  const removePickedLetter = (index: number) => {
    if (won) return;
    const removed = picked[index];
    if (!removed) return;
    if (soundEnabled) playPixelClick();
    setPicked((prev) => prev.filter((_, idx) => idx !== index));
    setPool((prev) => prev.map((p) => (p.id === removed.id ? { ...p, used: false } : p)));
  };

  const giveHint = () => {
    if (won) return;
    if (soundEnabled) playPixelClick();
    const hintText = `Psst! It starts with the letter ${currentWord.word[0]} and has ${currentWord.word.length} letters! ${currentWord.clue}`;
    setBuddyMsg(hintText);
    speakAsKid(hintText, { enabled: voiceEnabled });
  };

  const handleVoiceWord = (transcript: string) => {
    if (won) return;
    const clean = normalizeSpokenText(transcript).replace(/\s+/g, '');
    if (clean.includes(currentWord.word.toLowerCase())) {
      advanceWord(currentWord.word);
    } else {
      const msg = `I heard "${transcript}"! Listen to the clue again: ${currentWord.clue}`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Word Scramble Pop</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Word {Math.min(wordIdx + 1, words.length)} of {words.length} · Solve all 5 for +25 Gold Coins
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={giveHint}
            disabled={won}
            className="clay-btn-amber min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Kid Hint</span>
          </button>
          <button
            type="button"
            onClick={() => setupRound(grade, true)}
            className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Words</span>
          </button>
        </div>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={currentWord.clue}
        micHint="Say the unscrambled word!"
        micDisabled={won}
        onVoiceInput={handleVoiceWord}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">Word Wizard Victory!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            You unscrambled all 5 Grade {grade} words and won +25 Gold Coins!
          </p>
          <button
            type="button"
            onClick={() => setupRound(grade, true)}
            className="clay-btn-purple min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="clay-inset p-6 flex flex-col items-center gap-6">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-clay">
            {currentWord.category} Word · {currentWord.word.length} Letters
          </div>

          {/* Answer Slots */}
          <div className="flex flex-wrap justify-center gap-2.5">
            {currentWord.word.split('').map((_, slotIdx) => {
              const placed = picked[slotIdx];
              const isWrongFullGuess =
                picked.length === currentWord.word.length &&
                picked.map((p) => p.ch).join('') !== currentWord.word;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  onClick={() => placed && removePickedLetter(slotIdx)}
                  disabled={!placed}
                  className={`w-12 h-14 sm:w-14 sm:h-16 rounded-2xl border-[1.5px] font-display text-2xl font-bold flex items-center justify-center transition-transform ${
                    placed
                      ? isWrongFullGuess
                        ? 'bg-pink-soft border-pink-clay text-pink-dark cursor-pointer hover:scale-105'
                        : 'bg-purple-clay border-purple-dark text-[#16200D] cursor-pointer hover:scale-105'
                      : 'bg-white/8 border-dashed border-white/25 text-ink-subtle cursor-default'
                  }`}
                >
                  {placed ? placed.ch : ''}
                </button>
              );
            })}
          </div>
          {picked.length === currentWord.word.length &&
            picked.map((p) => p.ch).join('') !== currentWord.word && (
              <p className="text-xs font-bold text-pink-dark">
                Not quite! Tap any pink letter or Clear Letters to try again.
              </p>
            )}

          {/* Scrambled Letter Tiles */}
          <div className="flex flex-wrap justify-center gap-2.5">
            {pool.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => tapPoolLetter(tile.id)}
                disabled={tile.used}
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-[1.5px] font-display text-2xl font-bold flex items-center justify-center transition-transform ${
                  tile.used
                    ? 'bg-white/5 border-white/10 text-white/25 cursor-default'
                    : 'bg-white/14 backdrop-blur-md border-white/25 text-ink hover:border-purple-clay hover:-translate-y-0.5 cursor-pointer'
                }`}
              >
                {tile.ch}
              </button>
            ))}
          </div>

          {picked.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (soundEnabled) playPixelClick();
                setPicked([]);
                setPool((prev) => prev.map((p) => ({ ...p, used: false })));
              }}
              className="text-xs font-bold text-ink-muted hover:text-purple-clay cursor-pointer"
            >
              Clear Letters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. SIMON RHYTHM & COLOR ECHO (Musical Clay Pads + Voice Color Commands)
// ============================================================================

type PadColor = 'red' | 'blue' | 'green' | 'yellow';

const SIMON_PADS: {
  id: PadColor;
  label: string;
  freq: number;
  idleClass: string;
  litClass: string;
}[] = [
  {
    id: 'red',
    label: 'Red',
    freq: 523.25, // C5
    idleClass: 'bg-rose-400 border-rose-500 text-white',
    litClass: 'bg-rose-200 border-rose-600 text-rose-900 scale-105',
  },
  {
    id: 'blue',
    label: 'Blue',
    freq: 659.25, // E5
    idleClass: 'bg-sky-400 border-sky-500 text-white',
    litClass: 'bg-sky-200 border-sky-600 text-sky-900 scale-105',
  },
  {
    id: 'green',
    label: 'Green',
    freq: 783.99, // G5
    idleClass: 'bg-emerald-400 border-emerald-500 text-white',
    litClass: 'bg-emerald-200 border-emerald-600 text-emerald-900 scale-105',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    freq: 1046.5, // C6
    idleClass: 'bg-amber-400 border-amber-500 text-[#16200D]',
    litClass: 'bg-amber-100 border-amber-600 text-amber-900 scale-105',
  },
];

export function SimonEchoGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const targetLen = grade === 3 ? 4 : grade === 4 ? 5 : 6;
  const [sequence, setSequence] = useState<PadColor[]>([]);
  const [playerStep, setPlayerStep] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input' | 'won' | 'lost'>('idle');
  const [litPad, setLitPad] = useState<PadColor | null>(null);
  const [buddyMsg, setBuddyMsg] = useState(
    `Watch the glowing musical pads and repeat a ${targetLen}-beat melody! Tap pads or say the colors!`
  );
  const timersRef = useRef<number[]>([]);
  const wonGuardRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    wonGuardRef.current = false;
    setPhase('idle');
    setSequence([]);
    setPlayerStep(0);
    setLitPad(null);
    setBuddyMsg(
      `Grade ${grade} Rhythm Echo! Repeat ${targetLen} glowing musical notes to win +25 coins!`
    );
  }, [grade, targetLen]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopKidVoice();
    };
  }, []);

  const playSequence = useCallback(
    (seq: PadColor[]) => {
      clearTimers();
      setPhase('showing');
      setPlayerStep(0);
      setBuddyMsg(`Watch closely! Round ${seq.length} of ${targetLen}...`);

      seq.forEach((color, idx) => {
        const pad = SIMON_PADS.find((p) => p.id === color)!;
        const t1 = window.setTimeout(() => {
          setLitPad(color);
          playMusicalTone(pad.freq, soundEnabled, 280);
          speakAsKid(pad.label, { enabled: voiceEnabled, pitch: 1.6, rate: 1.18 });
        }, 420 + idx * 660);

        const t2 = window.setTimeout(() => {
          setLitPad(null);
        }, 780 + idx * 660);

        timersRef.current.push(t1, t2);
      });

      const doneTimer = window.setTimeout(() => {
        setPhase('input');
        setBuddyMsg('Your turn! Tap the pads or say the color!');
      }, 460 + seq.length * 660);
      timersRef.current.push(doneTimer);
    },
    [soundEnabled, voiceEnabled, targetLen]
  );

  const startGame = () => {
    if (soundEnabled) playPixelClick();
    wonGuardRef.current = false;
    const firstColor = SIMON_PADS[Math.floor(Math.random() * SIMON_PADS.length)].id;
    const seq = [firstColor];
    setSequence(seq);
    playSequence(seq);
  };

  const pressPad = (color: PadColor) => {
    if (phase !== 'input' || wonGuardRef.current) return;
    const pad = SIMON_PADS.find((p) => p.id === color)!;
    setLitPad(color);
    playMusicalTone(pad.freq, soundEnabled, 220);
    const t = window.setTimeout(() => setLitPad(null), 220);
    timersRef.current.push(t);

    if (sequence[playerStep] === color) {
      const nextStep = playerStep + 1;
      if (nextStep === sequence.length) {
        if (sequence.length >= targetLen) {
          wonGuardRef.current = true;
          setPhase('won');
          if (soundEnabled) playPixelVictory();
          onAwardCoins(25, `Rhythm & Color Echo (G${grade})`);
          setBuddyMsg(speakKidVictory(voiceEnabled, 25));
        } else {
          const nextColor = SIMON_PADS[Math.floor(Math.random() * SIMON_PADS.length)].id;
          const nextSeq = [...sequence, nextColor];
          setSequence(nextSeq);
          setPhase('showing');
          setBuddyMsg(speakKidCheer(voiceEnabled));
          const delay = window.setTimeout(() => playSequence(nextSeq), 900);
          timersRef.current.push(delay);
        }
      } else {
        setPlayerStep(nextStep);
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setPhase('lost');
      const msg = `Oops! That note was ${sequence[playerStep]}. Let's jam again!`;
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  const handleVoiceColor = (transcript: string) => {
    if (phase !== 'input') return;
    const words = normalizeSpokenText(transcript).split(' ');
    const foundColor = words.find((w) => ['red', 'blue', 'green', 'yellow'].includes(w)) as
      | PadColor
      | undefined;
    if (foundColor) {
      pressPad(foundColor);
    } else {
      const msg = 'Say Red, Blue, Green, or Yellow!';
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Rhythm & Color Echo</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Beat {sequence.length}/{targetLen} · Complete the melody for +25 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={startGame}
          className="clay-btn-purple min-h-[44px] px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{phase === 'idle' ? 'Start Melody' : 'Restart'}</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        micHint="Say Red, Blue, Green, or Yellow!"
        micDisabled={phase !== 'input'}
        onVoiceInput={handleVoiceColor}
      />

      <div className="clay-inset p-6 flex flex-col items-center gap-5">
        <div className="grid grid-cols-2 gap-4 w-full max-w-[380px]">
          {SIMON_PADS.map((pad) => {
            const isLit = litPad === pad.id;
            return (
              <button
                key={pad.id}
                type="button"
                onClick={() => pressPad(pad.id)}
                disabled={phase !== 'input'}
                className={`h-28 sm:h-32 rounded-[26px] border-2 font-display text-xl font-bold transition-transform cursor-pointer disabled:cursor-default ${
                  isLit ? pad.litClass : pad.idleClass
                }`}
              >
                {pad.label}
              </button>
            );
          })}
        </div>

        <div className="text-xs font-bold text-ink-muted tabular-nums">
          {phase === 'idle' && 'Tap Start Melody to hear the first musical note!'}
          {phase === 'showing' && 'Listen and watch the glowing pads...'}
          {phase === 'input' && `Tap note ${playerStep + 1} of ${sequence.length}`}
          {phase === 'won' && 'Melody Master! +25 Gold Coins awarded!'}
          {phase === 'lost' && 'Nice try! Tap Restart to jam another melody!'}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. BALLOON MATH POP (Animated Floating Balloons + Voice Number Popping)
// ============================================================================

interface BalloonRule {
  title: string;
  spoken: string;
  test: (n: number) => boolean;
  candidates: number[];
}

const BALLOON_RULES: Record<GradeLevel, BalloonRule[]> = {
  3: [
    {
      title: 'Pop multiples of 3!',
      spoken: 'Pop every balloon that is a multiple of 3!',
      test: (n) => n % 3 === 0,
      candidates: [3, 6, 9, 12, 15, 18, 21, 24, 4, 7, 10, 14, 16, 19, 22],
    },
    {
      title: 'Pop EVEN numbers!',
      spoken: 'Pop every balloon with an even number!',
      test: (n) => n % 2 === 0,
      candidates: [4, 8, 12, 16, 20, 22, 26, 30, 5, 9, 13, 17, 21, 25, 29],
    },
    {
      title: 'Pop multiples of 5!',
      spoken: 'Pop every balloon that is a multiple of 5!',
      test: (n) => n % 5 === 0,
      candidates: [5, 10, 15, 20, 25, 30, 35, 40, 7, 12, 18, 23, 28, 33, 39],
    },
  ],
  4: [
    {
      title: 'Pop PRIME numbers!',
      spoken: 'Pop every balloon with a prime number!',
      test: (n) => [2, 3, 5, 7, 11, 13, 17, 19, 23, 29].includes(n),
      candidates: [2, 3, 5, 7, 11, 13, 17, 19, 23, 4, 6, 9, 12, 15, 21, 25],
    },
    {
      title: 'Pop FACTORS of 24!',
      spoken: 'Pop every balloon that divides evenly into 24!',
      test: (n) => 24 % n === 0,
      candidates: [2, 3, 4, 6, 8, 12, 24, 5, 7, 9, 10, 14, 15, 18, 20],
    },
    {
      title: 'Pop multiples of 7!',
      spoken: 'Pop every balloon that is a multiple of 7!',
      test: (n) => n % 7 === 0,
      candidates: [7, 14, 21, 28, 35, 42, 49, 56, 12, 18, 25, 30, 38, 45, 50],
    },
  ],
  5: [
    {
      title: 'Pop SQUARE numbers!',
      spoken: 'Pop every balloon with a square number like 9, 16, or 25!',
      test: (n) => [4, 9, 16, 25, 36, 49, 64, 81].includes(n),
      candidates: [4, 9, 16, 25, 36, 49, 64, 81, 8, 12, 18, 20, 27, 32, 45, 54],
    },
    {
      title: 'Pop multiples of 12!',
      spoken: 'Pop every balloon that is a multiple of 12!',
      test: (n) => n % 12 === 0,
      candidates: [12, 24, 36, 48, 60, 72, 84, 96, 18, 28, 32, 42, 54, 66, 78],
    },
    {
      title: 'Pop numbers divisible by 9!',
      spoken: 'Pop every balloon divisible by 9!',
      test: (n) => n % 9 === 0,
      candidates: [9, 18, 27, 36, 45, 54, 63, 72, 14, 21, 32, 40, 48, 56, 68],
    },
  ],
};

interface FloatingBalloon {
  id: number;
  value: number;
  x: number; // %
  y: number; // % from top (100 = bottom, 0 = top)
  speed: number;
  color: string;
  popped: boolean;
}

const BALLOON_COLORS = ['#8CA63E', '#F472B6', '#56A8F5', '#4AC97E', '#F8B638', '#F6866C'];

function makeBalloons(rule: BalloonRule): FloatingBalloon[] {
  const goods = shuffle(rule.candidates.filter(rule.test)).slice(0, 4);
  const bads = shuffle(rule.candidates.filter((n) => !rule.test(n))).slice(0, 4);
  const values = shuffle([...goods, ...bads]);
  return values.map((val, idx) => ({
    id: idx + 1,
    value: val,
    x: 6 + (idx % 4) * 21 + (idx >= 4 ? 5 : 0),
    y: 78 + Math.floor(idx / 4) * 32 + (idx % 3) * 8,
    speed: 0.75 + (idx % 3) * 0.22,
    color: BALLOON_COLORS[idx % BALLOON_COLORS.length],
    popped: false,
  }));
}

export function BalloonPopGame({ grade, soundEnabled, voiceEnabled, onAwardCoins }: ArcadeGameProps) {
  const [rule, setRule] = useState<BalloonRule>(() => BALLOON_RULES[grade][0]);
  const [balloons, setBalloons] = useState<FloatingBalloon[]>(() => makeBalloons(BALLOON_RULES[grade][0]));
  const [running, setRunning] = useState(false);
  const [hits, setHits] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(
    `Grade ${grade} Balloon Pop! Tap Start, then pop 6 matching balloons by tapping or calling out their number!`
  );
  const nextIdRef = useRef(20);
  const wonGuardRef = useRef(false);
  const targetHits = 6;

  useEffect(() => {
    const firstRule = BALLOON_RULES[grade][0];
    wonGuardRef.current = false;
    setRule(firstRule);
    setBalloons(makeBalloons(firstRule));
    setRunning(false);
    setHits(0);
    setWon(false);
    setBuddyMsg(`Grade ${grade} Balloon Pop: ${firstRule.title} Tap Start to float balloons!`);
  }, [grade]);

  useEffect(() => {
    if (!running || won) return;
    const id = window.setInterval(() => {
      setBalloons((prev) =>
        prev.map((b) => {
          if (b.popped) return b;
          const nextY = b.y - b.speed;
          if (nextY < -14) {
            return { ...b, y: 106 };
          }
          return { ...b, y: nextY };
        })
      );
    }, 65);
    return () => window.clearInterval(id);
  }, [running, won]);

  useEffect(() => () => stopKidVoice(), []);

  const startRound = () => {
    if (soundEnabled) playPixelClick();
    const rules = BALLOON_RULES[grade];
    const picked = rules[Math.floor(Math.random() * rules.length)];
    wonGuardRef.current = false;
    setRule(picked);
    setBalloons(makeBalloons(picked));
    setHits(0);
    setWon(false);
    setRunning(true);
    setBuddyMsg(picked.spoken);
    speakAsKid(picked.spoken, { enabled: voiceEnabled });
  };

  const popBalloon = (balloonId: number) => {
    if (!running || won || wonGuardRef.current) return;
    const target = balloons.find((b) => b.id === balloonId && !b.popped);
    if (!target) return;

    const isRight = rule.test(target.value);
    if (isRight) {
      if (soundEnabled) playPixelCorrect();
      const nextHits = hits + 1;
      setHits(nextHits);

      if (nextHits >= targetHits) {
        wonGuardRef.current = true;
        setWon(true);
        setRunning(false);
        setBalloons((prev) => prev.map((b) => (b.id === balloonId ? { ...b, popped: true } : b)));
        if (soundEnabled) playPixelVictory();
        onAwardCoins(25, `Balloon Math Pop (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 25));
      } else {
        // Respawn a fresh valid balloon preferring numbers not currently visible
        const activeVals = new Set(balloons.filter((b) => !b.popped).map((b) => b.value));
        const validPool = rule.candidates.filter(rule.test);
        const freshPool = validPool.filter((n) => !activeVals.has(n));
        const pickFrom = freshPool.length > 0 ? freshPool : validPool;
        const replacementVal = pickFrom[Math.floor(Math.random() * pickFrom.length)] ?? target.value;
        nextIdRef.current += 1;
        setBalloons((prev) =>
          prev.map((b) =>
            b.id === balloonId
              ? {
                  ...b,
                  id: nextIdRef.current,
                  value: replacementVal,
                  y: 104,
                  color: BALLOON_COLORS[nextIdRef.current % BALLOON_COLORS.length],
                }
              : b
          )
        );
        setBuddyMsg(speakKidCheer(voiceEnabled));
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setBuddyMsg(`Oops! ${target.value} does not match "${rule.title}" — keep looking!`);
      speakAsKid(`Oops! ${target.value} doesn't match!`, { enabled: voiceEnabled });
    }
  };

  const handleVoiceBalloon = (transcript: string) => {
    if (!running || won) return;
    const spokenNum = parseSpokenNumber(transcript);
    if (spokenNum !== null) {
      const match = balloons.find((b) => !b.popped && b.value === spokenNum);
      if (match) {
        popBalloon(match.id);
        return;
      }
    }
    const msg = `Say a number you see on one of the floating balloons!`;
    setBuddyMsg(msg);
    speakAsKid(msg, { enabled: voiceEnabled });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Balloon Math Pop</h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · {rule.title} · Pop {hits}/{targetHits} for +25 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={startRound}
          className="clay-btn-purple min-h-[44px] px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{running ? 'New Rule' : won ? 'Play Again' : 'Start Popping'}</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={rule.spoken}
        micHint="Say a balloon's number to pop it!"
        micDisabled={!running || won}
        onVoiceInput={handleVoiceBalloon}
      />

      <div className="relative h-[320px] sm:h-[350px] rounded-[26px] border-[1.5px] border-[#74B9FF]/35 bg-[#0C2138]/68 backdrop-blur-xl overflow-hidden select-none">
        {/* Rule Banner */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between bg-[#0B192B]/80 backdrop-blur-md border-[1.5px] border-[#74B9FF]/35 rounded-2xl px-4 py-2">
          <span className="font-display text-sm sm:text-base font-bold text-ink">{rule.title}</span>
          <span className="font-mono text-xs font-bold text-emerald-dark tabular-nums">
            Popped: {hits}/{targetHits}
          </span>
        </div>

        {!running && !won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0C2138]/82 backdrop-blur-md z-10 p-6 text-center">
            <h3 className="font-display text-xl font-bold text-ink">{rule.title}</h3>
            <p className="text-sm font-semibold text-ink-muted max-w-sm">
              Tap floating balloons or speak their numbers aloud to pop them!
            </p>
            <button
              type="button"
              onClick={startRound}
              className="clay-btn-purple min-h-[48px] px-7 py-3 text-sm cursor-pointer"
            >
              Launch Balloons!
            </button>
          </div>
        )}

        {won && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0D2B1D]/86 backdrop-blur-md z-10 p-6 text-center">
            <ClayTrophy size={58} />
            <h3 className="font-display text-2xl font-bold text-ink">Pop Champion!</h3>
            <p className="text-sm font-semibold text-emerald-dark">
              You popped all {targetHits} target balloons and earned +25 Gold Coins!
            </p>
            <button
              type="button"
              onClick={startRound}
              className="clay-btn-emerald min-h-[48px] px-7 py-3 text-sm cursor-pointer"
            >
              Play Next Rule
            </button>
          </div>
        )}

        {balloons.map((b) =>
          b.popped ? null : (
            <button
              key={b.id}
              type="button"
              onClick={() => popBalloon(b.id)}
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                backgroundColor: b.color,
              }}
              aria-label={`Balloon ${b.value}`}
              className="absolute w-16 h-20 rounded-full border-2 border-white text-white font-display text-xl font-bold flex items-center justify-center cursor-pointer hover:scale-110 active:scale-90 transition-transform tabular-nums"
            >
              <span>{b.value}</span>
            </button>
          )
        )}
      </div>
    </div>
  );
}
