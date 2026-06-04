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

// Mobil · Spot Kemer (SURPRIZ konsept)
// ------------------------------------------------------------------
// Atmosferik bir "sahne/galeri" hero. Gorsel, ust kismi kemerli (arch) altin
// cerceveli bir pencereden gosterilir; arkada koyu yesil bir sahne ve gorseli
// aydinlatan radial bir spot isigi (spotlight glow) vardir. Kemerin altinda
// hafif bir zemin yansimasi (reflection) gorselin alt kismini ayna gibi
// tekrarlar -> urun bir vitrin/podyum uzerinde sergileniyor hissi.
//
// Neden ozgun: diger mobil sablonlar tam-ekran (fullscreen/diagonal) ya da
// duz cerceve (polaroid/stacked) iken bu, mimari kemer formu + sahne isigi +
// yansima uclusuyle "sergi" dilini kurar. Tum efektler CSS (clip-path benzeri
// border-radius kemer, radial-gradient spot, transform-scaleY yansima) ile;
// yansima ayni <img>'in ikinci kopyasi degil — gercek gorsel tek kez prioritize
// yuklenir, yansima ondan turetilen ucuz bir gradient maskeli kopyadir.
// Yukseklik 320px sabit; tum katmanlar absolute/yuzde -> CLS yok.

const SpotlightArchMobileBanner = React.memo(({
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
    <div className={`hero-template hero-template-spotlight-arch relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Sahne derinligi: ust koyu, merkezde spot isigi, alt zemin */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_34%,rgba(212,175,55,0.22),transparent_62%),radial-gradient(ellipse_100%_60%_at_50%_120%,rgba(4,14,9,0.7),transparent_70%),linear-gradient(180deg,#06140f_0%,#0a261d_52%,#08201a_100%)]" />

      {/* Spot konisi — yukaridan inen ince isik huzmesi */}
      <span aria-hidden className="hero-arch-spotbeam pointer-events-none absolute inset-0 z-0" />

      {/* Sahne zemin cizgisi (kemerin oturdugu taban) */}
      <span aria-hidden className="pointer-events-none absolute inset-x-8 top-[58%] z-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/50 to-transparent" />

      {/* Ust marka satiri */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-30 flex items-center justify-center gap-2">
        <span className="h-[1px] w-5 bg-[#D4AF37]/70" aria-hidden />
        <span className="text-[9px] font-bold uppercase tracking-[0.34em] text-[#D4AF37]/85">İlen Design</span>
        <span className="h-[1px] w-5 bg-[#D4AF37]/70" aria-hidden />
      </div>

      <div
        key={`msa-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} relative z-20 flex h-full w-full flex-col items-center justify-start gap-2 px-5 pb-5 pt-9 sm:gap-2.5 sm:px-7 sm:pt-11 ${textAlignClass[align]}`}
      >
        {/* Kemerli vitrin */}
        <div className="hero-content-item relative h-[150px] w-[52%] max-w-[176px] shrink-0 sm:h-[182px] sm:max-w-[208px]">
          {/* Altin halo */}
          <span aria-hidden className="hero-arch-frame pointer-events-none absolute -inset-[3px] z-0 bg-gradient-to-b from-[#D4AF37] via-[#D4AF37]/70 to-[#8a6d1f] shadow-[0_18px_44px_rgba(212,175,55,0.28)]" />
          {/* Gorsel — kemer formu (ust kosheler tam yuvarlak) */}
          <div className="hero-arch-window relative z-10 h-full w-full overflow-hidden bg-[#0a261d]">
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
            {/* Cam parlamasi — sol ust diagonal highlight */}
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/22 via-transparent to-transparent" />
            {/* Ic alt golge — derinlik */}
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/45 to-transparent" />
          </div>
          {/* Kilit tasi (keystone) — kemer tepesinde kucuk altin elmas */}
          <span aria-hidden className="absolute -top-[10px] left-1/2 z-20 h-3 w-3 -translate-x-1/2 rotate-45 border border-[#0a261d]/40 bg-[#D4AF37] shadow-[0_2px_8px_rgba(212,175,55,0.5)]" />

          {/* Zemin yansimasi — gorselin alt kismini ayna gibi tekrarlar (ucuz: ayni img scaleY(-1) + mask) */}
          <div aria-hidden className="hero-arch-reflection pointer-events-none absolute left-0 right-0 top-full z-0 h-[42%] overflow-hidden">
            {imageUrl && (
              <OptimizedImage
                src={imageUrl}
                imageType="banner"
                style={getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile)}
                variants={banner.imageVariants}
                sizesOverride={POLAROID_HERO_IMAGE_SIZES}
                alt=""
                className="absolute inset-x-0 bottom-0 h-[238%] w-full -scale-y-100 object-cover opacity-40"
                loading="lazy"
                decoding="async"
                fetchPriority="auto"
              />
            )}
          </div>
        </div>

        {/* Metin */}
        <div className={`flex w-full flex-col items-center gap-1.5 pt-1 sm:gap-2 ${textAlignClass[align]}`}>
          {banner.badge && (
            <span className={`hero-content-item ${theme.badgeClass} w-fit`}>{banner.badge}</span>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-white')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block max-w-sm ${theme.subtitleClass}`}>
              {banner.subtitle}
            </p>
          )}

          {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
            <div className={`hero-content-item flex flex-wrap items-center gap-2 pt-0.5 ${rowJustifyClass}`}>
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

SpotlightArchMobileBanner.displayName = 'SpotlightArchMobileBanner';

export default SpotlightArchMobileBanner;
