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

// Mobil · Katli Kart Yigini
// ------------------------------------------------------------------
// Dengeli mobil hero. Ana gorsel cercevelenmis bir kart icindedir; arkasinda
// hafif kaydirilmis + dondurulmus iki dekoratif kart durur -> bir koleksiyon
// destesi / atolye karelerinin yigini hissi (derinlik). Krem zemin uzerinde
// altin doku akcentleri ve "atolye notu" eyebrow ile zengin ama sade.
// Dekoratif kartlar bos surface'tir (gorsel indirmezler); yalnizca ana kart
// gorsel yukler. Yukseklik 320px ile sabit; kartlar absolute + yuzde tabanli
// oldugu icin CLS yok.

const StackedCardMobileBanner = React.memo(({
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
  // idx'e gore deste yonu hafifce degissin (cift/tek) — monotonluk kirilir.
  const flip = idx % 2 === 1;

  return (
    <div className={`hero-template hero-template-stacked-card relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Sicak zemin yikamasi + altin doku */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_18%_12%,rgba(212,175,55,0.12),transparent_48%),radial-gradient(circle_at_88%_92%,rgba(10,38,29,0.07),transparent_50%)]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.05] bg-[repeating-linear-gradient(135deg,rgba(10,38,29,0.6)_0_1px,transparent_1px_18px)]"
      />

      {/* Ince altin cerceve hatti */}
      <span aria-hidden className="pointer-events-none absolute inset-3 z-0 rounded-[18px] border border-[#D4AF37]/20" />

      <div
        key={`msc-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} relative z-10 flex h-full w-full items-center gap-4 px-5 py-5 sm:gap-6 sm:px-7 ${flip ? 'flex-row-reverse' : 'flex-row'}`}
      >
        {/* Kart destesi */}
        <div className="hero-content-item relative h-[214px] w-[42%] max-w-[168px] shrink-0 sm:h-[260px] sm:max-w-[196px]">
          {/* Arka dekoratif kart 2 (en geride) */}
          <span
            aria-hidden
            className="absolute inset-0 rounded-2xl border border-[#0a261d]/10 bg-[#efe7d6] shadow-[0_10px_26px_rgba(10,38,29,0.12)]"
            style={{ transform: `rotate(${flip ? '-8deg' : '8deg'}) translate(${flip ? '-10px' : '10px'}, 8px)` }}
          />
          {/* Arka dekoratif kart 1 */}
          <span
            aria-hidden
            className="absolute inset-0 rounded-2xl border border-[#0a261d]/12 bg-white shadow-[0_12px_30px_rgba(10,38,29,0.16)]"
            style={{ transform: `rotate(${flip ? '-4deg' : '4deg'}) translate(${flip ? '-5px' : '5px'}, 4px)` }}
          />
          {/* On ana gorsel karti */}
          <div
            className="absolute inset-0 overflow-hidden rounded-2xl border border-white bg-stone-100 shadow-[0_18px_42px_rgba(10,38,29,0.24)]"
            style={{ transform: `rotate(${flip ? '2deg' : '-2deg'})` }}
          >
            {imageUrl && (
              <OptimizedImage
                src={imageUrl}
                imageType="banner"
                style={getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile)}
                variants={banner.imageVariants}
                sizesOverride={POLAROID_HERO_IMAGE_SIZES}
                alt={banner.title || 'İlen Design'}
                className="img-focus-responsive absolute inset-0 h-full w-full object-cover"
                loading={deferImages ? 'lazy' : 'eager'}
                decoding="async"
                fetchPriority={deferImages ? 'auto' : 'high'}
              />
            )}
            {/* Ic ince cizgi + alt gradyan */}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />
            {/* Kose damga */}
            <span
              aria-hidden
              className="absolute bottom-2 left-2 flex h-6 w-6 items-center justify-center rounded-full border border-[#D4AF37]/70 bg-[#0a261d]/70 text-[8px] font-bold uppercase tracking-[0.1em] text-[#D4AF37] backdrop-blur-sm"
            >
              İD
            </span>
          </div>
          {/* Bant aksani (en uste yapisik his) */}
          <span
            aria-hidden
            className="absolute -top-1.5 left-1/2 h-3 w-12 -translate-x-1/2 rotate-[-3deg] bg-[#D4AF37]/40 shadow-sm"
          />
        </div>

        {/* Metin blogu */}
        <div className={`flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2 ${textAlignClass[align]}`}>
          {banner.badge && (
            <div className={`hero-content-item flex items-center gap-2 ${rowJustifyClass}`}>
              <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
              <span className={theme.badgeClass}>{banner.badge}</span>
            </div>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#0a261d]')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block ${theme.subtitleClass}`}>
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

StackedCardMobileBanner.displayName = 'StackedCardMobileBanner';

export default StackedCardMobileBanner;
