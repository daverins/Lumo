import { GNOSIS_IMAGES } from '../data/lumoData';

interface IconProps {
  size?: number;
  className?: string;
}

/**
 * Sculpted 3D Clay Numbers "1 2 3" (Sky Blue 1, Coral Red 2, Mint Green 3)
 * Directly modeled on the Math subject icon, Counting Fun lesson, and Math Genius badge in the reference image.
 */
export function ClayNumbers123({ size = 48, className = '' }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="clay-blue-num" cx="32%" cy="24%" r="72%">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="52%" stopColor="#5B8DEF" />
          <stop offset="100%" stopColor="#3B63C8" />
        </radialGradient>
        <radialGradient id="clay-red-num" cx="32%" cy="22%" r="75%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="50%" stopColor="#F06565" />
          <stop offset="100%" stopColor="#C53B45" />
        </radialGradient>
        <radialGradient id="clay-green-num" cx="35%" cy="24%" r="75%">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="52%" stopColor="#46C97D" />
          <stop offset="100%" stopColor="#269257" />
        </radialGradient>
        <filter id="clay-soft-shadow" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#5B4FA8" floodOpacity="0.22" />
        </filter>
      </defs>

      <g filter="url(#clay-soft-shadow)">
        {/* Blue 1 */}
        <path
          d="M11 24C11 21 15 17 18.5 17C21 17 22.5 18.6 22.5 21V42C22.5 44.8 20.4 46.5 18 46.5C15.5 46.5 13.8 44.8 13.8 42V27.2L12.6 28C10.5 29 8.5 26 11 24Z"
          fill="url(#clay-blue-num)"
        />
        <ellipse cx="17.5" cy="22" rx="2" ry="4" fill="#FFFFFF" fillOpacity="0.4" />

        {/* Coral Red 2 */}
        <path
          d="M24.5 22.2C25 16.5 30.2 13.5 35.4 14.3C41.2 15.2 44.2 19.6 42.6 25.2C41.5 29.2 37.8 32.3 33.4 35.8H39.8C42.2 35.8 43.8 37.4 43.8 39.6C43.8 41.8 42.1 43.4 39.8 43.4H26.6C24.2 43.4 22.6 41.8 22.8 39.4C23 37.2 24.4 35.4 26.8 33.4C31.2 29.8 34.4 26.8 34.6 24C34.8 22.2 33.6 21.1 31.8 21.2C30.2 21.3 29.4 22.5 28.8 23.8C27.6 25.7 24.2 24.8 24.5 22.2Z"
          fill="url(#clay-red-num)"
        />
        <ellipse cx="34" cy="18.2" rx="3.4" ry="1.8" fill="#FFFFFF" fillOpacity="0.38" />

        {/* Mint Green 3 */}
        <path
          d="M42.5 28.8C43.2 24.8 46.8 22.5 51.2 23C55.6 23.5 58.6 26.6 58.2 30.8C57.9 33.4 56.4 35.1 54.4 36C57.2 37 59 39.3 58.7 42.6C58.2 47.4 54 50.4 48.6 50C44.4 49.7 41.2 47.4 41 44.2C40.9 42 42.8 40.6 44.9 41.2C46.5 41.7 47.2 43 49 43.1C50.7 43.2 51.8 42.2 51.8 40.8C51.8 39.3 50.5 38.6 48.6 38.6H47.6C45.6 38.6 44.4 37.4 44.4 35.7C44.4 34 45.7 32.9 47.6 32.9H48.4C50.1 32.9 51.2 32 51.2 30.8C51.2 29.5 50.2 28.8 48.8 28.8C47.3 28.8 46.6 29.7 45.6 30.5C44 31.5 42.2 30.6 42.5 28.8Z"
          fill="url(#clay-green-num)"
        />
        <ellipse cx="52.2" cy="26.8" rx="2.6" ry="1.4" fill="#FFFFFF" fillOpacity="0.38" />
      </g>
    </svg>
  );
}

/**
 * 2x2 Puffy Clay Math Operator Tiles (+ green, - amber, x coral, ÷ sky blue)
 * Directly modeled on the Add & Subtract card in the reference image.
 */
