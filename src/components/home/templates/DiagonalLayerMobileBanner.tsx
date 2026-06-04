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
  renderHighlightedTitle,
  resolveAlign,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

// Mobil · Diyagonal Katman
// ------------------------------------------------------------------
// Gorsel-agirlikli mobil hero. Tam-ekran urun/atolye fotografi kahramandir;
// alt yariyi capraz (diagonal) kesilen koyu yesil bir cam panel kaplar ve
// metin bu panelin uzerine oturur. Panel ile gorsel arasindaki kesim hatti
// boyunca ince bir altin seam (kenar cizgisi) gecer -> dinamik, modern,
// hareketli his. Tum dekoratif katmanlar CSS clip-path/gradient ile yapilir,
// ekstra gorsel indirilmez. Yukseklik runtime'da 320px (mobil) ile sabit;
// clip-path yuzde tabanli oldugu icin CLS yaratmaz.

const DiagonalLayerMobileBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  // Sadece masaustu-set (mobilde display:none) gorseli lazy'ye duser; mobil set
  // eager kalir -> mobil LCP gorseli hemen iner (bkz shouldEagerLoadHeroImage).
  const deferImages = !shouldEagerLoadHeroImage(React.useContext(HeroDeferImagesContext));
  const align = resolveAlign(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const imageUrl = banner.imageUrl;

  return (
    <div className={`hero-template hero-template-diagonal-layer relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Kahraman gorsel — tam ekran */}
      {imageUrl && (
        <OptimizedImage
          src={imageUrl}
          imageType="banner"
          style={getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile)}
          variants={banner.imageVariants}
          sizesOverride={FULL_HERO_IMAGE_SIZES}
          alt={banner.title || 'İlen Design'}
          className="img-focus-responsive absolute inset-0 h-full w-full object-cover"
          loading={deferImages ? 'lazy' : 'eager'}
          decoding="async"
          fetchPriority={deferImages ? 'auto' : 'high'}
        />
      )}

      {/* Ust hafif okunabilirlik gradyani (badge/marka icin) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1/3 bg-gradient-to-b from-black/55 via-black/15 to-transparent" />

      {/* Diyagonal koyu yesil cam panel — alt yariyi capraz kaplar.
          clip-path bir ust-sag noktadan alt-sol'a egik iner. */}
      <div
        className="hero-diagonal-panel pointer-events-none absolute inset-0 z-10"
        aria-hidden
      />

      {/* Altin seam — panel kesim hatti boyunca ince parlak cizgi */}
      <span className="hero-diagonal-seam pointer-events-none absolute inset-0 z-20" aria-hidden />

      {/* Sol-ust kose altin aksan kancasi */}
      <span aria-hidden className="pointer-events-none absolute left-4 top-4 z-20 h-8 w-8 border-l border-t border-[#D4AF37]/55" />

      {/* Marka damgasi — sag ust */}
      <div className="pointer-events-none absolute right-4 top-4 z-20 flex items-center gap-2">
        <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-white/75 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">İlen Design</span>
        <span className="h-[1px] w-6 bg-[#D4AF37]" aria-hidden />
      </div>

      {/* Icerik — alt panelin uzerinde */}
      <div
        key={`mdl-content-${sliderAnimationKey ?? banner.id}`}
        className={`hero-diagonal-content ${heroContentClass(isSliderActive)} absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2 px-5 pb-6 pt-4 sm:gap-2.5 sm:px-7 sm:pb-8 ${textAlignClass[align]}`}
      >
        {banner.badge && (
          <div className={`hero-content-item flex items-center gap-2 ${rowJustifyClass}`}>
            <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
            <span className={`${theme.badgeClass} w-fit`}>{banner.badge}</span>
          </div>
        )}

        {banner.title && (
          <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
            {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-white')}
          </h2>
        )}

        {banner.subtitle && (
          <p className={`hero-content-item block max-w-md ${theme.subtitleClass}`}>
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
  );
});

DiagonalLayerMobileBanner.displayName = 'DiagonalLayerMobileBanner';

export default DiagonalLayerMobileBanner;
