import React, { useState } from 'react';
import LiteYouTube from '../../LiteYouTube';
import { OptimizedImage } from '../../../components/ui/OptimizedImage';
import { extractYoutubeId } from '../../../utils/youtube';
import { FeatureCell } from '../HeroFeatureCell';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  HeroContentBlock,
  HeroDeferImagesContext,
  SPLIT_HERO_MEDIA_IMAGE_SIZES,
  heroContentClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const BrandStoryCardBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  // Gizli set (CSS display:none) gorseli indirmesin diye priority'yi bastir (lazy).
  const deferImages = React.useContext(HeroDeferImagesContext);
  const imageIsPriority = isSliderActive && !deferImages;
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = !!videoId && banner.type !== 'text';
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const showOverlayBadge = !isVideoPlaying && !!banner.badge;

  const mediaSizing = 'w-1/2 h-full';
  const contentSizing = 'w-1/2 h-full';

  return (
    <div className={`hero-template hero-template-brand-story relative w-full h-full overflow-hidden flex flex-row ${theme.rootBgClass}`}>
      <div className={`group relative overflow-hidden ${mediaSizing} bg-[#0a261d]`}>
        {hasVideo ? (
          <LiteYouTube
            videoId={videoId}
            title={banner.title || 'Banner Video'}
            className="absolute inset-0 w-full h-full object-cover pointer-events-auto"
            thumbnailQuality="maxres"
            poster={banner.imageUrl}
            playButtonVariant="glass"
            onPlay={() => setIsVideoPlaying(true)}
          />
        ) : banner.imageUrl ? (
          <OptimizedImage
            src={banner.imageUrl}
            imageType="banner"
            style={{
              ['--obj-pos' as string]: banner.imageObjectPosition || 'center',
              ['--obj-pos-mobile' as string]: banner.imageObjectPositionMobile || banner.imageObjectPosition || 'center',
            } as React.CSSProperties}
            variants={banner.imageVariants}
            sizesOverride={SPLIT_HERO_MEDIA_IMAGE_SIZES}
            alt={banner.title || 'Brand Story'}
            className="img-focus-responsive absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
            loading={imageIsPriority ? 'eager' : 'lazy'}
            decoding={imageIsPriority ? 'sync' : 'async'}
            fetchPriority={imageIsPriority ? 'high' : 'auto'}
          />
        ) : null}

        {!hasVideo && banner.imageUrl && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}

        {showOverlayBadge && (
          <div className="absolute left-0 top-4 md:top-7 z-10 max-w-[88%] sm:max-w-[82%] transition-opacity duration-500 hidden md:block">
            <div className="relative rounded-tr-[22px] rounded-br-[22px] md:rounded-tr-[28px] md:rounded-br-[28px] bg-[#0a261d]/92 backdrop-blur-sm pl-4 pr-5 py-3 md:pl-6 md:pr-7 md:py-5 shadow-xl">
              <span className="absolute left-0 top-0 h-full w-[3px] bg-[#D4AF37]" aria-hidden />
              <div className="flex items-center gap-2 text-[#D4AF37]">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <circle cx="12" cy="8" r="6" />
                  <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
                </svg>
                <p className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.22em] md:tracking-[0.24em]">{banner.badge}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`relative flex flex-col overflow-hidden ${contentSizing}`}>
        <div className="relative flex flex-1 min-h-0 items-center justify-center px-3 py-3 sm:px-5 sm:py-6 md:px-6 md:py-6 lg:px-14 lg:py-12">
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--top-right pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-[#D4AF37]/12 sm:-top-10 sm:-right-10 sm:h-40 sm:w-40 md:-top-12 md:-right-12 md:h-60 md:w-60"
          />
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--bottom-left pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#D4AF37]/10 sm:-bottom-10 sm:-left-10 sm:h-36 sm:w-36 md:h-52 md:w-52"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute left-3 top-5 h-9 w-9 rounded-full border border-[#D4AF37]/35 bg-white/20 sm:left-6 sm:top-10 sm:h-16 sm:w-16 md:left-8 md:top-14 md:h-20 md:w-20"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-10 right-6 h-1.5 w-1.5 rounded-full bg-[#D4AF37]/45 sm:bottom-14 sm:right-10 sm:h-2 sm:w-2 md:bottom-16 md:right-14 md:h-2.5 md:w-2.5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 h-1 w-1 -translate-y-1/2 rounded-full bg-[#D4AF37]/50 sm:right-5 sm:h-1.5 sm:w-1.5 md:right-7"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-3 right-1/3 h-1 w-1 rounded-full bg-[#D4AF37]/40 sm:top-6 sm:h-1.5 sm:w-1.5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-6 left-1/3 hidden h-px w-8 -rotate-12 bg-gradient-to-r from-transparent via-[#D4AF37]/50 to-transparent sm:block sm:w-12 md:w-16"
          />
          <svg
            aria-hidden
            viewBox="0 0 80 80"
            className="pointer-events-none absolute -bottom-2 -right-2 h-16 w-16 text-[#D4AF37]/15 sm:-bottom-3 sm:-right-3 sm:h-24 sm:w-24 md:h-32 md:w-32"
          >
            <path d="M0 80 Q 40 40 80 0" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <path d="M10 80 Q 50 40 80 10" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          <div className="relative z-10 w-full max-w-lg rounded-[18px] border border-[#D4AF37]/10 bg-white/[0.26] p-2.5 shadow-[0_18px_45px_rgba(10,38,29,0.08)] backdrop-blur-[2px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-0">
            <HeroContentBlock
              banner={banner}
              theme={theme}
              sliderAnimationKey={sliderAnimationKey}
              isSliderActive={isSliderActive}
              contentKey="brand-story-content"
              primaryButtonFallback="Tümünü Keşfet"
              showSubtitleDivider
              hideBadge
            />
          </div>
        </div>

        <div
          className={`${heroContentClass(isSliderActive)} relative z-20 w-full`}
        >
          <div className="grid grid-cols-3 gap-1.5 border-t border-[#0a261d]/5 bg-white/35 px-3 py-2 shadow-[0_-10px_28px_rgba(10,38,29,0.06)] sm:gap-2 sm:bg-transparent sm:px-4 sm:py-3 sm:shadow-none md:px-5 md:py-3.5 lg:gap-4 lg:px-6 lg:py-4">
            <FeatureCell icon="leaf" label="DOĞAL YAPI" value="100% Ahşap" accentClass={theme.accentTextClass} />
            <FeatureCell icon="shield" label="DAYANIKLI" value="Membran Koruma" accentClass={theme.accentTextClass} />
            <FeatureCell
              icon="award"
              label="KALİTE"
              value={(
                <>
                  El <br className="sm:hidden" />
                  İşçiliği
                </>
              )}
              accentClass={theme.accentTextClass}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

BrandStoryCardBanner.displayName = 'BrandStoryCardBanner';

export default BrandStoryCardBanner;
