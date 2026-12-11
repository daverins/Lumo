import { LessonSymbolKey } from '../types/lumo';

interface LessonSymbolArtProps {
  symbolKey: LessonSymbolKey;
  size?: number;
  className?: string;
}

/** Cute expressive clay buddy face helper (eyes, specular sparkle, smile, rosy cheeks) */
function CuteFace({ cx = 32, cy = 34, scale = 1, light = false }: { cx?: number; cy?: number; scale?: number; light?: boolean }) {
  const ink = light ? '#FFFFFF' : '#241F3B';
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <circle cx="-6.5" cy="-1.5" r="2.7" fill={ink} />
      <circle cx="6.5" cy="-1.5" r="2.7" fill={ink} />
      {!light && (
        <>
          <circle cx="-5.6" cy="-2.4" r="0.95" fill="#FFFFFF" />
          <circle cx="7.4" cy="-2.4" r="0.95" fill="#FFFFFF" />
        </>
      )}
      <circle cx="-10" cy="2.2" r="2.2" fill="#FF8BB2" opacity="0.55" />
      <circle cx="10" cy="2.2" r="2.2" fill="#FF8BB2" opacity="0.55" />
      <path d="M -3.8 2.8 Q 0 6.4 3.8 2.8" fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
    </g>
  );
}

