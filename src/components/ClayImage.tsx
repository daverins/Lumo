import { useEffect, useState } from 'react';
import {
  ClayBeaker,
  ClayBook,
  ClayGiftBox,
  ClayPalette,
  ClaySmilingStar,
  ClayTrophy,
} from './ClayArtIcons';

interface ClayImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackBgClass?: string;
}

function renderFallbackClay(icon?: string) {
  switch (icon) {
    case 'trophy':
      return <ClayTrophy size={48} />;
    case 'palette':
      return <ClayPalette size={48} />;
    case 'science':
    case 'rocket':
      return <ClayBeaker size={48} />;
    case 'chest':
    case 'gift':
      return <ClayGiftBox size={48} />;
    case 'star':
      return <ClaySmilingStar size={48} />;
    default:
      return <ClayBook size={48} />;
  }
}

export function ClayImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'book',
  fallbackBgClass = 'bg-purple-soft',
}: ClayImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center clay-frame ${fallbackBgClass} ${className}`}
      >
        {renderFallbackClay(fallbackIcon)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`clay-frame ${className}`}
    />
  );
}
