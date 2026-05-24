import React from 'react';
import type { HeroBanner } from '../../admin/AdminHeroBanners';
import type { HeroBannerThemeTokens } from '../heroBannerThemes';
import {
  BannerImageSlider,
  HeroContentBlock,
  heroContentClass,
  type SliderAnimationProps,
} from '../heroTemplateShared';

const NatureCardBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  shouldAnimateMedia,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  return (
    <div className={`hero-template hero-template-nature relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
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

      <div className="absolute inset-y-0 inset-x-0 z-20 mx-auto flex w-full max-w-7xl flex-row items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 md:px-8 lg:px-12">
        {/* Sol İçerik Paneli */}
        <div className="relative w-[52%] max-w-xl pt-2 sm:w-[62%] sm:pt-8 md:w-[52%] md:pt-0 lg:w-1/2">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="nature-content"
            primaryButtonFallback="KOLEKSİYONU İNCELE"
          />
        </div>

        {/* Sağ Kart Paneli */}
        <div className="relative mt-0 block w-[44%] max-w-[166px] shrink-0 pb-0 md:w-[220px] md:max-w-none lg:w-[380px] xl:w-[420px]">
          <div
            className={`${heroContentClass(isSliderActive)} min-h-[148px] rounded-2xl border border-white/10 bg-stone-900/60 p-3 shadow-2xl backdrop-blur-xl min-[390px]:min-h-[150px] min-[390px]:p-3.5 md:min-h-0 md:rounded-3xl md:p-3 lg:p-6`}
          >
            <div className="mb-2 flex items-center justify-between gap-2 md:mb-2 lg:mb-6">
              <div className="flex h-6 w-6 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] md:h-9 md:w-9 md:rounded-2xl lg:h-12 lg:w-12">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="lg:h-5 lg:w-5">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20z" />
                  <path d="M2 22s2-7 9-10" />
                </svg>
              </div>
              <div className="grid grid-cols-3 gap-1" aria-hidden>
                {['UV', 'SU', 'VİDA'].map((item) => (
                  <span key={item} className="flex h-[18px] w-[18px] items-center justify-center rounded-lg border border-white/10 bg-black/20 text-[5.5px] font-bold text-[#D4AF37] md:h-7 md:w-7 md:rounded-xl md:text-[7px] lg:h-8 lg:w-8 lg:text-[8px]">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <h3 className="mb-1 text-[13px] font-semibold leading-[1.18] text-white min-[390px]:text-[13.5px] md:mb-2 md:text-base lg:mb-3 lg:text-xl">Tescilli Tasarımlar</h3>
            <p className="hero-nature-proof-copy mb-0 text-[9.5px] leading-[1.5] text-stone-300 md:mb-3 md:text-xs md:leading-snug lg:mb-6 lg:text-sm lg:leading-relaxed">Her ürün, koruyucu membran ve vida bağlantı sistemiyle dış mekan koşullarına dayanıklı üretilir.</p>

            <div className="hidden border-t border-white/10 pt-3 lg:pt-4 sm:flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37] mb-1">Atölye Standardı</p>
                <p className="text-xs lg:text-sm font-bold text-white">Iroko • Membran • Vida</p>
              </div>
              <div className="flex h-8 w-8 lg:h-10 lg:w-10 shrink-0 items-center justify-center rounded-xl bg-black/20 text-[#D4AF37]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lg:h-[18px] lg:w-[18px]"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

NatureCardBanner.displayName = 'NatureCardBanner';

export default NatureCardBanner;
