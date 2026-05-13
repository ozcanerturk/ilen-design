import React, { useState, useEffect } from 'react';
import { m, type Variants } from 'framer-motion';
import { Link } from 'react-router-dom';
import LiteYouTube from '../LiteYouTube';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { getBannerImageSizes, getResponsiveImageProps } from '../../utils/imageVariants';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';
import { extractYoutubeId } from '../../utils/youtube';
import {
  getHeroBannerTheme,
  resolveBannerTemplate,
  HERO_TITLE_FONT_FAMILY,
  type HeroBannerThemeTokens,
} from './heroBannerThemes';

const TITLE_STYLE: React.CSSProperties = { fontFamily: HERO_TITLE_FONT_FAMILY };

const SLIDER_KEN_BURNS_DURATION = 5;
const heroContentEase: [number, number, number, number] = [0.22, 1, 0.36, 1];

const sliderContentVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.58, ease: heroContentEase, staggerChildren: 0.08 },
  },
};
const sliderContentItemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.52, ease: heroContentEase } },
};

interface SliderAnimationProps {
  isSliderActive?: boolean;
  sliderAnimationKey?: string | number;
  showSliderArrows?: boolean;
  showSliderDots?: boolean;
  shouldAnimateMedia?: boolean;
  forceMobileLayout?: boolean;
}

const textAlignClass: Record<string, string> = {
  left: 'text-left items-start',
  center: 'text-center items-center',
  right: 'text-right items-end',
};

const justifyClass: Record<string, string> = {
  top: 'justify-start',
  center: 'justify-center',
  bottom: 'justify-end',
};

const getAdjacentImageIndexes = (imageCount: number, currentIndex: number) => {
  if (imageCount <= 0) return [];
  if (imageCount <= 3) return Array.from({ length: imageCount }, (_, index) => index);

  const normalizedIndex = ((currentIndex % imageCount) + imageCount) % imageCount;
  return Array.from(new Set([
    normalizedIndex,
    (normalizedIndex - 1 + imageCount) % imageCount,
    (normalizedIndex + 1) % imageCount,
  ]));
};

const getHeroImageFitStyle = (objectPosition?: string): React.CSSProperties => ({
  aspectRatio: 'auto',
  objectPosition: objectPosition || 'center',
});

const resolveAlign = (banner: HeroBanner): 'left' | 'center' | 'right' => {
  const a = banner.textAlign || banner.titleAlign;
  if (a === 'left' || a === 'center' || a === 'right') return a;
  return 'left';
};

const resolveVertical = (banner: HeroBanner): 'top' | 'center' | 'bottom' => {
  const v = banner.textPosition;
  if (v === 'top' || v === 'center' || v === 'bottom') return v;
  return 'center';
};

interface ContentBlockProps {
  banner: HeroBanner;
  theme: HeroBannerThemeTokens;
  sliderAnimationKey?: string | number;
  isSliderActive?: boolean;
  contentKey: string;
  primaryButtonFallback?: string;
  showFeatureRow?: boolean;
  showSubtitleDivider?: boolean;
}

const HeroContentBlock: React.FC<ContentBlockProps> = ({
  banner,
  theme,
  sliderAnimationKey,
  isSliderActive,
  contentKey,
  primaryButtonFallback,
  showFeatureRow,
  showSubtitleDivider,
}) => {
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);

  return (
    <m.div
      key={`${contentKey}-${sliderAnimationKey ?? banner.id}`}
      className={`relative z-10 flex h-full w-full flex-col gap-4 sm:gap-5 ${justifyClass[vertical]} ${textAlignClass[align]}`}
      variants={sliderContentVariants}
      initial={isSliderActive ? 'hidden' : false}
      animate={isSliderActive === false ? 'hidden' : 'visible'}
    >
      {banner.badge && (
        <m.span variants={sliderContentItemVariants} className={`w-fit ${theme.badgeClass}`}>
          {banner.badge}
        </m.span>
      )}

      {banner.title && (
        <m.h2 variants={sliderContentItemVariants} className={theme.titleClass} style={TITLE_STYLE}>
          {banner.title}
        </m.h2>
      )}

      {banner.subtitle && (
        <m.p variants={sliderContentItemVariants} className={`max-w-xl ${theme.subtitleClass}`}>
          {banner.subtitle}
        </m.p>
      )}

      {showSubtitleDivider && (
        <m.div
          variants={sliderContentItemVariants}
          className="h-px w-full max-w-md bg-stone-300/60"
          aria-hidden
        />
      )}

      {showFeatureRow && (
        <m.div
          variants={sliderContentItemVariants}
          className="grid w-full grid-cols-3 gap-3 sm:gap-6 md:gap-8"
        >
          <FeatureCell icon="leaf" label="DOĞAL YAPI" value="100% Ahşap" accentClass={theme.accentTextClass} />
          <FeatureCell icon="shield" label="DAYANIKLI" value="Membran Koruma" accentClass={theme.accentTextClass} />
          <FeatureCell icon="award" label="KALİTE" value="El İşçiliği" accentClass={theme.accentTextClass} />
        </m.div>
      )}

      {(banner.buttonText || banner.link) && (
        <m.div variants={sliderContentItemVariants} className="flex flex-wrap items-center gap-3">
          <Link
            to={banner.link || '/urunler'}
            className={`pointer-events-auto ${theme.buttonClass}`}
          >
            {banner.buttonText || primaryButtonFallback || 'Keşfet'}
          </Link>
        </m.div>
      )}
    </m.div>
  );
};

