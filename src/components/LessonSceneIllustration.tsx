import { GNOSIS_IMAGES } from '../data/lumoData';
import { LessonItem, LessonQuestion, SubjectKey } from '../types/lumo';
import { LessonSymbolArt } from './LessonSymbolArt';
import { resolveStepTopicArtwork } from './stepStoryboardEngine';

interface LessonSceneIllustrationProps {
  lesson: LessonItem;
  stepIndex?: number;
  stepKind?: 'story' | 'quiz';
  stepTitle?: string;
  stepTopicText?: string;
  visualItems?: LessonQuestion['visualItems'];
  compact?: boolean;
}

interface CharacterGuideAsset {
  src: string;
  label: string;
  bgClass?: string;
}

// Unified Lumo Girl & Boy clean-studio guide poses for lesson step cards
const SUBJECT_CHARACTER_GUIDES: Record<SubjectKey, CharacterGuideAsset[]> = {
  stories: [
    { src: GNOSIS_IMAGES.gnosisGirlWave, label: 'Story Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWave, label: 'Story Explorer', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlSit, label: 'Tale Explorer', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoySit, label: 'Journey Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlWonder, label: 'Storyteller', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyVictory, label: 'World Reader', bgClass: 'bg-white' },
  ],
  math: [
    { src: GNOSIS_IMAGES.gnosisBoySit, label: 'Math Thinker', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlSit, label: 'Math Explorer', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWave, label: 'Number Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlVictory, label: 'Math Solver', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWonder, label: 'Pattern Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlWave, label: 'Math Builder', bgClass: 'bg-white' },
  ],
  science: [
    { src: GNOSIS_IMAGES.gnosisBoyWonder, label: 'Lab Scientist', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlWonder, label: 'Science Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyVictory, label: 'Field Explorer', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlWave, label: 'Cosmic Guide', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWave, label: 'Space Scientist', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlSit, label: 'Discovery Guide', bgClass: 'bg-white' },
  ],
  arts: [
    { src: GNOSIS_IMAGES.gnosisGirlVictory, label: 'Atelier Artist', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWave, label: 'Studio Painter', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlSit, label: 'Craft Maker', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoySit, label: 'Design Builder', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisGirlWave, label: 'Music & Craft', bgClass: 'bg-white' },
    { src: GNOSIS_IMAGES.gnosisBoyWonder, label: 'Pattern Artist', bgClass: 'bg-white' },
  ],
};

// Dedicated story-specific illustration override
const LESSON_CHARACTER_OVERRIDE: Partial<Record<string, CharacterGuideAsset>> = {
  'jungle-adventure': {
    src: GNOSIS_IMAGES.jungleLion,
    label: 'Jungle Lion',
    bgClass: 'bg-[#1A2612]',
  },
};

function getRealisticCharacterGuide(lesson: LessonItem, chapterIndex: number): CharacterGuideAsset {
  const override = LESSON_CHARACTER_OVERRIDE[lesson.id];
  if (override) return override;
  const pool = SUBJECT_CHARACTER_GUIDES[lesson.subject];
  let hash = chapterIndex;
  for (let i = 0; i < lesson.id.length; i += 1) {
    hash = (hash * 31 + lesson.id.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

function renderUniqueSceneSvg(lesson: LessonItem, chapterIndex: number) {
  const altMood = chapterIndex % 2 === 1;

  switch (lesson.id) {
    /* ============================
       STORIES (5 bespoke scenes; other 5 have dedicated 3D CGI covers)
       ============================ */
    case 'coming-of-writing':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-write-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={altMood ? '#FDE6B8' : '#FFEBC6'} />
              <stop offset="100%" stopColor="#F5C98E" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-write-sky)" />
          <circle cx="520" cy="66" r="34" fill="#FFF3C4" />
          <path d="M0 190 Q160 156 320 184 T640 176 L640 260 L0 260 Z" fill="#E3AD72" />
          <path d="M0 218 Q220 202 440 220 T640 212 L640 260 L0 260 Z" fill="#5CAED6" />
          {/* Ancient Mesopotamian stepped ziggurat silhouette */}
          <rect x="64" y="138" width="128" height="36" rx="6" fill="#C98A52" />
          <rect x="84" y="110" width="88" height="30" rx="5" fill="#D79A60" />
          <rect x="104" y="88" width="48" height="24" rx="4" fill="#E3AA70" />
          {/* Clay cuneiform tablet centerpiece */}
          <rect x="236" y="72" width="168" height="124" rx="22" fill="#D5945A" stroke="#A76B38" strokeWidth="3" />
          <g stroke="#7A4922" strokeWidth="3.2" strokeLinecap="round">
            <path d="M264 102 L294 102 M272 96 L278 108 M312 102 L344 102 M358 96 L378 108" />
            <path d="M264 132 L286 132 M300 126 L326 138 M342 132 L378 132" />
            <path d="M268 162 L308 162 M324 156 L342 168 M356 162 L376 162" />
          </g>
          {/* Reed stylus */}
          <path d="M412 168 L482 88" stroke="#6E4726" strokeWidth="9" strokeLinecap="round" />
          <path d="M482 88 L494 74" stroke="#E0A96D" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    case 'island-lighthouse':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-lh-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={altMood ? '#1E3163' : '#2C498C'} />
              <stop offset="100%" stopColor="#6D97DC" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-lh-sky)" />
          {/* Stars */}
          <circle cx="95" cy="48" r="2.5" fill="#FFF7CC" />
          <circle cx="170" cy="34" r="2" fill="#FFF7CC" />
          <circle cx="468" cy="42" r="2.5" fill="#FFF7CC" />
          <circle cx="565" cy="64" r="3" fill="#FFF7CC" />
          {/* Rotating golden light beam */}
          <polygon points="318,74 640,20 640,126" fill="#FFE680" opacity="0.34" />
          <polygon points="318,74 0,40 0,118" fill="#FFE680" opacity="0.22" />
          {/* Ocean waves */}
          <rect y="182" width="640" height="78" fill="#2E74B5" />
          <path d="M0 198 Q40 188 80 198 T160 198 T240 198 T320 198 T400 198 T480 198 T560 198 T640 198 L640 260 L0 260 Z" fill="#418FD1" />
          {/* Rocky island cliff */}
          <path d="M220 220 Q260 156 320 158 Q384 156 424 220 Z" fill="#5D6478" />
          {/* Striped Lighthouse Tower */}
          <path d="M294 176 L304 88 L336 88 L346 176 Z" fill="#FFFFFF" />
          <path d="M299 138 L341 138 L338 114 L302 114 Z" fill="#EF5B6C" />
          <rect x="298" y="80" width="44" height="10" rx="4" fill="#3B4258" />
          <rect x="306" y="60" width="28" height="22" rx="4" fill="#FFE478" />
          <path d="M300 62 L320 42 L340 62 Z" fill="#EF5B6C" />
        </svg>
      );

    case 'fables-wisdom':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-fab-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={altMood ? '#C6E9FA' : '#DDF3FF'} />
              <stop offset="100%" stopColor="#FFF5D6" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-fab-sky)" />
          <circle cx="536" cy="58" r="30" fill="#FFD966" />
          {/* Rolling Mediterranean hills */}
          <path d="M0 174 Q160 120 340 162 T640 152 L640 260 L0 260 Z" fill="#88D08B" />
          <path d="M0 206 Q190 176 380 208 T640 198 L640 260 L0 260 Z" fill="#63BA6B" />
          {/* Winding race road */}
          <path d="M80 260 Q220 218 320 200 T540 166" fill="none" stroke="#F4DFB0" strokeWidth="26" strokeLinecap="round" />
          {/* Olive tree */}
          <rect x="108" y="132" width="14" height="58" rx="6" fill="#8D613D" />
          <circle cx="115" cy="118" r="34" fill="#4E9C5C" />
          <circle cx="92" cy="128" r="22" fill="#5EB26B" />
          <circle cx="138" cy="128" r="22" fill="#5EB26B" />
          {/* Clay water pitcher with pebbles */}
          <ellipse cx="478" cy="186" rx="28" ry="34" fill="#D97B48" />
          <rect x="464" y="144" width="28" height="16" rx="6" fill="#C46736" />
          <ellipse cx="478" cy="144" rx="18" ry="5" fill="#70C4F0" />
          <circle cx="436" cy="214" r="6" fill="#8C95A6" />
          <circle cx="450" cy="218" r="5" fill="#A4ADBD" />
        </svg>
      );

    case 'desert-star-navigators':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-nav-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141E4A" />
              <stop offset="65%" stopColor={altMood ? '#293D7A' : '#2F468C'} />
              <stop offset="100%" stopColor="#5D6AB0" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-nav-sky)" />
          {/* Constellation Lines */}
          <g stroke="#9BC4FF" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.7">
            <line x1="110" y1="64" x2="178" y2="48" />
            <line x1="178" y1="48" x2="236" y2="82" />
            <line x1="236" y1="82" x2="320" y2="54" />
            <line x1="420" y1="58" x2="496" y2="42" />
            <line x1="496" y1="42" x2="548" y2="88" />
          </g>
          {/* Bright Polaris & Stars */}
          <circle cx="320" cy="54" r="7" fill="#FFE680" />
          <circle cx="110" cy="64" r="3.5" fill="#FFF7CC" />
          <circle cx="178" cy="48" r="3.5" fill="#FFF7CC" />
          <circle cx="236" cy="82" r="3" fill="#FFF7CC" />
          <circle cx="420" cy="58" r="3.5" fill="#FFF7CC" />
          <circle cx="496" cy="42" r="4" fill="#FFF7CC" />
          <circle cx="548" cy="88" r="3" fill="#FFF7CC" />
          {/* Golden Compass Rose Glow */}
          <circle cx="320" cy="146" r="56" fill="none" stroke="#F8C456" strokeWidth="2.5" opacity="0.55" />
          <polygon points="320,96 332,146 320,196 308,146" fill="#F8C456" opacity="0.4" />
          <polygon points="270,146 320,134 370,146 320,158" fill="#F8C456" opacity="0.4" />
          {/* Ocean & Sand Horizon */}
          <path d="M0 198 Q180 174 360 196 T640 186 L640 260 L0 260 Z" fill="#C98F49" />
          <path d="M0 222 Q200 206 420 224 T640 218 L640 260 L0 260 Z" fill="#2A659E" />
        </svg>
      );

    case 'haiku-poetry-clouds':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-hai-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={altMood ? '#FFDCEB' : '#FFE8F2'} />
              <stop offset="100%" stopColor="#FFF7E3" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-hai-sky)" />
          <circle cx="492" cy="78" r="42" fill="#FFAEB9" opacity="0.65" />
          {/* Misty mountains */}
          <path d="M0 188 L150 108 L295 188 Z" fill="#B6BCE8" />
          <path d="M220 194 L402 96 L590 194 Z" fill="#9DA7DE" />
          {/* Soft floating clouds */}
          <g fill="#FFFFFF" opacity="0.9">
            <rect x="86" y="54" width="110" height="28" rx="14" />
            <circle cx="118" cy="54" r="18" />
            <circle cx="152" cy="50" r="22" />
            <rect x="424" y="96" width="124" height="26" rx="13" />
            <circle cx="464" cy="94" r="17" />
          </g>
          {/* Calm pond & lily pads */}
          <rect y="186" width="640" height="74" fill="#8CD2EC" />
          <ellipse cx="164" cy="222" rx="34" ry="11" fill="#59BA7C" />
          <ellipse cx="476" cy="230" rx="28" ry="9" fill="#59BA7C" />
          {/* Cherry blossom petals */}
          <circle cx="262" cy="76" r="5" fill="#FF8BB3" />
          <circle cx="316" cy="112" r="4" fill="#FF8BB3" />
          <circle cx="378" cy="64" r="5" fill="#FF8BB3" />
          <circle cx="212" cy="138" r="4" fill="#FFA6C4" />
        </svg>
      );

    /* ============================
       MATH (Bespoke Montessori math scenes paired with realistic 3D math characters)
       ============================ */
    case 'place-value-beads':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F2FBF8" />
          {/* Montessori Wooden Tray */}
          <rect x="44" y="34" width="552" height="192" rx="24" fill="#F6E5C8" stroke="#DCC296" strokeWidth="3" />
          {/* 1000 Golden Cube */}
          <g transform="translate(80, 62)">
            <polygon points="0,24 24,0 104,0 80,24" fill="#FFE07D" stroke="#D99418" strokeWidth="2.5" />
            <polygon points="80,24 104,0 104,80 80,104" fill="#DF9A1C" stroke="#B8760C" strokeWidth="2.5" />
            <rect x="0" y="24" width="80" height="80" rx="6" fill="#F8B638" stroke="#D99418" strokeWidth="2.5" />
            {[16, 36, 56].map((gx) =>
              [40, 60, 80].map((gy) => (
                <circle key={`c-${gx}-${gy}`} cx={gx + 4} cy={gy + 4} r="5.5" fill="#FFF1A8" />
              ))
            )}
            <rect x="10" y="114" width="70" height="26" rx="8" fill="#FFFFFF" stroke="#4DC4B2" strokeWidth="2" />
            <text x="45" y="132" textAnchor="middle" fill="#2A9D8F" fontSize="14" fontWeight="800" fontFamily="monospace">
              1000
            </text>
          </g>
          {/* 100 Golden Square */}
          <g transform="translate(230, 84)">
            <rect x="0" y="0" width="82" height="82" rx="8" fill="#F8B638" stroke="#D99418" strokeWidth="2.5" />
            {[16, 34, 52, 68].map((gx) =>
              [16, 34, 52, 68].map((gy) => (
                <circle key={`s-${gx}-${gy}`} cx={gx} cy={gy} r="5" fill="#FFF1A8" />
              ))
            )}
            <rect x="11" y="92" width="60" height="26" rx="8" fill="#FFFFFF" stroke="#F07830" strokeWidth="2" />
            <text x="41" y="110" textAnchor="middle" fill="#C9591A" fontSize="14" fontWeight="800" fontFamily="monospace">
              100
            </text>
          </g>
          {/* 10 Golden Bars */}
          <g transform="translate(362, 68)">
            {[0, 26].map((bx) => (
              <g key={`b-${bx}`}>
                <rect x={bx} y="0" width="18" height="98" rx="9" fill="#F8B638" stroke="#D99418" strokeWidth="2" />
                {[12, 28, 44, 60, 76, 90].map((by) => (
                  <circle key={`bd-${bx}-${by}`} cx={bx + 9} cy={by} r="4.5" fill="#FFF1A8" />
                ))}
              </g>
            ))}
            <rect x="-4" y="108" width="54" height="26" rx="8" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="2" />
            <text x="23" y="126" textAnchor="middle" fill="#2D7DD2" fontSize="14" fontWeight="800" fontFamily="monospace">
              10
            </text>
          </g>
          {/* Unit Golden Beads */}
          <g transform="translate(468, 96)">
            {[
              [18, 18],
              [48, 18],
              [18, 48],
              [48, 48],
            ].map(([ux, uy], i) => (
              <circle key={`u-${i}`} cx={ux} cy={uy} r="11" fill="#F8B638" stroke="#D99418" strokeWidth="2" />
            ))}
            <rect x="8" y="80" width="50" height="26" rx="8" fill="#FFFFFF" stroke="#4DC4B2" strokeWidth="2" />
            <text x="33" y="98" textAnchor="middle" fill="#2A9D8F" fontSize="14" fontWeight="800" fontFamily="monospace">
              1
            </text>
          </g>
        </svg>
      );

    case 'multiply-divide':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F4F0FF" />
          {/* Montessori wooden bead board */}
          <rect x="110" y="32" width="420" height="196" rx="26" fill="#F7E4C4" stroke="#DEC298" strokeWidth="3" />
          {/* 4 rows x 6 columns of colorful Montessori beads */}
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4, 5].map((col) => (
              <circle
                key={`${row}-${col}`}
                cx={176 + col * 58}
                cy={72 + row * 40}
                r="14"
                fill={['#7C65FF', '#4DC4B2', '#F8B638', '#F472B6'][row]}
              />
            ))
          )}
        </svg>
      );

    case 'shapes-around-us':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF5FE" />
          {/* Soft geometric drafting grid */}
          <g stroke="#CFE5FB" strokeWidth="1.5">
            {[80, 160, 240, 320, 400, 480, 560].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="260" />
            ))}
            {[65, 130, 195].map((y) => (
              <line key={y} x1="0" y1={y} x2="640" y2={y} />
            ))}
          </g>
          {/* Montessori Geometry Insets */}
          <polygon points="150,62 216,184 84,184" fill="#F8B638" stroke="#DE9B1E" strokeWidth="3" />
          <polygon points="320,56 382,92 382,164 320,200 258,164 258,92" fill="#7C65FF" stroke="#624AE8" strokeWidth="3" />
          <rect x="442" y="76" width="114" height="114" rx="18" fill="#54C4B4" stroke="#3AA898" strokeWidth="3" />
          <path d="M466 164 L490 164 L490 140" fill="none" stroke="#FFFFFF" strokeWidth="4" />
        </svg>
      );

    case 'patterns-play':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF6E5" />
          {/* Stepping-stone sequence stairs */}
          {[
            { x: 74, h: 52, color: '#7C65FF', n: '3' },
            { x: 170, h: 78, color: '#56A8F5', n: '6' },
            { x: 266, h: 104, color: '#4AC97E', n: '9' },
            { x: 362, h: 130, color: '#F8B638', n: '12' },
            { x: 458, h: 156, color: '#F472B6', n: '15' },
          ].map((step) => (
            <g key={step.n}>
              <rect
                x={step.x}
                y={224 - step.h}
                width="74"
                height={step.h}
                rx="18"
                fill={step.color}
              />
              <text
                x={step.x + 37}
                y={224 - step.h + 32}
                textAnchor="middle"
                fill="#FFFFFF"
                fontWeight="700"
                fontSize="22"
                fontFamily="Fredoka, sans-serif"
              >
                {step.n}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'decimal-board':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#ECFAF6" />
          {/* Montessori Color-Coded Decimal Board */}
          <rect x="86" y="48" width="468" height="164" rx="24" fill="#FFFFFF" stroke="#C8E6DD" strokeWidth="3" />
          {[
            { x: 112, label: '1', fill: '#4AC97E' },
            { x: 222, label: '0.1', fill: '#56A8F5' },
            { x: 332, label: '0.01', fill: '#F472B6' },
            { x: 442, label: '0.001', fill: '#7C65FF' },
          ].map((col) => (
            <g key={col.label}>
              <rect x={col.x} y="70" width="88" height="120" rx="18" fill={col.fill} />
              <text
                x={col.x + 44}
                y="138"
                textAnchor="middle"
                fill="#FFFFFF"
                fontWeight="700"
                fontSize="24"
                fontFamily="JetBrains Mono, monospace"
              >
                {col.label}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'area-volume-studio':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EFF3FF" />
          {/* Isometric Golden Montessori Unit Cubes */}
          {[
            { x: 240, y: 120 },
            { x: 320, y: 120 },
            { x: 280, y: 80 },
            { x: 360, y: 150 },
            { x: 200, y: 150 },
          ].map((c, i) => (
            <g key={i} transform={`translate(${c.x}, ${c.y})`}>
              <polygon points="0,-32 36,-14 0,4 -36,-14" fill="#FFE082" stroke="#D99B26" strokeWidth="2" />
              <polygon points="-36,-14 0,4 0,46 -36,28" fill="#F8B638" stroke="#D99B26" strokeWidth="2" />
              <polygon points="36,-14 0,4 0,46 36,28" fill="#E69B1E" stroke="#D99B26" strokeWidth="2" />
            </g>
          ))}
          {/* Blueprint dimension arrows */}
          <line x1="120" y1="214" x2="520" y2="214" stroke="#7C65FF" strokeWidth="3" strokeDasharray="6 6" />
        </svg>
      );

    case 'balance-equations':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FDF3FF" />
          {/* Golden Balance Scale */}
          <rect x="260" y="210" width="120" height="20" rx="10" fill="#D99B26" />
          <rect x="311" y="72" width="18" height="142" rx="9" fill="#F8B638" />
          <rect x="148" y="84" width="344" height="14" rx="7" fill="#7C65FF" />
          <circle cx="320" cy="91" r="14" fill="#FFE082" stroke="#D99B26" strokeWidth="3" />
          {/* Left Pan with Mystery X */}
          <line x1="176" y1="98" x2="176" y2="162" stroke="#B6A8E8" strokeWidth="3" />
          <path d="M126 162 Q176 186 226 162 Z" fill="#F8B638" />
          <rect x="150" y="114" width="52" height="48" rx="14" fill="#7C65FF" />
          <text x="176" y="146" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="24" fontFamily="Fredoka, sans-serif">
            ?
          </text>
          {/* Right Pan with Weights */}
          <line x1="464" y1="98" x2="464" y2="162" stroke="#B6A8E8" strokeWidth="3" />
          <path d="M414 162 Q464 186 514 162 Z" fill="#F8B638" />
          <rect x="428" y="124" width="32" height="38" rx="10" fill="#4DC4B2" />
          <rect x="466" y="124" width="32" height="38" rx="10" fill="#F472B6" />
        </svg>
      );

    case 'coordinate-maps':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF7FD" />
          {/* Coordinate Axes & Grid */}
          <g stroke="#C8E4F4" strokeWidth="1.5">
            {[120, 180, 240, 300, 360, 420, 480, 540].map((x) => (
              <line key={x} x1={x} y1="28" x2={x} y2="220" />
            ))}
            {[50, 92, 134, 176, 218].map((y) => (
              <line key={y} x1="100" y1={y} x2="560" y2={y} />
            ))}
          </g>
          <line x1="120" y1="218" x2="554" y2="218" stroke="#4D4470" strokeWidth="3" />
          <line x1="120" y1="218" x2="120" y2="34" stroke="#4D4470" strokeWidth="3" />
          {/* Plotted path & glowing coordinate points */}
          <polyline
            points="180,176 240,134 360,134 420,92 480,50"
            fill="none"
            stroke="#7C65FF"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            [180, 176, '#4AC97E'],
            [240, 134, '#56A8F5'],
            [360, 134, '#F8B638'],
            [420, 92, '#F472B6'],
            [480, 50, '#7C65FF'],
          ].map(([cx, cy, fill], i) => (
            <circle key={i} cx={Number(cx)} cy={Number(cy)} r="10" fill={String(fill)} stroke="#FFFFFF" strokeWidth="3" />
          ))}
        </svg>
      );

    case 'elapsed-time-clocks':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-clk-sky" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFE9B5" />
              <stop offset="50%" stopColor="#D6EEFF" />
              <stop offset="100%" stopColor="#DFD4FF" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-clk-sky)" />
          {/* Sun to Moon timeline arc */}
          <path d="M90 198 Q320 26 550 198" fill="none" stroke="#7C65FF" strokeWidth="3.5" strokeDasharray="8 8" />
          <circle cx="116" cy="158" r="24" fill="#F8B638" />
          <circle cx="524" cy="158" r="22" fill="#7C65FF" />
          {/* Large Montessori Teaching Clock */}
          <circle cx="320" cy="134" r="76" fill="#FFFFFF" stroke="#7C65FF" strokeWidth="8" />
          <path d="M320 134 L320 82" stroke="#241F3B" strokeWidth="6" strokeLinecap="round" />
          <path d="M320 134 L362 148" stroke="#F472B6" strokeWidth="6" strokeLinecap="round" />
          <circle cx="320" cy="134" r="8" fill="#F8B638" />
        </svg>
      );

    /* ============================
       SCIENCE (7 bespoke scenes; 3 have dedicated 3D CGI covers)
       ============================ */
    case 'water-cycle-rivers':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-wc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9ED7FB" />
              <stop offset="100%" stopColor="#E6F6FF" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-wc-sky)" />
          <circle cx="104" cy="60" r="30" fill="#FFD966" />
          {/* Snow-capped mountains */}
          <polygon points="360,206 488,72 620,206" fill="#6F9BC2" />
          <polygon points="452,110 488,72 524,110 506,104 488,116 470,104" fill="#FFFFFF" />
          {/* Green hills & winding river to ocean */}
          <path d="M0 198 Q180 172 340 202 L640 196 L640 260 L0 260 Z" fill="#6BCB85" />
          <path d="M474 166 Q390 194 316 206 T0 226 L0 260 L340 260 Q432 232 504 184 Z" fill="#3FA7EB" />
          {/* Puffy rainclouds & raindrops */}
          <g fill="#FFFFFF">
            <rect x="256" y="42" width="128" height="36" rx="18" />
            <circle cx="294" cy="44" r="24" />
            <circle cx="338" cy="40" r="28" />
          </g>
          <g stroke="#3FA7EB" strokeWidth="3.5" strokeLinecap="round">
            <line x1="286" y1="92" x2="280" y2="112" />
            <line x1="316" y1="96" x2="310" y2="116" />
            <line x1="346" y1="92" x2="340" y2="112" />
          </g>
          {/* Evaporation wisps */}
          <path d="M126 184 Q116 164 126 144 M156 184 Q146 164 156 144" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'animal-adaptations':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          {/* 3-Biome Panoramic Strip: Arctic, Savanna, Reef */}
          <rect x="0" y="0" width="214" height="260" fill="#DFF4FF" />
          <path d="M0 182 Q100 156 214 186 L214 260 L0 260 Z" fill="#FFFFFF" />
          <polygon points="36,184 96,118 156,184" fill="#B7E4FA" />

          <rect x="214" y="0" width="212" height="260" fill="#FFE6B5" />
          <path d="M214 186 Q320 162 426 188 L426 260 L214 260 Z" fill="#A6CF6A" />
          <rect x="314" y="114" width="12" height="62" rx="5" fill="#8C6239" />
          <ellipse cx="320" cy="112" rx="48" ry="18" fill="#5CA858" />

          <rect x="426" y="0" width="214" height="260" fill="#3B9AD9" />
          <path d="M426 196 Q530 176 640 198 L640 260 L426 260 Z" fill="#F2D096" />
          <path d="M482 204 Q482 152 508 156 Q492 178 518 204 Z" fill="#F47A8D" />
          <circle cx="566" cy="112" r="7" fill="#BCE8FF" opacity="0.7" />
          <circle cx="582" cy="86" r="5" fill="#BCE8FF" opacity="0.7" />
        </svg>
      );

    case 'rocks-earth-layers':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1F2852" />
          {/* Stars */}
          <circle cx="88" cy="48" r="2.5" fill="#FFF4C2" />
          <circle cx="552" cy="56" r="3" fill="#FFF4C2" />
          <circle cx="496" cy="192" r="2" fill="#FFF4C2" />
          {/* Earth Concentric Layers Cutaway */}
          <circle cx="320" cy="134" r="106" fill="#46A2EB" />
          <path d="M236 106 Q268 78 308 98 Q292 134 252 142 Z" fill="#5AC97E" />
          <path d="M320,134 L320,28 A106,106 0 0,1 426,134 Z" fill="#8C5A3C" />
          <path d="M320,134 L320,44 A90,90 0 0,1 410,134 Z" fill="#EB633B" />
          <path d="M320,134 L320,76 A58,58 0 0,1 378,134 Z" fill="#FBB03B" />
          <path d="M320,134 L320,104 A30,30 0 0,1 350,134 Z" fill="#FFF3B0" />
        </svg>
      );

    case 'forces-simple-machines':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F4F2FC" />
          {/* Wooden Inclined Plane & Lever Fulcrum */}
          <polygon points="88,212 246,212 246,132" fill="#E3B986" stroke="#BA8D58" strokeWidth="3" />
          <circle cx="176" cy="154" r="18" fill="#7C65FF" />
          {/* Lever seesaw */}
          <polygon points="416,212 444,162 472,212" fill="#F472B6" />
          <rect x="330" y="150" width="228" height="14" rx="7" fill="#54C4B4" transform="rotate(-8 444 157)" />
          {/* Hanging Pulley Wheel */}
          <line x1="330" y1="0" x2="330" y2="62" stroke="#8B86A3" strokeWidth="4" />
          <circle cx="330" cy="72" r="24" fill="#F8B638" stroke="#D18E14" strokeWidth="4" />
          <circle cx="330" cy="72" r="7" fill="#FFFFFF" />
        </svg>
      );

    case 'magnets-invisible-fields':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EEF4FF" />
          {/* Shimmering Magnetic Field Lines */}
          <g fill="none" stroke="#9B8CFF" strokeWidth="2.4" strokeDasharray="6 6">
            <ellipse cx="320" cy="130" rx="190" ry="96" />
            <ellipse cx="320" cy="130" rx="142" ry="70" />
            <ellipse cx="320" cy="130" rx="94" ry="44" />
          </g>
          {/* Giant Horseshoe Magnet */}
          <path d="M250 184 L250 112 A70 70 0 0 1 390 112 L390 184" fill="none" stroke="#EF5B6C" strokeWidth="32" strokeLinecap="butt" />
          <rect x="234" y="166" width="32" height="28" rx="6" fill="#D9E2EC" />
          <rect x="374" y="166" width="32" height="28" rx="6" fill="#56A8F5" />
          <text x="250" y="186" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="15">N</text>
          <text x="390" y="186" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="15">S</text>
        </svg>
      );

    case 'electricity-circuits':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1E2346" />
          {/* Closed Copper Circuit Loop */}
          <rect x="134" y="64" width="372" height="132" rx="28" fill="none" stroke="#F5A642" strokeWidth="7" />
          {/* Battery */}
          <rect x="108" y="100" width="52" height="60" rx="10" fill="#4DC4B2" />
          <rect x="124" y="90" width="20" height="12" rx="4" fill="#FFE082" />
          {/* Glowing Lightbulb */}
          <circle cx="496" cy="130" r="46" fill="#FFE680" opacity="0.25" />
          <circle cx="496" cy="126" r="28" fill="#FFE066" />
          <rect x="484" y="150" width="24" height="16" rx="5" fill="#9BA4C4" />
          {/* Sparking electron dots */}
          <circle cx="240" cy="64" r="6" fill="#7CE7FF" />
          <circle cx="348" cy="64" r="6" fill="#7CE7FF" />
          <circle cx="300" cy="196" r="6" fill="#7CE7FF" />
        </svg>
      );

    case 'renewable-energy-lab':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-ren-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8FD6FA" />
              <stop offset="100%" stopColor="#E6F8FF" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-ren-sky)" />
          <circle cx="110" cy="62" r="34" fill="#FFD966" />
          {/* Rolling green hills */}
          <path d="M0 190 Q180 144 370 184 T640 168 L640 260 L0 260 Z" fill="#67CB80" />
          {/* Spinning Wind Turbines */}
          {[220, 470].map((x) => (
            <g key={x}>
              <rect x={x - 4} y="92" width="8" height="106" rx="4" fill="#FFFFFF" />
              <g stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round">
                <line x1={x} y1="94" x2={x} y2="44" />
                <line x1={x} y1="94" x2={x + 42} y2="118" />
                <line x1={x} y1="94" x2={x - 42} y2="118" />
              </g>
              <circle cx={x} cy="94" r="7" fill="#56A8F5" />
            </g>
          ))}
          {/* Solar Panel Array */}
          <polygon points="282,216 312,166 410,166 382,216" fill="#2A6FC9" stroke="#FFFFFF" strokeWidth="3" />
          <line x1="330" y1="166" x2="306" y2="216" stroke="#9DD2FF" strokeWidth="2" />
          <line x1="366" y1="166" x2="342" y2="216" stroke="#9DD2FF" strokeWidth="2" />
        </svg>
      );

    /* ============================
       ARTS (8 bespoke scenes; 2 have dedicated 3D CGI covers)
       ============================ */
    case 'color-magic':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF7F2" />
          {/* Full Color Wheel */}
          {[
            { rot: 0, fill: '#F45D73' },
            { rot: 60, fill: '#F99D3E' },
            { rot: 120, fill: '#FBD648' },
            { rot: 180, fill: '#4AC97E' },
            { rot: 240, fill: '#56A8F5' },
            { rot: 300, fill: '#886BFF' },
          ].map((slice) => (
            <path
              key={slice.rot}
              d="M320,130 L320,38 A92,92 0 0,1 400,84 Z"
              fill={slice.fill}
              transform={`rotate(${slice.rot} 320 130)`}
            />
          ))}
          <circle cx="320" cy="130" r="32" fill="#FFFFFF" />
          {/* Paint drops */}
          <circle cx="128" cy="96" r="22" fill="#56A8F5" opacity="0.65" />
          <circle cx="516" cy="168" r="26" fill="#F8B638" opacity="0.7" />
        </svg>
      );

    case 'perspective-sketching':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-per-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#CFE8FF" />
              <stop offset="100%" stopColor="#FFE8CA" />
            </linearGradient>
          </defs>
          <rect width="640" height="136" fill="url(#sc-per-sky)" />
          <rect y="136" width="640" height="124" fill="#92CF8B" />
          {/* Horizon Line & Vanishing Point */}
          <line x1="0" y1="136" x2="640" y2="136" stroke="#7C65FF" strokeWidth="2.5" strokeDasharray="7 6" />
          <polygon points="320,136 168,260 472,260" fill="#F2DEC0" />
          <line x1="320" y1="136" x2="0" y2="210" stroke="#7C65FF" strokeWidth="1.5" opacity="0.45" />
          <line x1="320" y1="136" x2="640" y2="210" stroke="#7C65FF" strokeWidth="1.5" opacity="0.45" />
          {/* Receding trees along perspective lines */}
          {[
            { x: 146, y: 174, s: 1 },
            { x: 222, y: 152, s: 0.65 },
            { x: 274, y: 142, s: 0.38 },
            { x: 494, y: 174, s: 1 },
            { x: 418, y: 152, s: 0.65 },
            { x: 366, y: 142, s: 0.38 },
          ].map((t, i) => (
            <g key={i} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
              <rect x="-5" y="0" width="10" height="32" rx="4" fill="#8C6239" />
              <circle cx="0" cy="-8" r="24" fill="#4BA868" />
            </g>
          ))}
          <circle cx="320" cy="136" r="8" fill="#F472B6" stroke="#FFFFFF" strokeWidth="3" />
        </svg>
      );

    case 'origami-paper-engineering':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F1EDFF" />
          {/* Geometric folded paper mountains */}
          <polygon points="0,260 156,120 312,260" fill="#A592FF" />
          <polygon points="156,120 220,260 312,260" fill="#846DFF" />
          <polygon points="274,260 456,102 640,260" fill="#77D9CA" />
          <polygon points="456,102 528,260 640,260" fill="#4DBCA9" />
          {/* Origami Paper Crane */}
          <polygon points="246,104 328,74 378,124 302,130" fill="#FF8AA8" />
          <polygon points="328,74 402,52 378,124" fill="#F46B92" />
          <polygon points="246,104 208,82 272,118" fill="#FFD166" />
        </svg>
      );

    case 'textile-kente-weaving':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF4DE" />
          {/* Vibrant Woven Kente Strips */}
          {[0, 1, 2, 3, 4].map((row) => (
            <g key={row} transform={`translate(0, ${row * 52})`}>
              <rect width="640" height="52" fill={['#F5B638', '#2E9B62', '#D94B4B', '#2C498C', '#F5B638'][row]} />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
                <rect
                  key={col}
                  x={col * 80 + (row % 2 === 0 ? 12 : 34)}
                  y="10"
                  width="36"
                  height="32"
                  rx="4"
                  fill={['#241F3B', '#FFE066', '#FFFFFF', '#4DC4B2'][(row + col) % 4]}
                />
              ))}
            </g>
          ))}
        </svg>
      );

    case 'sculpture-relief-studio':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F7F4EF" />
          {/* Sunlit Sculptor's Pedestal & Carved Relief */}
          <rect x="236" y="176" width="168" height="84" rx="14" fill="#DED7CC" />
          <rect x="218" y="164" width="204" height="18" rx="9" fill="#EAE4DB" />
          {/* Sculpted Geometric Relief Plaque */}
          <rect x="256" y="42" width="128" height="122" rx="20" fill="#E8C6A8" stroke="#C99E7B" strokeWidth="3" />
          <circle cx="320" cy="102" r="34" fill="#D9AE8C" />
          <polygon points="320,76 342,118 298,118" fill="#F5DFC9" />
          {/* Wooden Mallet */}
          <rect x="462" y="138" width="14" height="72" rx="6" fill="#A67449" transform="rotate(24 469 174)" />
          <rect x="454" y="122" width="44" height="24" rx="8" fill="#C9925D" transform="rotate(24 476 134)" />
        </svg>
      );

    case 'music-rhythm-xylophone':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F3EEFF" />
          {/* Rainbow Montessori Xylophone / Bells */}
          {[
            { x: 112, h: 124, fill: '#EF5B6C' },
            { x: 174, h: 112, fill: '#F99D3E' },
            { x: 236, h: 100, fill: '#FBD648' },
            { x: 298, h: 88, fill: '#4AC97E' },
            { x: 360, h: 76, fill: '#56A8F5' },
            { x: 422, h: 64, fill: '#7C65FF' },
            { x: 484, h: 52, fill: '#F472B6' },
          ].map((bar, i) => (
            <g key={i}>
              <rect x={bar.x} y={168 - bar.h / 2} width="46" height={bar.h} rx="14" fill={bar.fill} />
              <circle cx={bar.x + 23} cy={168 - bar.h / 2 + 16} r="4.5" fill="#FFFFFF" />
              <circle cx={bar.x + 23} cy={168 + bar.h / 2 - 16} r="4.5" fill="#FFFFFF" />
            </g>
          ))}
          {/* Floating Musical Notes */}
          <text x="164" y="64" fontSize="34" fill="#7C65FF" fontWeight="700">♪</text>
          <text x="316" y="54" fontSize="38" fill="#F472B6" fontWeight="700">♫</text>
          <text x="466" y="70" fontSize="32" fill="#4DC4B2" fontWeight="700">♪</text>
        </svg>
      );

    case 'printmaking-stamps':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF5EA" />
          {/* Repeating Botanical Block Prints */}
          {[0, 1, 2, 3].map((col) =>
            [0, 1].map((row) => (
              <g
                key={`${col}-${row}`}
                transform={`translate(${110 + col * 140}, ${84 + row * 94})`}
              >
                <rect x="-46" y="-34" width="92" height="68" rx="16" fill="#FFFFFF" stroke="#E8D8C8" strokeWidth="2.5" />
                <path
                  d="M0,-18 C16,-14 20,10 0,20 C-20,10 -16,-14 0,-18 Z"
                  fill={(col + row) % 2 === 0 ? '#54C4B4' : '#F472B6'}
                />
                <line x1="0" y1="-12" x2="0" y2="20" stroke="#FFFFFF" strokeWidth="2.5" />
              </g>
            ))
          )}
        </svg>
      );

    /* ============================
       20 NEW UNIQUE SCENES (5 Stories + 5 Math + 5 Science + 5 Arts)
       ============================ */
    case 'anansi-wisdom-pot':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFE8B5" />
          <path d="M0 184 Q160 154 320 180 T640 170 L640 260 L0 260 Z" fill="#6BBF70" />
          <rect x="288" y="34" width="64" height="226" rx="20" fill="#9E6238" />
          <g stroke="#FFFFFF" strokeWidth="2.2" opacity="0.8" fill="none">
            <circle cx="150" cy="94" r="54" />
            <circle cx="150" cy="94" r="34" />
            <line x1="96" y1="94" x2="204" y2="94" />
            <line x1="150" y1="40" x2="150" y2="148" />
          </g>
          <ellipse cx="446" cy="176" rx="46" ry="38" fill="#D97B48" />
          <ellipse cx="446" cy="144" rx="28" ry="10" fill="#FFE066" />
          <circle cx="446" cy="116" r="8" fill="#FFF3B0" />
          <circle cx="422" cy="126" r="5" fill="#FFF3B0" />
          <circle cx="472" cy="124" r="6" fill="#FFF3B0" />
        </svg>
      );

    case 'seed-to-forest-tale':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#DCF4E4" />
          <path d="M0 194 Q200 174 420 198 T640 186 L640 260 L0 260 Z" fill="#8C6239" />
          <path d="M126 196 Q126 164 146 154 M126 196 Q126 164 106 154" stroke="#4AC97E" strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="276" y="114" width="18" height="86" rx="8" fill="#9C6536" />
          <circle cx="285" cy="100" r="36" fill="#5AC97E" />
          <rect x="466" y="70" width="28" height="130" rx="12" fill="#85522B" />
          <circle cx="480" cy="68" r="56" fill="#3FA665" />
          <circle cx="436" cy="86" r="34" fill="#4DC479" />
          <circle cx="524" cy="86" r="34" fill="#4DC479" />
        </svg>
      );

    case 'nile-river-chronicles':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFE4B0" />
          <polygon points="74,174 164,66 254,174" fill="#E3A962" />
          <polygon points="212,174 282,92 352,174" fill="#D5954C" />
          <rect y="172" width="640" height="88" fill="#46A2DF" />
          <path d="M388 188 H518 L498 214 H408 Z" fill="#9C5B2E" />
          <path d="M454 78 L526 184 L444 184 Z" fill="#FFF8E2" />
        </svg>
      );

    case 'polynesian-wayfinders':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1E3A7A" />
          <circle cx="146" cy="54" r="4" fill="#FFE680" />
          <circle cx="236" cy="36" r="5" fill="#FFE680" />
          <circle cx="332" cy="64" r="4" fill="#FFE680" />
          <circle cx="468" cy="46" r="5" fill="#FFE680" />
          <path d="M0 176 Q80 156 160 176 T320 176 T480 176 T640 176 L640 260 L0 260 Z" fill="#2894C9" />
          <path d="M210 186 Q320 220 430 186 Q320 198 210 186 Z" fill="#C97C3E" />
          <path d="M312 72 Q390 112 378 182 H304 Z" fill="#FFE7B3" />
        </svg>
      );

    case 'great-inventors-biographies':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#2A2652" />
          <g stroke="#4B4580" strokeWidth="1.5">
            {[80, 160, 240, 320, 400, 480, 560].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="260" />
            ))}
            {[65, 130, 195].map((y) => (
              <line key={y} x1="0" y1={y} x2="640" y2={y} />
            ))}
          </g>
          <circle cx="220" cy="136" r="48" fill="none" stroke="#54C4B4" strokeWidth="14" strokeDasharray="16 10" />
          <circle cx="420" cy="126" r="56" fill="#FFE066" opacity="0.22" />
          <circle cx="420" cy="120" r="34" fill="#FFE066" />
          <rect x="404" y="152" width="32" height="20" rx="6" fill="#9BA4C4" />
        </svg>
      );

    case 'mental-addition-subtraction':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F2F9F4" />
          {[
            { x: 96, label: '1000', fill: '#4AC97E' },
            { x: 220, label: '100', fill: '#F46A6A' },
            { x: 344, label: '10', fill: '#56A8F5' },
            { x: 468, label: '1', fill: '#F8B638' },
          ].map((tile) => (
            <g key={tile.label}>
              <rect x={tile.x} y="76" width="96" height="108" rx="22" fill={tile.fill} />
              <text x={tile.x + 48} y="140" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="26" fontFamily="Fredoka, sans-serif">
                {tile.label}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'money-measurement-basics':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF8E6" />
          <rect x="82" y="138" width="476" height="62" rx="18" fill="#F8B638" stroke="#D9961A" strokeWidth="3" />
          {[120, 160, 200, 240, 280, 320, 360, 400, 440, 480, 520].map((x, idx) => (
            <line key={x} x1={x} y1="138" x2={x} y2={idx % 2 === 0 ? 164 : 154} stroke="#8F570A" strokeWidth="3.5" />
          ))}
          <circle cx="196" cy="82" r="30" fill="#FFD447" stroke="#D9961A" strokeWidth="4" />
          <circle cx="290" cy="82" r="24" fill="#DCE5F2" stroke="#9AA8BD" strokeWidth="4" />
          <circle cx="378" cy="82" r="28" fill="#E69A64" stroke="#B86B35" strokeWidth="4" />
        </svg>
      );

    case 'factors-multiples-primes':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F2EEFF" />
          <rect x="112" y="34" width="416" height="192" rx="28" fill="#F5DFC2" stroke="#D9B689" strokeWidth="3" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4, 5, 6].map((c) => (
              <circle
                key={`${r}-${c}`}
                cx={164 + c * 52}
                cy={78 + r * 52}
                r="14"
                fill={(r + c) % 3 === 0 ? '#7C65FF' : (r + c) % 2 === 0 ? '#4AC97E' : '#F472B6'}
              />
            ))
          )}
        </svg>
      );

    case 'multi-digit-division':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF7F5" />
          <rect x="108" y="176" width="424" height="36" rx="14" fill="#D9A36A" />
          {[156, 236, 316, 396, 476].map((x, i) => (
            <g key={x}>
              <rect x={x - 18} y="54" width="36" height="130" rx="18" fill="#FFFFFF" stroke="#B9DDD6" strokeWidth="3" />
              <circle cx={x} cy="154" r="10" fill={['#4AC97E', '#56A8F5', '#F46A6A', '#7C65FF', '#F8B638'][i]} />
              <circle cx={x} cy="128" r="10" fill={['#4AC97E', '#56A8F5', '#F46A6A', '#7C65FF', '#F8B638'][i]} />
              <circle cx={x} cy="102" r="10" fill={['#4AC97E', '#56A8F5', '#F46A6A', '#7C65FF', '#F8B638'][i]} />
            </g>
          ))}
        </svg>
      );

    case 'circles-solids-nets':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EDF3FF" />
          <circle cx="164" cy="134" r="56" fill="#56A8F5" />
          <line x1="164" y1="134" x2="220" y2="134" stroke="#FFFFFF" strokeWidth="4" />
          <polygon points="320,60 378,190 262,190" fill="#7C65FF" />
          <rect x="444" y="88" width="90" height="92" rx="10" fill="#54C4B4" />
          <ellipse cx="489" cy="88" rx="45" ry="16" fill="#8CE2D5" />
          <ellipse cx="489" cy="180" rx="45" ry="16" fill="#3DA697" />
        </svg>
      );

    case 'g3-shapes-perimeter':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EDF7FF" />
          <rect x="88" y="64" width="168" height="118" rx="12" fill="#8CD4FA" stroke="#368AE8" strokeWidth="5" strokeDasharray="10 6" />
          <polygon points="370,62 448,182 292,182" fill="#FFD166" stroke="#E09F1F" strokeWidth="5" />
          <polygon points="528,68 576,104 558,166 498,166 480,104" fill="#9D84FF" stroke="#6B51E8" strokeWidth="5" />
          <rect x="88" y="206" width="464" height="20" rx="10" fill="#F8B638" />
        </svg>
      );

    case 'g3-symmetry-angles':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF2F8" />
          <path d="M320 44 C250 44 196 96 206 154 C216 196 268 214 320 198 Z" fill="#F472B6" />
          <path d="M320 44 C390 44 444 96 434 154 C424 196 372 214 320 198 Z" fill="#F995C8" />
          <line x1="320" y1="26" x2="320" y2="232" stroke="#7C65FF" strokeWidth="5" strokeDasharray="8 6" />
          <rect x="76" y="130" width="76" height="76" fill="none" stroke="#4DC4B2" strokeWidth="6" />
          <rect x="76" y="182" width="24" height="24" fill="#4DC4B2" />
          <rect x="488" y="130" width="76" height="76" fill="none" stroke="#56A8F5" strokeWidth="6" />
          <rect x="540" y="182" width="24" height="24" fill="#56A8F5" />
        </svg>
      );

    case 'g4-angles-triangles':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF7E8" />
          {/* Protractor Arc */}
          <path d="M180 202 A140 140 0 0 1 460 202 Z" fill="#FFFFFF" stroke="#F8B638" strokeWidth="5" />
          <line x1="320" y1="202" x2="432" y2="112" stroke="#7C65FF" strokeWidth="6" strokeLinecap="round" />
          <line x1="320" y1="202" x2="210" y2="96" stroke="#EF5B6C" strokeWidth="6" strokeLinecap="round" />
          <line x1="320" y1="202" x2="320" y2="68" stroke="#4DC4B2" strokeWidth="5" strokeDasharray="6 6" />
          <circle cx="320" cy="202" r="10" fill="#241F3B" />
          <polygon points="74,196 154,196 114,92" fill="#56A8F5" />
          <polygon points="484,196 576,196 504,108" fill="#4AC97E" />
        </svg>
      );

    case 'g4-area-grids':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF9F6" />
          {/* Unit Square Grid */}
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={92 + c * 42}
                y={48 + r * 42}
                width="38"
                height="38"
                rx="6"
                fill={(r + c) % 2 === 0 ? '#54C4B4' : '#8CE2D5'}
              />
            ))
          )}
          {/* Parallel & Perpendicular Lines */}
          <line x1="396" y1="74" x2="554" y2="74" stroke="#7C65FF" strokeWidth="7" strokeLinecap="round" />
          <line x1="396" y1="112" x2="554" y2="112" stroke="#7C65FF" strokeWidth="7" strokeLinecap="round" />
          <line x1="475" y1="146" x2="475" y2="220" stroke="#F472B6" strokeWidth="7" strokeLinecap="round" />
          <line x1="416" y1="183" x2="534" y2="183" stroke="#F472B6" strokeWidth="7" strokeLinecap="round" />
        </svg>
      );

    case 'g5-order-operations':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F3EFFF" />
          <rect x="68" y="68" width="110" height="120" rx="22" fill="#7C65FF" />
          <text x="123" y="142" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="42" fontFamily="Fredoka, sans-serif">
            ( )
          </text>
          <rect x="202" y="68" width="110" height="120" rx="22" fill="#56A8F5" />
          <text x="257" y="144" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="44" fontFamily="Fredoka, sans-serif">
            × ÷
          </text>
          <rect x="336" y="68" width="110" height="120" rx="22" fill="#4DC4B2" />
          <text x="391" y="144" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="44" fontFamily="Fredoka, sans-serif">
            + −
          </text>
          <rect x="470" y="68" width="104" height="120" rx="22" fill="#F8B638" />
          <text x="522" y="144" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="44" fontFamily="Fredoka, sans-serif">
            =
          </text>
        </svg>
      );

    case 'g5-fraction-decimal-ops':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#ECF9F2" />
          <circle cx="152" cy="130" r="64" fill="#FFFFFF" stroke="#4AC97E" strokeWidth="6" />
          <path d="M152 130 L152 66 A64 64 0 0 1 216 130 Z" fill="#4AC97E" />
          <path d="M152 130 L216 130 A64 64 0 0 1 152 194 Z" fill="#82DFAA" />
          <rect x="262" y="74" width="128" height="112" rx="22" fill="#7C65FF" />
          <text x="326" y="144" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="36" fontFamily="Fredoka, sans-serif">
            × 10²
          </text>
          <rect x="424" y="74" width="142" height="112" rx="22" fill="#F8B638" />
          <text x="495" y="144" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="36" fontFamily="Fredoka, sans-serif">
            0.75
          </text>
        </svg>
      );

    case 'g3-intro-fractions':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EDF6FF" />
          {/* Fraction Pie */}
          <circle cx="152" cy="110" r="62" fill="#FFFFFF" stroke="#56A8F5" strokeWidth="6" />
          <path d="M152 110 L152 48 A62 62 0 0 1 214 110 Z" fill="#F472B6" />
          <line x1="90" y1="110" x2="214" y2="110" stroke="#56A8F5" strokeWidth="4" />
          <line x1="152" y1="48" x2="152" y2="172" stroke="#56A8F5" strokeWidth="4" />
          {/* Fraction Number Line */}
          <line x1="258" y1="146" x2="574" y2="146" stroke="#241F3B" strokeWidth="6" strokeLinecap="round" />
          {[258, 337, 416, 495, 574].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1="130" x2={x} y2="162" stroke="#7C65FF" strokeWidth="5" />
              <circle cx={x} cy="146" r="9" fill={idx === 1 ? '#F472B6' : '#7C65FF'} />
              <text x={x} y="198" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="22" fontFamily="Fredoka, sans-serif">
                {idx === 0 ? '0' : idx === 4 ? '1' : `${idx}/4`}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'g3-3d-solids-faces':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F2EEFF" />
          {/* Sphere */}
          <circle cx="148" cy="134" r="56" fill="#56A8F5" />
          <ellipse cx="132" cy="112" rx="18" ry="12" fill="#9ED4FC" opacity="0.7" />
          {/* Cube */}
          <polygon points="320,64 388,100 388,176 320,210 252,176 252,100" fill="#7C65FF" />
          <polygon points="320,64 388,100 320,136 252,100" fill="#A999FF" />
          <polygon points="320,136 388,100 388,176 320,210" fill="#5E46E0" />
          {/* Cone */}
          <polygon points="498,58 558,186 438,186" fill="#F8B638" />
          <ellipse cx="498" cy="186" rx="60" ry="18" fill="#E09B1F" />
        </svg>
      );

    case 'g4-word-problems-estimation':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF7E8" />
          <rect x="74" y="64" width="136" height="128" rx="22" fill="#56A8F5" />
          <text x="142" y="140" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="34" fontFamily="Fredoka, sans-serif">
            387
          </text>
          <circle cx="258" cy="128" r="30" fill="#F8B638" />
          <text x="258" y="140" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="38" fontFamily="Fredoka, sans-serif">
            ≈
          </text>
          <rect x="306" y="64" width="136" height="128" rx="22" fill="#4DC4B2" />
          <text x="374" y="140" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="34" fontFamily="Fredoka, sans-serif">
            400
          </text>
          <rect x="466" y="64" width="102" height="128" rx="22" fill="#7C65FF" />
          <text x="517" y="140" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="34" fontFamily="Fredoka, sans-serif">
            $17
          </text>
        </svg>
      );

    case 'g4-quadrilaterals-symmetry':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF9F6" />
          {/* Trapezoid */}
          <polygon points="108,82 212,82 246,184 74,184" fill="#56A8F5" stroke="#2F7FD6" strokeWidth="5" />
          {/* Rhombus */}
          <polygon points="342,56 418,132 342,208 266,132" fill="#F472B6" stroke="#D94A94" strokeWidth="5" />
          <line x1="342" y1="42" x2="342" y2="222" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="6 6" />
          {/* Parallelogram */}
          <polygon points="468,82 580,82 548,184 436,184" fill="#4AC97E" stroke="#2D9E5B" strokeWidth="5" />
        </svg>
      );

    case 'g5-ratios-unit-rates':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF2F8" />
          {/* Ratio Blocks 2 : 3 */}
          <rect x="78" y="66" width="84" height="54" rx="14" fill="#7C65FF" />
          <rect x="78" y="136" width="84" height="54" rx="14" fill="#7C65FF" />
          <circle cx="210" cy="108" r="10" fill="#241F3B" />
          <circle cx="210" cy="152" r="10" fill="#241F3B" />
          <rect x="256" y="44" width="84" height="48" rx="14" fill="#F472B6" />
          <rect x="256" y="106" width="84" height="48" rx="14" fill="#F472B6" />
          <rect x="256" y="168" width="84" height="48" rx="14" fill="#F472B6" />
          {/* Unit Rate Badge */}
          <rect x="394" y="66" width="176" height="128" rx="24" fill="#FFFFFF" stroke="#E5DDF8" strokeWidth="4" />
          <text x="482" y="122" textAnchor="middle" fill="#7C65FF" fontWeight="700" fontSize="34" fontFamily="Fredoka, sans-serif">
            15 km/h
          </text>
          <text x="482" y="164" textAnchor="middle" fill="#6F668F" fontWeight="700" fontSize="22" fontFamily="Fredoka, sans-serif">
            Unit Rate
          </text>
        </svg>
      );

    case 'g5-percentages-exponents':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#F2EEFF" />
          <rect x="78" y="64" width="144" height="132" rx="24" fill="#7C65FF" />
          <text x="138" y="150" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="54" fontFamily="Fredoka, sans-serif">
            2
          </text>
          <text x="176" y="114" textAnchor="middle" fill="#FFE066" fontWeight="700" fontSize="32" fontFamily="Fredoka, sans-serif">
            4
          </text>
          <rect x="248" y="64" width="144" height="132" rx="24" fill="#4DC4B2" />
          <text x="320" y="144" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="42" fontFamily="Fredoka, sans-serif">
            50%
          </text>
          <rect x="418" y="64" width="144" height="132" rx="24" fill="#F8B638" />
          <text x="490" y="144" textAnchor="middle" fill="#241F3B" fontWeight="700" fontSize="42" fontFamily="Fredoka, sans-serif">
            10³
          </text>
        </svg>
      );

    case 'states-of-matter-lab':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EDF7FF" />
          {/* Solid Ice Cube, Liquid Beaker, Gas Steam */}
          <rect x="94" y="96" width="104" height="104" rx="22" fill="#8CD4FA" stroke="#56A8F5" strokeWidth="4" />
          <rect x="266" y="88" width="108" height="112" rx="24" fill="#FFFFFF" stroke="#B6D4F0" strokeWidth="3" />
          <path d="M270 144 Q320 132 370 144 V188 Q370 198 358 198 H282 Q270 198 270 188 Z" fill="#46A2EB" />
          <g fill="#BFE2FA">
            <circle cx="476" cy="156" r="24" />
            <circle cx="514" cy="132" r="30" />
            <circle cx="484" cy="96" r="22" />
            <circle cx="534" cy="84" r="18" />
          </g>
        </svg>
      );

    case 'pollinators-food-webs':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF7DE" />
          <path d="M0 196 Q200 174 420 198 T640 188 L640 260 L0 260 Z" fill="#70CC82" />
          {[156, 320, 484].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1="138" x2={x} y2="210" stroke="#459E5B" strokeWidth="8" strokeLinecap="round" />
              <circle cx={x} cy="126" r="28" fill={['#F472B6', '#F8B638', '#9883FF'][idx]} />
              <circle cx={x} cy="126" r="12" fill="#FFF3B0" />
            </g>
          ))}
          <ellipse cx="242" cy="78" rx="18" ry="12" fill="#FFD447" />
          <ellipse cx="408" cy="70" rx="18" ry="12" fill="#FFD447" />
        </svg>
      );

    case 'sound-light-waves':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#1F244D" />
          <line x1="40" y1="130" x2="258" y2="130" stroke="#FFFFFF" strokeWidth="8" />
          <line x1="358" y1="108" x2="620" y2="52" stroke="#F45D73" strokeWidth="10" />
          <line x1="364" y1="122" x2="620" y2="96" stroke="#F8B638" strokeWidth="10" />
          <line x1="364" y1="136" x2="620" y2="144" stroke="#4AC97E" strokeWidth="10" />
          <line x1="358" y1="150" x2="620" y2="192" stroke="#56A8F5" strokeWidth="10" />
          <polygon points="312,56 392,202 232,202" fill="#CFE8FF" opacity="0.88" stroke="#FFFFFF" strokeWidth="4" />
        </svg>
      );

    case 'weather-climate-stations':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#CFEBFD" />
          <circle cx="516" cy="64" r="32" fill="#FFD966" />
          <g fill="#FFFFFF">
            <rect x="92" y="54" width="134" height="40" rx="20" />
            <circle cx="136" cy="54" r="26" />
            <circle cx="182" cy="50" r="30" />
          </g>
          <path d="M0 198 Q200 166 420 196 T640 184 L640 260 L0 260 Z" fill="#6AC980" />
          <rect x="314" y="96" width="12" height="114" rx="6" fill="#5D5880" />
          <path d="M242 114 H392 L408 124 L392 134 H242 L254 124 Z" fill="#F472B6" />
        </svg>
      );

    case 'human-body-systems':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FFF0F5" />
          {/* Lungs & Heartbeat Line */}
          <ellipse cx="242" cy="134" rx="52" ry="74" fill="#FFA6BE" />
          <ellipse cx="398" cy="134" rx="52" ry="74" fill="#FFA6BE" />
          <path d="M320 176 C284 150 280 116 300 104 C312 96 320 110 320 116 C320 110 328 96 340 104 C360 116 356 150 320 176 Z" fill="#EF476F" />
          <polyline points="40,196 156,196 184,154 214,220 242,196 600,196" fill="none" stroke="#7C65FF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'nature-botanical-sketching':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FAF4E6" />
          <rect x="92" y="34" width="456" height="192" rx="24" fill="#FFFFFF" stroke="#E2D3B8" strokeWidth="3" />
          <path d="M210 66 C268 84 270 162 210 194 C150 162 152 84 210 66 Z" fill="#5BC88C" />
          <path d="M352 74 C398 94 398 158 352 186 C306 158 306 94 352 74 Z" fill="#F8B638" />
          <path d="M466 86 C504 102 504 156 466 178 C428 156 428 102 466 86 Z" fill="#F47A60" />
        </svg>
      );

    case 'watercolor-landscapes':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="sc-wc-art" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A6D8FA" />
              <stop offset="48%" stopColor="#F8C8DC" />
              <stop offset="100%" stopColor="#FFE8A8" />
            </linearGradient>
          </defs>
          <rect width="640" height="260" fill="url(#sc-wc-art)" />
          <path d="M0 168 Q170 112 340 164 T640 144 L640 260 L0 260 Z" fill="#7C8CE0" opacity="0.55" />
          <path d="M0 202 Q200 156 420 200 T640 184 L640 260 L0 260 Z" fill="#54B5A6" opacity="0.6" />
        </svg>
      );

    case 'architecture-arches-domes':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#EAF2FF" />
          <path d="M210 130 A110 100 0 0 1 430 130 Z" fill="#F29F67" />
          <rect x="116" y="130" width="408" height="114" rx="12" fill="#F7DEC4" stroke="#D9B38C" strokeWidth="3" />
          {[166, 290, 414].map((x) => (
            <path key={x} d={`M${x} 244 V186 A30 30 0 0 1 ${x + 60} 186 V244 Z`} fill="#56A8F5" />
          ))}
        </svg>
      );

    case 'calligraphy-illuminated-letters':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#FBF2DE" />
          <rect x="196" y="34" width="248" height="192" rx="28" fill="#FFFFFF" stroke="#D9A84E" strokeWidth="5" />
          <rect x="216" y="54" width="208" height="152" rx="18" fill="#F4ECFF" stroke="#7C65FF" strokeWidth="2.5" strokeDasharray="6 4" />
          <text x="320" y="162" textAnchor="middle" fill="#7C65FF" fontWeight="700" fontSize="104" fontFamily="Fredoka, sans-serif">
            G
          </text>
        </svg>
      );

    case 'stop-motion-storyboarding':
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#2A234A" />
          {[84, 248, 412].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="54" width="144" height="152" rx="18" fill="#FFF8E6" stroke="#7C65FF" strokeWidth="3" />
              <circle cx={x + 42 + idx * 24} cy={146 - idx * 24} r="22" fill={['#F472B6', '#F8B638', '#4DC4B2'][idx]} />
            </g>
          ))}
        </svg>
      );

    case 'shadow-puppet-theater':
    default:
      return (
        <svg viewBox="0 0 640 260" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <rect width="640" height="260" fill="#2B1E4A" />
          {/* Glowing Golden Puppet Theater Screen */}
          <rect x="86" y="24" width="468" height="202" rx="24" fill="#FFE699" stroke="#F8B638" strokeWidth="6" />
          <circle cx="320" cy="126" r="88" fill="#FFF5CC" opacity="0.7" />
          {/* Crisp Silhouette Puppets: Castle, Dragon & Bird */}
          <path d="M138 226 L138 142 L156 142 L156 156 L174 156 L174 142 L192 142 L192 226 Z" fill="#241F3B" />
          <path d="M366 196 Q382 146 432 134 Q468 124 484 154 Q456 156 446 176 L466 226 L388 226 Z" fill="#241F3B" />
          <path d="M262 94 Q286 72 316 90 Q342 70 364 92 Q334 104 316 98 Q292 106 262 94 Z" fill="#241F3B" />
          {/* Puppet Control Rods */}
          <line x1="424" y1="184" x2="424" y2="226" stroke="#6B568A" strokeWidth="3" />
          <line x1="316" y1="98" x2="316" y2="226" stroke="#6B568A" strokeWidth="2.5" strokeDasharray="4 4" />
        </svg>
      );
  }
}

