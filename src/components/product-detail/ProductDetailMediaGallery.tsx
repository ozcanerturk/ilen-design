import { useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from '../ui/InlineIcons';
import LiteYouTube from '../LiteYouTube';
import { OptimizedImage } from '../ui/OptimizedImage';
import { extractYoutubeId } from '../../utils/youtube';
import { PRODUCT_DETAIL_MAIN_IMAGE_SIZES } from '../../utils/imageVariants';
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
    <div className="relative mx-auto w-full flex-shrink-0 md:mx-0 md:w-[52%] md:max-w-none lg:w-[54%]">
      <div className="flex flex-col gap-1.5 md:gap-3 lg:flex-row-reverse lg:items-start lg:gap-4">
        <div className="relative min-w-0 flex-1">
          {showImageBadges && (
        <div className="product-detail-image-badges pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-4rem)] flex-col items-start gap-1.5 md:left-4 md:top-4 md:max-w-[calc(100%-5rem)] md:gap-2">
          {imageBadges}
        </div>
      )}

      <div
        className="product-detail-media-frame group relative aspect-square touch-pan-y select-none overflow-hidden rounded-xl border border-stone-100 bg-stone-200 shadow-md md:rounded-2xl md:shadow-xl"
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
            <OptimizedImage
              src={activeMedia?.url || ''}
              imageType="product"
              resize
              className="img-focus-responsive w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out cursor-pointer"
              style={{
                ['--obj-pos' as string]: activeMedia?.objectPosition || '50% 50%',
                ['--obj-pos-mobile' as string]: activeMedia?.objectPositionMobile || activeMedia?.objectPosition || '50% 50%',
              } as React.CSSProperties}
              variants={activeMedia?.variants}
              sizesOverride={PRODUCT_DETAIL_MAIN_IMAGE_SIZES}
              alt={`${productName} - ${currentImageIndex + 1}`}
              width={750}
              height={750}
              loading="eager"
              fetchPriority="high"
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
        </div>

      {allMedia.length > 0 && (
        <div className={`hide-scrollbar justify-start gap-1.5 overflow-x-auto pb-0 lg:max-h-[520px] lg:w-[76px] lg:flex-shrink-0 lg:flex-col lg:gap-3 lg:overflow-x-hidden lg:overflow-y-auto ${allMedia.length === 1 ? 'hidden lg:flex' : 'flex'}`}>
          {allMedia.map((media, index) => (
            <button
              key={`${media.type}-${media.url}-${index}`}
              onClick={() => onSelect(index)}
              data-active={currentImageIndex === index}
              className={`product-detail-thumbnail relative h-14 w-14 flex-shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-all sm:h-[64px] sm:w-[64px] md:h-[68px] md:w-[68px] lg:h-[76px] lg:w-[76px] lg:rounded-lg ${currentImageIndex === index ? 'border-[#D4AF37]' : 'border-transparent hover:border-stone-300'}`}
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
              ) : (
                <OptimizedImage
                  src={media.url}
                  imageType="product"
                  className="img-focus-responsive w-full h-full object-cover"
                  style={{ ['--obj-pos' as string]: media.objectPosition || '50% 50%', ['--obj-pos-mobile' as string]: media.objectPositionMobile || media.objectPosition || '50% 50%' } as React.CSSProperties}
                  variants={media.variants}
                  alt={`${productName} - görsel ${index + 1}`}
                />
              )}
            </button>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
