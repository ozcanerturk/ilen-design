import React from 'react';
import { Link } from 'react-router-dom';
import { OptimizedImage } from '../../../components/ui/OptimizedImage';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  POLAROID_HERO_IMAGE_SIZES,
  HeroDeferImagesContext,
  shouldEagerLoadHeroImage,
  TITLE_STYLE,
  getHeroImageFitStyle,
  heroContentClass,
  renderHighlightedTitle,
  resolveAlign,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const PolaroidStickerMobileBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
  idx,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; idx: number } & SliderAnimationProps) => {
  // Sadece masaustu-set (mobilde display:none) gorseli lazy'ye duser; mobil set
  // eager kalir -> mobil LCP gorseli hemen iner (bkz shouldEagerLoadHeroImage).
  const deferImages = !shouldEagerLoadHeroImage(React.useContext(HeroDeferImagesContext));
  const align = resolveAlign(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const imageUrl = banner.imageUrl;
  // Light deterministic rotation based on idx (-2deg / +2deg)
  const rotation = idx % 2 === 0 ? '-2.2deg' : '2.2deg';

  return (
    <div className={`hero-template hero-template-mobile-polaroid relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Subtle paper texture via radial gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_15%,rgba(212,175,55,0.08),transparent_45%),radial-gradient(circle_at_85%_85%,rgba(10,38,29,0.06),transparent_45%)]" />

      {/* Decorative dashes */}
      <span aria-hidden className="pointer-events-none absolute top-3 left-3 right-3 h-[1px] bg-[repeating-linear-gradient(to_right,rgba(10,38,29,0.18)_0_8px,transparent_8px_14px)]" />
      <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 right-3 h-[1px] bg-[repeating-linear-gradient(to_right,rgba(10,38,29,0.18)_0_8px,transparent_8px_14px)]" />

      <div
        key={`mpl-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} relative z-10 flex h-full w-full flex-col items-center justify-between gap-2 px-4 py-4 sm:gap-3 sm:py-7 ${textAlignClass[align]}`}
      >
        {/* Top label */}
        {banner.badge && (
          <div className={`hero-content-item flex items-center gap-2 ${rowJustifyClass}`}>
            <span className="h-[1px] w-6 bg-[#D4AF37]" aria-hidden />
            <span className={theme.badgeClass}>{banner.badge}</span>
            <span className="h-[1px] w-6 bg-[#D4AF37]" aria-hidden />
          </div>
        )}

        {/* Polaroid frame */}
        <div
          className="hero-content-item relative w-[58%] max-w-[198px] origin-center bg-white p-2 pb-7 shadow-[0_18px_40px_rgba(10,38,29,0.25)] min-[390px]:w-[60%] min-[390px]:max-w-[210px] sm:w-[52%] sm:max-w-[250px] sm:pb-8"
          style={{ transform: `rotate(${rotation})` }}
        >
          <div className="relative aspect-[4/4.85] w-full overflow-hidden bg-stone-100">
            {imageUrl && (
              <OptimizedImage
                src={imageUrl}
                imageType="banner"
                style={getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile)}
                variants={banner.imageVariants}
                sizesOverride={POLAROID_HERO_IMAGE_SIZES}
                alt={banner.title || 'Polaroid'}
                className="img-focus-responsive absolute inset-0 h-full w-full object-cover"
                loading={deferImages ? 'lazy' : 'eager'}
                decoding="async"
                fetchPriority={deferImages ? 'auto' : 'high'}
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5" />
          </div>
          <span
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 font-serif text-[11px] tracking-[0.32em] uppercase text-[#0a261d]/65"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
          >
            İlen · Atölye
          </span>
          {/* Tape accents */}
          <span
            aria-hidden
            className="absolute -top-2 left-3 h-3 w-10 rotate-[-8deg] bg-[#D4AF37]/40 shadow-sm"
          />
          <span
            aria-hidden
            className="absolute -top-2 right-3 h-3 w-10 rotate-[8deg] bg-[#D4AF37]/40 shadow-sm"
          />
        </div>

        {/* Bottom content */}
        <div className={`hero-content-item flex w-full flex-col gap-2 ${textAlignClass[align]}`}>
          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#0a261d]')}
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
        </div>
      </div>
    </div>
  );
});

PolaroidStickerMobileBanner.displayName = 'PolaroidStickerMobileBanner';

export default PolaroidStickerMobileBanner;
