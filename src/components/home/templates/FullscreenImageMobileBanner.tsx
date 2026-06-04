import React from 'react';
import { Link } from 'react-router-dom';
import { OptimizedImage } from '../../../components/ui/OptimizedImage';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  FULL_HERO_IMAGE_SIZES,
  HeroDeferImagesContext,
  shouldEagerLoadHeroImage,
  TITLE_STYLE,
  getHeroImageFitStyle,
  heroContentClass,
  justifyClass,
  renderHighlightedTitle,
  resolveAlign,
  resolveVertical,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const FullscreenImageMobileBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  // Sadece masaustu-set (mobilde display:none) gorseli lazy'ye duser; mobil set
  // eager kalir -> mobil LCP gorseli hemen iner (bkz shouldEagerLoadHeroImage).
  const deferImages = !shouldEagerLoadHeroImage(React.useContext(HeroDeferImagesContext));
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const overlayClass =
    vertical === 'center'
      ? 'bg-gradient-to-b from-black/55 via-black/35 to-black/55'
      : vertical === 'top'
        ? 'bg-gradient-to-b from-black/85 via-black/45 to-black/15'
        : theme.overlayClass;
  const imageUrl = banner.imageUrl;

  return (
    <div className={`hero-template hero-template-mobile-fullscreen relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {imageUrl && (
        <OptimizedImage
          src={imageUrl}
          imageType="banner"
          style={getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile)}
          variants={banner.imageVariants}
          sizesOverride={FULL_HERO_IMAGE_SIZES}
          alt={banner.title || 'Mobil'}
          className="absolute inset-0 h-full w-full object-cover"
          loading={deferImages ? 'lazy' : 'eager'}
          decoding="async"
          fetchPriority={deferImages ? 'auto' : 'high'}
        />
      )}

      {/* Overlay gradient */}
      <div className={`absolute inset-0 z-10 ${overlayClass}`} />

      {/* Top decorative gold line */}
      <span aria-hidden className="pointer-events-none absolute left-4 right-4 top-4 z-20 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent" />

      {/* Content stacked vertically based on textPosition */}
      <div
        key={`mfs-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} absolute inset-0 z-20 flex flex-col gap-2 px-4 py-7 sm:gap-3 sm:px-6 sm:py-9 ${justifyClass[vertical]} ${textAlignClass[align]}`}
      >
        {banner.badge && (
          <span className={`hero-content-item ${theme.badgeClass} w-fit`}>{banner.badge}</span>
        )}

        {banner.title && (
          <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
            {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-white')}
          </h2>
        )}

        {banner.subtitle && (
          <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
            {banner.subtitle}
          </p>
        )}

        {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
          <div className={`hero-content-item flex flex-wrap items-center gap-2 pt-1 ${rowJustifyClass}`}>
            {(banner.buttonText || banner.link) && (
              <Link to={banner.link || '/urunler'} className={`pointer-events-auto ${theme.buttonClass}`}>
                {banner.buttonText || 'Keşfet'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            )}
            {banner.showSecondButton && banner.secondButtonText && (
              <Link
                to={banner.secondButtonLink || '/iletisim'}
                className={`pointer-events-auto ${theme.secondaryButtonClass}`}
              >
                {banner.secondButtonText}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            )}
          </div>
        )}

        {/* Brand mark */}
        <div className={`hero-content-item mt-2 flex items-center gap-2 ${rowJustifyClass}`}>
          <span className="h-[1px] w-8 bg-[#D4AF37]" aria-hidden />
          <span className="text-[9px] font-bold uppercase tracking-[0.32em] text-white/70">İlen Design</span>
        </div>
      </div>
    </div>
  );
});

FullscreenImageMobileBanner.displayName = 'FullscreenImageMobileBanner';

export default FullscreenImageMobileBanner;
