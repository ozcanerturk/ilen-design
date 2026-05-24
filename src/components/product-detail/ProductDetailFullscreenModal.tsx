import React from 'react';
import { ChevronLeft, ChevronRight, X } from '../ui/InlineIcons';
import LiteYouTube from '../LiteYouTube';
import { OptimizedImage } from '../ui/OptimizedImage';
import { extractYoutubeId } from '../../utils/youtube';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import type { ProductDetailMedia } from './types';

type ProductDetailFullscreenModalProps = {
  allMedia: ProductDetailMedia[];
  currentImageIndex: number;
  productImageAlt: string;
  onClose: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSelect: (index: number) => void;
};

export default function ProductDetailFullscreenModal({
  allMedia,
  currentImageIndex,
  productImageAlt,
  onClose,
  onNext,
  onPrevious,
  onSelect,
}: ProductDetailFullscreenModalProps) {
  const handleKeyDown = React.useCallback(
    (event: KeyboardEvent) => {
      if (allMedia.length <= 1) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrevious();
      }
    },
    [allMedia.length, onNext, onPrevious]
  );

  const modalRef = useModalAccessibility<HTMLDivElement>({
    enabled: allMedia.length > 0,
    onClose,
    onKeyDown: handleKeyDown,
  });

  if (allMedia.length === 0) return null;

  const activeMedia = allMedia[currentImageIndex];

  return (
    <div
      ref={modalRef}
      className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center backdrop-blur-sm transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-label="Ürün görsel galerisi"
      tabIndex={-1}
    >
      <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/80 to-transparent pointer-events-none z-[105]"></div>

      <button
        onClick={onClose}
        className="absolute top-6 right-6 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white/90 hover:text-white transition-all z-[110] shadow-xl"
        title="Kapat"
        aria-label="Galeriyi kapat"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="absolute top-6 left-6 text-white/70 font-sans text-sm tracking-widest z-[110] bg-black/50 px-4 py-2 rounded-full backdrop-blur-sm">
        {currentImageIndex + 1} / {allMedia.length}
      </div>

      {allMedia.length > 1 && (
        <>
          <button
            onClick={(event) => { event.stopPropagation(); onPrevious(); }}
            className="absolute left-4 md:left-10 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[110] shadow-xl"
            aria-label="Önceki görsel"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={(event) => { event.stopPropagation(); onNext(); }}
            className="absolute right-4 md:right-10 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[110] shadow-xl"
            aria-label="Sonraki görsel"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </>
      )}

      <div className="relative w-full flex-1 flex items-center justify-center p-2 pb-24 pt-20 md:p-8 md:pb-28 md:pt-24" onClick={onClose}>
        {activeMedia.type === 'youtube' ? (
          <div className="w-full max-w-3xl aspect-video rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10" onClick={(event) => event.stopPropagation()}>
            <LiteYouTube
              videoId={extractYoutubeId(activeMedia.url)!}
              className="w-full h-full"
            />
          </div>
        ) : (
          <OptimizedImage
            src={activeMedia.url}
            imageType="product"
            className="max-w-[96vw] max-h-[calc(100vh-9rem)] md:max-w-[92vw] md:max-h-[calc(100vh-10rem)] object-contain select-none drop-shadow-2xl rounded-lg"
            style={{ aspectRatio: 'auto' }}
            variants={activeMedia.variants}
            sizesOverride="100vw"
            alt={productImageAlt}
            loading="eager"
            fetchPriority="high"
            onClick={(event) => event.stopPropagation()}
          />
        )}
      </div>

      {allMedia.length > 1 && (
        <div className="absolute bottom-0 w-full p-6 bg-gradient-to-t from-black via-black/80 to-transparent z-[110] flex flex-col items-center">
          <div className="flex gap-4 overflow-x-auto justify-center pb-2 hide-scrollbar max-w-5xl mx-auto px-4">
            {allMedia.map((media, index) => (
              <button
                key={`${media.type}-${media.url}-${index}`}
                onClick={() => onSelect(index)}
                aria-label={`Görsel ${index + 1}'e git`}
                aria-current={currentImageIndex === index ? 'true' : undefined}
                className={`relative w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all duration-300 ${currentImageIndex === index ? 'border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]' : 'border-white/10 hover:scale-105 hover:border-white/30'}`}
              >
                {media.type === 'youtube' ? (
                  <div className="w-full h-full bg-stone-900 flex items-center justify-center relative">
                    <img src={`https://img.youtube.com/vi/${extractYoutubeId(media.url)}/default.jpg`} className="w-full h-full object-cover opacity-60" alt="YouTube video" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center shadow-lg backdrop-blur-sm">
                        <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[6px] border-l-white border-b-[4px] border-b-transparent ml-0.5"></div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <OptimizedImage src={media.url} imageType="product" className="w-full h-full object-cover" style={{ objectPosition: media.objectPosition || '50% 50%' }} variants={media.variants} alt={`thumbnail ${index + 1}`} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
