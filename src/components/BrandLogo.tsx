import { GNOSIS_IMAGES } from '../data/lumoData';

interface BrandLogoProps {
  sizeClass?: string;
  alt?: string;
  className?: string;
}

export function BrandLogo({
  sizeClass = 'w-11 h-11 2xl:w-12 2xl:h-12',
  alt = 'Lumo brand logo',
  className = '',
}: BrandLogoProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${sizeClass} ${className}`}
    >
      {/* Soft Static Bioluminescent Glow Halo */}
      <span
        aria-hidden="true"
        className="lumo-brand-halo pointer-events-none absolute -inset-1.5 rounded-full bg-[radial-gradient(circle,rgba(196,246,96,0.46)_0%,rgba(140,206,62,0.16)_52%,rgba(140,206,62,0)_76%)]"
      />

      {/* Floating Lumo Firefly Brand Mark (Transparent Background, Unclipped Wings) */}
      <img
        src={GNOSIS_IMAGES.brandLogo}
        alt={alt}
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        className="lumo-brand-emblem relative z-10 w-full h-full object-contain drop-shadow-[0_2px_10px_rgba(166,226,60,0.38)]"
      />
    </span>
  );
}
