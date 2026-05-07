import React, { useEffect, useMemo, useState } from 'react';
import { Play } from 'lucide-react';

interface LiteYouTubeProps {
  videoId: string;
  title?: string;
  className?: string;
  thumbnailQuality?: 'maxres' | 'hq' | 'mq';
}

export default function LiteYouTube({
  videoId,
  title = "YouTube Video",
  className = "",
  thumbnailQuality = 'hq',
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
  const activeThumbnail = thumbnails[thumbnailIndex] ?? thumbnails[thumbnails.length - 1];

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
          }}
        >
          <img
            src={activeThumbnail}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover"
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
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-12 bg-black/80 rounded-xl flex items-center justify-center group-hover:bg-red-600 transition-colors duration-300 shadow-xl">
              <Play className="w-6 h-6 text-white fill-white" />
            </div>
          </div>
        </button>
      ) : (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&controls=1&rel=0`}
          title={title}
          className="absolute inset-0 w-full h-full"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
    </div>
  );
}
