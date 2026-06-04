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
  shouldEagerLoadHeroImage,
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
  // Masaustu-set (mobilde display:none) gorseli lazy kalir; mobil set eager ->
  // mobil LCP gorseli hemen iner (bkz shouldEagerLoadHeroImage).
  const setVisibility = React.useContext(HeroDeferImagesContext);
  const imageIsPriority = isSliderActive && shouldEagerLoadHeroImage(setVisibility);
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
        <div className="relative flex flex-1 min-h-0 items-center justify-center px-4 py-4 sm:px-6 sm:py-7 md:px-8 md:py-8 lg:px-16 lg:py-14">
          {/* Soft ambient glow — koseden gelen tek, dengeli isik (eski dagonik daire/nokta yiginini sadelestirir) */}
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--top-right pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.18),transparent_70%)] blur-2xl sm:-top-20 sm:-right-20 sm:h-72 sm:w-72 md:h-96 md:w-96"
          />
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--bottom-left pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(10,38,29,0.10),transparent_70%)] blur-2xl sm:-bottom-20 sm:-left-20 sm:h-64 sm:w-64 md:h-80 md:w-80"
          />
          {/* Ince kose cizgisi — editorial cerceve hissi, tek ve niyetli */}
          <span
            aria-hidden
            className="pointer-events-none absolute right-4 top-4 hidden h-8 w-8 border-r border-t border-[#D4AF37]/40 sm:block sm:right-6 sm:top-6 md:right-8 md:top-8 md:h-12 md:w-12"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute left-4 bottom-4 hidden h-8 w-8 border-b border-l border-[#D4AF37]/40 sm:block sm:left-6 sm:bottom-6 md:left-8 md:bottom-8 md:h-12 md:w-12"
          />
          <div className="relative z-10 w-full max-w-lg rounded-[18px] border border-[#D4AF37]/15 bg-white/[0.30] p-3.5 shadow-[0_18px_45px_rgba(10,38,29,0.10)] backdrop-blur-[3px] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-0">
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
          {/* Ust ince altin ayrac — serit ile icerigi zarif sekilde ayirir */}
          <span aria-hidden className="block h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/45 to-transparent" />
          <div className="grid grid-cols-3 items-stretch divide-x divide-[#0a261d]/10 border-t border-[#0a261d]/5 bg-white/40 px-2 py-2.5 shadow-[0_-10px_28px_rgba(10,38,29,0.06)] backdrop-blur-[2px] sm:bg-white/25 sm:px-4 sm:py-3.5 sm:shadow-none md:px-6 md:py-4 lg:px-8 lg:py-5">
            <div className="flex items-center justify-center px-1.5 sm:px-3">
              <FeatureCell icon="leaf" label="DOĞAL YAPI" value="100% Ahşap" accentClass={theme.accentTextClass} />
            </div>
            <div className="flex items-center justify-center px-1.5 sm:px-3">
              <FeatureCell icon="shield" label="DAYANIKLI" value="Membran Koruma" accentClass={theme.accentTextClass} />
            </div>
            <div className="flex items-center justify-center px-1.5 sm:px-3">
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
    </div>
  );
});

BrandStoryCardBanner.displayName = 'BrandStoryCardBanner';

export default BrandStoryCardBanner;
