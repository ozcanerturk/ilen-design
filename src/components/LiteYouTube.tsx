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
          {
            webp: `https://i.ytimg.com/vi_webp/${videoId}/maxresdefault.webp`,
            jpg: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
          },
          {
            jpg: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          },
          {
            jpg: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
          },
        ];
      }

      if (thumbnailQuality === 'mq') {
        return [
          {
            jpg: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
          },
          {
            jpg: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          },
        ];
      }

      return [
        {
          jpg: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        },
        {
          jpg: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        },
      ];
    },
    [thumbnailQuality, videoId],
  );
  const activeThumbnail = thumbnails[thumbnailIndex] ?? thumbnails[thumbnails.length - 1];

  useEffect(() => {
    setThumbnailIndex(0);
  }, [videoId]);

  return (
    <div 
      className={`relative cursor-pointer group w-full h-full bg-stone-900 ${className}`}
      onClick={(e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsLoaded(true);
      }}
    >
      {!isLoaded ? (
        <>
          <picture>
            {activeThumbnail.webp ? <source type="image/webp" srcSet={activeThumbnail.webp} /> : null}
            <img
              src={activeThumbnail.jpg}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
              onError={() => {
                setThumbnailIndex((currentIndex) => Math.min(currentIndex + 1, thumbnails.length - 1));
              }}
            />
          </picture>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-12 bg-black/80 rounded-xl flex items-center justify-center group-hover:bg-red-600 transition-colors duration-300 shadow-xl">
              <Play className="w-6 h-6 text-white fill-white" />
            </div>
          </div>
        </>
      ) : (
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0`}
          title={title}
          className="absolute inset-0 w-full h-full"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </div>
  );
}