export function LessonSceneIllustration({
  lesson,
  stepIndex = 0,
  stepKind = 'story',
  stepTitle,
  stepTopicText,
  visualItems,
  compact = false,
}: LessonSceneIllustrationProps) {
  const effectiveStep = stepIndex;
  const artwork = resolveStepTopicArtwork(
    {
      lesson,
      stepIndex: effectiveStep,
      stepKind,
      stepTitle,
      stepTopicText,
      visualItems,
    },
    renderUniqueSceneSvg
  );
  const characterGuide = getRealisticCharacterGuide(lesson, effectiveStep);
  const stageHeight = compact ? 'h-32 sm:h-[164px]' : 'h-36 sm:h-[176px]';

  return (
    <div className="clay-frame w-full bg-[#0B170D]/68 backdrop-blur-md flex flex-col">
      <div className={`grid grid-cols-[1.75fr_1fr] sm:grid-cols-[1.85fr_1fr] w-full ${stageHeight}`}>
        {/* Left: Dynamic Per-Step Topic Storyboard Illustration */}
        <div
          className={`relative h-full overflow-hidden flex items-center justify-center ${artwork.bgClass}`}
        >
          {artwork.svg}
        </div>

        {/* Right: Unified Lumo Explorer Studio Guide */}
        <div
          className={`relative h-full overflow-hidden border-l-[1.5px] border-white/18 flex items-end justify-center ${
            characterGuide.bgClass ?? 'bg-white'
          }`}
        >
          <img
            src={characterGuide.src}
            alt={`${characterGuide.label} illustrating ${artwork.sceneLabel}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_20%]"
          />
        </div>
      </div>

      {/* Clean Unboxed Step Topic Caption Bar */}
      <div className="px-3.5 py-2 bg-[#0B170D]/72 backdrop-blur-md border-t-[1.5px] border-white/18 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <LessonSymbolArt symbolKey={lesson.symbolKey} size={22} />
          <p className="font-display text-xs font-bold text-ink truncate">
            {lesson.title}
            <span className="text-ink-muted font-semibold"> · {artwork.sceneLabel}</span>
          </p>
        </div>
        <span className="shrink-0 font-display text-[11px] font-bold text-purple-clay whitespace-nowrap">
          {characterGuide.label}
        </span>
      </div>
    </div>
  );
}
