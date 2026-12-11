import { GradeLevel } from '../../types/lumo';

export type ArcadeGameId =
  | 'speed-math'
  | 'memory-match'
  | 'word-scramble'
  | 'simon-echo'
  | 'balloon-pop'
  | 'shape-detective'
  | 'science-sorter'
  | 'fraction-chef'
  | 'voice-trivia'
  | 'treasure-grid'
  | 'clock-master'
  | 'planet-explorer';

export interface ArcadeGameProps {
  grade: GradeLevel;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  onAwardCoins: (coins: number, gameName: string) => void;
}

interface ArcadeGameMeta {
  id: ArcadeGameId;
  title: string;
  tagline: string;
  category: 'Math' | 'Memory' | 'Words' | 'Music' | 'Science' | 'Adventure';
  voiceCue: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  cardSurface: string;
  coinsLabel: string;
  gradeFocus: Record<GradeLevel, string>;
}

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'speed-math',
    title: 'Math Challenge',
    tagline: 'Take your time solving math problems by tapping or saying the answer aloud.',
    category: 'Math',
    voiceCue: 'Say the number aloud',
    accentBg: 'bg-[#9DC442]/22',
    accentBorder: 'border-[#BFE369]/40',
    accentText: 'text-purple-dark',
    cardSurface:
      'bg-[#19260D]/58 backdrop-blur-xl border-[#B5D95E]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#CCF07A]/60 hover:bg-[#223412]/72',
    coinsLabel: '+3 coins / hit',
    gradeFocus: {
      3: 'Add, subtract & times tables',
      4: 'Multi-digit ×, ÷ & big sums',
      5: 'Order of ops, squares & decimals',
    },
  },
  {
    id: 'memory-match',
    title: 'Clay Memory Match',
    tagline: 'Flip clay tiles to match icons, fractions, or science pairs.',
    category: 'Memory',
    voiceCue: 'Say a tile number (1–16)',
    accentBg: 'bg-[#48D2BD]/22',
    accentBorder: 'border-[#7DF0DE]/40',
    accentText: 'text-mint-dark',
    cardSurface:
      'bg-[#0D2622]/58 backdrop-blur-xl border-[#5CE0CC]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#8FF4E4]/60 hover:bg-[#12332E]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: '6 pairs of 3D clay treasures',
      4: '6 equivalent fraction pairs',
      5: '8 science & math symbol pairs',
    },
  },
  {
    id: 'word-scramble',
    title: 'Word Scramble Pop',
    tagline: 'Unscramble floating letter tiles or speak the mystery word!',
    category: 'Words',
    voiceCue: 'Speak the secret word',
    accentBg: 'bg-[#F8B638]/22',
    accentBorder: 'border-[#FFD472]/40',
    accentText: 'text-amber-dark',
    cardSurface:
      'bg-[#281E0A]/58 backdrop-blur-xl border-[#FFCB5C]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#FFE08A]/60 hover:bg-[#35280E]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: '6-letter explorer vocabulary',
      4: '7-letter discovery words',
      5: '8–9 letter genius terms',
    },
  },
  {
    id: 'simon-echo',
    title: 'Rhythm & Color Echo',
    tagline: 'Watch and hear the musical clay pads, then repeat the song!',
    category: 'Music',
    voiceCue: 'Say Red, Blue, Green, or Yellow',
    accentBg: 'bg-[#F472B6]/22',
    accentBorder: 'border-[#FFA3D4]/40',
    accentText: 'text-pink-dark',
    cardSurface:
      'bg-[#29111F]/58 backdrop-blur-xl border-[#FA85C4]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#FFB2DC]/60 hover:bg-[#37172A]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: '4-note melody challenge',
      4: '5-note melody challenge',
      5: '6-note master melody',
    },
  },
  {
    id: 'balloon-pop',
    title: 'Balloon Math Pop',
    tagline: 'Pop floating number balloons that match the secret math rule.',
    category: 'Math',
    voiceCue: 'Call out a balloon number',
    accentBg: 'bg-[#56A8F5]/22',
    accentBorder: 'border-[#8CC8FF]/40',
    accentText: 'text-sky-dark',
    cardSurface:
      'bg-[#0D1E34]/58 backdrop-blur-xl border-[#6BBBFF]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#9AD3FF]/60 hover:bg-[#132946]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: 'Multiples of 3 & 5, even numbers',
      4: 'Prime numbers & factors of 24',
      5: 'Square numbers & multiples of 12',
    },
  },
  {
    id: 'shape-detective',
    title: 'Shape Detective',
    tagline: 'Inspect glowing geometry blueprints and name the mystery shape.',
    category: 'Math',
    voiceCue: 'Say the shape or angle name',
    accentBg: 'bg-[#9480FF]/22',
    accentBorder: 'border-[#BBAEFF]/40',
    accentText: 'text-[#C6BBFF]',
    cardSurface:
      'bg-[#1B1633]/58 backdrop-blur-xl border-[#A996FF]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#C7BAFF]/60 hover:bg-[#241E44]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: 'Polygons & right angles',
      4: 'Angles, triangles & quadrilaterals',
      5: '3D solids, prisms & circle parts',
    },
  },
  {
    id: 'science-sorter',
    title: 'Science Lab Sorter',
    tagline: 'Sort lab specimens into the right discovery bin at your own pace!',
    category: 'Science',
    voiceCue: 'Say the bin name aloud',
    accentBg: 'bg-[#4AC97E]/22',
    accentBorder: 'border-[#85E8AC]/40',
    accentText: 'text-emerald-dark',
    cardSurface:
      'bg-[#0D2618]/58 backdrop-blur-xl border-[#5CE092]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#90F2B6]/60 hover:bg-[#123421]/72',
    coinsLabel: '+25 coins',
    gradeFocus: {
      3: 'Solid, Liquid & Gas states',
      4: 'Herbivore, Carnivore & Omnivore',
      5: 'Conductors vs. Insulators',
    },
  },
  {
    id: 'fraction-chef',
    title: 'Fraction Pizza Chef',
    tagline: 'Tap pizza slices to build each hungry customer’s exact fraction order!',
    category: 'Math',
    voiceCue: 'Say how many slices to top',
    accentBg: 'bg-[#EE8942]/22',
    accentBorder: 'border-[#FFB580]/40',
    accentText: 'text-[#FFB987]',
    cardSurface:
      'bg-[#2A180B]/58 backdrop-blur-xl border-[#FA9B5C]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#FFC094]/60 hover:bg-[#382010]/72',
    coinsLabel: '+30 coins',
    gradeFocus: {
      3: 'Unit & simple fractions (1/2–3/4)',
      4: 'Equivalent fractions on 8 slices',
      5: 'Adding fractions to fill orders',
    },
  },
  {
    id: 'voice-trivia',
    title: 'Voice Trivia Sprint',
    tagline: 'Kid-hosted quiz show across Stories, Math, Science, and Arts!',
    category: 'Adventure',
    voiceCue: 'Shout A, B, C, D or the answer',
    accentBg: 'bg-[#F472B6]/22',
    accentBorder: 'border-[#FFA3D4]/40',
    accentText: 'text-pink-dark',
    cardSurface:
      'bg-[#29111F]/58 backdrop-blur-xl border-[#FA85C4]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#FFB2DC]/60 hover:bg-[#37172A]/72',
    coinsLabel: '+30 coins',
    gradeFocus: {
      3: 'Grade 3 Explorer quiz pack',
      4: 'Grade 4 Challenger quiz pack',
      5: 'Grade 5 Genius quiz pack',
    },
  },
  {
    id: 'treasure-grid',
    title: 'Treasure Grid Quest',
    tagline: 'Guide your explorer with arrows or voice commands to collect gems!',
    category: 'Adventure',
    voiceCue: 'Say Up, Down, Left, or Right',
    accentBg: 'bg-[#56A8F5]/22',
    accentBorder: 'border-[#8CC8FF]/40',
    accentText: 'text-sky-dark',
    cardSurface:
      'bg-[#0D1E34]/58 backdrop-blur-xl border-[#6BBBFF]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#9AD3FF]/60 hover:bg-[#132946]/72',
    coinsLabel: '+30 coins',
    gradeFocus: {
      3: '5×5 treasure island map',
      4: '6×6 coordinate quest map',
      5: '7×7 master explorer map',
    },
  },
  {
    id: 'clock-master',
    title: 'Time Traveler Clock',
    tagline: 'Read glowing analog clock hands and shout out the exact time!',
    category: 'Math',
    voiceCue: 'Say the time aloud',
    accentBg: 'bg-[#F8B638]/22',
    accentBorder: 'border-[#FFD472]/40',
    accentText: 'text-amber-dark',
    cardSurface:
      'bg-[#281E0A]/58 backdrop-blur-xl border-[#FFCB5C]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#FFE08A]/60 hover:bg-[#35280E]/72',
    coinsLabel: '+30 coins',
    gradeFocus: {
      3: 'Quarter-past, half-past & o’clock',
      4: '5-minute intervals around the dial',
      5: 'Exact minute precision challenges',
    },
  },
  {
    id: 'planet-explorer',
    title: 'Cosmic Planet Hopper',
    tagline: 'Decode glowing space beacons and blast off to the mystery world!',
    category: 'Science',
    voiceCue: 'Say the planet name aloud',
    accentBg: 'bg-[#48D2BD]/22',
    accentBorder: 'border-[#7DF0DE]/40',
    accentText: 'text-mint-dark',
    cardSurface:
      'bg-[#0D2622]/58 backdrop-blur-xl border-[#5CE0CC]/32 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-[#8FF4E4]/60 hover:bg-[#12332E]/72',
    coinsLabel: '+30 coins',
    gradeFocus: {
      3: 'Famous planets & rings spotlight',
      4: 'Ice giants, moons & orbits',
      5: 'Solar mass, belts & space math',
    },
  },
];