type FeatureIcon = 'leaf' | 'shield' | 'award';

const FEATURE_ICON_PATHS: Record<FeatureIcon, React.ReactNode> = {
  leaf: (
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10" />
  ),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
};

const FeatureCell: React.FC<{ icon: FeatureIcon; label: string; value: string; accentClass: string }> = ({
  icon,
  label,
  value,
  accentClass,
}) => (
  <div className="flex flex-col items-center gap-1.5 sm:gap-2 text-center">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-5 w-5 sm:h-6 sm:w-6 ${accentClass}`}
      aria-hidden
    >
      {FEATURE_ICON_PATHS[icon]}
    </svg>
    <span className="text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.16em] sm:tracking-[0.18em] opacity-60 leading-tight">
      {label}
    </span>
    <span className="text-[11px] sm:text-xs font-bold leading-tight">{value}</span>
  </div>
);

const BannerImageSlider = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  showSliderDots,
  shouldAnimateMedia = true,
  accentDotClass,
}: {
  banner: HeroBanner;
  idx: number;
  accentDotClass: string;
} & SliderAnimationProps) => {
  const images = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean),
    [banner.gallery, banner.imageUrl]
  );
  const imagesKey = React.useMemo(() => images.join('|'), [images]);
  const isPriorityImage = true;
  const imageSizes = getBannerImageSizes(banner.width);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isGalleryReady, setIsGalleryReady] = useState(images.length <= 1);
  const observerRef = React.useRef<IntersectionObserver | null>(null);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );

  const setSliderElement = React.useCallback((node: HTMLDivElement | HTMLImageElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setIsInViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting || entry.intersectionRatio > 0),
      { rootMargin: '200px 0px', threshold: 0.01 }
    );
    observer.observe(node);
    observerRef.current = observer;
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => setIsPageVisible(document.visibilityState === 'visible');
    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (images.length <= 1) {
      setIsGalleryReady(true);
      return;
    }
    setIsGalleryReady(false);
    return runAfterCriticalPaint(() => setIsGalleryReady(true), idx === 0 ? 2400 : 1600);
  }, [idx, images.length, imagesKey]);

  useEffect(() => { setCurrentIdx(0); }, [imagesKey]);

  useEffect(() => {
    if (!isGalleryReady || images.length <= 1 || !isInViewport || !isPageVisible || !shouldAnimateMedia) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentIdx((prev: number) => (prev + 1) % images.length);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [images.length, isGalleryReady, isInViewport, isPageVisible, shouldAnimateMedia]);

  if (images.length <= 1 || !isGalleryReady) {
    return (
      <m.img
        ref={setSliderElement}
        {...getResponsiveImageProps(images[0] || '', 'banner', undefined, getHeroImageFitStyle(banner.imageObjectPosition), banner.imageVariants, imageSizes)}
        alt={banner.title}
        width={1200}
        height={675}
        className="absolute inset-0 h-full w-full object-cover transform transition-transform duration-[10s] ease-out"
        initial={false}
        animate={{ scale: 1 }}
        transition={{ duration: SLIDER_KEN_BURNS_DURATION, ease: 'linear' }}
        loading={isPriorityImage ? 'eager' : 'lazy'}
        fetchPriority={isPriorityImage ? 'high' : 'auto'}
        decoding={isPriorityImage ? 'sync' : 'async'}
      />
    );
  }

  const renderedImageIndexes = getAdjacentImageIndexes(images.length, currentIdx);

  return (
    <div ref={setSliderElement} className="absolute inset-0 w-full h-full">
      {renderedImageIndexes.map((i) => {
        const imageUrl = images[i];
        if (!imageUrl) return null;
        return (
          <m.img
            key={`${imageUrl}-${i}-${isSliderActive ? sliderAnimationKey : 'idle'}`}
            {...getResponsiveImageProps(imageUrl, 'banner', undefined, getHeroImageFitStyle(banner.imageObjectPosition), imageUrl === banner.imageUrl ? banner.imageVariants : undefined, imageSizes)}
            alt={banner.title}
            width={1200}
            height={675}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out transform ${i === currentIdx ? 'opacity-100 z-0' : 'opacity-0 -z-10'}`}
            initial={false}
            animate={{ scale: 1 }}
            transition={{ duration: SLIDER_KEN_BURNS_DURATION, ease: 'linear' }}
            loading={isPriorityImage && i === 0 ? 'eager' : 'lazy'}
            fetchPriority={isPriorityImage && i === 0 ? 'high' : 'auto'}
            decoding={isPriorityImage && i === 0 ? 'sync' : 'async'}
          />
        );
      })}
      {showSliderDots !== false && (
        <div className="absolute top-4 inset-x-0 flex justify-center gap-1.5 z-20 pointer-events-none">
          {images.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 shadow-sm ${i === currentIdx ? `w-6 ${accentDotClass}` : 'w-2 bg-white/40'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

const LuxuryCardBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  showSliderDots,
  shouldAnimateMedia = true,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const images = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean),
    [banner.gallery, banner.imageUrl]
  );
  const imagesKey = React.useMemo(() => images.join('|'), [images]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const isPriority = idx === 0;
  const imageSizes = '(max-width: 767px) 100vw, (max-width: 1280px) 92vw, 1280px';
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);

  useEffect(() => {
    if (images.length <= 1 || !shouldAnimateMedia) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentIdx((prev) => (prev + 1) % images.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [images.length, shouldAnimateMedia]);

  useEffect(() => { setCurrentIdx(0); }, [imagesKey]);

  const sidePadding = align === 'center' ? 'px-[clamp(28px,7vw,96px)]' : align === 'right' ? 'pr-[clamp(28px,7vw,96px)] pl-[clamp(20px,4vw,48px)]' : 'pl-[clamp(28px,7vw,96px)] pr-[clamp(20px,4vw,48px)]';

  return (
    <div className={`hero-template hero-template-luxury relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {getAdjacentImageIndexes(images.length, currentIdx).map((imageIdx) => {
        const imageUrl = images[imageIdx];
        if (!imageUrl) return null;
        return (
          <m.img
            key={`${imageUrl}-${imageIdx}-${isSliderActive ? sliderAnimationKey : 'idle'}`}
            {...getResponsiveImageProps(imageUrl, 'banner', undefined, getHeroImageFitStyle(banner.imageObjectPosition), imageUrl === banner.imageUrl ? banner.imageVariants : undefined, imageSizes)}
            alt={banner.title || 'Hero banner'}
            width={1440}
            height={860}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${imageIdx === currentIdx ? 'opacity-100' : 'opacity-0'}`}
            initial={false}
            animate={{ scale: 1 }}
            transition={{ duration: SLIDER_KEN_BURNS_DURATION, ease: 'linear' }}
            loading={isPriority && imageIdx === 0 ? 'eager' : 'lazy'}
            fetchPriority={isPriority && imageIdx === 0 ? 'high' : 'auto'}
            decoding={isPriority && imageIdx === 0 ? 'sync' : 'async'}
          />
        );
      })}

      <div className={`absolute inset-0 ${theme.overlayClass}`} />

      <div
        className={`absolute inset-y-0 z-10 flex flex-col py-[clamp(42px,7vw,86px)] ${sidePadding} ${justifyClass[vertical]} ${textAlignClass[align]}`}
        style={{
          width: align === 'center' ? '100%' : 'min(100%, 720px)',
          left: align === 'right' ? 'auto' : 0,
          right: align === 'right' ? 0 : 'auto',
        }}
      >
        <HeroContentBlock
          banner={banner}
          theme={theme}
          sliderAnimationKey={sliderAnimationKey}
          isSliderActive={isSliderActive}
          contentKey="luxury-content"
          primaryButtonFallback="KEŞFET"
        />
      </div>

      {images.length > 1 && showSliderDots !== false && (
        <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {images.map((_, imageIdx) => (
            <span
              key={imageIdx}
              className={`h-1.5 rounded-full transition-all duration-300 ${imageIdx === currentIdx ? `w-10 ${theme.accentDotClass}` : 'w-2 bg-white/45'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

const SplitShowcaseBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  forceMobileLayout,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const isPriority = idx === 0;
  const mediaFirst = banner.splitMediaSide === 'left';
  const mainImageSizes = '(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 640px';

  return (
    <div className={`hero-template hero-template-split flex h-full min-h-0 ${forceMobileLayout ? 'flex-col' : 'flex-col md:flex-row'} ${theme.rootBgClass}`}>
      <div
        className={`relative flex min-w-0 flex-1 flex-col overflow-hidden ${theme.contentBgClass} px-[clamp(24px,5vw,64px)] py-[clamp(28px,5vw,64px)]`}
        style={{ order: mediaFirst ? 2 : 1 }}
      >
        <HeroContentBlock
          banner={banner}
          theme={theme}
          sliderAnimationKey={sliderAnimationKey}
          isSliderActive={isSliderActive}
          contentKey="split-content"
          primaryButtonFallback="Hemen İncele"
        />
      </div>

      <div
        className={`relative min-w-0 flex-1 ${forceMobileLayout ? 'h-[46%]' : 'h-[46%] md:h-full'}`}
        style={{ order: mediaFirst ? 1 : 2 }}
      >
        {banner.imageUrl && (
          <m.img
            {...getResponsiveImageProps(banner.imageUrl, 'banner', undefined, getHeroImageFitStyle(banner.imageObjectPosition), banner.imageVariants, mainImageSizes)}
            alt={banner.title || 'Hero banner'}
            width={1200}
            height={900}
            className="absolute inset-0 h-full w-full object-cover"
            initial={false}
            animate={{ scale: 1 }}
            transition={{ duration: SLIDER_KEN_BURNS_DURATION, ease: 'linear' }}
            loading={isPriority ? 'eager' : 'lazy'}
            fetchPriority={isPriority ? 'high' : 'auto'}
            decoding={isPriority ? 'sync' : 'async'}
          />
        )}
      </div>
    </div>
  );
});

const VideoSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  forceMobileLayout,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);

  return (
    <div className={`hero-template hero-template-video-split flex h-full min-h-0 ${forceMobileLayout ? 'flex-col' : 'flex-col md:flex-row'} ${theme.rootBgClass}`}>
      <div
        className={`relative flex min-w-0 flex-1 flex-col overflow-hidden ${theme.contentBgClass} px-[clamp(24px,5vw,64px)] py-[clamp(28px,5vw,64px)]`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        <HeroContentBlock
          banner={banner}
          theme={theme}
          sliderAnimationKey={sliderAnimationKey}
          isSliderActive={isSliderActive}
          contentKey="video-split-content"
          primaryButtonFallback="Hemen İncele"
        />
      </div>

      <div
        className="flex min-w-0 flex-1 flex-col justify-center p-4 sm:p-5 md:p-8"
        style={{ order: videoFirst ? 1 : 2 }}
      >
        {banner.videoTitle && (
          <div className="mb-4 text-center text-sm font-bold uppercase tracking-[0.18em] text-white/80">
            {banner.videoTitle}
          </div>
        )}
        <div className="hero-video-frame relative aspect-video overflow-hidden rounded-3xl border-[8px] border-[#D4AF37]/70 shadow-2xl">
          {videoId ? (
            <LiteYouTube
              videoId={videoId}
              title={banner.videoTitle || banner.title || 'Hero video'}
              className="h-full w-full pointer-events-auto"
              thumbnailQuality="maxres"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-stone-200 px-6 text-center text-sm font-semibold text-stone-500">
              Video bağlantısı ekleyin
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

const ProductSpotlightBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const isPriority = idx === 0;
  const mainImageSizes = '(max-width: 767px) 86vw, (max-width: 1280px) 68vw, 860px';

  return (
    <div className={`hero-template hero-template-spotlight relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_73%_54%,rgba(255,255,255,0.22),transparent_32%),linear-gradient(to_bottom,rgba(255,255,255,0.06),transparent_26%,rgba(255,255,255,0.04)_100%)]" />
      <div className="relative z-10 flex h-full items-center px-7 sm:px-10 lg:px-14">
        <div className="relative z-20 w-full max-w-[460px]">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="spotlight-content"
            primaryButtonFallback="Hemen İncele"
          />
        </div>

        {banner.imageUrl && (
          <div className="hidden md:block absolute right-0 top-1/2 h-[78%] w-[55%] -translate-y-1/2 overflow-hidden">
            <m.img
              {...getResponsiveImageProps(banner.imageUrl, 'banner', undefined, getHeroImageFitStyle(banner.imageObjectPosition), banner.imageVariants, mainImageSizes)}
              alt={banner.title || 'Hero banner'}
              width={1200}
              height={675}
              className="h-full w-full object-cover drop-shadow-2xl"
              initial={false}
              animate={{ scale: 1 }}
              transition={{ duration: SLIDER_KEN_BURNS_DURATION, ease: 'linear' }}
              loading={isPriority ? 'eager' : 'lazy'}
              fetchPriority={isPriority ? 'high' : 'auto'}
              decoding={isPriority ? 'sync' : 'async'}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a261d]/60 via-transparent to-transparent" />
          </div>
        )}
      </div>
    </div>
  );
});

const BrandStoryCardBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  forceMobileLayout,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = !!videoId && banner.type !== 'text';
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const overlayBadgeLines = (banner.videoTitle || '').split('\n').filter(Boolean);
  const overlayKicker = overlayBadgeLines[0];
  const overlayHeadlineLines = overlayBadgeLines.slice(1);
  const overlayHeadlineMain = overlayHeadlineLines.slice(0, -1).join('\n');
  const overlayHeadlineAccent = overlayHeadlineLines[overlayHeadlineLines.length - 1] || '';
  const showOverlayBadge =
    !isVideoPlaying && (overlayKicker || overlayHeadlineMain || overlayHeadlineAccent);

  // Layout strategy for brand-story:
  // - Mobile/tablet (<md): vertical stack, media uses 4:3 aspect ratio so it
  //   never crushes the content, content panel grows with its children.
  // - md and forceMobileLayout: same vertical stack, but media keeps 16:10 so
  //   the admin's mobile preview matches a phone hero ratio.
  // - md+ horizontal split: media fills the left half, content the right half.
  const isStacked = forceMobileLayout;
  const mediaSizing = isStacked
    ? 'w-full aspect-[16/10]'
    : 'w-full aspect-[4/3] md:w-1/2 md:aspect-auto md:h-full';
  const contentSizing = isStacked
    ? 'w-full'
    : 'w-full md:w-1/2 md:h-full';

  return (
    <div className={`hero-template hero-template-brand-story relative w-full h-full overflow-hidden flex ${isStacked ? 'flex-col' : 'flex-col md:flex-row'} ${theme.rootBgClass}`}>
      <div className={`group relative overflow-hidden ${mediaSizing} bg-[#0a261d]`}>
        {hasVideo ? (
          <LiteYouTube
            videoId={videoId}
            title={banner.title || 'Banner Video'}
            className="absolute inset-0 w-full h-full object-cover pointer-events-auto"
            thumbnailQuality="maxres"
            poster={banner.imageUrl}
            playButtonVariant="glass"
            onPlay={() => setIsVideoPlaying(true)}
          />
        ) : banner.imageUrl ? (
          <img
            src={banner.imageUrl}
            alt={banner.title || 'Brand Story'}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
            style={{ objectPosition: banner.imageObjectPosition || 'center' }}
          />
        ) : null}

        {!hasVideo && banner.imageUrl && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}

        {showOverlayBadge && (
          <div className="absolute left-0 top-4 md:top-7 z-10 max-w-[88%] sm:max-w-[82%] transition-opacity duration-500">
            <div className="relative rounded-tr-[22px] rounded-br-[22px] md:rounded-tr-[28px] md:rounded-br-[28px] bg-[#0a261d]/92 backdrop-blur-sm pl-4 pr-5 py-3 md:pl-6 md:pr-7 md:py-5 shadow-xl">
              <span className="absolute left-0 top-0 h-full w-[3px] bg-[#D4AF37]" aria-hidden />
              {overlayKicker && (
                <div className="flex items-center gap-2 text-[#D4AF37]">
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <circle cx="12" cy="8" r="6" />
                    <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
                  </svg>
                  <p className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.22em] md:tracking-[0.24em]">{overlayKicker}</p>
                </div>
              )}
              {(overlayHeadlineMain || overlayHeadlineAccent) && (
                <p
                  className="mt-1.5 md:mt-2 text-base sm:text-lg md:text-2xl font-normal leading-tight text-white"
                  style={TITLE_STYLE}
                >
                  {overlayHeadlineMain && (
                    <span className="block">{overlayHeadlineMain}</span>
                  )}
                  {overlayHeadlineAccent && (
                    <span className="block text-[#D4AF37]">{overlayHeadlineAccent}</span>
                  )}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className={`relative flex items-center justify-center overflow-hidden px-6 sm:px-10 md:px-12 lg:px-16 py-8 sm:py-10 md:py-12 lg:py-14 ${contentSizing}`}>
        <span
          aria-hidden
          className="hero-brand-story-decor hero-brand-story-decor--top-right pointer-events-none absolute -top-10 -right-10 h-32 w-32 sm:h-40 sm:w-40 md:-top-12 md:-right-12 md:h-60 md:w-60 rounded-full bg-[#D4AF37]/12"
        />
        <span
          aria-hidden
          className="hero-brand-story-decor hero-brand-story-decor--bottom-left pointer-events-none absolute -bottom-8 -left-8 h-28 w-28 sm:h-36 sm:w-36 md:-bottom-10 md:-left-10 md:h-52 md:w-52 rounded-full bg-[#D4AF37]/10"
        />
        <div className="relative z-10 w-full max-w-lg">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="brand-story-content"
            primaryButtonFallback="Tümünü Keşfet"
            showFeatureRow
            showSubtitleDivider
          />
        </div>
      </div>
    </div>
  );
});

export const HeroBannerItem = React.memo(({
  banner,
  isFirst,
  idx,
  isSliderActive,
  sliderAnimationKey,
  showSliderArrows,
  showSliderDots,
  shouldAnimateMedia,
  forceMobileLayout,
}: {
  banner: HeroBanner;
  isFirst: boolean;
  idx: number;
} & SliderAnimationProps) => {
  const template = resolveBannerTemplate(banner);
  const theme = getHeroBannerTheme(template === 'standard' ? 'luxury-card' : template);
  const isLuxuryCardTemplate = template === 'luxury-card';
  const isSplitLikeTemplate = template === 'split-showcase' || template === 'video-split';
  const isBrandStoryTemplate = template === 'brand-story-card';
  const isMobileOnly = banner.showOnlyOnMobile === true || banner.showOnlyOnMobile === 'true';
  const effectiveShowSliderArrows = showSliderArrows ?? banner.galleryShowArrows ?? true;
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

  const heightClass = isMobileOnly
    ? isBrandStoryTemplate
      ? 'h-auto min-h-[520px]'
      : 'h-[520px]'
    : isBrandStoryTemplate
      ? 'h-auto md:h-[640px] lg:h-[680px]'
      : isLuxuryCardTemplate
        ? 'h-[520px] md:h-[620px] lg:h-[680px]'
        : isSplitLikeTemplate
          ? 'h-[520px] md:h-[600px] lg:h-[620px]'
          : `${idx === 0 ? 'h-[400px]' : 'h-[350px]'} md:h-[420px] lg:h-[560px]`;

  return (
    <div className={`${widthClass} ${heightClass} relative overflow-hidden rounded-2xl`}>
      <div className="relative overflow-hidden block shadow-lg w-full h-full rounded-2xl">
        {template === 'luxury-card' && (
          <LuxuryCardBanner
            banner={banner}
            idx={idx}
            isSliderActive={isSliderActive}
            sliderAnimationKey={sliderAnimationKey}
            showSliderArrows={effectiveShowSliderArrows}
            showSliderDots={effectiveShowSliderDots}
            shouldAnimateMedia={shouldAnimateMedia}
            theme={theme}
          />
        )}
        {template === 'product-spotlight' && (
          <ProductSpotlightBanner
            banner={banner}
            idx={idx}
            isSliderActive={isSliderActive}
            sliderAnimationKey={sliderAnimationKey}
            theme={theme}
          />
        )}
        {template === 'brand-story-card' && (
          <BrandStoryCardBanner
            banner={banner}
            idx={idx}
            isSliderActive={isSliderActive}
            sliderAnimationKey={sliderAnimationKey}
            forceMobileLayout={forceMobileLayout}
            theme={theme}
          />
        )}
        {template === 'split-showcase' && (
          <SplitShowcaseBanner
            banner={banner}
            idx={idx}
            isSliderActive={isSliderActive}
            sliderAnimationKey={sliderAnimationKey}
            forceMobileLayout={forceMobileLayout}
            theme={theme}
          />
        )}
        {template === 'video-split' && (
          <VideoSplitBanner
            banner={banner}
            isSliderActive={isSliderActive}
            sliderAnimationKey={sliderAnimationKey}
            forceMobileLayout={forceMobileLayout}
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

export default HeroBannerItem;
