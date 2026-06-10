import React from 'react';
import { Link } from '@/src/lib/navigation';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  BannerImageSlider,
  TITLE_STYLE,
  heroContentClass,
  renderHighlightedTitle,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const ElegantCraftsmanshipBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  shouldAnimateMedia,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  return (
    <div className={`hero-template hero-template-elegant relative h-full w-full overflow-hidden ${theme.rootBgClass} flex flex-col justify-between`}>
      <BannerImageSlider
        banner={banner}
        idx={idx}
        isSliderActive={isSliderActive}
        sliderAnimationKey={sliderAnimationKey}
        showSliderDots={false}
        shouldAnimateMedia={shouldAnimateMedia}
        accentDotClass={theme.accentDotClass}
      />

      <div className={`absolute inset-0 z-10 ${theme.overlayClass}`} />

      {/* Main Content */}
      <div className="relative z-20 mx-auto w-full max-w-7xl flex-1 flex flex-col justify-center items-center text-center px-4 sm:px-10 lg:px-12 pt-5 sm:pt-10 lg:pt-12">
        <div
          key={`elegant-content-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} w-full max-w-4xl flex flex-col items-center gap-2.5 sm:gap-3 lg:gap-4`}
        >
          {banner.badge && (
            <div className="hero-content-item flex items-center justify-center gap-4 w-full">
               <div className="h-[1px] w-12 bg-[#eab308]/50"></div>
               <span className={theme.badgeClass}>{banner.badge}</span>
               <div className="h-[1px] w-12 bg-[#eab308]/50"></div>
            </div>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-white')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item ${theme.subtitleClass} max-w-2xl`}>
              {banner.subtitle}
            </p>
          )}

          <div className="hero-content-item mt-1.5 flex flex-wrap justify-center items-center gap-2 sm:mt-2 sm:gap-3">
            {(banner.buttonText || banner.link) && (
              <Link
                to={banner.link || '/urunler'}
                className={theme.buttonClass}
              >
                {banner.buttonText || 'Ürünleri Keşfet'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
              </Link>
            )}
            {banner.showSecondButton && banner.secondButtonText && (
              <Link
                to={banner.secondButtonLink || '/iletisim'}
                className={`hidden sm:inline-flex ${theme.secondaryButtonClass}`}
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="mr-1 h-2.5 w-2.5 sm:h-4 sm:w-4"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                {banner.secondButtonText}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Feature Bar at bottom */}
      <div
        className={`${heroContentClass(isSliderActive)} relative z-20 w-full bg-black/60 backdrop-blur-md border-t border-white/10`}
      >
        <div className="grid grid-cols-4 max-w-7xl mx-auto">
          {/* Item 1 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 border-r border-white/5 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-1 md:mb-2 lg:mb-3 md:h-[22px] md:w-[22px] lg:h-6 lg:w-6 group-hover:scale-110 transition-transform"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">
              <span className="md:hidden">UZUN<br />YILLAR DAYANIM</span>
              <span className="hidden md:inline">UZUN YILLAR DAYANIM</span>
            </span>
            <span className="hidden md:block text-[10px] text-stone-400">Dış mekan koşullarına dirençli</span>
          </div>
          {/* Item 2 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 border-r border-white/5 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-1 md:mb-2 lg:mb-3 md:h-[22px] md:w-[22px] lg:h-6 lg:w-6 group-hover:scale-110 transition-transform"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10"></path></svg>
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">
              <span className="md:hidden">%100<br />DOĞAL AHŞAP</span>
              <span className="hidden md:inline">%100 DOĞAL AHŞAP</span>
            </span>
            <span className="hidden md:block text-[10px] text-stone-400">Sertifikalı birinci malzeme</span>
          </div>
          {/* Item 3 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 border-r border-white/5 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="-mt-0.5 mb-1 md:-mt-1 md:mb-2 md:h-[22px] md:w-[22px] lg:-mt-1.5 lg:mb-3 lg:h-6 lg:w-6 group-hover:scale-110 transition-transform">
              <path d="m15 12-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"></path>
              <path d="M17.6 15 22 10.6"></path>
              <path d="m20.9 11.7-7.6-7.6a3 3 0 0 0-4.2 0L7 6.1l7.6 7.6"></path>
            </svg>
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">
              <span className="md:hidden">EL<br />İŞÇİLİĞİ</span>
              <span className="hidden md:inline">EL İŞÇİLİĞİ</span>
            </span>
            <span className="hidden md:block text-[10px] text-stone-400">Her parça usta ellerden çıkar</span>
          </div>
          {/* Item 4 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-1 md:mb-2 lg:mb-3 md:h-[22px] md:w-[22px] lg:h-6 lg:w-6 group-hover:scale-110 transition-transform"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">
              <span className="md:hidden">ÖZEL<br />ÖLÇÜ</span>
              <span className="hidden md:inline">ÖZEL ÖLÇÜ</span>
            </span>
            <span className="hidden md:block text-[10px] text-stone-400">Projelere mimari Üretim</span>
          </div>
        </div>
      </div>

    </div>
  );
});

ElegantCraftsmanshipBanner.displayName = 'ElegantCraftsmanshipBanner';

export default ElegantCraftsmanshipBanner;