/** 40 unique character & symbol illustrations — one distinct playful clay character per Montessori lesson */
export function LessonSymbolArt({ symbolKey, size = 56, className = '' }: LessonSymbolArtProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {symbolKey === 'story-toucan' && (
        <g>
          <circle cx="30" cy="36" r="19" fill="#3B3459" />
          <ellipse cx="26" cy="40" rx="11" ry="12" fill="#FFE066" />
          <path d="M36 23 C49 23 56 29 55 37 C49 38 41 37 36 33 Z" fill="#FF8E3C" />
          <path d="M48 26 C53 28 55 32 55 37 C51 37 48 36 47 34 Z" fill="#EF476F" />
          <circle cx="29" cy="29" r="3.6" fill="#FFFFFF" />
          <circle cx="30" cy="29" r="2.1" fill="#241F3B" />
          <circle cx="30.8" cy="28.2" r="0.8" fill="#FFFFFF" />
          <path d="M13 38 Q9 47 18 49" stroke="#5BC8B8" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {symbolKey === 'story-dino' && (
        <g>
          <path d="M16 49 C16 28 24 15 36 15 C45 15 51 21 51 29 C51 35 46 39 40 39 L40 49 Z" fill="#5BC88A" />
          <circle cx="20" cy="24" r="3.5" fill="#F9B838" />
          <circle cx="26" cy="17" r="3.5" fill="#F9B838" />
          <circle cx="35" cy="14" r="3.5" fill="#F9B838" />
          <ellipse cx="32" cy="43" rx="8" ry="7" fill="#B8F2C9" />
          <CuteFace cx={39} cy={27} scale={0.78} />
          <rect x="20" y="47" width="8" height="8" rx="4" fill="#3FA86E" />
          <rect x="33" y="47" width="8" height="8" rx="4" fill="#3FA86E" />
        </g>
      )}

      {symbolKey === 'story-drum' && (
        <g>
          <path d="M16 14 L48 14 C44 26 42 38 48 50 L16 50 C22 38 20 26 16 14 Z" fill="#D97736" />
          <ellipse cx="32" cy="14" rx="16" ry="5.5" fill="#FDE6B0" />
          <ellipse cx="32" cy="50" rx="16" ry="5" fill="#B85B20" />
          <path d="M20 17 L22 47 M27 19 L27 46 M37 19 L37 46 M44 17 L42 47" stroke="#FFE082" strokeWidth="2.2" strokeLinecap="round" />
          <CuteFace cx={32} cy={33} scale={0.85} />
        </g>
      )}

      {symbolKey === 'story-lantern' && (
        <g>
          <rect x="26" y="8" width="12" height="5" rx="2.5" fill="#E69A28" />
          <path d="M22 14 C13 21 13 41 22 48 L42 48 C51 41 51 21 42 14 Z" fill="#FF785A" />
          <ellipse cx="32" cy="31" rx="11" ry="15" fill="#FFD166" />
          <rect x="24" y="48" width="16" height="5" rx="2.5" fill="#E69A28" />
          <path d="M32 53 L32 58" stroke="#F472B6" strokeWidth="3.5" strokeLinecap="round" />
          <CuteFace cx={32} cy={31} scale={0.85} />
        </g>
      )}

      {symbolKey === 'story-tablet' && (
        <g>
          <rect x="13" y="10" width="38" height="44" rx="10" fill="#E5A978" />
          <rect x="17" y="14" width="30" height="36" rx="7" fill="#F2C69B" />
          <path d="M22 22 L30 22 M35 22 L42 22 M22 28 L34 28" stroke="#9C5B2E" strokeWidth="2.6" strokeLinecap="round" />
          <CuteFace cx={32} cy={39} scale={0.85} />
          <path d="M46 14 L56 8" stroke="#7C65FF" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {symbolKey === 'story-lighthouse' && (
        <g>
          <path d="M10 53 Q22 48 32 53 Q42 58 54 53" stroke="#56A8F5" strokeWidth="5" strokeLinecap="round" />
          <path d="M23 22 L41 22 L45 50 L19 50 Z" fill="#FFFFFF" />
          <path d="M22 30 L42 30 L43 38 L21 38 Z" fill="#F46A6A" />
          <rect x="24" y="14" width="16" height="9" rx="3" fill="#FFE066" />
          <path d="M21 15 L32 7 L43 15 Z" fill="#F46A6A" />
          <CuteFace cx={32} cy={43} scale={0.78} />
        </g>
      )}

      {symbolKey === 'story-tortoise' && (
        <g>
          <path d="M12 42 C12 24 22 16 34 16 C46 16 54 24 54 42 Z" fill="#4AC97E" />
          <polygon points="33,21 41,26 41,35 33,40 25,35 25,26" fill="#2D9B60" />
          <circle cx="51" cy="34" r="9" fill="#8AE082" />
          <CuteFace cx={51} cy={34} scale={0.62} />
          <rect x="16" y="41" width="9" height="8" rx="4" fill="#6FD46E" />
          <rect x="37" y="41" width="9" height="8" rx="4" fill="#6FD46E" />
        </g>
      )}

      {symbolKey === 'story-compass' && (
        <g>
          <circle cx="32" cy="33" r="22" fill="#F8B638" />
          <circle cx="32" cy="33" r="17" fill="#FFFDF7" />
          <polygon points="32,17 36,30 32,33 28,30" fill="#EF476F" />
          <polygon points="32,49 36,36 32,33 28,36" fill="#56A8F5" />
          <circle cx="32" cy="33" r="5" fill="#7C65FF" />
          <CuteFace cx={32} cy={34} scale={0.45} light />
        </g>
      )}

      {symbolKey === 'story-scroll' && (
        <g>
          <rect x="14" y="13" width="36" height="38" rx="7" fill="#FFF3D6" />
          <rect x="10" y="10" width="44" height="9" rx="4.5" fill="#E8A951" />
          <rect x="10" y="45" width="44" height="9" rx="4.5" fill="#E8A951" />
          <path d="M22 25 H42" stroke="#D19956" strokeWidth="2.6" strokeLinecap="round" />
          <CuteFace cx={32} cy={35} scale={0.85} />
        </g>
      )}

      {symbolKey === 'story-quill' && (
        <g>
          <circle cx="24" cy="40" r="14" fill="#EFEBFF" />
          <circle cx="36" cy="42" r="12" fill="#EFEBFF" />
          <path d="M26 48 C30 28 42 14 54 11 C53 25 45 37 32 45 Z" fill="#9B86FF" />
          <path d="M24 52 L50 15" stroke="#5C46D6" strokeWidth="2.6" strokeLinecap="round" />
          <CuteFace cx={28} cy={41} scale={0.8} />
        </g>
      )}

      {/* ==================== 10 MATH CHARACTERS/SYMBOLS ==================== */}
      {symbolKey === 'math-beads' && (
        <g>
          <rect x="11" y="11" width="42" height="42" rx="12" fill="#F8B638" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <circle key={`${r}-${c}`} cx={21 + c * 11} cy={21 + r * 11} r="4.2" fill="#FFE899" />
            ))
          )}
          <CuteFace cx={32} cy={33} scale={0.9} />
        </g>
      )}

      {symbolKey === 'math-array' && (
        <g>
          <rect x="10" y="10" width="20" height="20" rx="7" fill="#FF8E52" />
          <rect x="34" y="10" width="20" height="20" rx="7" fill="#5BC8B8" />
          <rect x="10" y="34" width="20" height="20" rx="7" fill="#7C65FF" />
          <rect x="34" y="34" width="20" height="20" rx="7" fill="#F472B6" />
          <path d="M16 20 H24 M20 16 V24" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M40 16 L48 24 M48 16 L40 24" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 44 H24" stroke="#FFF" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="44" cy="40" r="1.8" fill="#FFF" />
          <path d="M40 44 H48" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="44" cy="48" r="1.8" fill="#FFF" />
        </g>
      )}

      {symbolKey === 'math-fraction' && (
        <g>
          <circle cx="32" cy="32" r="22" fill="#F46A6A" />
          <path d="M32 32 L32 10 A22 22 0 0 1 54 32 Z" fill="#FFE066" />
          <path d="M32 32 L54 32 A22 22 0 0 1 32 54 Z" fill="#5BC8B8" />
          <CuteFace cx={25} cy={35} scale={0.78} light />
        </g>
      )}

      {symbolKey === 'math-polygon' && (
        <g>
          <polygon points="32,9 54,48 10,48" fill="#F472B6" />
          <circle cx="46" cy="20" r="9" fill="#56A8F5" />
          <CuteFace cx={32} cy={36} scale={0.85} light />
        </g>
      )}

      {symbolKey === 'math-sequence' && (
        <g>
          <circle cx="32" cy="32" r="21" fill="#5BC8B8" />
          <circle cx="32" cy="32" r="14" fill="#E3F8F4" />
          <circle cx="32" cy="11" r="4.5" fill="#7C65FF" />
          <circle cx="53" cy="32" r="4.5" fill="#F8B638" />
          <circle cx="32" cy="53" r="4.5" fill="#F472B6" />
          <circle cx="11" cy="32" r="4.5" fill="#56A8F5" />
          <CuteFace cx={32} cy={33} scale={0.85} />
        </g>
      )}

      {symbolKey === 'math-decimal' && (
        <g>
          <rect x="9" y="19" width="46" height="26" rx="12" fill="#56A8F5" />
          <path d="M18 19 V26 M26 19 V24 M34 19 V26 M42 19 V24 M50 19 V26" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="37" r="4.5" fill="#FFE066" />
          <CuteFace cx={32} cy={35} scale={0.75} light />
        </g>
      )}

      {symbolKey === 'math-area' && (
        <g>
          <rect x="11" y="13" width="42" height="38" rx="10" fill="#8B75FF" />
          <path d="M25 13 V51 M39 13 V51 M11 26 H53 M11 39 H53" stroke="#C9BEFF" strokeWidth="2" />
          <CuteFace cx={32} cy={33} scale={0.9} light />
        </g>
      )}

      {symbolKey === 'math-scale' && (
        <g>
          <rect x="29" y="14" width="6" height="34" rx="3" fill="#7C65FF" />
          <rect x="18" y="46" width="28" height="8" rx="4" fill="#5C46D6" />
          <path d="M12 22 L52 22" stroke="#F8B638" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M9 34 Q16 42 23 34 Z" fill="#5BC8B8" />
          <path d="M41 34 Q48 42 55 34 Z" fill="#F472B6" />
          <circle cx="32" cy="22" r="8" fill="#FFE066" />
          <CuteFace cx={32} cy={22} scale={0.58} />
        </g>
      )}

      {symbolKey === 'math-graph' && (
        <g>
          <rect x="11" y="11" width="42" height="42" rx="11" fill="#E4F2FE" />
          <path d="M18 44 L28 32 L38 36 L47 20" stroke="#7C65FF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="47" cy="20" r="6" fill="#F472B6" />
          <CuteFace cx={29} cy={38} scale={0.78} />
        </g>
      )}

      {symbolKey === 'math-clock' && (
        <g>
          <circle cx="17" cy="15" r="6" fill="#F8B638" />
          <circle cx="47" cy="15" r="6" fill="#F8B638" />
          <circle cx="32" cy="34" r="20" fill="#56A8F5" />
          <circle cx="32" cy="34" r="15.5" fill="#FFFFFF" />
          <path d="M32 34 L32 23 M32 34 L41 34" stroke="#7C65FF" strokeWidth="3" strokeLinecap="round" />
          <CuteFace cx={32} cy={38} scale={0.68} />
        </g>
      )}

      {/* ==================== 10 SCIENCE CHARACTERS/SYMBOLS ==================== */}
      {symbolKey === 'sci-planet' && (
        <g>
          <ellipse cx="32" cy="34" rx="27" ry="8" transform="rotate(-18 32 34)" stroke="#FFE066" strokeWidth="5.5" fill="none" />
          <circle cx="32" cy="33" r="16" fill="#8B75FF" />
          <CuteFace cx={32} cy={34} scale={0.85} light />
        </g>
      )}

      {symbolKey === 'sci-leaf' && (
        <g>
          <path d="M14 48 C14 23 28 11 50 12 C50 34 38 48 14 48 Z" fill="#4AC97E" />
          <path d="M14 48 Q29 33 44 18" stroke="#B7F4CE" strokeWidth="3" strokeLinecap="round" />
          <CuteFace cx={32} cy={32} scale={0.82} />
        </g>
      )}

      {symbolKey === 'sci-water' && (
        <g>
          <path d="M32 9 C32 9 50 28 50 40 C50 50 42 56 32 56 C22 56 14 50 14 40 C14 28 32 9 32 9 Z" fill="#56A8F5" />
          <ellipse cx="24" cy="34" rx="3" ry="6" transform="rotate(-15 24 34)" fill="#BDE0FE" />
          <CuteFace cx={32} cy={41} scale={0.85} light />
        </g>
      )}

      {symbolKey === 'sci-butterfly' && (
        <g>
          <ellipse cx="20" cy="26" rx="11" ry="12" fill="#F472B6" />
          <ellipse cx="44" cy="26" rx="11" ry="12" fill="#F472B6" />
          <ellipse cx="21" cy="42" rx="8" ry="9" fill="#F8B638" />
          <ellipse cx="43" cy="42" rx="8" ry="9" fill="#F8B638" />
          <rect x="27" y="18" width="10" height="30" rx="5" fill="#7C65FF" />
          <CuteFace cx={32} cy={27} scale={0.55} light />
        </g>
      )}

      {symbolKey === 'sci-earth' && (
        <g>
          <circle cx="32" cy="32" r="22" fill="#56A8F5" />
          <path d="M17 24 Q24 18 29 25 Q33 32 23 36 Q15 34 17 24 Z" fill="#4AC97E" />
          <path d="M38 18 Q48 22 47 34 Q40 39 36 30 Z" fill="#4AC97E" />
          <CuteFace cx={32} cy={35} scale={0.88} light />
        </g>
      )}

      {symbolKey === 'sci-lever' && (
        <g>
          <polygon points="32,33 44,52 20,52" fill="#7C65FF" />
          <rect x="10" y="25" width="44" height="8" rx="4" transform="rotate(-10 32 29)" fill="#F8B638" />
          <circle cx="17" cy="23" r="7" fill="#5BC8B8" />
          <CuteFace cx={32} cy={45} scale={0.62} light />
        </g>
      )}

      {symbolKey === 'sci-magnet' && (
        <g>
          <path d="M16 14 V34 A16 16 0 0 0 48 34 V14 H38 V34 A6 6 0 0 1 26 34 V14 Z" fill="#F45D6A" />
          <rect x="16" y="12" width="10" height="8" rx="2" fill="#D9E2EC" />
          <rect x="38" y="12" width="10" height="8" rx="2" fill="#D9E2EC" />
          <CuteFace cx={32} cy={41} scale={0.65} light />
        </g>
      )}

      {symbolKey === 'sci-circuit' && (
        <g>
          <circle cx="32" cy="27" r="17" fill="#FFE066" />
          <rect x="24" y="42" width="16" height="10" rx="4" fill="#9AA5B8" />
          <path d="M26 52 H38" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
          <CuteFace cx={32} cy={28} scale={0.85} />
        </g>
      )}

      {symbolKey === 'sci-volcano' && (
        <g>
          <path d="M24 14 Q32 6 40 14" stroke="#FF8E52" strokeWidth="6" strokeLinecap="round" />
          <polygon points="24,18 40,18 54,52 10,52" fill="#8C624A" />
          <path d="M24 18 L40 18 L43 26 Q36 22 32 28 Q27 22 21 26 Z" fill="#FF6B4A" />
          <CuteFace cx={32} cy={40} scale={0.82} light />
        </g>
      )}

      {symbolKey === 'sci-solar' && (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="32"
              x2="32"
              y2="8"
              stroke="#F8B638"
              strokeWidth="4.5"
              strokeLinecap="round"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="16" fill="#FFE066" />
          <CuteFace cx={32} cy={33} scale={0.85} />
        </g>
      )}

      {/* ==================== 10 ARTS CHARACTERS/SYMBOLS ==================== */}
      {symbolKey === 'art-palette' && (
        <g>
          <path d="M32 10 C18 10 9 20 9 33 C9 46 19 54 32 54 C38 54 41 50 41 46 C41 42 44 40 48 40 C53 40 56 36 56 30 C56 18 45 10 32 10 Z" fill="#F2C089" />
          <circle cx="21" cy="25" r="4.5" fill="#F46A6A" />
          <circle cx="32" cy="19" r="4.5" fill="#FFE066" />
          <circle cx="43" cy="24" r="4.5" fill="#5BC8B8" />
          <circle cx="22" cy="38" r="4.5" fill="#7C65FF" />
          <CuteFace cx={34} cy={36} scale={0.78} />
        </g>
      )}

      {symbolKey === 'art-mosaic' && (
        <g>
          <polygon points="32,8 40,24 56,32 40,40 32,56 24,40 8,32 24,24" fill="#5BC8B8" />
          <polygon points="32,16 38,26 48,32 38,38 32,48 26,38 16,32 26,26" fill="#F8B638" />
          <CuteFace cx={32} cy={32} scale={0.72} />
        </g>
      )}

      {symbolKey === 'art-pottery' && (
        <g>
          <ellipse cx="32" cy="18" rx="18" ry="6" fill="#B85C38" />
          <path d="M14 18 C12 42 20 53 32 53 C44 53 52 42 50 18 Z" fill="#E07A5F" />
          <path d="M15 32 L22 27 L29 32 L36 27 L43 32 L49 27" stroke="#FFE082" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <CuteFace cx={32} cy={41} scale={0.78} light />
        </g>
      )}

      {symbolKey === 'art-perspective' && (
        <g>
          <rect x="10" y="13" width="44" height="38" rx="10" fill="#BCE3FF" />
          <path d="M10 34 H54 V41 C54 47 49 51 44 51 H20 C15 51 10 47 10 41 Z" fill="#72D69A" />
          <polygon points="32,34 45,51 19,51" fill="#F8B638" />
          <circle cx="32" cy="24" r="7" fill="#FFE066" />
          <CuteFace cx={32} cy={24} scale={0.55} />
        </g>
      )}

      {symbolKey === 'art-origami' && (
        <g>
          <polygon points="10,24 32,34 26,50" fill="#9B86FF" />
          <polygon points="54,20 32,34 40,50" fill="#7C65FF" />
          <polygon points="22,34 32,12 42,34 32,48" fill="#C4B5FD" />
          <CuteFace cx={32} cy={32} scale={0.7} />
        </g>
      )}

      {symbolKey === 'art-weaving' && (
        <g>
          <rect x="11" y="11" width="42" height="42" rx="10" fill="#F8B638" />
          <rect x="11" y="21" width="42" height="7" fill="#4AC97E" />
          <rect x="11" y="36" width="42" height="7" fill="#7C65FF" />
          <rect x="21" y="11" width="7" height="42" fill="#EF476F" opacity="0.85" />
          <rect x="36" y="11" width="7" height="42" fill="#56A8F5" opacity="0.85" />
          <CuteFace cx={32} cy={32} scale={0.82} light />
        </g>
      )}

      {symbolKey === 'art-sculpture' && (
        <g>
          <rect x="18" y="45" width="28" height="10" rx="5" fill="#C9C3DE" />
          <circle cx="32" cy="26" r="15" fill="#EDE9F8" />
          <path d="M21 45 C22 38 42 38 43 45 Z" fill="#DED8F0" />
          <CuteFace cx={32} cy={27} scale={0.85} />
        </g>
      )}

      {symbolKey === 'art-music' && (
        <g>
          <rect x="11" y="18" width="9" height="32" rx="4.5" fill="#F46A6A" />
          <rect x="22" y="21" width="9" height="29" rx="4.5" fill="#F8B638" />
          <rect x="33" y="24" width="9" height="26" rx="4.5" fill="#5BC8B8" />
          <rect x="44" y="27" width="9" height="23" rx="4.5" fill="#7C65FF" />
          <circle cx="48" cy="14" r="5" fill="#F472B6" />
          <CuteFace cx={27} cy={36} scale={0.75} light />
        </g>
      )}

      {symbolKey === 'art-print' && (
        <g>
          <rect x="12" y="14" width="40" height="17" rx="8" fill="#5BC8B8" />
          <path d="M52 22 H57 V36 H32 V52" stroke="#7C65FF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <CuteFace cx={32} cy={23} scale={0.72} light />
        </g>
      )}

      {symbolKey === 'art-puppet' && (
        <g>
          <path d="M12 16 Q32 8 52 16 V48 H12 Z" fill="#7C65FF" />
          <rect x="17" y="20" width="30" height="23" rx="6" fill="#FFE8A3" />
          <circle cx="32" cy="31" r="8.5" fill="#F472B6" />
          <CuteFace cx={32} cy={31} scale={0.62} light />
        </g>
      )}

      {/* === 20 NEW SCULPTED CLAY ICONS (STORIES, MATH, SCIENCE, ARTS) === */}
      {symbolKey === 'story-spider' && (
        <g>
          <path d="M14 26 Q8 22 10 16 M14 34 Q8 36 10 44 M50 26 Q56 22 54 16 M50 34 Q56 36 54 44" stroke="#5D4A8C" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <circle cx="32" cy="32" r="15" fill="#7C65FF" />
          <circle cx="32" cy="50" r="8" fill="#F8B638" />
          <CuteFace cx={32} cy={32} scale={0.85} light />
        </g>
      )}

      {symbolKey === 'story-acorn' && (
        <g>
          <path d="M32 10 Q36 12 34 18" stroke="#7A4E2D" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M16 26 C16 17 48 17 48 26 Z" fill="#9E6238" />
          <path d="M19 26 H45 V38 C45 48 32 54 32 54 C32 54 19 48 19 38 Z" fill="#E6A962" />
          <CuteFace cx={32} cy={37} scale={0.82} />
        </g>
      )}

      {symbolKey === 'story-felucca' && (
        <g>
          <path d="M32 10 L50 37 L28 37 Z" fill="#FFF2CC" stroke="#E5B85C" strokeWidth="2" />
          <line x1="30" y1="10" x2="30" y2="40" stroke="#9C6536" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 40 H52 L46 52 H18 Z" fill="#D98344" />
          <CuteFace cx={32} cy={46} scale={0.62} light />
        </g>
      )}

      {symbolKey === 'story-canoe' && (
        <g>
          <path d="M30 12 Q46 22 44 38 H28 Z" fill="#54C4B4" />
          <path d="M10 40 Q32 56 54 40 Q32 45 10 40 Z" fill="#C97E42" />
          <circle cx="20" cy="18" r="4" fill="#F8B638" />
          <CuteFace cx={35} cy={29} scale={0.64} light />
        </g>
      )}

      {symbolKey === 'story-bulb' && (
        <g>
          <circle cx="32" cy="27" r="16" fill="#FFE066" />
          <rect x="24" y="42" width="16" height="10" rx="4" fill="#9A94B8" />
          <path d="M32 7 V10 M52 27 H55 M9 27 H12 M47 13 L49 11 M15 13 L13 11" stroke="#F8B638" strokeWidth="3" strokeLinecap="round" />
          <CuteFace cx={32} cy={27} scale={0.82} />
        </g>
      )}

      {symbolKey === 'math-stamps' && (
        <g>
          <rect x="11" y="13" width="19" height="19" rx="6" fill="#4AC97E" />
          <rect x="34" y="13" width="19" height="19" rx="6" fill="#56A8F5" />
          <rect x="11" y="36" width="19" height="19" rx="6" fill="#F46A6A" />
          <rect x="34" y="36" width="19" height="19" rx="6" fill="#F8B638" />
          <CuteFace cx={43.5} cy={45.5} scale={0.55} />
        </g>
      )}

      {symbolKey === 'math-ruler' && (
        <g>
          <rect x="10" y="20" width="44" height="24" rx="8" fill="#F8B638" />
          <path d="M18 20 V27 M26 20 V25 M34 20 V27 M42 20 V25 M48 20 V27" stroke="#A66510" strokeWidth="2.6" strokeLinecap="round" />
          <CuteFace cx={32} cy={35} scale={0.75} />
        </g>
      )}

      {symbolKey === 'math-pegboard' && (
        <g>
          <rect x="11" y="12" width="42" height="40" rx="11" fill="#F4DFC1" stroke="#D9B789" strokeWidth="2" />
          {[22, 32, 42].map((cx) =>
            [23, 33, 43].map((cy) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.6" fill={cx === 32 && cy === 33 ? '#7C65FF' : '#4AC97E'} />
            ))
          )}
        </g>
      )}

      {symbolKey === 'math-tubes' && (
        <g>
          <rect x="14" y="13" width="10" height="36" rx="5" fill="#7AC8FA" />
          <rect x="27" y="13" width="10" height="36" rx="5" fill="#4AC97E" />
          <rect x="40" y="13" width="10" height="36" rx="5" fill="#F472B6" />
          <rect x="10" y="42" width="44" height="8" rx="4" fill="#D99B58" />
          <CuteFace cx={32} cy={27} scale={0.62} light />
        </g>
      )}

      {symbolKey === 'math-cylinder' && (
        <g>
          <rect x="17" y="18" width="30" height="30" rx="4" fill="#56A8F5" />
          <ellipse cx="32" cy="18" rx="15" ry="6" fill="#9BD1FF" />
          <ellipse cx="32" cy="48" rx="15" ry="6" fill="#3B8CD9" />
          <CuteFace cx={32} cy={34} scale={0.8} light />
        </g>
      )}

      {symbolKey === 'sci-flask' && (
        <g>
          <path d="M25 12 H39 V23 L50 46 C51 50 48 53 44 53 H20 C16 53 13 50 14 46 L25 23 Z" fill="#54C4B4" />
          <circle cx="28" cy="28" r="3.5" fill="#C7F7EF" />
          <circle cx="37" cy="24" r="2.5" fill="#C7F7EF" />
          <CuteFace cx={32} cy={41} scale={0.8} light />
        </g>
      )}

      {symbolKey === 'sci-bee' && (
        <g>
          <ellipse cx="24" cy="18" rx="8" ry="6" fill="#DFF4FF" />
          <ellipse cx="40" cy="18" rx="8" ry="6" fill="#DFF4FF" />
          <ellipse cx="32" cy="34" rx="17" ry="13" fill="#FFD447" />
          <rect x="22" y="22" width="5" height="24" rx="2.5" fill="#2B2442" />
          <rect x="37" y="22" width="5" height="24" rx="2.5" fill="#2B2442" />
          <CuteFace cx={32} cy={35} scale={0.7} />
        </g>
      )}

      {symbolKey === 'sci-prism' && (
        <g>
          <path d="M8 34 L24 34" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M40 28 L56 20" stroke="#F45D73" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M41 34 L56 34" stroke="#F8B638" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 40 L56 48" stroke="#56A8F5" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="32,12 49,48 15,48" fill="#B8DFFF" stroke="#7C65FF" strokeWidth="2.5" />
          <CuteFace cx={32} cy={37} scale={0.72} />
        </g>
      )}

      {symbolKey === 'sci-vane' && (
        <g>
          <rect x="30" y="16" width="4" height="36" rx="2" fill="#7C65FF" />
          <path d="M14 24 H46 L52 28 L46 32 H14 L18 28 Z" fill="#F8B638" />
          <circle cx="32" cy="15" r="7" fill="#56A8F5" />
          <CuteFace cx={32} cy={15} scale={0.5} light />
        </g>
      )}

      {symbolKey === 'sci-heart' && (
        <g>
          <path d="M32 52 C14 40 12 24 21 17 C27 13 32 19 32 22 C32 19 37 13 43 17 C52 24 50 40 32 52 Z" fill="#F45D73" />
          <CuteFace cx={32} cy={33} scale={0.8} light />
        </g>
      )}

      {symbolKey === 'art-botanical' && (
        <g>
          <rect x="13" y="11" width="38" height="42" rx="10" fill="#FFF4DC" stroke="#E2C79B" strokeWidth="2.5" />
          <path d="M32 18 C43 22 44 38 32 45 C20 38 21 22 32 18 Z" fill="#4AC97E" />
          <CuteFace cx={32} cy={33} scale={0.68} light />
        </g>
      )}

      {symbolKey === 'art-watercolor' && (
        <g>
          <circle cx="26" cy="28" r="13" fill="#56A8F5" opacity="0.85" />
          <circle cx="38" cy="28" r="13" fill="#F472B6" opacity="0.82" />
          <circle cx="32" cy="39" r="13" fill="#F8B638" opacity="0.85" />
          <CuteFace cx={32} cy={33} scale={0.75} light />
        </g>
      )}

      {symbolKey === 'art-arch' && (
        <g>
          <path d="M13 50 V28 A19 19 0 0 1 51 28 V50 H39 V32 A7 7 0 0 0 25 32 V50 Z" fill="#E89D6C" />
          <CuteFace cx={32} cy={22} scale={0.68} light />
        </g>
      )}

      {symbolKey === 'art-calligraphy' && (
        <g>
          <rect x="13" y="12" width="38" height="40" rx="10" fill="#F5E6C8" stroke="#D9A84E" strokeWidth="2.5" />
          <text x="32" y="40" textAnchor="middle" fill="#7C65FF" fontWeight="700" fontSize="26" fontFamily="Fredoka, sans-serif">A</text>
        </g>
      )}

      {symbolKey === 'art-film' && (
        <g>
          <rect x="11" y="15" width="42" height="34" rx="9" fill="#5D4A9C" />
          <rect x="19" y="21" width="26" height="22" rx="5" fill="#FFE082" />
          <CuteFace cx={32} cy={32} scale={0.72} />
        </g>
      )}

      {symbolKey === 'math-perimeter' && (
        <g>
          <rect x="12" y="14" width="40" height="36" rx="8" fill="#56A8F5" stroke="#2D7DD2" strokeWidth="3" strokeDasharray="6 3" />
          <CuteFace cx={32} cy={32} scale={0.78} light />
        </g>
      )}

      {symbolKey === 'math-symmetry' && (
        <g>
          <path d="M32 12 L52 32 L32 52 L12 32 Z" fill="#F472B6" />
          <line x1="32" y1="9" x2="32" y2="55" stroke="#FFFFFF" strokeWidth="2.8" strokeDasharray="4 3" />
          <CuteFace cx={32} cy={32} scale={0.72} light />
        </g>
      )}

      {symbolKey === 'math-angles' && (
        <g>
          <path d="M14 48 L50 48 L22 14 Z" fill="#F8B638" />
          <path d="M22 48 A10 10 0 0 0 18 39" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <CuteFace cx={28} cy={38} scale={0.65} />
        </g>
      )}

      {symbolKey === 'math-grid' && (
        <g>
          <rect x="12" y="12" width="40" height="40" rx="10" fill="#4DC4B2" />
          <line x1="25" y1="12" x2="25" y2="52" stroke="#FFFFFF" strokeWidth="2" opacity="0.65" />
          <line x1="39" y1="12" x2="39" y2="52" stroke="#FFFFFF" strokeWidth="2" opacity="0.65" />
          <line x1="12" y1="25" x2="52" y2="25" stroke="#FFFFFF" strokeWidth="2" opacity="0.65" />
          <line x1="12" y1="39" x2="52" y2="39" stroke="#FFFFFF" strokeWidth="2" opacity="0.65" />
          <CuteFace cx={32} cy={32} scale={0.72} light />
        </g>
      )}

      {symbolKey === 'math-brackets' && (
        <g>
          <rect x="10" y="13" width="44" height="38" rx="12" fill="#7C65FF" />
          <text x="32" y="39" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="22" fontFamily="Fredoka, sans-serif">
            ( )
          </text>
        </g>
      )}

      {symbolKey === 'math-percent' && (
        <g>
          <circle cx="32" cy="32" r="21" fill="#4AC97E" />
          <text x="32" y="39" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="22" fontFamily="Fredoka, sans-serif">
            10×
          </text>
        </g>
      )}

      {symbolKey === 'math-numline' && (
        <g>
          <rect x="10" y="15" width="44" height="34" rx="11" fill="#56A8F5" />
          <line x1="16" y1="36" x2="48" y2="36" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="24" cy="36" r="3.5" fill="#FFE066" />
          <circle cx="36" cy="36" r="3.5" fill="#FFE066" />
          <CuteFace cx={32} cy={24} scale={0.56} light />
        </g>
      )}

      {symbolKey === 'math-solids' && (
        <g>
          <path d="M32 10 L50 20 V42 L32 52 L14 42 V20 Z" fill="#7C65FF" />
          <path d="M32 10 L50 20 L32 30 L14 20 Z" fill="#A694FF" />
          <CuteFace cx={32} cy={38} scale={0.68} light />
        </g>
      )}

      {symbolKey === 'math-estimate' && (
        <g>
          <circle cx="32" cy="32" r="21" fill="#F8B638" />
          <text x="32" y="40" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="26" fontFamily="Fredoka, sans-serif">
            ≈
          </text>
        </g>
      )}

      {symbolKey === 'math-quad' && (
        <g>
          <polygon points="20,16 52,16 44,48 12,48" fill="#4DC4B2" />
          <CuteFace cx={32} cy={33} scale={0.72} light />
        </g>
      )}

      {symbolKey === 'math-ratio' && (
        <g>
          <rect x="10" y="13" width="44" height="38" rx="12" fill="#F472B6" />
          <text x="32" y="39" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="22" fontFamily="Fredoka, sans-serif">
            2:3
          </text>
        </g>
      )}

      {symbolKey === 'math-exponent' && (
        <g>
          <rect x="11" y="12" width="42" height="40" rx="12" fill="#6B51E8" />
          <text x="27" y="42" textAnchor="middle" fill="#FFFFFF" fontWeight="700" fontSize="24" fontFamily="Fredoka, sans-serif">
            2
          </text>
          <text x="41" y="29" textAnchor="middle" fill="#FFE066" fontWeight="700" fontSize="16" fontFamily="Fredoka, sans-serif">
            4
          </text>
        </g>
      )}
    </svg>
  );
}
