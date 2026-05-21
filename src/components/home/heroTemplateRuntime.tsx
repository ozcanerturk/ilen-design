import React, { Suspense } from 'react';
import LiteYouTube from '../LiteYouTube';
import './heroBanners.css';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { extractYoutubeId } from '../../utils/youtube';
import { getBannerImageSizes } from '../../utils/imageVariants';
import {
  getHeroBannerTheme,
  resolveBannerTemplate,
  type HeroBannerDesignTemplateKey,
  type HeroBannerThemeTokens,
} from './heroBannerThemes';
import {
  BannerImageSlider,
  HeroMotionImage,
  HeroContentBlock,
  resolveBannerHeightValue,
  type SliderAnimationProps,
} from './heroTemplateShared';

// Her template ayri lazy chunk olarak yukleniyor. Sadece kullanilan template'in
// ~10-25KB'lik kodu indirilir; admin baska bir template'e gecince yeni chunk
// arka planda yuklenir. StandardBannerFallback dispatcher icinde tutulur (lazy
// chunk yuklenememesi durumunda her zaman calisan guvenli fallback).
const NatureSplitBanner = React.lazy(() => import('./templates/NatureSplitBanner'));
const VideoSplitBanner = React.lazy(() => import('./templates/VideoSplitBanner'));
const NatureCardBanner = React.lazy(() => import('./templates/NatureCardBanner'));
const BrandStoryCardBanner = React.lazy(() => import('./templates/BrandStoryCardBanner'));
const CraftsmanshipGridBanner = React.lazy(() => import('./templates/CraftsmanshipGridBanner'));
const ElegantCraftsmanshipBanner = React.lazy(() => import('./templates/ElegantCraftsmanshipBanner'));
const EditorialMagazineBanner = React.lazy(() => import('./templates/EditorialMagazineBanner'));
const MosaicShowcaseBanner = React.lazy(() => import('./templates/MosaicShowcaseBanner'));
const FullscreenImageMobileBanner = React.lazy(() => import('./templates/FullscreenImageMobileBanner'));
const PolaroidStickerMobileBanner = React.lazy(() => import('./templates/PolaroidStickerMobileBanner'));

const TEMPLATE_LOADERS: Record<HeroBannerDesignTemplateKey, () => Promise<unknown>> = {
  'nature-split': () => import('./templates/NatureSplitBanner'),
  'video-split': () => import('./templates/VideoSplitBanner'),
  'nature-card': () => import('./templates/NatureCardBanner'),
  'brand-story-card': () => import('./templates/BrandStoryCardBanner'),
  'craftsmanship-grid': () => import('./templates/CraftsmanshipGridBanner'),
  'elegant-craftsmanship': () => import('./templates/ElegantCraftsmanshipBanner'),
  'editorial-magazine': () => import('./templates/EditorialMagazineBanner'),
  'mosaic-showcase': () => import('./templates/MosaicShowcaseBanner'),
  'mobile-fullscreen': () => import('./templates/FullscreenImageMobileBanner'),
  'mobile-polaroid': () => import('./templates/PolaroidStickerMobileBanner'),
};

const preloadedTemplates = new Set<HeroBannerDesignTemplateKey>();

// Slider rotation sirasinda banner template'leri arka planda preload edilir;
// kullanici slider'a tikladiginda chunk hazir.
export const preloadHeroTemplate = (key: HeroBannerDesignTemplateKey | 'standard') => {
  if (key === 'standard') return;
  if (preloadedTemplates.has(key)) return;
  preloadedTemplates.add(key);
  TEMPLATE_LOADERS[key]?.().catch(() => {
    preloadedTemplates.delete(key);
  });
};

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

// Template chunk yuklenirken initial hero gorseli ekranda kalmali; aksi halde
// React initial-shell'i kaldirdigi anda kullanici bos hero alani gorur.
const TemplateLoadingFallback = ({ banner }: { banner: HeroBanner }) => {
  const shouldShowFallbackImage = !!banner.imageUrl && banner.type !== 'video' && banner.type !== 'text';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a261d]" aria-hidden="true">
      {shouldShowFallbackImage && (
        <HeroMotionImage
          imageUrl={banner.imageUrl}
          banner={banner}
          imageSizes={getBannerImageSizes(banner.width)}
          className="img-focus-responsive absolute inset-0 h-full w-full object-cover"
          isPriorityImage
        />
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
  const theme = getHeroBannerTheme(template === 'standard' ? 'brand-story-card' : template);
  const isSplitLikeTemplate = template === 'video-split' || template === 'nature-split';
  const isBrandStoryTemplate = template === 'brand-story-card';
  const isElegantCraftsmanshipTemplate = template === 'elegant-craftsmanship';
  const isCraftsmanshipGridTemplate = template === 'craftsmanship-grid';
  const isEditorialMagazineTemplate = template === 'editorial-magazine';
  const isMosaicShowcaseTemplate = template === 'mosaic-showcase';
  const isMobileFullscreenTemplate = template === 'mobile-fullscreen';
  const isMobilePolaroidTemplate = template === 'mobile-polaroid';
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
    : isBrandStoryTemplate
      ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
      : isElegantCraftsmanshipTemplate || isCraftsmanshipGridTemplate
        ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
        : isEditorialMagazineTemplate || isMosaicShowcaseTemplate
          ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
          : isMobileFullscreenTemplate
            ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
            : isMobilePolaroidTemplate
              ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
              : isSplitLikeTemplate
                  ? 'h-[320px] md:h-[520px] lg:h-[var(--hero-desktop-height)]'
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
        <Suspense fallback={<TemplateLoadingFallback banner={banner} />}>
          {template === 'nature-card' && (
            <NatureCardBanner
              banner={banner}
              idx={idx}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              shouldAnimateMedia={shouldAnimateMedia}
              theme={theme}
            />
          )}
          {template === 'brand-story-card' && (
            <BrandStoryCardBanner
              banner={banner}
              idx={idx}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
          {template === 'nature-split' && (
            <NatureSplitBanner
              banner={banner}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
          {template === 'video-split' && (
            <VideoSplitBanner
              banner={banner}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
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
          {template === 'mosaic-showcase' && (
            <MosaicShowcaseBanner
              banner={banner}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
          {template === 'mobile-fullscreen' && (
            <FullscreenImageMobileBanner
              banner={banner}
              isSliderActive={isSliderActive}
              sliderAnimationKey={sliderAnimationKey}
              theme={theme}
            />
          )}
          {template === 'mobile-polaroid' && (
            <PolaroidStickerMobileBanner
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
        </Suspense>
      </div>
    </div>
  );
});

HeroTemplateSwitch.displayName = 'HeroTemplateSwitch';

export default HeroTemplateSwitch;
