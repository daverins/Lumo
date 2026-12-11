import { useEffect, useRef, useState } from 'react';

const TRAIL_COUNT = 6;
const ATTRACT_IDLE_MS = 3200;
const DESKTOP_FIREFLY_SIZE = 54;
const MOBILE_FIREFLY_SIZE = 42;
const DESKTOP_REDUCED_SIZE = 48;
const MOBILE_REDUCED_SIZE = 38;

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function LumoFireflyMascot({
  size = DESKTOP_FIREFLY_SIZE,
  boosted = false,
  reducedMotion = false,
}: {
  size?: number;
  boosted?: boolean;
  reducedMotion?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className="overflow-visible select-none"
    >
      <defs>
        <radialGradient id="lumo-ambient-aura" cx="50%" cy="68%" r="50%">
          <stop offset="0%" stopColor="#ECFF88" stopOpacity="0.62" />
          <stop offset="48%" stopColor="#A6E23C" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#74B826" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="lumo-head-grad" cx="38%" cy="24%" r="72%">
          <stop offset="0%" stopColor="#2B4652" />
          <stop offset="45%" stopColor="#162730" />
          <stop offset="100%" stopColor="#091318" />
        </radialGradient>

        <radialGradient id="lumo-iris-grad" cx="50%" cy="68%" r="62%">
          <stop offset="0%" stopColor="#E4FF80" />
          <stop offset="48%" stopColor="#6CE044" />
          <stop offset="86%" stopColor="#266E24" />
          <stop offset="100%" stopColor="#0F2A14" />
        </radialGradient>

        <radialGradient id="lumo-lantern-grad" cx="46%" cy="38%" r="66%">
          <stop offset="0%" stopColor="#FFFFD4" />
          <stop offset="42%" stopColor="#E6FF6B" />
          <stop offset="78%" stopColor="#A5DC2E" />
          <stop offset="100%" stopColor="#5D9A1B" />
        </radialGradient>

        <linearGradient id="lumo-wing-left-grad" x1="100%" y1="50%" x2="4%" y2="30%">
          <stop offset="0%" stopColor="#B8FF9E" stopOpacity="0.64" />
          <stop offset="55%" stopColor="#7BD89E" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#9EE6C0" stopOpacity="0.24" />
        </linearGradient>

        <linearGradient id="lumo-wing-right-grad" x1="0%" y1="50%" x2="96%" y2="30%">
          <stop offset="0%" stopColor="#B8FF9E" stopOpacity="0.64" />
          <stop offset="55%" stopColor="#7BD89E" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#9EE6C0" stopOpacity="0.24" />
        </linearGradient>

        <radialGradient id="lumo-antenna-tip" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#F4FFAE" />
          <stop offset="65%" stopColor="#9BE04D" />
          <stop offset="100%" stopColor="#4F8A24" />
        </radialGradient>
      </defs>

      {/* Soft Bioluminescent Glow Halo behind the Firefly */}
      <circle
        cx="64"
        cy="88"
        r={boosted ? 48 : 40}
        fill="url(#lumo-ambient-aura)"
        className={reducedMotion ? '' : boosted ? 'firefly-lantern-boost' : 'firefly-lantern-pulse'}
      />

      {/* Left Wing Pair (Articulated Pivot) */}
      <g
        style={{ transformOrigin: '52px 68px' }}
        className={
          reducedMotion
            ? ''
            : boosted
              ? 'firefly-wing-left-fast'
              : 'firefly-wing-left'
        }
      >
        {/* Upper Left Wing */}
        <path
          d="M52 67 C34 52 14 48 11 58 C8 68 23 80 48 76 Z"
          fill="url(#lumo-wing-left-grad)"
          stroke="#C2FFA8"
          strokeOpacity="0.58"
          strokeWidth="1.2"
        />
        {/* Lower Left Hind Wing */}
        <path
          d="M52 74 C36 74 22 81 24 89 C26 96 42 93 53 82 Z"
          fill="url(#lumo-wing-left-grad)"
          stroke="#B5F59F"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {/* Delicate Wing Veins */}
        <path
          d="M49 70 C36 64 25 60 16 59 M46 72 C35 71 26 70 20 69 M48 76 C39 80 32 84 28 87"
          stroke="#DCFFB8"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </g>

      {/* Right Wing Pair (Articulated Pivot) */}
      <g
        style={{ transformOrigin: '76px 68px' }}
        className={
          reducedMotion
            ? ''
            : boosted
              ? 'firefly-wing-right-fast'
              : 'firefly-wing-right'
        }
      >
        {/* Upper Right Wing */}
        <path
          d="M76 67 C94 52 114 48 117 58 C120 68 105 80 80 76 Z"
          fill="url(#lumo-wing-right-grad)"
          stroke="#C2FFA8"
          strokeOpacity="0.58"
          strokeWidth="1.2"
        />
        {/* Lower Right Hind Wing */}
        <path
          d="M76 74 C92 74 106 81 104 89 C102 96 86 93 75 82 Z"
          fill="url(#lumo-wing-right-grad)"
          stroke="#B5F59F"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        {/* Delicate Wing Veins */}
        <path
          d="M79 70 C92 64 103 60 112 59 M82 72 C93 71 102 70 108 69 M80 76 C89 80 96 84 100 87"
          stroke="#DCFFB8"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </g>

      {/* Curved Antennae with Glowing Lime Tips */}
      <g
        style={{ transformOrigin: '64px 40px' }}
        className={reducedMotion ? '' : 'firefly-antennae-sway'}
      >
        <path
          d="M56 39 C51 28 45 24 39 23"
          stroke="#192F38"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <ellipse cx="38" cy="22.5" rx="4.2" ry="2.6" transform="rotate(-18 38 22.5)" fill="url(#lumo-antenna-tip)" />

        <path
          d="M68 38 C71 26 75 20 81 17"
          stroke="#192F38"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <ellipse cx="82.5" cy="16.5" rx="4.4" ry="2.7" transform="rotate(-32 82.5 16.5)" fill="url(#lumo-antenna-tip)" />
      </g>

      {/* Glowing Bioluminescent Lantern Abdomen */}
      <g className={reducedMotion ? '' : 'firefly-lantern-belly'}>
        <ellipse cx="64" cy="94" rx="16.5" ry="15.5" fill="url(#lumo-lantern-grad)" />
        <ellipse cx="62" cy="91" rx="10.5" ry="8.5" fill="#FFFFDA" fillOpacity="0.58" />
        <path
          d="M52 88 C55 83 73 83 76 88"
          stroke="#9CE23A"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>

      {/* Compact Thorax & Cute Stubby Arms */}
      <ellipse cx="64" cy="79" rx="14.5" ry="9" fill="#172A2B" />
      <path
        d="M53 77 C58 80 70 80 75 77"
        stroke="#6FB56B"
        strokeOpacity="0.42"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Left & Right Little Arms */}
      <path
        d="M52 76 C47 80 45 85 48 88 C50 90 54 87 56 82 Z"
        fill="#15262B"
        stroke="#466B5E"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />
      <path
        d="M76 76 C81 80 83 85 80 88 C78 90 74 87 72 82 Z"
        fill="#15262B"
        stroke="#466B5E"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />

      {/* Glossy Rounded Firefly Head */}
      <ellipse cx="64" cy="56" rx="23.5" ry="20.5" fill="url(#lumo-head-grad)" />
      {/* Top Forehead Specular Highlight */}
      <ellipse
        cx="59"
        cy="43"
        rx="11"
        ry="4.2"
        transform="rotate(-8 59 43)"
        fill="#7DA7B8"
        fillOpacity="0.22"
      />
      {/* Gentle Expressive Eyebrows */}
      <path
        d="M46 47 C49 44 54 44 56 46"
        stroke="#4D6F7D"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M72 45 C75 43 79 44 82 47"
        stroke="#4D6F7D"
        strokeWidth="1.35"
        strokeLinecap="round"
      />

      {/* Expressive Big Luminous Green Eyes with Periodic Blink */}
      <g
        style={{ transformOrigin: '64px 59px' }}
        className={reducedMotion ? '' : 'firefly-eye-blink'}
      >
        {/* Left Eye */}
        <ellipse cx="52.5" cy="59.5" rx="8.8" ry="10.2" transform="rotate(-10 52.5 59.5)" fill="#081115" />
        <ellipse cx="52.8" cy="60.2" rx="7.2" ry="8.6" transform="rotate(-10 52.8 60.2)" fill="url(#lumo-iris-grad)" />
        <ellipse cx="53.6" cy="58.6" rx="4.7" ry="6.1" transform="rotate(-10 53.6 58.6)" fill="#071014" />
        <circle cx="51.2" cy="54.8" r="2.2" fill="#FFFFFF" />
        <circle cx="55.8" cy="63.2" r="0.9" fill="#E8FFAA" fillOpacity="0.85" />

        {/* Right Eye */}
        <ellipse cx="75.5" cy="58.2" rx="8.8" ry="10.2" transform="rotate(10 75.5 58.2)" fill="#081115" />
        <ellipse cx="75.2" cy="58.9" rx="7.2" ry="8.6" transform="rotate(10 75.2 58.9)" fill="url(#lumo-iris-grad)" />
        <ellipse cx="74.4" cy="57.3" rx="4.7" ry="6.1" transform="rotate(10 74.4 57.3)" fill="#071014" />
        <circle cx="72.5" cy="53.8" r="2.2" fill="#FFFFFF" />
        <circle cx="77.2" cy="62.0" r="0.9" fill="#E8FFAA" fillOpacity="0.85" />
      </g>

      {/* Cute Warm Smile */}
      <path
        d="M59.8 67.5 C62.2 70.3 66.2 70.3 68.5 67.4"
        stroke="#060D11"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LumoCursorFirefly() {
  const spriteRef = useRef<HTMLDivElement | null>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true
  );
  const [boosted, setBoosted] = useState(false);

  const spriteSize = isDesktop ? DESKTOP_FIREFLY_SIZE : MOBILE_FIREFLY_SIZE;
  const reducedSize = isDesktop ? DESKTOP_REDUCED_SIZE : MOBILE_REDUCED_SIZE;
  const spriteSizeRef = useRef(spriteSize);
  spriteSizeRef.current = spriteSize;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 640px)');
    const syncMotion = () => setReducedMotion(motionQuery.matches);
    const syncDesktop = () => setIsDesktop(desktopQuery.matches);
    syncMotion();
    syncDesktop();
    motionQuery.addEventListener('change', syncMotion);
    desktopQuery.addEventListener('change', syncDesktop);
    return () => {
      motionQuery.removeEventListener('change', syncMotion);
      desktopQuery.removeEventListener('change', syncDesktop);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || reducedMotion) return;

    const getViewport = () => ({
      w: window.innerWidth,
      h: window.innerHeight,
    });

    const initialVp = getViewport();
    const state = {
      x: Math.max(60, initialVp.w * 0.72),
      y: Math.max(76, initialVp.h * 0.24),
      vx: 0,
      vy: 0,
      angle: 0,
      phase: 0.6,
      attractedUntil: 0,
      targetX: initialVp.w * 0.72,
      targetY: initialVp.h * 0.24,
      lastTrailAt: 0,
      nextTrailIdx: 0,
    };

    if (spriteRef.current) {
      const initialHalf = spriteSizeRef.current / 2;
      spriteRef.current.style.transform = `translate3d(${(state.x - initialHalf).toFixed(2)}px, ${(state.y - initialHalf).toFixed(2)}px, 0)`;
    }

    const trails: TrailParticle[] = Array.from({ length: TRAIL_COUNT }, () => ({
      x: state.x,
      y: state.y,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 5,
    }));

    let boostTimeout: number | null = null;
    const triggerBoost = (durationMs = 700) => {
      setBoosted(true);
      if (boostTimeout !== null) window.clearTimeout(boostTimeout);
      boostTimeout = window.setTimeout(() => {
        boostTimeout = null;
        setBoosted(false);
      }, durationMs);
    };

    const spawnTrail = (x: number, y: number, strong = false) => {
      const size = spriteSizeRef.current;
      const p = trails[state.nextTrailIdx];
      state.nextTrailIdx = (state.nextTrailIdx + 1) % TRAIL_COUNT;
      p.x = x + (Math.random() - 0.5) * (size * 0.14);
      p.y = y + size * 0.22 + (Math.random() - 0.5) * (size * 0.11);
      p.vx = (Math.random() - 0.5) * (strong ? 22 : 10);
      p.vy = (Math.random() - 0.5) * 12 + 6;
      p.maxLife = strong ? 0.9 : 0.72;
      p.life = p.maxLife;
      p.size = strong ? 6 : 4 + Math.random() * 1.8;
    };

    const steerToPointer = (clientX: number, clientY: number, isTap: boolean) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
      ) {
        return;
      }
      const { w, h } = getViewport();
      const size = spriteSizeRef.current;
      const pad = Math.round(size * 0.68);
      const offsetX = clientX > w - (size + 44) ? -(size * 0.74) : size * 0.68;
      const offsetY = clientY < 96 ? size * 0.68 : -(size * 0.6);
      state.targetX = clamp(clientX + offsetX, pad, w - pad);
      state.targetY = clamp(clientY + offsetY, pad, h - (size < 48 ? 92 : 98));
      state.attractedUntil = performance.now() + ATTRACT_IDLE_MS;

      if (isTap) {
        triggerBoost(850);
        spawnTrail(state.x, state.y, true);
        spawnTrail(state.x, state.y, true);
      }
    };

    let lastMoveTrack = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastMoveTrack < 65) return;
      lastMoveTrack = now;
      steerToPointer(e.clientX, e.clientY, false);
    };

    const onPointerDown = (e: PointerEvent) => {
      steerToPointer(e.clientX, e.clientY, true);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const { w, h } = getViewport();
      const isAttracted = now < state.attractedUntil;

      let goalX = state.targetX;
      let goalY = state.targetY;

      if (!isAttracted) {
        state.phase += dt * 0.34;
        const marginX = Math.min(110, w * 0.12);
        const minX = marginX;
        const maxX = Math.max(marginX + 80, w - marginX);
        const minY = 74;
        const maxY = Math.max(180, h - 132);

        const normX = 0.5 + 0.44 * Math.sin(state.phase * 1.05) + 0.06 * Math.cos(state.phase * 2.3);
        const normY = 0.46 + 0.36 * Math.sin(state.phase * 0.72 + 1.1) + 0.08 * Math.cos(state.phase * 1.9);

        goalX = minX + (maxX - minX) * clamp(normX, 0.04, 0.96);
        goalY = minY + (maxY - minY) * clamp(normY, 0.05, 0.95);
      }

      const dx = goalX - state.x;
      const dy = goalY - state.y;
      const stiffness = isAttracted ? 4.4 : 1.75;
      const damping = isAttracted ? 0.84 : 0.9;

      state.vx = (state.vx + dx * stiffness * dt) * Math.pow(damping, dt * 60);
      state.vy = (state.vy + dy * stiffness * dt) * Math.pow(damping, dt * 60);

      // Cap velocity so flight stays dreamy and gentle
      const maxSpeed = isAttracted ? 420 : 175;
      const speed = Math.hypot(state.vx, state.vy);
      if (speed > maxSpeed) {
        state.vx = (state.vx / speed) * maxSpeed;
        state.vy = (state.vy / speed) * maxSpeed;
      }

      const size = spriteSizeRef.current;
      const half = size / 2;
      state.x = clamp(state.x + state.vx * dt, half + 8, w - half - 8);
      state.y = clamp(state.y + state.vy * dt, half + 8, h - (size < 48 ? 86 : 90));

      // Gentle vertical hover bob + banking angle
      const bobY = Math.sin(now * 0.0046) * (size * 0.062);
      const targetAngle = clamp(state.vx * 0.065, -16, 16);
      state.angle += (targetAngle - state.angle) * Math.min(1, dt * 7);

      if (spriteRef.current) {
        spriteRef.current.style.transform = `translate3d(${(state.x - half).toFixed(2)}px, ${(state.y - half + bobY).toFixed(2)}px, 0) rotate(${state.angle.toFixed(2)}deg)`;
      }

      // Periodically emit glowing forest dust motes behind tail
      const trailInterval = isAttracted ? 150 : 280;
      if (now - state.lastTrailAt > trailInterval && speed > 14) {
        state.lastTrailAt = now;
        spawnTrail(state.x, state.y, false);
      }

      // Update dust mote pool directly on DOM
      for (let i = 0; i < TRAIL_COUNT; i += 1) {
        const p = trails[i];
        const el = trailRefs.current[i];
        if (!el) continue;
        if (p.life > 0) {
          p.life = Math.max(0, p.life - dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const progress = p.life / p.maxLife;
          const scale = 0.45 + progress * 0.75;
          el.style.opacity = (progress * 0.78).toFixed(3);
          el.style.transform = `translate3d(${(p.x - p.size / 2).toFixed(1)}px, ${(p.y - p.size / 2).toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
        } else {
          el.style.opacity = '0';
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (boostTimeout !== null) window.clearTimeout(boostTimeout);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed top-20 right-6 z-40 opacity-90"
      >
        <LumoFireflyMascot size={reducedSize} reducedMotion />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-40 overflow-hidden"
    >
      {/* Bioluminescent Dust Mote Trail Pool */}
      {Array.from({ length: TRAIL_COUNT }).map((_, idx) => (
        <span
          key={idx}
          ref={(node) => {
            trailRefs.current[idx] = node;
          }}
          className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full opacity-0 will-change-transform"
          style={{
            background:
              'radial-gradient(circle, #FFFFC4 0%, #D4FF58 55%, rgba(151,184,68,0) 100%)',
            boxShadow: '0 0 8px 1.5px rgba(206, 250, 96, 0.52)',
          }}
        />
      ))}

      {/* Roaming Articulated Lumo Firefly Mascot */}
      <div
        ref={spriteRef}
        className="fixed top-0 left-0 w-[42px] h-[42px] sm:w-[54px] sm:h-[54px] will-change-transform drop-shadow-[0_4px_10px_rgba(176,240,72,0.32)]"
      >
        <LumoFireflyMascot size={spriteSize} boosted={boosted} />
      </div>
    </div>
  );
}
