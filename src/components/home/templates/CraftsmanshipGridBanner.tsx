import React from 'react';
import { Link } from 'react-router-dom';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  TITLE_STYLE,
  SPLIT_HERO_MEDIA_IMAGE_SIZES,
  HeroMotionImage,
  heroContentClass,
  renderHighlightedTitle,
  resolveAlign,
  textAlignClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const CraftsmanshipGridBanner = React.memo(({
  banner,
  theme,
  isSliderActive,
  sliderAnimationKey,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; isMobileOnly?: boolean } & SliderAnimationProps) => {
  const align = resolveAlign(banner);
  const alignItemsClass = textAlignClass[align];
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const textBoxAlignClass =
    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : 'mr-auto';
  const detailPanelImages = [banner.gallery?.[0], banner.gallery?.[1], banner.gallery?.[2]];
  const mobilePanelImages = [banner.imageUrl, banner.gallery?.[0], banner.gallery?.[1]].filter(Boolean) as string[];

  return (
    <div className={`hero-template hero-template-craftsmanship-grid relative flex h-full w-full min-h-0 flex-col justify-between gap-2 sm:gap-3 ${theme.rootBgClass} p-3 sm:p-4 md:p-5 lg:p-8`}>
      <div className={`absolute inset-0 z-0 ${theme.overlayClass}`} />

      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-row gap-2 sm:gap-3 lg:gap-6">
        <div
          key={`craft-content-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} flex min-h-0 flex-1 flex-col justify-center ${alignItemsClass}`}
        >
          {banner.badge && (
            <div className={`hero-content-item hidden sm:flex w-full items-center gap-2 mb-4 ${rowJustifyClass}`}>
              <span className="w-2 h-2 rounded-full bg-[#d4af37]" />
              <span className={theme.badgeClass}>{banner.badge}</span>
            </div>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass} mb-2 sm:mb-4`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'custom', 'el işçiliği')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block ${theme.subtitleClass} max-w-xl mb-2 sm:mb-6 ${textBoxAlignClass}`}>
              {banner.subtitle}
            </p>
          )}

          <div className={`hero-content-item flex w-full flex-wrap items-center gap-1.5 sm:gap-3 mb-0 sm:mb-6 ${rowJustifyClass}`}>
            {(banner.buttonText || banner.link) && (
              <Link to={banner.link || '/urunler'} className={theme.buttonClass}>
                {banner.buttonText || 'YENİ KOLEKSİYON'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            )}
            {banner.showSecondButton && banner.secondButtonText && (
              <Link to={banner.secondButtonLink || '/iletisim'} className={`hidden sm:inline-flex ${theme.secondaryButtonClass}`}>
                {banner.secondButtonText}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            )}
          </div>

        </div>

        <div
          key={`craft-mobile-media-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} flex min-h-0 w-[42%] max-w-[154px] shrink-0 flex-col gap-1.5 md:hidden`}
        >
          <div className="grid min-h-0 flex-[0.95] grid-cols-2 gap-1.5">
            {[0, 1].map((imageIndex) => (
              <div key={`craft-mobile-small-${imageIndex}`} className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0a1c12] shadow-[0_12px_24px_rgba(0,0,0,0.24)]">
                {mobilePanelImages[imageIndex] && (
                  <HeroMotionImage
                    imageUrl={mobilePanelImages[imageIndex]}
                    banner={banner}
                    imageSizes="(max-width: 768px) 21vw, 190px"
                    alt={imageIndex === 0 ? 'Atölye görseli' : 'Doku görseli'}
                    className="absolute inset-0 h-full w-full object-cover"
                    isPriorityImage={false}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="relative min-h-[62px] flex-1 overflow-hidden rounded-xl border border-white/10 bg-[#10271b] shadow-[0_12px_24px_rgba(0,0,0,0.24)]">
            {mobilePanelImages[2] && (
              <HeroMotionImage
                imageUrl={mobilePanelImages[2]}
                banner={banner}
                imageSizes="(max-width: 768px) 42vw, 190px"
                alt="Atölye notu"
                className="absolute inset-0 h-full w-full object-cover"
                isPriorityImage={false}
              />
            )}
          </div>
        </div>

        <div
          key={`craft-media-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} hidden md:flex min-h-0 w-full flex-1 flex-col gap-2 lg:gap-3 h-full md:max-w-[46%] lg:max-w-[520px]`}
        >
          <div className="flex gap-2 lg:gap-4 flex-[2] min-h-0">
            <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 group bg-stone-900">
              {banner.imageUrl && (
                <HeroMotionImage
                  imageUrl={banner.imageUrl}
                  banner={banner}
                  imageSizes={SPLIT_HERO_MEDIA_IMAGE_SIZES}
                  className="absolute inset-0 w-full h-full object-cover"
                  isPriorityImage={isSliderActive === true}
                  // Desktop LCP adayi: bu sablonun ana medya paneli. deferImages
                  // altinda bile eager + high kalir (preload ile inen 624px
                  // varyant gorunur sette aninda paint edilir). bkz HeroMotionImage.
                  isLcpCandidate
                />
              )}
              {banner.youtubeUrl && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-all cursor-pointer">
                  <div className="w-12 h-12 lg:w-16 lg:h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#0a1c12" className="ml-1 lg:h-6 lg:w-6"><path d="M5 3l14 9-14 9V3z"/></svg>
                  </div>
                  <div className="absolute bottom-4 left-4 lg:bottom-6 lg:left-6">
                    <span className="block text-[10px] font-bold tracking-[0.2em] text-white/90 mb-1">ATÖLYE FİLMİ</span>
                    <span className="block text-base lg:text-xl text-white font-medium drop-shadow-md">02:14</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex w-[120px] shrink-0 flex-col gap-2 lg:w-[190px] lg:gap-3">
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 bg-[#0a1c12] p-3 lg:p-4">
                {detailPanelImages[0] && (
                  <HeroMotionImage imageUrl={detailPanelImages[0]} banner={banner} imageSizes="190px" alt="Doku görseli" className="absolute inset-0 h-full w-full object-cover" isPriorityImage={false} />
                )}
              </div>
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 bg-[#0f281b] p-3 lg:p-4">
                {detailPanelImages[1] ? (
                  <HeroMotionImage imageUrl={detailPanelImages[1]} banner={banner} imageSizes="190px" alt="Atölye detayı" className="absolute inset-0 h-full w-full object-cover" isPriorityImage={false} />
                ) : (
                  <div className="h-full rounded-xl bg-white/[0.03]" aria-hidden />
                )}
              </div>
            </div>
          </div>

          <div className="relative min-h-[78px] lg:min-h-[92px] flex-1 overflow-hidden rounded-2xl border border-white/5 bg-[#10271b] p-3 lg:p-4">
            {detailPanelImages[2] && (
              <HeroMotionImage imageUrl={detailPanelImages[2]} banner={banner} imageSizes="(max-width: 768px) 42vw, 380px" alt="Atölye notu" className="absolute inset-0 h-full w-full object-cover" isPriorityImage={false} />
            )}
          </div>
        </div>
      </div>

      <div
        className={`${heroContentClass(isSliderActive)} relative z-10 w-full shrink-0 border-t border-white/10 pt-1.5 md:pt-2 lg:pt-3`}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-3 gap-1 md:gap-3 text-[#b4c5bc] lg:gap-4">
          <div className="flex min-h-[40px] md:min-h-[48px] lg:min-h-[54px] flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 lg:gap-3 px-1 md:px-2 text-center lg:px-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5" className="md:h-7 md:w-7 lg:h-8 lg:w-8 shrink-0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
            <div>
              <div className="text-white font-serif text-[10px] md:text-base lg:text-lg leading-tight">Özel Ölçü</div>
              <div className="hidden md:block text-xs lg:text-sm">İsteğinize göre</div>
            </div>
          </div>
          <div className="flex min-h-[40px] md:min-h-[48px] lg:min-h-[54px] flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 lg:gap-3 border-l border-white/10 px-1 md:px-2 md:pl-4 text-center lg:px-0 lg:pl-5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5" className="md:h-7 md:w-7 lg:h-8 lg:w-8 shrink-0"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10"/></svg>
            <div>
              <div className="text-white font-serif text-[10px] md:text-base lg:text-lg leading-tight">Doğal Malzeme</div>
              <div className="hidden md:block text-xs lg:text-sm">Sürdürülebilir</div>
            </div>
          </div>
          <div className="flex min-h-[40px] md:min-h-[48px] lg:min-h-[54px] flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 lg:gap-3 border-l border-white/10 px-1 md:px-2 md:pl-4 text-center lg:px-0 lg:pl-5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="md:h-7 md:w-7 lg:h-8 lg:w-8 shrink-0"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
            <div>
              <div className="text-white font-serif text-[10px] md:text-base lg:text-lg leading-tight">El İşçiliği</div>
              <div className="hidden md:block text-xs lg:text-sm">Atölyemizde</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

CraftsmanshipGridBanner.displayName = 'CraftsmanshipGridBanner';

export default CraftsmanshipGridBanner;
