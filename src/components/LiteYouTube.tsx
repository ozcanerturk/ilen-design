import React, { useState } from 'react';
import { Play } from 'lucide-react';

interface LiteYouTubeProps {
  videoId: string;
  title?: string;
  className?: string;
}

export default function LiteYouTube({ videoId, title = "YouTube Video", className = "" }: LiteYouTubeProps) {
  const [isLoaded, setIsLoaded] = useState(false);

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
            <source type="image/webp" srcSet={`https://i.ytimg.com/vi_webp/${videoId}/maxresdefault.webp`} />
            <img
              src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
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
