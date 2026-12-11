import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Orbit, RotateCcw } from 'lucide-react';
import { GradeLevel } from '../../types/lumo';
import {
  matchSpokenOption,
  speakAsKid,
  speakKidTryAgain,
  speakKidVictory,
  stopKidVoice,
} from '../../utils/kidVoice';
import {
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
// 11. TIME TRAVELER CLOCK (Interactive Analog Clock Reading + Voice Time)
// ============================================================================

interface ClockPuzzle {
  hour: number;
  minute: number;
  prompt: string;
  answer: string;
  options: string[];
  fact: string;
}

const CLOCK_PUZZLES: Record<GradeLevel, ClockPuzzle[]> = {
  3: [
    {
      hour: 3,
      minute: 15,
      prompt: 'Look at the glowing clock hands — what time is it?',
      answer: '3:15',
      options: ['3:15', '3:30', '3:45', '4:15'],
      fact: 'Quarter past 3 is 3:15!',
    },
    {
      hour: 7,
      minute: 30,
      prompt: 'The minute hand points straight down to 6. What time is shown?',
      answer: '7:30',
      options: ['6:30', '7:30', '8:30', '7:06'],
      fact: 'Half past 7 is 7:30!',
    },
    {
      hour: 9,
      minute: 45,
      prompt: 'Almost 10 o’clock — only 15 minutes to go! What time is it?',
      answer: '9:45',
      options: ['9:15', '10:45', '9:45', '8:45'],
      fact: 'Quarter to 10 is 9:45!',
    },
    {
      hour: 12,
      minute: 0,
      prompt: 'Both hands point straight up to 12! What time is it?',
      answer: '12:00',
      options: ['12:00', '12:30', '6:00', '1:00'],
      fact: '12:00 is right at noon or midnight!',
    },
    {
      hour: 5,
      minute: 15,
      prompt: 'The hour hand just passed 5 and the minute hand points to 3!',
      answer: '5:15',
      options: ['3:25', '5:03', '5:15', '5:45'],
      fact: '3 times 5 minutes equals 15, so it is 5:15!',
    },
  ],
  4: [
    {
      hour: 2,
      minute: 25,
      prompt: 'Count by fives around the clock! What time does it show?',
      answer: '2:25',
      options: ['2:05', '2:25', '5:10', '2:35'],
      fact: 'Pointing to 5 means 25 minutes past 2 — 2:25!',
    },
    {
      hour: 6,
      minute: 40,
      prompt: 'The minute hand points to 8. What time is it now?',
      answer: '6:40',
      options: ['6:40', '7:40', '6:20', '8:30'],
      fact: '8 times 5 is 40 minutes, so the clock reads 6:40!',
    },
    {
      hour: 11,
      minute: 10,
      prompt: 'Read the clock — then add 0 minutes! What time is displayed?',
      answer: '11:10',
      options: ['11:02', '10:55', '11:10', '2:55'],
      fact: 'Pointing to 2 means 10 minutes past 11 — 11:10!',
    },
    {
      hour: 8,
      minute: 55,
      prompt: 'Just 5 minutes before 9 o’clock! Which digital time matches?',
      answer: '8:55',
      options: ['9:55', '8:55', '8:11', '9:05'],
      fact: 'Five minutes before 9 is 8:55!',
    },
    {
      hour: 4,
      minute: 35,
      prompt: 'The minute hand points to 7 past 4 o’clock. What time is it?',
      answer: '4:35',
      options: ['4:35', '5:35', '7:20', '4:25'],
      fact: '7 times 5 is 35 minutes — 4:35!',
    },
  ],
  5: [
    {
      hour: 1,
      minute: 47,
      prompt: 'Read the exact minute ticks! What time is shown on the clock?',
      answer: '1:47',
      options: ['1:45', '1:47', '2:47', '1:52'],
      fact: 'Two ticks past 9 (45) gives 1:47!',
    },
    {
      hour: 9,
      minute: 23,
      prompt: 'Count carefully past the 4 mark (20 minutes). What time is it?',
      answer: '9:23',
      options: ['9:20', '9:23', '9:28', '4:45'],
      fact: 'Three ticks past 20 minutes makes 9:23!',
    },
    {
      hour: 4,
      minute: 38,
      prompt: 'Look closely between 7 and 8! What is the exact time?',
      answer: '4:38',
      options: ['4:35', '4:38', '5:38', '4:42'],
      fact: 'Three ticks past 35 minutes gives 4:38!',
    },
    {
      hour: 7,
      minute: 12,
      prompt: 'Two ticks past the 2 mark! What exact time does the clock show?',
      answer: '7:12',
      options: ['7:10', '7:12', '7:15', '2:35'],
      fact: '10 plus 2 minute ticks equals 7:12!',
    },
    {
      hour: 10,
      minute: 54,
      prompt: 'Only 6 minutes before 11 o’clock! Pick the exact time.',
      answer: '10:54',
      options: ['11:54', '10:50', '10:54', '10:56'],
      fact: '60 minus 6 equals 54, so the clock reads 10:54!',
    },
  ],
};

function AnalogClockSvg({ hour, minute }: { hour: number; minute: number }) {
  const minuteAngle = minute * 6;
  const hourAngle = (hour % 12) * 30 + minute * 0.5;

  return (
    <svg viewBox="0 0 220 220" className="w-44 h-44 sm:w-52 sm:h-52 shrink-0 select-none" role="img" aria-label="Analog clock face">
      <circle cx="110" cy="110" r="98" fill="#132316" stroke="#FFCB5C" strokeWidth="5" />
      <circle cx="110" cy="110" r="88" fill="#0B170D" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />

      {/* 60 minute ticks */}
      {Array.from({ length: 60 }, (_, idx) => {
        const isHour = idx % 5 === 0;
        const angle = (idx * 6 - 90) * (Math.PI / 180);
        const rOuter = 82;
        const rInner = isHour ? 72 : 77;
        return (
          <line
            key={idx}
            x1={110 + rInner * Math.cos(angle)}
            y1={110 + rInner * Math.sin(angle)}
            x2={110 + rOuter * Math.cos(angle)}
            y2={110 + rOuter * Math.sin(angle)}
            stroke={isHour ? '#FFE49B' : 'rgba(255,255,255,0.28)'}
            strokeWidth={isHour ? 3 : 1.4}
            strokeLinecap="round"
          />
        );
      })}

      {/* Clock numbers 1–12 */}
      {Array.from({ length: 12 }, (_, idx) => {
        const num = idx + 1;
        const angle = (num * 30 - 90) * (Math.PI / 180);
        const x = 110 + 58 * Math.cos(angle);
        const y = 110 + 58 * Math.sin(angle) + 5;
        return (
          <text
            key={num}
            x={x}
            y={y}
            textAnchor="middle"
            fill="#F5FAEC"
            fontSize="14"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {num}
          </text>
        );
      })}

      {/* Hour hand */}
      <g transform={`rotate(${hourAngle} 110 110)`}>
        <line
          x1="110"
          y1="110"
          x2="110"
          y2="64"
          stroke="#B6DA5E"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      </g>

      {/* Minute hand */}
      <g transform={`rotate(${minuteAngle} 110 110)`}>
        <line
          x1="110"
          y1="110"
          x2="110"
          y2="40"
          stroke="#6BBBFF"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>

      {/* Center pin */}
      <circle cx="110" cy="110" r="6" fill="#FFCB5C" stroke="#0B170D" strokeWidth="2" />
    </svg>
  );
}

export function TimeTravelerClockGame({
  grade,
  soundEnabled,
  voiceEnabled,
  onAwardCoins,
}: ArcadeGameProps) {
  const [puzzles, setPuzzles] = useState<ClockPuzzle[]>(() => shuffle(CLOCK_PUZZLES[grade]));
  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(puzzles[0].prompt);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetClock = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const fresh = shuffle(CLOCK_PUZZLES[g]);
    setPuzzles(fresh);
    setIdx(0);
    setWon(false);
    setBuddyMsg(fresh[0].prompt);
    if (announce) speakAsKid(`Clock challenge 1! ${fresh[0].prompt}`, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetClock(grade, false);
  }, [grade, resetClock]);

  useEffect(() => () => stopKidVoice(), []);

  const current = puzzles[idx];

  const chooseTime = (choice: string) => {
    if (won || wonGuardRef.current) return;
    if (choice === current.answer) {
      if (soundEnabled) playPixelCorrect();
      const next = idx + 1;
      if (next >= puzzles.length) {
        wonGuardRef.current = true;
        setWon(true);
        if (soundEnabled) playPixelVictory();
        onAwardCoins(30, `Time Traveler Clock (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 30));
      } else {
        setIdx(next);
        const msg = `${current.fact} Next clock: ${puzzles[next].prompt}`;
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.58 });
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setBuddyMsg(speakKidTryAgain(voiceEnabled));
    }
  };

  const handleVoiceTime = (transcript: string) => {
    if (won) return;
    const cleaned = transcript.replace(/\s+/g, ':');
    const directMatch = current.options.find(
      (opt) => transcript.includes(opt) || cleaned.includes(opt)
    );
    const spokenMatch =
      directMatch ??
      matchSpokenOption(
        transcript,
        current.options.map((o) => o.replace(':', ' '))
      )?.replace(' ', ':');

    if (spokenMatch && current.options.includes(spokenMatch)) {
      chooseTime(spokenMatch);
    } else {
      const msg = 'Say one of the times on screen, like "three fifteen" or A, B, C, D!';
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
            <Clock className="w-6 h-6 text-amber-dark" />
            <span>Time Traveler Clock</span>
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Clock {Math.min(idx + 1, puzzles.length)} of {puzzles.length} · Solve all 5 for +30 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetClock(grade, true)}
          className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Clocks</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={current.prompt}
        micHint="Say the time aloud (e.g. 3:15) or A, B, C, D!"
        micDisabled={won}
        onVoiceInput={handleVoiceTime}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">Master Time Traveler!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            You read every Grade {grade} clock accurately and earned +30 Gold Coins!
          </p>
          <button
            type="button"
            onClick={() => resetClock(grade, true)}
            className="clay-btn-amber min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Travel Again
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="clay-inset p-5 flex flex-col sm:flex-row items-center justify-center gap-6">
            <AnalogClockSvg hour={current.hour} minute={current.minute} />
            <div className="flex flex-col gap-2 text-center sm:text-left max-w-xs">
              <span className="text-xs font-bold text-amber-dark">
                Green = Hour Hand · Blue = Minute Hand
              </span>
              <h3 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                {current.prompt}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {current.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => chooseTime(opt)}
                className="clay-btn-white min-h-[58px] px-4 py-3 font-mono text-xl sm:text-2xl font-bold text-ink hover:text-amber-dark tabular-nums cursor-pointer"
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
// 12. COSMIC PLANET HOPPER (Solar System Discovery + Voice Planet Naming)
// ============================================================================

interface PlanetMission {
  id: string;
  name: string;
  color: string;
  accent: string;
  hasRing?: boolean;
  clue: string;
  options: string[];
  fact: string;
}

const PLANET_MISSIONS: Record<GradeLevel, PlanetMission[]> = {
  3: [
    {
      id: 'mars',
      name: 'Mars',
      color: '#E06444',
      accent: '#FF9A7B',
      clue: 'I am called the Red Planet because rusty iron dust covers my rocky ground!',
      options: ['Mars', 'Venus', 'Neptune', 'Mercury'],
      fact: 'Mars is home to Olympus Mons, the tallest volcano in our solar system!',
    },
    {
      id: 'saturn',
      name: 'Saturn',
      color: '#E8C472',
      accent: '#FFF0B8',
      hasRing: true,
      clue: 'Bright icy rings spin all around my golden gas-giant middle!',
      options: ['Jupiter', 'Saturn', 'Earth', 'Mars'],
      fact: 'Saturn’s dazzling rings stretch over 175,000 miles wide!',
    },
    {
      id: 'earth',
      name: 'Earth',
      color: '#3B9AE1',
      accent: '#5CE092',
      clue: 'I have liquid blue oceans, green forests, and breathable air for life!',
      options: ['Venus', 'Mercury', 'Earth', 'Uranus'],
      fact: 'Earth is the third planet from the Sun and our home world!',
    },
    {
      id: 'jupiter',
      name: 'Jupiter',
      color: '#D9925B',
      accent: '#FFE0B5',
      clue: 'I am the biggest planet of all, famous for my swirling Great Red Spot storm!',
      options: ['Jupiter', 'Saturn', 'Neptune', 'Mars'],
      fact: 'Over 1,300 Earths could fit inside giant Jupiter!',
    },
    {
      id: 'mercury',
      name: 'Mercury',
      color: '#9BA8B4',
      accent: '#D5DEE6',
      clue: 'I am the smallest planet and zip closest around the Sun!',
      options: ['Mercury', 'Venus', 'Mars', 'Uranus'],
      fact: 'A year on speedy Mercury takes just 88 Earth days!',
    },
  ],
  4: [
    {
      id: 'venus',
      name: 'Venus',
      color: '#E8A848',
      accent: '#FFE299',
      clue: 'Thick golden clouds trap heat on me, making me the hottest planet of all!',
      options: ['Mercury', 'Venus', 'Mars', 'Jupiter'],
      fact: 'Venus spins backward compared to almost every other planet!',
    },
    {
      id: 'neptune',
      name: 'Neptune',
      color: '#3C6FF5',
      accent: '#91B8FF',
      clue: 'I am the farthest icy blue giant, whipped by the fastest supersonic winds!',
      options: ['Uranus', 'Saturn', 'Neptune', 'Earth'],
      fact: 'Neptune takes 165 Earth years to orbit the Sun just once!',
    },
    {
      id: 'uranus',
      name: 'Uranus',
      color: '#63D5E8',
      accent: '#C4F7FF',
      hasRing: true,
      clue: 'I am a pale cyan ice giant that rolls around the Sun tilted on my side!',
      options: ['Neptune', 'Uranus', 'Saturn', 'Venus'],
      fact: 'Uranus is tilted at 98 degrees, so it rolls like a bowling ball!',
    },
    {
      id: 'moon',
      name: 'The Moon',
      color: '#CBD5E1',
      accent: '#94A3B8',
      clue: 'I orbit Earth every 27 days and pull ocean tides with my gravity!',
      options: ['Mercury', 'The Moon', 'Mars', 'Venus'],
      fact: 'Astronauts first walked on the Moon in 1969!',
    },
    {
      id: 'jupiter',
      name: 'Jupiter',
      color: '#D9925B',
      accent: '#FFE0B5',
      clue: 'I am the fifth planet from the Sun and have dozens of moons including Europa!',
      options: ['Saturn', 'Jupiter', 'Mars', 'Neptune'],
      fact: 'Jupiter’s moon Europa hides a salty ocean beneath its icy crust!',
    },
  ],
  5: [
    {
      id: 'asteroid-belt',
      name: 'Asteroid Belt',
      color: '#A18A6E',
      accent: '#E2D0B8',
      clue: 'I am a vast rocky ring orbiting between Mars and Jupiter!',
      options: ['Asteroid Belt', 'Kuiper Belt', 'Saturn', 'Milky Way'],
      fact: 'Dwarf planet Ceres is the largest object inside the Asteroid Belt!',
    },
    {
      id: 'sun',
      name: 'The Sun',
      color: '#F59E0B',
      accent: '#FEF08A',
      clue: 'My nuclear fusion core holds 99.8% of our entire solar system’s mass!',
      options: ['Jupiter', 'The Sun', 'Venus', 'Sirius'],
      fact: 'Sunlight takes about 8 minutes and 20 seconds to reach Earth!',
    },
    {
      id: 'venus',
      name: 'Venus',
      color: '#E8A848',
      accent: '#FFE299',
      clue: 'My runaway greenhouse atmosphere of carbon dioxide makes me hotter than Mercury!',
      options: ['Mercury', 'Venus', 'Mars', 'Saturn'],
      fact: 'A single day on Venus lasts longer than its entire year!',
    },
    {
      id: 'neptune',
      name: 'Neptune',
      color: '#3C6FF5',
      accent: '#91B8FF',
      clue: 'Astronomers predicted me with math before anyone ever saw me through a telescope!',
      options: ['Uranus', 'Neptune', 'Jupiter', 'Mercury'],
      fact: 'Neptune was discovered in 1846 thanks to gravitational math!',
    },
    {
      id: 'saturn',
      name: 'Saturn',
      color: '#E8C472',
      accent: '#FFF0B8',
      hasRing: true,
      clue: 'My average density is so low I am the only planet less dense than liquid water!',
      options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'],
      fact: 'Saturn’s giant moon Titan has thick clouds and liquid methane lakes!',
    },
  ],
};

function PlanetBeaconSvg({ mission }: { mission: PlanetMission }) {
  return (
    <svg viewBox="0 0 220 160" className="w-48 h-36 sm:w-56 sm:h-40 shrink-0 select-none" role="img" aria-label="Mystery celestial object">
      <rect x="6" y="6" width="208" height="148" rx="22" fill="#07121A" stroke="rgba(147,245,230,0.22)" strokeWidth="2" />
      <circle cx="34" cy="30" r="1.8" fill="#FFFFFF" opacity="0.7" />
      <circle cx="186" cy="28" r="2.2" fill="#FFE49B" opacity="0.8" />
      <circle cx="174" cy="126" r="1.6" fill="#93F5E6" opacity="0.7" />
      <circle cx="44" cy="128" r="2" fill="#FFFFFF" opacity="0.6" />
      <circle cx="110" cy="80" r="56" fill={mission.color} opacity="0.14" />

      {mission.id === 'asteroid-belt' ? (
        <g>
          <ellipse cx="110" cy="80" rx="76" ry="28" fill="none" stroke="#E2D0B8" strokeWidth="2" strokeDasharray="6 8" opacity="0.55" />
          <circle cx="52" cy="76" r="10" fill="#A18A6E" stroke="#E2D0B8" strokeWidth="2" />
          <circle cx="94" cy="54" r="7" fill="#8C775E" stroke="#E2D0B8" strokeWidth="1.5" />
          <circle cx="142" cy="58" r="12" fill="#A18A6E" stroke="#E2D0B8" strokeWidth="2" />
          <circle cx="170" cy="86" r="8" fill="#8C775E" stroke="#E2D0B8" strokeWidth="1.5" />
          <circle cx="106" cy="106" r="9" fill="#A18A6E" stroke="#E2D0B8" strokeWidth="2" />
        </g>
      ) : (
        <g>
          {mission.hasRing && (
            <ellipse
              cx="110"
              cy="80"
              rx="74"
              ry="20"
              fill="none"
              stroke={mission.accent}
              strokeWidth="7"
              opacity="0.72"
              transform="rotate(-14 110 80)"
            />
          )}
          <circle cx="110" cy="80" r="40" fill={mission.color} />
          <path
            d="M78 70 Q110 58 142 74"
            fill="none"
            stroke={mission.accent}
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.55"
          />
          <circle cx="96" cy="64" r="8" fill="#FFFFFF" opacity="0.24" />
        </g>
      )}
    </svg>
  );
}

export function PlanetExplorerGame({
  grade,
  soundEnabled,
  voiceEnabled,
  onAwardCoins,
}: ArcadeGameProps) {
  const [missions, setMissions] = useState<PlanetMission[]>(() => shuffle(PLANET_MISSIONS[grade]));
  const [idx, setIdx] = useState(0);
  const [won, setWon] = useState(false);
  const [buddyMsg, setBuddyMsg] = useState(missions[0].clue);
  const wonGuardRef = useRef(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const prevGradeRef = useRef(grade);

  const resetMissions = useCallback((g: GradeLevel, announce = false) => {
    wonGuardRef.current = false;
    const fresh = shuffle(PLANET_MISSIONS[g]);
    setMissions(fresh);
    setIdx(0);
    setWon(false);
    setBuddyMsg(fresh[0].clue);
    if (announce) speakAsKid(`Space mission 1! ${fresh[0].clue}`, { enabled: voiceEnabledRef.current });
  }, []);

  useEffect(() => {
    if (prevGradeRef.current === grade) return;
    prevGradeRef.current = grade;
    resetMissions(grade, false);
  }, [grade, resetMissions]);

  useEffect(() => () => stopKidVoice(), []);

  const current = missions[idx];

  const pickPlanet = (choice: string) => {
    if (won || wonGuardRef.current) return;
    if (choice === current.name) {
      if (soundEnabled) playPixelCorrect();
      const next = idx + 1;
      if (next >= missions.length) {
        wonGuardRef.current = true;
        setWon(true);
        if (soundEnabled) playPixelVictory();
        onAwardCoins(30, `Cosmic Planet Hopper (G${grade})`);
        setBuddyMsg(speakKidVictory(voiceEnabled, 30));
      } else {
        setIdx(next);
        const msg = `Blast off! ${current.fact} Next clue: ${missions[next].clue}`;
        setBuddyMsg(msg);
        speakAsKid(msg, { enabled: voiceEnabled, pitch: 1.58 });
      }
    } else {
      if (soundEnabled) playPixelWrong();
      setBuddyMsg(speakKidTryAgain(voiceEnabled));
    }
  };

  const handleVoicePlanet = (transcript: string) => {
    if (won) return;
    const match = matchSpokenOption(transcript, current.options);
    if (match) {
      pickPlanet(match);
    } else {
      const msg = 'Say the name of one of the space destinations on screen!';
      setBuddyMsg(msg);
      speakAsKid(msg, { enabled: voiceEnabled });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
            <Orbit className="w-6 h-6 text-mint-dark" />
            <span>Cosmic Planet Hopper</span>
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-ink-muted">
            Grade {grade} · Mission {Math.min(idx + 1, missions.length)} of {missions.length} · Complete all 5 for +30 Gold Coins
          </p>
        </div>
        <button
          type="button"
          onClick={() => resetMissions(grade, true)}
          className="clay-btn-white min-h-[44px] px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Flight</span>
        </button>
      </div>

      <KidVoiceBar
        voiceEnabled={voiceEnabled}
        buddyMessage={buddyMsg}
        readAloudText={current.clue}
        micHint="Say the planet or space destination name!"
        micDisabled={won}
        onVoiceInput={handleVoicePlanet}
      />

      {won ? (
        <div className="clay-inset p-8 flex flex-col items-center text-center gap-4">
          <ClayTrophy size={60} />
          <h3 className="font-display text-2xl font-bold text-ink">Galactic Space Captain!</h3>
          <p className="text-sm font-semibold text-ink-muted">
            All 5 Grade {grade} space missions completed! +30 Gold Coins added to your vault!
          </p>
          <button
            type="button"
            onClick={() => resetMissions(grade, true)}
            className="clay-btn-emerald min-h-[48px] px-7 py-3 text-sm cursor-pointer"
          >
            Launch Again
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="clay-inset p-5 flex flex-col sm:flex-row items-center justify-center gap-6">
            <PlanetBeaconSvg mission={current} />
            <div className="flex flex-col gap-2 text-center sm:text-left max-w-xs">
              <span className="text-xs font-bold text-mint-dark">
                Transmission Clue · Mission {idx + 1}
              </span>
              <h3 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                {current.clue}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {current.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pickPlanet(opt)}
                className="clay-btn-white min-h-[58px] px-4 py-3 font-display text-base sm:text-lg font-bold text-ink hover:text-mint-dark cursor-pointer"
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
