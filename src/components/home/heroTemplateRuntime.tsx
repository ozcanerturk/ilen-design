import React from 'react';
import LiteYouTube from '../LiteYouTube';
import './heroBanners.css';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { extractYoutubeId } from '../../utils/youtube';
import {
  getHeroBannerTheme,
  resolveBannerTemplate,
  type HeroBannerThemeTokens,
} from './heroBannerThemes';
import {
  BannerImageSlider,
  HeroContentBlock,
  resolveBannerHeightValue,
  type SliderAnimationProps,
} from './heroTemplateShared';

// Hero template'leri main bundle'in parcasi olarak yuklenir. Lazy-chunk modeli
// (her template ayri chunk + Suspense) LCP elementi olan hero icin anti-pattern:
// skeleton flash + resim snap'i yaratir. Faz 13'te kullanilmayan 10 taslak
// sablon projeden kaldirildi; kalan 3 sablonun kodu kucuk oldugu icin main
// bundle'da kalmasi LCP'yi geriletmez, zero-flash saglar.
import CraftsmanshipGridBanner from './templates/CraftsmanshipGridBanner';
import ElegantCraftsmanshipBanner from './templates/ElegantCraftsmanshipBanner';
import EditorialMagazineBanner from './templates/EditorialMagazineBanner';


const StandardBannerFallback: React.FC<{
  banner: HeroBanner;
  idx: number;
  isFirst: boolean;
  theme: HeroBannerThemeTokens;
} & SliderAnimationProps> = ({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  showSliderDots,
  shouldAnimateMedia,
  theme,
}) => {
  const videoId = banner.type === 'video' || (banner.type !== 'text' && extractYoutubeId(banner.youtubeUrl)) ? extractYoutubeId(banner.youtubeUrl) : null;

  return (
    <div className={`hero-template hero-template-standard relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {videoId ? (
        <LiteYouTube
          videoId={videoId}
          title={banner.title || 'Banner Video'}
          className="absolute inset-0 w-full h-full pointer-events-auto"
          thumbnailQuality="maxres"
        />
      ) : banner.type === 'text' ? null : (
        <BannerImageSlider
          banner={banner}
          idx={idx}
          isSliderActive={isSliderActive}
          sliderAnimationKey={sliderAnimationKey}
          showSliderDots={showSliderDots}
          shouldAnimateMedia={shouldAnimateMedia}
          accentDotClass={theme.accentDotClass}
        />
      )}

      <div className={`absolute inset-0 pointer-events-none z-10 ${theme.overlayClass}`} />

      {(banner.title || banner.subtitle || banner.badge || banner.link) && (
        <div className="absolute inset-0 z-20 flex flex-col px-[clamp(24px,5vw,48px)] py-[clamp(24px,5vw,48px)]">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="standard-content"
            primaryButtonFallback="Hemen İncele"
          />
        </div>
      )}
    </div>
  );
};

const HeroTemplateSwitch = React.memo(({
  banner,
  isFirst,
  idx,
  isSliderActive,
  sliderAnimationKey,
  showSliderDots,
  shouldAnimateMedia,
}: {
  banner: HeroBanner;
  isFirst: boolean;
  idx: number;
} & SliderAnimationProps) => {
  const template = resolveBannerTemplate(banner);
  const theme = getHeroBannerTheme(template);
  const isMobileOnly = banner.showOnlyOnMobile === true || banner.showOnlyOnMobile === 'true';
  const effectiveShowSliderDots = showSliderDots ?? banner.galleryShowDots ?? true;

  let widthClass = isMobileOnly ? 'w-full' : (isFirst ? 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666%-6px)]' : 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-6px)]');
  if (!isMobileOnly && banner.width && banner.width !== 'auto') {
    if (banner.width === '1/4') { widthClass = 'w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]'; }
    else if (banner.width === '1/3') { widthClass = 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]'; }
    else if (banner.width === '1/2') { widthClass = 'w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]'; }
    else if (banner.width === '2/3') { widthClass = 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]'; }
    else if (banner.width === '3/4') { widthClass = 'w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]'; }
    else if (banner.width === 'full') { widthClass = 'w-full'; }
  } else if (!isMobileOnly && (!banner.width || banner.width === 'auto')) {
    widthClass = 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
  }

  // Mobil hero TUM templatelar icin 320px (HERO_BANNER_HEIGHT_MAX_MOBILE)
  // ile sabit — initial-shell, computeHeroReservedHeight ve gercek render
  // birebir 320px goruyor, gectikleri arada zero CLS. Tablet/desktop'ta md+
  // breakpoint'te template-bazli yukseklikler devreye giriyor.
  const heightClass = isMobileOnly
    ? 'h-[320px]'
    : 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]';
  const desktopHeightValue = resolveBannerHeightValue(banner.bannerHeight, 560) || '560px';
  // Mobile: inline style YOK (Tailwind 'h-[320px]' authoritative). mobileHeight admin'den
  // farkli set edilse bile mobil tum templatelar 320px goruyor.
  const heightStyle = isMobileOnly
    ? undefined
    : ({ '--hero-desktop-height': desktopHeightValue } as React.CSSProperties);

  return (
    <div className={`${widthClass} ${heightClass} relative overflow-hidden`} style={heightStyle}>
      <div className="relative overflow-hidden block shadow-lg w-full h-full">
          {template === 'elegant-craftsmanship' && (
            <ElegantCraftsmanshipBanner
              banner={banner}
              idx={idx}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              shouldAnimateMedia={shouldAnimateMedia}
              theme={theme}
            />
          )}
          {template === 'craftsmanship-grid' && (
            <CraftsmanshipGridBanner
              banner={banner}
              theme={theme}
              isMobileOnly={isMobileOnly}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
            />
          )}
          {template === 'editorial-magazine' && (
            <EditorialMagazineBanner
              banner={banner}
              idx={idx}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
          {template === 'standard' && (
            <StandardBannerFallback
              banner={banner}
              idx={idx}
              isFirst={isFirst}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              showSliderDots={effectiveShowSliderDots}
              shouldAnimateMedia={shouldAnimateMedia}
              theme={theme}
            />
          )}
      </div>
    </div>
  );
});

HeroTemplateSwitch.displayName = 'HeroTemplateSwitch';

export default HeroTemplateSwitch;