export function ClayMathOperators({ size = 48, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="op-green" cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#9AF2A9" />
          <stop offset="55%" stopColor="#58CA73" />
          <stop offset="100%" stopColor="#359E53" />
        </radialGradient>
        <radialGradient id="op-amber" cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#FDE08D" />
          <stop offset="55%" stopColor="#F9AD3D" />
          <stop offset="100%" stopColor="#D97C16" />
        </radialGradient>
        <radialGradient id="op-coral" cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="55%" stopColor="#F26B5B" />
          <stop offset="100%" stopColor="#C94137" />
        </radialGradient>
        <radialGradient id="op-sky" cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#A5DCFF" />
          <stop offset="55%" stopColor="#56A8F5" />
          <stop offset="100%" stopColor="#2F79CC" />
        </radialGradient>
      </defs>

      {/* Top-Left Green + */}
      <rect x="6" y="6" width="24" height="24" rx="7" fill="url(#op-green)" />
      <path d="M18 12.5V23.5M12.5 18H23.5" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />

      {/* Top-Right Amber - */}
      <rect x="34" y="6" width="24" height="24" rx="7" fill="url(#op-amber)" />
      <path d="M40.5 18H51.5" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />

      {/* Bottom-Left Coral x */}
      <rect x="6" y="34" width="24" height="24" rx="7" fill="url(#op-coral)" />
      <path d="M14 42L22 50M22 42L14 50" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />

      {/* Bottom-Right Sky Blue ÷ */}
      <rect x="34" y="34" width="24" height="24" rx="7" fill="url(#op-sky)" />
      <path d="M40.5 46H51.5" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="46" cy="40.5" r="2.1" fill="#FFFFFF" />
      <circle cx="46" cy="51.5" r="2.1" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Puffy 3D Clay Segmented Pattern Wheel (Orange, Mint Green, Sky Blue, Warm Yellow)
 * Directly modeled on the Patterns Play card in the reference image.
 */
export function ClayPatternWheel({ size = 48, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="pw-orange" cx="25%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="60%" stopColor="#F98434" />
          <stop offset="100%" stopColor="#CE5B17" />
        </radialGradient>
        <radialGradient id="pw-yellow" cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="60%" stopColor="#FACC39" />
          <stop offset="100%" stopColor="#D39913" />
        </radialGradient>
        <radialGradient id="pw-green" cx="30%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="60%" stopColor="#56C97E" />
          <stop offset="100%" stopColor="#2C9653" />
        </radialGradient>
        <radialGradient id="pw-blue" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="60%" stopColor="#5FA9F3" />
          <stop offset="100%" stopColor="#3576C4" />
        </radialGradient>
      </defs>

      {/* Left Half: Orange */}
      <path d="M31 8C17.7 8 7 18.7 7 32C7 45.3 17.7 56 31 56V8Z" fill="url(#pw-orange)" />
      {/* Top-Right Slice: Yellow */}
      <path d="M33 8V30.5L53.2 21.2C49.5 13.4 41.9 8 33 8Z" fill="url(#pw-yellow)" />
      {/* Mid-Right Slice: Sky Blue */}
      <path d="M34 32L54.1 22.8C56 26.8 57 31.2 56.5 36.2L34 32Z" fill="url(#pw-blue)" />
      {/* Bottom-Right Slice: Mint Green */}
      <path d="M33 33.5L56 38C53.6 48.5 44.2 56 33 56V33.5Z" fill="url(#pw-green)" />

      {/* Glossy Clay Specular Arc */}
      <path
        d="M17 19C20.5 15 24.5 13.2 28 12.6"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}

/**
 * Lumo Firefly emblem (replaces the smiling star across Daily Goal, Buddy charms, badges, and games)
 */
export function ClaySmilingStar({ size = 56, className = '' }: IconProps) {
  return (
    <img
      src={GNOSIS_IMAGES.fireflyIcon}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      referrerPolicy="no-referrer"
      className={`inline-block object-contain select-none drop-shadow-[0_3px_8px_rgba(176,236,72,0.38)] ${className}`}
    />
  );
}

/**
 * Puffy 3D Clay Purple Open Storybook (Stories subject + Lessons Completed)
 */
export function ClayBook({ size = 44, variant = 'purple', className = '' }: IconProps & { variant?: 'purple' | 'pink' }) {
  const id = variant === 'pink' ? 'book-pink' : 'book-purple';
  const c0 = variant === 'pink' ? '#FBCFE8' : '#C4B5FD';
  const c1 = variant === 'pink' ? '#F472B6' : '#8B6EFF';
  const c2 = variant === 'pink' ? '#BE185D' : '#5E43CC';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={id} cx="30%" cy="22%" r="78%">
          <stop offset="0%" stopColor={c0} />
          <stop offset="55%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </radialGradient>
      </defs>
      {/* Left Cover & Page */}
      <path d="M10 18C10 15.2 12.2 13 15 13H28C30.2 13 32 14.8 32 17V50C32 48.2 30.2 46.8 28 46.8H15C12.2 46.8 10 44.6 10 41.8V18Z" fill={`url(#${id})`} />
      {/* Right Cover & Page */}
      <path d="M54 18C54 15.2 51.8 13 49 13H36C33.8 13 32 14.8 32 17V50C32 48.2 33.8 46.8 36 46.8H49C51.8 46.8 54 44.6 54 41.8V18Z" fill={`url(#${id})`} />
      {/* Cream Pages Highlight */}
      <rect x="14.5" y="17.5" width="13.5" height="24" rx="3" fill="#FFFDF9" fillOpacity="0.92" />
      <rect x="36" y="17.5" width="13.5" height="24" rx="3" fill="#FFFDF9" fillOpacity="0.92" />
      <path d="M17.5 23.5H24.5M17.5 29H24.5M17.5 34.5H22.5" stroke={c1} strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.55" />
      <path d="M39.5 23.5H46.5M39.5 29H46.5M39.5 34.5H44.5" stroke={c1} strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.55" />
    </svg>
  );
}

/**
 * Puffy 3D Clay Science Beaker with Bubbling Cyan Liquid (Science subject + Science Star badge)
 */
export function ClayBeaker({ size = 44, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-glass" cx="35%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </radialGradient>
        <radialGradient id="clay-potion" cx="35%" cy="20%" r="80%">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="55%" stopColor="#22C3E6" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
      </defs>
      {/* Flask Rim */}
      <rect x="23" y="10" width="18" height="6" rx="3" fill="#BAE6FD" />
      {/* Flask Body */}
      <path d="M26 16H38V26L49.5 45.2C51.4 48.4 49.1 52.5 45.4 52.5H18.6C14.9 52.5 12.6 48.4 14.5 45.2L26 26V16Z" fill="url(#clay-glass)" />
      {/* Cyan Potion Fill */}
      <path d="M21 36.5H43L48.2 45.2C49.6 47.6 47.9 50.5 45.1 50.5H18.9C16.1 50.5 14.4 47.6 15.8 45.2L21 36.5Z" fill="url(#clay-potion)" />
      {/* Cute Bubbles */}
      <circle cx="28" cy="43" r="3" fill="#FFFFFF" fillOpacity="0.65" />
      <circle cx="36" cy="45.5" r="2.2" fill="#FFFFFF" fillOpacity="0.65" />
      <circle cx="33" cy="31" r="2.5" fill="#67E8F9" />
      <circle cx="29" cy="24" r="1.8" fill="#38BDF8" />
    </svg>
  );
}

/**
 * Puffy 3D Clay Wooden Artist Palette & Brush (Arts subject)
 */
export function ClayPalette({ size = 44, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-wood" cx="32%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#FDE6C4" />
          <stop offset="58%" stopColor="#E8A96B" />
          <stop offset="100%" stopColor="#BC773B" />
        </radialGradient>
      </defs>
      <path
        d="M32 11C19.3 11 9 20.6 9 32.4C9 44.2 19.3 53.5 32 53.5C37.4 53.5 40.5 50.8 40.5 47.5C40.5 45.2 39.2 43.8 39.2 42.2C39.2 40.2 41 38.8 43.2 38.8H47.2C52.1 38.8 55 35.6 55 30.8C55 19.8 44.7 11 32 11Z"
        fill="url(#clay-wood)"
      />
      {/* Thumb Hole */}
      <circle cx="44" cy="30.5" r="4.2" fill="#FFFFFF" />
      {/* Clay Paint Dabs */}
      <circle cx="21" cy="25" r="4.3" fill="#EF4444" />
      <circle cx="31" cy="19.5" r="4.3" fill="#FACC15" />
      <circle cx="42" cy="21" r="4.2" fill="#3B82F6" />
      <circle cx="19" cy="36.5" r="4.3" fill="#22C55E" />
      <circle cx="29" cy="44" r="4.2" fill="#A855F7" />
    </svg>
  );
}

/**
 * Puffy 3D Clay Flame (Current Streak)
 */
export function ClayFlame({ size = 34, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-flame-out" cx="40%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#FDBA74" />
          <stop offset="52%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </radialGradient>
        <radialGradient id="clay-flame-in" cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
      </defs>
      <path
        d="M25.5 6C25.5 6 36.5 14.2 36.5 26.5C36.5 34.8 30.8 41 23.8 41C16.8 41 11.5 35 11.5 27.6C11.5 21.8 14.8 17.5 17 15.2C17 18.8 19.2 20.5 19.2 20.5C19.2 20.5 18.8 12.2 25.5 6Z"
        fill="url(#clay-flame-out)"
      />
      <path
        d="M24 20.5C24 20.5 30 25.2 30 31.2C30 35.6 27.2 38.6 23.8 38.6C20.4 38.6 17.8 35.6 17.8 31.6C17.8 27.4 20.8 23.8 24 20.5Z"
        fill="url(#clay-flame-in)"
      />
    </svg>
  );
}

/**
 * Puffy 3D Clay Medal Ribbon (Badges Earned)
 */
export function ClayMedal({ size = 34, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-medal-gold" cx="32%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F5B324" />
          <stop offset="100%" stopColor="#C97C10" />
        </radialGradient>
      </defs>
      {/* Ribbons */}
      <path d="M16 28L12 42L19 38.5L23 42L24 29Z" fill="#EF5350" />
      <path d="M32 28L36 42L29 38.5L25 42L24 29Z" fill="#D93838" />
      {/* Gold Coin Disc */}
      <circle cx="24" cy="20" r="13" fill="url(#clay-medal-gold)" />
      <path
        d="M24 12.5L26.3 17.1L31.4 17.8L27.7 21.4L28.6 26.5L24 24.1L19.4 26.5L20.3 21.4L16.6 17.8L21.7 17.1L24 12.5Z"
        fill="#FFFBEB"
      />
    </svg>
  );
}

/**
 * Puffy 3D Clay Gold Coin
 */
export function ClayCoin({ size = 24, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-coin-g" cx="30%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="18" r="15" fill="url(#clay-coin-g)" />
      <circle cx="18" cy="18" r="10.2" stroke="#FEF9C3" strokeWidth="2.2" strokeOpacity="0.85" />
      <path
        d="M18 11.8L19.8 15.5L23.8 16.1L20.9 18.9L21.6 22.9L18 21L14.4 22.9L15.1 18.9L12.2 16.1L16.2 15.5L18 11.8Z"
        fill="#FFFBEB"
      />
    </svg>
  );
}

/**
 * Puffy 3D Clay Golden Trophy Cup
 */
export function ClayTrophy({ size = 32, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-trophy-g" cx="32%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="52%" stopColor="#F9B826" />
          <stop offset="100%" stopColor="#CA7D12" />
        </radialGradient>
      </defs>
      <path d="M12 13H8C8 20 11.5 24 16 24.5" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 13H40C40 20 36.5 24 32 24.5" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 10H35V20C35 26.6 30 31.5 24 31.5C18 31.5 13 26.6 13 20V10Z" fill="url(#clay-trophy-g)" />
      <rect x="21" y="30.5" width="6" height="6.5" rx="2" fill="#D97706" />
      <rect x="14.5" y="36" width="19" height="5.5" rx="2.75" fill="url(#clay-trophy-g)" />
      <ellipse cx="20" cy="16" rx="2.4" ry="4.2" fill="#FFFFFF" fillOpacity="0.4" />
    </svg>
  );
}

/**
 * Puffy 3D Clay Baby Footprint (First Steps Badge)
 */
export function ClayFootprint({ size = 40, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="clay-foot-w" cx="32%" cy="26%" r="76%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </radialGradient>
      </defs>
      <circle cx="15.5" cy="14" r="3.4" fill="url(#clay-foot-w)" />
      <circle cx="22.5" cy="11.5" r="3.2" fill="url(#clay-foot-w)" />
      <circle cx="29" cy="13.5" r="2.8" fill="url(#clay-foot-w)" />
      <circle cx="34" cy="17.8" r="2.4" fill="url(#clay-foot-w)" />
      <path
        d="M17.5 21.5C21.8 18.5 28.2 19.5 30.8 24C33 27.8 30.5 32.5 28.5 35.8C26.7 38.8 22.8 40.5 19.5 38.8C16.2 37.1 15.8 33.4 16.2 30C16.5 26.8 14.5 23.6 17.5 21.5Z"
        fill="url(#clay-foot-w)"
      />
    </svg>
  );
}

/**
 * Puffy 3D Clay Pink Gift Box with Purple Ribbon (Weekly Challenge)
 */
export function ClayGiftBox({ size = 48, className = '' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="gift-pink" cx="30%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="55%" stopColor="#F472B6" />
          <stop offset="100%" stopColor="#DB2777" />
        </radialGradient>
        <radialGradient id="gift-ribbon" cx="32%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="55%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </radialGradient>
      </defs>
      {/* Box Base */}
      <rect x="13" y="27" width="38" height="27" rx="8" fill="url(#gift-pink)" />
      {/* Box Lid */}
      <rect x="10" y="19" width="44" height="12" rx="6" fill="url(#gift-pink)" />
      {/* Vertical Ribbon */}
      <rect x="27.5" y="19" width="9" height="35" rx="3" fill="url(#gift-ribbon)" />
      {/* Bow Loops */}
      <ellipse cx="24" cy="15.5" rx="7.5" ry="5" fill="url(#gift-ribbon)" transform="rotate(-18 24 15.5)" />
      <ellipse cx="40" cy="15.5" rx="7.5" ry="5" fill="url(#gift-ribbon)" transform="rotate(18 40 15.5)" />
      <circle cx="32" cy="18.5" r="4.2" fill="#A78BFA" />
    </svg>
  );
}

/**
 * Individual Sculpted 3D Clay Shape for Interactive Math & Shape Quizzes
 */
export function ClaySingleShape({
  shape,
  size = 76,
}: {
  shape: 'circle' | 'triangle' | 'square' | 'star';
  size?: number;
}) {
  if (shape === 'star') {
    return <ClaySmilingStar size={size} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 76 76" fill="none" aria-label={shape}>
      <defs>
        <radialGradient id="s-blue" cx="30%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#5BB6F5" />
          <stop offset="100%" stopColor="#2F7BC4" />
        </radialGradient>
        <radialGradient id="s-pink" cx="35%" cy="22%" r="76%">
          <stop offset="0%" stopColor="#FBCFE8" />
          <stop offset="55%" stopColor="#F479A8" />
          <stop offset="100%" stopColor="#C43D75" />
        </radialGradient>
        <radialGradient id="s-orange" cx="30%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="55%" stopColor="#FB9247" />
          <stop offset="100%" stopColor="#D35D1B" />
        </radialGradient>
      </defs>

      {shape === 'circle' && (
        <>
          <circle cx="38" cy="38" r="28" fill="url(#s-blue)" />
          <ellipse cx="29" cy="26" rx="9" ry="5" fill="#FFFFFF" fillOpacity="0.45" transform="rotate(-24 29 26)" />
        </>
      )}

      {shape === 'triangle' && (
        <>
          <path
            d="M34.2 12.6C35.9 9.5 40.1 9.5 41.8 12.6L64.8 55.2C66.4 58.2 64.2 62 60.8 62H15.2C11.8 62 9.6 58.2 11.2 55.2L34.2 12.6Z"
            fill="url(#s-pink)"
          />
          <ellipse cx="37" cy="26" rx="5.5" ry="3.4" fill="#FFFFFF" fillOpacity="0.38" />
        </>
      )}

      {shape === 'square' && (
        <>
          <rect x="13" y="13" width="50" height="50" rx="14" fill="url(#s-orange)" />
          <rect x="21" y="20" width="18" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.42" />
        </>
      )}
    </svg>
  );
}
