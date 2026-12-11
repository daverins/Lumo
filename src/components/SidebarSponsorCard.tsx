import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import { isSafeSponsorPosterUrl } from '../services/sponsorService';
import { SponsorProgram } from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';

interface SidebarSponsorCardProps {
  sponsors: SponsorProgram[];
  loading?: boolean;
  onSelectSponsor: (sponsor: SponsorProgram) => void;
  previewOnly?: boolean;
}

const ROTATE_INTERVAL_MS = 6000;

export function SidebarSponsorCard({
  sponsors,
  loading = false,
  onSelectSponsor,
  previewOnly = false,
}: SidebarSponsorCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const count = sponsors.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const current = count > 0 ? sponsors[safeIndex] : null;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (count <= 1 || isPaused || prefersReducedMotion || previewOnly) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, isPaused, prefersReducedMotion, previewOnly]);

  if (loading && !current) {
    return (
      <div
        aria-label="Loading sponsor programs"
        className="w-full h-[272px] 2xl:h-[296px] shrink-0 rounded-[24px] border-2 border-[#B6DA5E]/35 bg-[#0D1A0F]/68 p-3 flex flex-col justify-between"
      >
        <div className="h-3.5 w-24 rounded bg-white/12 animate-pulse" />
        <div className="flex flex-col gap-1.5">
          <div className="h-3 w-28 rounded bg-white/12 animate-pulse" />
          <div className="h-4 w-40 rounded bg-white/16 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!current) {
    return null;
  }

  const hasSafePoster = isSafeSponsorPosterUrl(current.posterUrl);
  const imageKey = `${current.id}:${current.posterUrl}`;
  const showFallback = !hasSafePoster || Boolean(brokenImages[imageKey]);
  const slideText = `${String(safeIndex + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;

  return (
    <section
      aria-label="Featured partner school programs"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="group/card relative w-full h-[272px] 2xl:h-[296px] shrink-0 rounded-[24px] overflow-hidden border-2 border-[#B6DA5E]/75 bg-[#0D1A0F] shadow-[0_12px_28px_rgba(0,0,0,0.34)] flex flex-col justify-between p-3 transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Full-Bleed Carousel Background Poster Image */}
      {!showFallback ? (
        <img
          key={imageKey}
          src={current.posterUrl}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBrokenImages((prev) => ({ ...prev, [imageKey]: true }))}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-300 group-hover/card:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#28421B] via-[#152817] to-[#0D1A0E] flex flex-col items-center justify-center gap-2 p-4 text-center"
        >
          <div className="w-11 h-11 rounded-[16px] bg-white/10 border border-white/20 flex items-center justify-center text-[#DDF59C]">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-display text-xs font-bold text-ink line-clamp-2">
            {current.schoolName}
          </span>
        </div>
      )}

      {/* Top & Bottom Contrast Gradient Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#050C06]/86 via-[#050C06]/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#050C06]/96 via-[#050C06]/68 to-transparent"
      />

      {/* Subtle Inner Frame Highlight Over Cover Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] rounded-[22px] ring-1 ring-inset ring-[#DDF59C]/25"
      />

      {/* Full-Card Interactive Click Overlay */}
      <button
        type="button"
        onClick={() => {
          playPixelClick();
          onSelectSponsor(current);
        }}
        aria-label={`${current.schoolName} — ${current.programTitle}. ${current.ctaLabel}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C6EA72]"
      />

      {/* Top Header Metadata */}
      <div className="relative z-20 pointer-events-none flex items-center justify-between gap-2 text-[11px] font-semibold text-white/92 drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
        <span className="truncate">Sponsor Partners</span>
        {count > 1 && (
          <span className="font-mono tabular-nums text-white/95 shrink-0">{slideText}</span>
        )}
      </div>

      {/* Bottom Program Details + Carousel Slide Selector */}
      <div className="relative z-20 pointer-events-none flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <div className="text-[11px] font-semibold text-[#DDF59C] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
            {current.schoolName}
          </div>
          <div className="font-display text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
            {current.programTitle}
          </div>
          <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/88">
            <span className="truncate">{current.gradeRange}</span>
            <span className="inline-flex items-center gap-0.5 text-[#FFE49B] shrink-0 group-hover/card:translate-x-0.5 transition-transform">
              <span>{current.ctaLabel}</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {count > 1 && (
          <div className="pointer-events-auto flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              aria-label="Previous sponsor partner"
              onClick={(e) => {
                e.stopPropagation();
                playPixelClick();
                setActiveIndex((safeIndex - 1 + count) % count);
              }}
              className="w-6 h-6 rounded-full bg-[#050C06]/65 border border-white/25 text-white/90 hover:text-white hover:border-[#B6DA5E]/75 hover:bg-[#0B170D]/90 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>

            <div
              role="tablist"
              aria-label="Choose sponsor slide"
              className="flex items-center justify-center gap-1.5 min-w-0"
            >
              {sponsors.map((item, index) => {
                const active = index === safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show ${item.schoolName}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playPixelClick();
                      setActiveIndex(index);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      active
                        ? 'w-5 bg-[#B6DA5E]'
                        : 'w-1.5 bg-white/35 hover:bg-white/65'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Next sponsor partner"
              onClick={(e) => {
                e.stopPropagation();
                playPixelClick();
                setActiveIndex((safeIndex + 1) % count);
              }}
              className="w-6 h-6 rounded-full bg-[#050C06]/65 border border-white/25 text-white/90 hover:text-white hover:border-[#B6DA5E]/75 hover:bg-[#0B170D]/90 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
