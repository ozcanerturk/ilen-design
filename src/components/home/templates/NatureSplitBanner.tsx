import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import LiteYouTube from '../../LiteYouTube';
import { OptimizedImage } from '../../../components/ui/OptimizedImage';
import { extractYoutubeId } from '../../../utils/youtube';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  HeroDeferImagesContext,
  shouldEagerLoadHeroImage,
  SPLIT_HERO_MEDIA_IMAGE_SIZES,
  TITLE_STYLE,
  heroContentClass,
  isUsableYoutubeId,
  renderHighlightedTitle,
  resolveAlign,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const NatureSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  // Masaustu-set (mobilde display:none) gorseli lazy kalir; mobil set eager ->
  // mobil LCP gorseli hemen iner (bkz shouldEagerLoadHeroImage).
  const setVisibility = React.useContext(HeroDeferImagesContext);
  const imageIsPriority = isSliderActive && shouldEagerLoadHeroImage(setVisibility);
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = isUsableYoutubeId(videoId) && banner.type !== 'text';
  const [, setIsVideoPlaying] = useState(false);

  const mediaSizing = 'w-1/2 h-full';
  const contentSizing = 'w-1/2 h-full';
  const align = resolveAlign(banner);
  const contentBoxAlignClass =
    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : 'mr-auto';
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';

  return (
    <div className={`hero-template hero-template-nature-split relative w-full h-full overflow-hidden flex flex-row ${theme.rootBgClass}`}>

      <div
        className={`hero-template-pad hero-nature-split-copy-panel relative flex min-w-0 items-center justify-center overflow-hidden ${theme.contentBgClass} ${contentSizing}`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        <div className="hero-nature-split-ornaments pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
          <span className="hero-nature-split-corner hero-nature-split-corner--top" />
          <span className="hero-nature-split-corner hero-nature-split-corner--bottom" />
        </div>
        {/* Decorative brand initial background */}
        <div className="absolute left-0 top-[60%] -translate-y-1/2 text-[230px] sm:text-[340px] md:left-10 md:text-[520px] font-serif font-black text-white/[0.055] select-none pointer-events-none z-0 leading-none">
          İ
        </div>

        <div className={`relative z-10 w-full max-w-lg ${contentBoxAlignClass}`}>
          <div
            key={`nature-split-content-${sliderAnimationKey ?? banner.id}`}
            className={`${heroContentClass(isSliderActive)} flex h-full w-full flex-col gap-2 sm:gap-3 md:gap-4 ${textAlignClass[align]}`}
          >
            {banner.badge && (
              <div className={`hero-content-item hidden sm:flex w-full items-center gap-3 ${rowJustifyClass}`}>
                <div className="w-8 h-[1.5px] bg-[#D4AF37]"></div>
                <span className="text-[9px] md:text-[11px] font-bold uppercase tracking-[0.24em] text-[#D4AF37]">
                  {banner.badge}
                </span>
              </div>
            )}

            {banner.title && (
              <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
                {renderHighlightedTitle(
                  banner.title,
                  banner,
                  theme.accentTextClass,
                  'last-line',
                  '',
                  'text-[#D4AF37] md:text-white',
                )}
              </h2>
            )}

            {banner.subtitle && (
              <p className={`hero-content-item block max-w-md ${theme.subtitleClass}`}>
                {banner.subtitle}
              </p>
            )}

            {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
              <div className={`hero-content-item mt-1 sm:mt-3 flex w-full flex-wrap items-center gap-1.5 sm:gap-3 md:gap-4 ${rowJustifyClass}`}>
                {(banner.buttonText || banner.link) && (
                  <Link
                    to={banner.link || '/urunler'}
                    className={`pointer-events-auto ${theme.buttonClass}`}
                  >
                    {banner.buttonText || 'KOLEKSİYONU İNCELE'}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </Link>
                )}
                {banner.showSecondButton && banner.secondButtonText && (
                  <Link
                    to={banner.secondButtonLink || '/iletisim'}
                    className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
                  >
                    {banner.secondButtonText}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className={`relative flex items-center justify-center overflow-hidden bg-stone-900 ${mediaSizing}`}
        style={{ order: videoFirst ? 1 : 2 }}
      >
        {hasVideo ? (
          <LiteYouTube
            videoId={videoId}
            title={banner.title || 'Banner Video'}
            className="absolute inset-0 w-full h-full object-cover pointer-events-auto"
            thumbnailQuality="maxres"
            poster={banner.imageUrl}
            playButtonVariant="youtube"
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
            alt={banner.title || 'Nature Split'}
            className="img-focus-responsive absolute inset-0 w-full h-full object-cover"
            loading={imageIsPriority ? 'eager' : 'lazy'}
            decoding={imageIsPriority ? 'sync' : 'async'}
            fetchPriority={imageIsPriority ? 'high' : 'auto'}
          />
        ) : (
          <div className="absolute inset-0 bg-stone-800" />
        )}
      </div>
    </div>
  );
});

NatureSplitBanner.displayName = 'NatureSplitBanner';

export default NatureSplitBanner;
