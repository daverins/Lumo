import { useEffect, useState } from 'react';
import { ExternalLink, GraduationCap, ShieldCheck, X } from 'lucide-react';
import { isSafeSponsorHttpsUrl, isSafeSponsorPosterUrl } from '../services/sponsorService';
import { SponsorProgram } from '../types/lumo';

interface SponsorDetailModalProps {
  sponsor: SponsorProgram | null;
  onClose: () => void;
}

export function SponsorDetailModal({ sponsor, onClose }: SponsorDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [sponsor?.id, sponsor?.posterUrl]);

  useEffect(() => {
    if (!sponsor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sponsor, onClose]);

  if (!sponsor) return null;

  const hasValidHref = isSafeSponsorHttpsUrl(sponsor.ctaUrl);
  const hasSafePoster = isSafeSponsorPosterUrl(sponsor.posterUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${sponsor.schoolName} — ${sponsor.programTitle}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/62 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="clay-card w-full max-w-[660px] max-h-[88dvh] overflow-y-auto p-4 sm:p-6 flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-ink-muted flex flex-wrap items-center gap-2">
              <span>Sponsor Partner Program</span>
              <span aria-hidden="true">·</span>
              <span>{sponsor.gradeRange}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1 leading-tight">
              {sponsor.programTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close school program details"
            className="w-10 h-10 rounded-full clay-btn-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-5 items-stretch">
          <div className="w-full max-w-[240px] mx-auto sm:max-w-none aspect-[3/4] rounded-[22px] overflow-hidden border border-white/20 bg-[#132415] shrink-0">
            {!imgFailed && hasSafePoster ? (
              <img
                src={sponsor.posterUrl}
                alt={`${sponsor.schoolName} cover poster`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#28421B] via-[#152817] to-[#0D1A0E] flex flex-col items-center justify-center gap-3 p-5 text-center">
                <div className="w-12 h-12 rounded-[16px] bg-white/10 border border-white/20 flex items-center justify-center text-[#DDF59C]">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="font-display text-sm font-bold text-ink">
                  {sponsor.schoolName}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4 min-w-0">
            <div className="flex flex-col gap-3">
              <div>
                <div className="text-xs font-semibold text-purple-clay">{sponsor.schoolName}</div>
                <p className="text-sm sm:text-[15px] text-ink/92 leading-relaxed mt-2">
                  {sponsor.tagline}
                </p>
              </div>

              <div className="pt-3 border-t border-white/12 flex items-start gap-2.5 text-xs text-ink-muted">
                <ShieldCheck className="w-4 h-4 text-emerald-clay shrink-0 mt-0.5" />
                <span>
                  Grown-up gate: external school links open in a separate browser tab so kids never lose their Lumo quest progress.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {hasValidHref && (
                <a
                  href={sponsor.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="clay-btn-amber px-5 py-2.5 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>{sponsor.ctaLabel}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="clay-btn-white px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Lumo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
