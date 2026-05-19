import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from '../ui/InlineIcons';
import LiteYouTube from '../LiteYouTube';
import { getResponsiveImageProps } from '../../utils/imageVariants';
import { extractYoutubeId } from '../../utils/youtube';
import type { ProductDetailMedia } from './types';

type ProductDetailMediaGalleryProps = {
  allMedia: ProductDetailMedia[];
  currentImageIndex: number;
  productName: string;
  imageBadges: ReactNode;
  onNext: () => void;
  onPrevious: () => void;
  onSelect: (index: number) => void;
  onOpenFullscreen: () => void;
};

export default function ProductDetailMediaGallery({
  allMedia,
  currentImageIndex,
  productName,
  imageBadges,
  onNext,
  onPrevious,
  onSelect,
  onOpenFullscreen,
}: ProductDetailMediaGalleryProps) {
  const activeMedia = allMedia[currentImageIndex];
  const showImageBadges = !!imageBadges && activeMedia?.type !== 'youtube';
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchMovedRef = useRef(false);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (allMedia.length <= 1) return;
    const touch = event.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
    touchMovedRef.current = false;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = event.touches[0];
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
      touchMovedRef.current = true;
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (allMedia.length <= 1) return;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) onNext();
      else onPrevious();
    }
  };

  const handleImageClick = (event: React.MouseEvent<HTMLImageElement>) => {
    if (touchMovedRef.current) {
      event.preventDefault();
      touchMovedRef.current = false;
      return;
    }
    onOpenFullscreen();
  };

  return (
    <div className="relative mx-auto w-full flex-shrink-0 md:w-5/12 md:max-w-none lg:w-5/12">
      {showImageBadges && (
        <div className="product-detail-image-badges pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-4rem)] flex-col items-start gap-1.5 md:left-4 md:top-4 md:max-w-[calc(100%-5rem)] md:gap-2">
          {imageBadges}
        </div>
      )}

      <div
        className="product-detail-media-frame group relative aspect-square touch-pan-y select-none overflow-hidden rounded-lg border border-stone-100 bg-stone-200 shadow-md md:rounded-xl md:shadow-xl"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {activeMedia?.type === 'youtube' ? (
          <LiteYouTube
            videoId={extractYoutubeId(activeMedia.url)!}
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <>
            <img
              {...getResponsiveImageProps(
                activeMedia?.url || '',
                'product',
                'img-focus-responsive w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out cursor-pointer',
                {
                  ['--obj-pos' as string]: activeMedia?.objectPosition || '50% 50%',
                  ['--obj-pos-mobile' as string]: activeMedia?.objectPositionMobile || activeMedia?.objectPosition || '50% 50%',
                } as React.CSSProperties,
                activeMedia?.variants
              )}
              alt={`${productName} - ${currentImageIndex + 1}`}
              width={750}
              height={750}
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 640px) min(420px, calc(100vw - 24px)), (max-width: 768px) 480px, (max-width: 1280px) 42vw, 520px"
              referrerPolicy="no-referrer"
              onClick={handleImageClick}
            />
            <button
              onClick={onOpenFullscreen}
              className="product-detail-gallery-control product-detail-gallery-expand absolute right-4 top-4 z-20 hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:flex md:group-hover:opacity-100"
            >
              <Maximize2 className="h-5 w-5" />
            </button>
          </>
        )}

        {allMedia.length > 1 && (
          <>
            <button
              onClick={onPrevious}
              className="product-detail-gallery-control absolute left-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:flex md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              onClick={onNext}
              className="product-detail-gallery-control absolute right-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-0 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:flex md:group-hover:opacity-100"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
            <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center gap-2 md:bottom-4">
              {allMedia.map((media, index) => (
                <button
                  key={`dot-${media.type}-${media.url}-${index}`}
                  onClick={() => onSelect(index)}
                  data-active={currentImageIndex === index}
                  aria-label={`Görsel ${index + 1}'e git`}
                  aria-current={currentImageIndex === index ? 'true' : undefined}
                  className={`product-detail-gallery-dot w-2 h-2 rounded-full transition-all cursor-pointer ${currentImageIndex === index ? 'bg-[#0a261d] w-4' : 'bg-white/60 hover:bg-white'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {allMedia.length > 1 && (
        <div className="hide-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1 md:mt-4 md:gap-3 md:pb-2">
          {allMedia.map((media, index) => (
            <button
              key={`${media.type}-${media.url}-${index}`}
              onClick={() => onSelect(index)}
              data-active={currentImageIndex === index}
              className={`product-detail-thumbnail relative h-14 w-14 flex-shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-all sm:h-16 sm:w-16 md:h-20 md:w-20 ${currentImageIndex === index ? 'border-[#D4AF37]' : 'border-transparent hover:border-stone-300'}`}
            >
              {media.type === 'youtube' ? (
                <div className="w-full h-full bg-stone-800 flex items-center justify-center relative">
                  <img src={`https://img.youtube.com/vi/${extractYoutubeId(media.url)}/default.jpg`} className="w-full h-full object-cover opacity-50" alt="" loading="lazy" decoding="async" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center shadow-lg">
                      <div className="w-0 h-0 border-t-4 border-t-transparent border-l-[6px] border-l-white border-b-4 border-b-transparent ml-1"></div>
                    </div>
                  </div>
                </div>
              ) : index === 0 ? (
                <span className="flex h-full w-full items-center justify-center bg-stone-100 text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                  Ana
                </span>
              ) : (
                <img {...getResponsiveImageProps(media.url, 'product', 'img-focus-responsive w-full h-full object-cover', { ['--obj-pos' as string]: media.objectPosition || '50% 50%', ['--obj-pos-mobile' as string]: media.objectPositionMobile || media.objectPosition || '50% 50%' } as React.CSSProperties, media.variants)} alt={`${productName} - görsel ${index + 1}`} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
