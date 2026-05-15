import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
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

  return (
    <div className="relative mx-auto w-full max-w-[420px] flex-shrink-0 sm:max-w-[480px] md:w-5/12 md:max-w-none lg:w-5/12">
      {showImageBadges && (
        <div className="product-detail-image-badges pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-4rem)] flex-col items-start gap-1.5 md:left-4 md:top-4 md:max-w-[calc(100%-5rem)] md:gap-2">
          {imageBadges}
        </div>
      )}

      <div className="product-detail-media-frame group relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone-100 bg-stone-200 shadow-md md:aspect-square md:rounded-3xl md:shadow-xl">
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
                'w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out cursor-pointer',
                { objectPosition: activeMedia?.objectPosition || '50% 50%' },
                activeMedia?.variants
              )}
              alt={`${productName} - ${currentImageIndex + 1}`}
              width={750}
              height={750}
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 640px) min(420px, calc(100vw - 24px)), (max-width: 768px) 480px, (max-width: 1280px) 42vw, 520px"
              referrerPolicy="no-referrer"
              onClick={onOpenFullscreen}
            />
            <button
              onClick={onOpenFullscreen}
              className="product-detail-gallery-control product-detail-gallery-expand absolute right-2.5 top-2.5 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-100 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:right-4 md:top-4 md:h-10 md:w-10 md:opacity-0 md:group-hover:opacity-100"
            >
              <Maximize2 className="h-3.5 w-3.5 md:h-5 md:w-5" />
            </button>
          </>
        )}

        {allMedia.length > 1 && (
          <>
            <button
              onClick={onPrevious}
              className="product-detail-gallery-control absolute left-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-100 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:left-4 md:h-10 md:w-10 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4 md:h-6 md:w-6" />
            </button>
            <button
              onClick={onNext}
              className="product-detail-gallery-control absolute right-2.5 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/85 text-stone-800 opacity-100 shadow-md backdrop-blur transition-opacity hover:bg-white hover:text-[#0a261d] md:right-4 md:h-10 md:w-10 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4 md:h-6 md:w-6" />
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
              className={`product-detail-thumbnail relative h-14 w-14 flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all sm:h-16 sm:w-16 md:h-20 md:w-20 ${currentImageIndex === index ? 'border-[#D4AF37]' : 'border-transparent hover:border-stone-300'}`}
            >
              {media.type === 'youtube' ? (
                <div className="w-full h-full bg-stone-800 flex items-center justify-center relative">
                  <img src={`https://img.youtube.com/vi/${extractYoutubeId(media.url)}/default.jpg`} className="w-full h-full object-cover opacity-50" alt="" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center shadow-lg">
                      <div className="w-0 h-0 border-t-4 border-t-transparent border-l-[6px] border-l-white border-b-4 border-b-transparent ml-1"></div>
                    </div>
                  </div>
                </div>
              ) : (
                <img {...getResponsiveImageProps(media.url, 'product', 'w-full h-full object-cover', { objectPosition: media.objectPosition || '50% 50%' }, media.variants)} alt={`${productName} - görsel ${index + 1}`} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
