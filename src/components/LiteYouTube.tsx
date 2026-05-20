import React, { useEffect, useMemo, useState } from 'react';
import { Play } from './ui/InlineIcons';

interface LiteYouTubeProps {
  videoId: string;
  title?: string;
  className?: string;
  thumbnailQuality?: 'maxres' | 'hq' | 'mq';
  poster?: string;
  /**
   * Render variant for the play affordance:
   * - 'default' (red-on-black pill, used everywhere else)
   * - 'glass' (translucent glassmorphism circle that turns opaque white on hover)
   * - 'youtube' (red YouTube-style play badge)
   */
  playButtonVariant?: 'default' | 'glass' | 'youtube';
  /** Fires when the user clicks the thumbnail to load the iframe. */
  onPlay?: () => void;
}

export default function LiteYouTube({
  videoId,
  title = "YouTube Video",
  className = "",
  thumbnailQuality = 'hq',
  poster,
  playButtonVariant = 'default',
  onPlay,
}: LiteYouTubeProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const thumbnails = useMemo(
    () => {
      if (thumbnailQuality === 'maxres') {
        return [
          `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          `https://img.youtube.com/vi/${videoId}/sddefault.jpg`,
          `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        ];
      }

      if (thumbnailQuality === 'mq') {
        return [
          `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
          `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        ];
      }

      return [
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
      ];
    },
    [thumbnailQuality, videoId],
  );
  const activeThumbnail = poster || (thumbnails[thumbnailIndex] ?? thumbnails[thumbnails.length - 1]);

  useEffect(() => {
    setThumbnailIndex(0);
  }, [thumbnailQuality, videoId]);

  const showNextThumbnail = () => {
    setThumbnailIndex((currentIndex) =>
      currentIndex < thumbnails.length - 1 ? currentIndex + 1 : currentIndex
    );
  };

  return (
    <div
      className={`relative group w-full h-full bg-stone-900 ${className}`}
    >
      {!isLoaded ? (
        <button
          type="button"
          className="absolute inset-0 block h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left"
          aria-label={`${title} videosunu oynat`}
          onClick={(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
            e.preventDefault();
            e.stopPropagation();
            setIsLoaded(true);
            onPlay?.();
          }}
        >
          <img
            src={activeThumbnail}
            alt={title}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out ${
              playButtonVariant === 'glass' || playButtonVariant === 'youtube' ? 'group-hover:scale-[1.04]' : ''
            }`}
            loading="lazy"
            onError={showNextThumbnail}
            onLoad={(event) => {
              const image = event.currentTarget;
              const isLowResolutionFallback =
                activeThumbnail.includes('/maxresdefault.jpg') &&
                image.naturalWidth > 0 &&
                image.naturalWidth <= 120;

              if (isLowResolutionFallback) {
                showNextThumbnail();
              }
            }}
          />
          {playButtonVariant === 'glass' ? (
            <>
              <div className="pointer-events-none absolute inset-0 bg-black/20 transition-colors duration-500 group-hover:bg-black/30" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span
                  aria-hidden
                  className="
                    hero-play-btn__core flex h-16 w-16 items-center justify-center rounded-full
                    bg-white/90
                    shadow-[0_8px_24px_rgba(0,0,0,0.3)]
                    transition-transform duration-300 ease-out
                    group-hover:scale-110
                  "
                >
                  <Play className="hero-play-btn__icon h-5 w-5 translate-x-[2px] text-[#0a261d] fill-[#0a261d]" />
                </span>
              </div>
            </>
          ) : playButtonVariant === 'youtube' ? (
            <>
              <div className="pointer-events-none absolute inset-0 bg-black/25 transition-colors duration-300 group-hover:bg-black/35" />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span
                  aria-hidden
                  className="
                    flex h-11 w-16 items-center justify-center rounded-[12px]
                    bg-[#ff0033]
                    shadow-[0_12px_30px_rgba(0,0,0,0.38)]
                    transition-all duration-300 ease-out
                    group-hover:scale-105 group-hover:bg-[#ff0000]
                    sm:h-12 sm:w-[70px]
                  "
                >
                  <Play className="h-5 w-5 translate-x-[2px] text-white fill-white sm:h-6 sm:w-6" />
                </span>
              </div>
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-12 bg-black/80 rounded-xl flex items-center justify-center group-hover:bg-red-600 transition-colors duration-300 shadow-xl">
                <Play className="w-6 h-6 text-white fill-white" />
              </div>
            </div>
          )}
        </button>
      ) : (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&controls=1&rel=0`}
          title={title}
          className="absolute inset-0 w-full h-full"
          frameBorder="0"
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
    </div>
  );
}
