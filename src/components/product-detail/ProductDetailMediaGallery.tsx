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
    <div className="w-full md:w-5/12 lg:w-5/12 mx-auto relative flex-shrink-0">
      {showImageBadges && (
        <div className="product-detail-image-badges absolute top-4 left-4 z-10 flex max-w-[calc(100%-5rem)] flex-col items-start gap-2 pointer-events-none">
          {imageBadges}
        </div>
      )}

      <div className="product-detail-media-frame aspect-square bg-stone-200 rounded-3xl overflow-hidden shadow-2xl border border-stone-100 relative group">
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
              sizes="(max-width: 768px) calc(100vw - 32px), (max-width: 1280px) 42vw, 520px"
              referrerPolicy="no-referrer"
              onClick={onOpenFullscreen}
            />
            <button
              onClick={onOpenFullscreen}
              className="product-detail-gallery-control product-detail-gallery-expand absolute top-4 right-4 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] cursor-pointer shadow-md z-20"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          </>
        )}

        {allMedia.length > 1 && (
          <>
            <button
              onClick={onPrevious}
              className="product-detail-gallery-control absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] cursor-pointer shadow-md z-20"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={onNext}
              className="product-detail-gallery-control absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] cursor-pointer shadow-md z-20"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20">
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
        <div className="flex gap-3 mt-4 overflow-x-auto pb-2 hide-scrollbar">
          {allMedia.map((media, index) => (
            <button
              key={`${media.type}-${media.url}-${index}`}
              onClick={() => onSelect(index)}
              data-active={currentImageIndex === index}
              className={`product-detail-thumbnail relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all cursor-pointer ${currentImageIndex === index ? 'border-[#D4AF37]' : 'border-transparent hover:border-stone-300'}`}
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
