import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { BUDDY_AURAS, getBuddyPreset, GNOSIS_IMAGES } from '../data/lumoData';
import { BuddyAuraId, BuddyCharmId, BuddyOutfitId, CharacterStyle } from '../types/lumo';
import { playPixelClick } from '../utils/pixelAudio';
import { ClayBeaker, ClayPalette, ClaySmilingStar, ClayTrophy } from './ClayArtIcons';

interface ClayCharacterStageProps {
  characterStyle?: CharacterStyle;
  outfitId?: BuddyOutfitId;
  charm?: BuddyCharmId;
  aura?: BuddyAuraId;
  soundEnabled?: boolean;
  paused?: boolean;
  displayMode?: 'video' | 'pose';
  onPlayVideo?: () => void;
  onToggleSound?: () => void;
  className?: string;
}

function renderCharm(charm: BuddyCharmId) {
  switch (charm) {
    case 'star':
      return <ClaySmilingStar size={50} />;
    case 'trophy':
      return <ClayTrophy size={44} />;
    case 'beaker':
      return <ClayBeaker size={44} />;
    case 'palette':
      return <ClayPalette size={44} />;
    case 'none':
    default:
      return null;
  }
}

export function ClayCharacterStage({
  characterStyle = 'girl',
  outfitId = 'girl-sit',
  charm = 'star',
  aura = 'lavender',
  soundEnabled = true,
  paused = false,
  displayMode = 'video',
  onPlayVideo,
  onToggleSound,
  className = '',
}: ClayCharacterStageProps) {
  const activePreset = getBuddyPreset(outfitId, characterStyle);
  const auraConfig = BUDDY_AURAS.find((item) => item.id === aura) ?? BUDDY_AURAS[0];
  const videoSrc =
    characterStyle === 'boy' ? GNOSIS_IMAGES.boyBuddyVideo : GNOSIS_IMAGES.girlBuddyVideo;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userActivatedPlaybackRef = useRef(false);
  const [isVideoMuted, setIsVideoMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [poseImageFailed, setPoseImageFailed] = useState(false);

  const showingPose = displayMode === 'pose' || videoFailed;

  // Reset error state whenever switching between Girl and Boy reference videos
  useEffect(() => {
    setVideoFailed(false);
  }, [videoSrc]);

  // Reset image error state whenever the selected pose changes
  useEffect(() => {
    setPoseImageFailed(false);
  }, [activePreset.image]);

  // Mute video automatically when global app sound is muted
  useEffect(() => {
    if (!soundEnabled) {
      setIsVideoMuted(true);
    }
  }, [soundEnabled]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isVideoMuted || !soundEnabled;
  }, [isVideoMuted, soundEnabled, videoSrc]);

  // Pause video immediately when previewing a pose or when a modal opens; otherwise coordinate playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (paused || displayMode === 'pose') {
      video.pause();
      return;
    }

    if (prefersReducedMotion && !userActivatedPlaybackRef.current) {
      video.pause();
      return;
    }

    void video.play().catch(() => {
      // Browser autoplay restriction fallback — user can still tap Sound or Replay
    });
  }, [paused, displayMode, videoFailed, videoSrc]);

  const handleToggleSound = () => {
    playPixelClick();
    const video = videoRef.current;
    const nextMuted = !isVideoMuted;
    setIsVideoMuted(nextMuted);
    if (!nextMuted && !soundEnabled) {
      onToggleSound?.();
    }
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted) {
        userActivatedPlaybackRef.current = true;
        void video.play().catch(() => {});
      }
    }
  };

  const handleReplay = () => {
    playPixelClick();
    const video = videoRef.current;
    userActivatedPlaybackRef.current = true;
    setIsVideoMuted(false);
    if (!soundEnabled) {
      onToggleSound?.();
    }
    if (video) {
      video.currentTime = 0;
      video.muted = false;
      void video.play().catch(() => {});
    }
  };

  const handleResumeVideo = () => {
    playPixelClick();
    userActivatedPlaybackRef.current = true;
    onPlayVideo?.();
    const video = videoRef.current;
    if (video && !videoFailed) {
      video.muted = isVideoMuted || !soundEnabled;
      void video.play().catch(() => {});
    }
  };

  const charmNode = renderCharm(charm);
  const effectiveMuted = isVideoMuted || !soundEnabled;

  return (
    <div
      className={`relative select-none overflow-hidden rounded-[28px] border-[1.5px] ${auraConfig.frameClass} ${className}`}
    >
      {/* Layer 1: Girl or Boy Reference Video (paused and hidden while previewing a pose) */}
      {!videoFailed && (
        <div
          aria-hidden={showingPose}
          className={`absolute inset-0 pointer-events-none select-none overflow-hidden transition-opacity duration-200 ${
            showingPose ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <video
            key={videoSrc}
            ref={videoRef}
            src={videoSrc}
            poster={activePreset.image}
            autoPlay={displayMode === 'video'}
            loop
            muted={effectiveMuted}
            playsInline
            preload="auto"
            onError={() => setVideoFailed(true)}
            aria-label={`${characterStyle === 'boy' ? 'Boy' : 'Girl'} explorer welcome video`}
            className="w-full h-full object-cover object-center"
          />
        </div>
      )}

      {/* Layer 2: Full 3D Pose Preview Portrait */}
      <div
        aria-hidden={!showingPose}
        className={`absolute inset-0 pointer-events-none select-none overflow-hidden bg-white transition-opacity duration-200 ${
          showingPose ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {!poseImageFailed ? (
          <img
            key={activePreset.id}
            src={activePreset.image}
            alt={`${activePreset.name} — 3D ${activePreset.style} explorer pose`}
            draggable={false}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setPoseImageFailed(true)}
            className="w-full h-full object-contain object-center bg-white"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#193040] via-[#0F212E] to-[#1D2D17] flex items-center justify-center p-6 text-center">
            <span className="font-display text-base font-bold text-white">{activePreset.name}</span>
          </div>
        )}
      </div>

      {/* Subtle Bottom Scrim for Control & Label Contrast */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t ${
          showingPose
            ? 'from-[#050E07]/78 via-[#050E07]/28 to-transparent'
            : 'from-[#050E07]/70 via-[#050E07]/25 to-transparent'
        }`}
      />

      {/* Static Companion Charm */}
      {charmNode && (
        <div aria-hidden="true" className="pointer-events-none absolute top-3 right-3 z-20">
          {charmNode}
        </div>
      )}

      {/* Stage Footer Controls: Video Mode vs Pose Preview Mode */}
      {!showingPose ? (
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={!effectiveMuted}
            aria-label={effectiveMuted ? 'Unmute buddy video' : 'Mute buddy video'}
            className="min-h-[40px] px-3 py-1.5 rounded-full border border-white/24 bg-[#09150B]/72 hover:bg-[#09150B]/88 backdrop-blur-xl text-white font-display text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
          >
            {effectiveMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                <span>Sound Off</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-[#D9F58C] shrink-0" strokeWidth={2.4} />
                <span>Sound On</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay buddy video with sound"
            className="min-h-[40px] px-3 py-1.5 rounded-full border border-white/24 bg-[#09150B]/72 hover:bg-[#09150B]/88 backdrop-blur-xl text-white font-display text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
            <span>Replay</span>
          </button>
        </div>
      ) : (
        <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2.5">
          {!videoFailed && onPlayVideo ? (
            <button
              type="button"
              onClick={handleResumeVideo}
              aria-label="Play buddy welcome video"
              className="min-h-[40px] px-3.5 py-1.5 rounded-full border border-white/24 bg-[#09150B]/74 hover:bg-[#09150B]/90 backdrop-blur-xl text-white font-display text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6EA72]"
            >
              <Play className="w-3.5 h-3.5 text-[#D9F58C] fill-current shrink-0" strokeWidth={2.2} />
              <span>Play Video</span>
            </button>
          ) : (
            <span />
          )}

          <span className="font-display text-xs sm:text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] truncate">
            {activePreset.name}
          </span>
        </div>
      )}
    </div>
  );
}
