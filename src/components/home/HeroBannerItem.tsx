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

      {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
        <m.div variants={sliderContentItemVariants} className="flex flex-wrap items-center gap-3">
          {(banner.buttonText || banner.link) && (
            <Link
              to={banner.link || '/urunler'}
              className={`pointer-events-auto ${theme.buttonClass}`}
            >
              {banner.buttonText || primaryButtonFallback || 'Keşfet'}
            </Link>
          )}
          {banner.showSecondButton && banner.secondButtonText && (
            <Link
              to={banner.secondButtonLink || '/iletisim'}
              className={`pointer-events-auto ${theme.secondaryButtonClass}`}
            >
              {banner.secondButtonText}
            </Link>
          )}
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

const NatureSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  forceMobileLayout,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = !!videoId && banner.type !== 'text';
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  
  const isStacked = forceMobileLayout;
  const mediaSizing = isStacked ? 'w-full h-[45vh] min-h-[300px]' : 'w-full md:w-1/2 md:h-full';
  const contentSizing = isStacked ? 'w-full min-h-[350px]' : 'w-full md:w-1/2 md:h-full';

  return (
    <div className={`hero-template hero-template-nature-split relative w-full h-full overflow-hidden flex ${isStacked ? 'flex-col' : 'flex-col md:flex-row'} ${theme.rootBgClass}`}>
      
      <div
        className={`relative flex min-w-0 items-center justify-center overflow-hidden ${theme.contentBgClass} px-[clamp(24px,5vw,72px)] py-[clamp(32px,5vw,72px)] ${contentSizing}`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        {/* Giant İ background */}
        <div className="absolute -left-4 md:-left-8 top-1/2 -translate-y-1/2 text-[260px] md:text-[420px] font-serif font-black text-white/[0.04] select-none pointer-events-none z-0 leading-none">
          İ
        </div>
        
        <div className="relative z-10 w-full max-w-lg">
          <m.div
            key={`nature-split-content-${sliderAnimationKey ?? banner.id}`}
            className={`flex h-full w-full flex-col items-start text-left gap-4 md:gap-5`}
            variants={sliderContentVariants}
            initial={isSliderActive ? 'hidden' : false}
            animate={isSliderActive === false ? 'hidden' : 'visible'}
          >
            {banner.badge && (
              <m.div variants={sliderContentItemVariants} className="flex items-center gap-3">
                <div className="w-8 h-[1.5px] bg-[#D4AF37]"></div>
                <span className="text-[9px] md:text-[11px] font-bold uppercase tracking-[0.24em] text-[#D4AF37]">
                  {banner.badge}
                </span>
              </m.div>
            )}

            {banner.title && (
              <m.h2 variants={sliderContentItemVariants} className={theme.titleClass} style={TITLE_STYLE}>
                {banner.title.split('\n').map((line, idx, arr) => (
                  <React.Fragment key={idx}>
                    <span className={idx === arr.length - 1 ? 'text-[#D4AF37]' : 'text-white'}>{line}</span>
                    {idx < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </m.h2>
            )}

            {banner.subtitle && (
              <m.p variants={sliderContentItemVariants} className={`max-w-md ${theme.subtitleClass}`}>
                {banner.subtitle}
              </m.p>
            )}

            {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
              <m.div variants={sliderContentItemVariants} className="mt-5 flex flex-wrap items-center gap-4 md:gap-6">
                {(banner.buttonText || banner.link) && (
                  <Link
                    to={banner.link || '/urunler'}
                    className={`pointer-events-auto bg-[#D4AF37] text-[#0a261d] px-7 py-3.5 rounded-full text-[13px] font-bold tracking-wide shadow-lg transition-transform hover:scale-105`}
                  >
                    {banner.buttonText || 'KOLEKSİYONU İNCELE'}
                  </Link>
                )}
                {banner.showSecondButton && banner.secondButtonText && (
                  <Link
                    to={banner.secondButtonLink || '/iletisim'}
                    className={`pointer-events-auto group flex items-center gap-3 text-white/70 hover:text-white transition-colors`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 group-hover:border-white/50 bg-white/5 transition-colors">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    </div>
                    <span className="text-[11px] md:text-[12px] font-bold uppercase tracking-wider">{banner.secondButtonText}</span>
                  </Link>
                )}
              </m.div>
            )}
          </m.div>
        </div>
      </div>

      <div
        className={`relative flex items-center justify-center overflow-hidden bg-stone-900 ${mediaSizing}`}
        style={{ order: videoFirst ? 1 : 2 }}
      >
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
            alt={banner.title || 'Nature Split'}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: banner.imageObjectPosition || 'center' }}
          />
        ) : (
          <div className="absolute inset-0 bg-stone-800" />
        )}
      </div>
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

  const mediaWidth = Number(banner.splitMediaWidth || 50);
  const contentWidth = `${100 - mediaWidth}%`;
  const imageWidth = `${mediaWidth}%`;
  
  const contentBgStyle: React.CSSProperties = banner.splitContentBgImageUrl ? {
    backgroundImage: `url(${banner.splitContentBgImageUrl})`,
    backgroundSize: 'cover',
    backgroundPosition: banner.splitContentBgObjectPosition || 'center',
  } : {};

  return (
    <div className={`hero-template hero-template-split flex h-full min-h-0 ${forceMobileLayout ? 'flex-col' : 'flex-col md:flex-row'} ${theme.rootBgClass}`}>
      <div
        className={`relative flex min-w-0 flex-col overflow-hidden ${theme.contentBgClass} px-[clamp(24px,5vw,64px)] py-[clamp(28px,5vw,64px)]`}
        style={{
          order: mediaFirst ? 2 : 1,
          width: forceMobileLayout ? '100%' : contentWidth,
          flex: forceMobileLayout ? '1 1 0%' : 'none',
          ...contentBgStyle
        }}
      >
        {banner.splitContentBgImageUrl && (
          <div 
            className="absolute inset-0 z-0 pointer-events-none" 
            style={{ 
              backgroundColor: `rgba(0,0,0,${Math.max(0, Math.min(90, Number(banner.splitContentBgOverlayOpacity || 30))) / 100})` 
            }} 
          />
        )}
        <div className="relative z-10 w-full h-full flex flex-col">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="split-content"
            primaryButtonFallback="Hemen İncele"
          />
        </div>
      </div>

      <div
        className={`relative min-w-0 ${forceMobileLayout ? 'h-[46%]' : 'h-full'}`}
        style={{
          order: mediaFirst ? 1 : 2,
          width: forceMobileLayout ? '100%' : imageWidth,
          flex: forceMobileLayout ? 'none' : 'none',
        }}
      >
        {banner.imageUrl && (
          <m.img
            {...getResponsiveImageProps(banner.imageUrl, 'banner', undefined, getHeroImageFitStyle(banner.splitMediaObjectPosition || banner.imageObjectPosition), banner.imageVariants, mainImageSizes)}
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

const NatureCardBanner = React.memo(({
  banner,
  idx,
  isSliderActive,
  sliderAnimationKey,
  shouldAnimateMedia,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const isPriority = idx === 0;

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

      <div className="absolute inset-0 z-20 flex flex-col md:flex-row items-center justify-between px-6 sm:px-12 md:px-20 lg:px-24">
        {/* Sol İçerik Paneli */}
        <div className="relative w-full max-w-xl md:w-3/5 lg:w-1/2 pt-12 md:pt-0">
          <HeroContentBlock
            banner={banner}
            theme={theme}
            sliderAnimationKey={sliderAnimationKey}
            isSliderActive={isSliderActive}
            contentKey="nature-content"
            primaryButtonFallback="KOLEKSİYONU İNCELE"
          />
          {banner.showSecondButton && banner.secondButtonText && (
            <m.div variants={sliderContentItemVariants} className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to={banner.secondButtonLink || '/hakkimizda'}
                className="group flex items-center gap-4 text-white hover:text-[#D4AF37] transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/40 group-hover:border-[#D4AF37]/60">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                </div>
                <div className="flex flex-col">
                  {banner.secondButtonText.split('\n').map((line, i) => (
                    <span key={i} className={i === 0 ? "text-[10px] font-bold tracking-widest opacity-80" : "text-sm font-semibold"}>{line}</span>
                  ))}
                </div>
              </Link>
            </m.div>
          )}
        </div>

        {/* Sağ Kart Paneli */}
        <div className="relative w-full max-w-sm md:w-[380px] lg:w-[420px] mt-8 md:mt-0 pb-12 md:pb-0">
          <m.div
            variants={sliderContentVariants}
            initial={isSliderActive ? 'hidden' : false}
            animate={isSliderActive === false ? 'hidden' : 'visible'}
            className="rounded-3xl border border-white/10 bg-[#1e2e26]/60 backdrop-blur-md p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"></path></svg>
              </div>
              <div className="flex -space-x-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-8 w-8 rounded-full border-2 border-[#1e2e26] bg-stone-400 overflow-hidden">
                    <img src={`https://i.pravatar.cc/100?img=${i+10}`} alt="avatar" className="w-full h-full object-cover" />
                  </div>
                ))}
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1e2e26] bg-[#D4AF37] text-[10px] font-bold text-[#0a261d]">
                  +1k
                </div>
              </div>
            </div>
            
            <h3 className="text-xl font-bold text-white mb-3" style={TITLE_STYLE}>Tescilli Tasarımlar</h3>
            <p className="text-sm text-stone-300 mb-6 leading-relaxed">Her bir ürünümüz, koruyucu membran uygulaması ve vida bağlantı sistemi ile dış mekan koşullarına tam dayanıklı olarak üretilir.</p>
            
            <div className="border-t border-white/10 pt-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37] mb-1">Müşteri Memnuniyeti</p>
                <p className="text-sm font-bold text-white">4.9 / 5 Yıldız</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/20 text-[#D4AF37]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
              </div>
            </div>
          </m.div>
        </div>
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

const CraftsmanshipGridBanner = React.memo(({
  banner,
  theme,
  isMobileOnly,
  isSliderActive,
  sliderAnimationKey,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; isMobileOnly?: boolean } & SliderAnimationProps) => {
  const g1 = banner.gallery?.[0] || banner.imageUrl;
  const g2 = banner.gallery?.[1] || banner.imageUrl;
  const g3 = banner.gallery?.[2] || banner.imageUrl;

  return (
    <div className={`relative w-full h-full flex flex-col justify-between ${theme.rootBgClass} p-6 sm:p-12 lg:p-16`}>
      <div className={`absolute inset-0 z-0 ${theme.overlayClass}`} />

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-8 flex-1 max-w-[1400px] w-full mx-auto relative z-10 h-full">
        <m.div
          key={`craft-content-${sliderAnimationKey ?? banner.id}`}
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          className="flex-1 flex flex-col justify-center"
        >
          {banner.badge && (
            <m.div variants={sliderContentItemVariants} className="flex items-center gap-2 mb-6">
              <span className="w-2 h-2 rounded-full bg-[#d4af37]" />
              <span className={theme.badgeClass}>{banner.badge}</span>
            </m.div>
          )}

          {banner.title && (
            <m.h2 variants={sliderContentItemVariants} className={theme.titleClass + " mb-6"}>
              {banner.title.split('\n').map((line, idx, arr) => {
                if (line.toLowerCase().includes('el işçiliği')) {
                  const parts = line.split(/(el işçiliği)/i);
                  return (
                    <React.Fragment key={idx}>
                      {parts.map((p, i) => 
                        p.toLowerCase() === 'el işçiliği' ? <span key={i} className="text-[#d4af37]">{p}</span> : p
                      )}
                      {idx < arr.length - 1 && <br />}
                    </React.Fragment>
                  );
                }
                return (
                  <React.Fragment key={idx}>
                    {line}
                    {idx < arr.length - 1 && <br />}
                  </React.Fragment>
                );
              })}
            </m.h2>
          )}

          {banner.subtitle && (
            <m.p variants={sliderContentItemVariants} className={theme.subtitleClass + " max-w-xl mb-10"}>
              {banner.subtitle}
            </m.p>
          )}

          <m.div variants={sliderContentItemVariants} className="flex flex-wrap items-center gap-4 mb-12">
            {(banner.buttonText || banner.link) && (
              <Link to={banner.link || '/urunler'} className={theme.buttonClass}>
                {banner.buttonText || 'YENİ KOLEKSİYON'}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            )}
            {banner.showSecondButton && banner.secondButtonText && (
              <Link to={banner.secondButtonLink || '/iletisim'} className={theme.secondaryButtonClass}>
                {banner.secondButtonText}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            )}
          </m.div>

          <m.div variants={sliderContentItemVariants} className="flex items-center gap-6 pb-6 mt-auto">
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full bg-[#4a3623] border-2 border-[#0a1c12]"></div>
              <div className="w-8 h-8 rounded-full bg-[#5a4633] border-2 border-[#0a1c12]"></div>
              <div className="w-8 h-8 rounded-full bg-[#3a4633] border-2 border-[#0a1c12]"></div>
              <div className="w-8 h-8 rounded-full bg-[#6a4633] border-2 border-[#0a1c12]"></div>
            </div>
            <div className="text-sm text-[#b4c5bc]">1000+ mutlu müşteri</div>
            <div className="flex items-center gap-1 text-[#d4af37] ml-2">
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/></svg>
              <span className="text-[#b4c5bc] ml-1 font-medium">4.9 / 5</span>
            </div>
          </m.div>
        </m.div>

        <m.div
          key={`craft-media-${sliderAnimationKey ?? banner.id}`}
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          className="flex-1 flex flex-col gap-4 w-full h-[600px] lg:h-auto lg:max-w-[600px]"
        >
          <div className="flex gap-4 flex-[2] min-h-0">
            <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 group bg-stone-900">
              {banner.imageUrl && (
                <img src={banner.imageUrl} alt="Main media" className="absolute inset-0 w-full h-full object-cover" />
              )}
              {banner.youtubeUrl && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-all cursor-pointer">
                  <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="#0a1c12" className="ml-1"><path d="M5 3l14 9-14 9V3z"/></svg>
                  </div>
                  <div className="absolute bottom-6 left-6">
                    <span className="block text-[10px] font-bold tracking-[0.2em] text-white/90 mb-1">ATÖLYE FİLMİ</span>
                    <span className="block text-xl text-white font-medium drop-shadow-md">02:14</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="w-[180px] sm:w-[220px] flex flex-col gap-4 shrink-0">
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 bg-stone-900">
                {g1 && <img src={g1} alt="Gallery 1" className="absolute inset-0 w-full h-full object-cover" />}
              </div>
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 bg-stone-900">
                {g2 && <img src={g2} alt="Gallery 2" className="absolute inset-0 w-full h-full object-cover" />}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-[160px] relative rounded-2xl overflow-hidden border border-white/5 bg-stone-900">
            {g3 && <img src={g3} alt="Gallery 3" className="absolute inset-0 w-full h-full object-cover" />}
          </div>
        </m.div>
      </div>

      <m.div 
        variants={sliderContentVariants}
        initial={isSliderActive ? 'hidden' : false}
        animate={isSliderActive === false ? 'hidden' : 'visible'}
        className="w-full border-t border-white/10 pt-6 mt-8 relative z-10"
      >
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-[#b4c5bc]">
          <div className="flex items-center gap-4 px-4 sm:px-0">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
            <div>
              <div className="text-white font-serif text-[17px] sm:text-lg">2 Yıl Garanti</div>
              <div className="text-sm">Tüm ürünlerde</div>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:border-l border-white/10 sm:pl-8 px-4 sm:px-0">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10"/></svg>
            <div>
              <div className="text-white font-serif text-[17px] sm:text-lg">Doğal Malzeme</div>
              <div className="text-sm">Sürdürülebilir</div>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:border-l border-white/10 sm:pl-8 px-4 sm:px-0">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#d4af37" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
            <div>
              <div className="text-white font-serif text-[17px] sm:text-lg">El İşçiliği</div>
              <div className="text-sm">Atölyemizde</div>
            </div>
          </div>
        </div>
      </m.div>
    </div>
  );
});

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
      <div className="relative z-20 flex-1 flex flex-col justify-center items-center text-center px-6 sm:px-12 pt-16">
        <m.div
          key={`elegant-content-${sliderAnimationKey ?? banner.id}`}
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          className="w-full max-w-4xl flex flex-col items-center gap-6"
        >
          {banner.badge && (
            <m.div variants={sliderContentItemVariants} className="flex items-center justify-center gap-4 w-full">
               <div className="h-[1px] w-12 bg-[#eab308]/50"></div>
               <span className={theme.badgeClass}>{banner.badge}</span>
               <div className="h-[1px] w-12 bg-[#eab308]/50"></div>
            </m.div>
          )}

          {banner.title && (
            <m.h2 variants={sliderContentItemVariants} className={theme.titleClass}>
              {banner.title.split('\n').map((line, idx, arr) => (
                <React.Fragment key={idx}>
                  <span className={idx === arr.length - 1 ? 'text-[#eab308]' : 'text-white'}>{line}</span>
                  {idx < arr.length - 1 && <br />}
                </React.Fragment>
              ))}
            </m.h2>
          )}

          {banner.subtitle && (
            <m.p variants={sliderContentItemVariants} className={theme.subtitleClass + " max-w-2xl"}>
              {banner.subtitle}
            </m.p>
          )}

          <m.div variants={sliderContentItemVariants} className="mt-4 flex flex-wrap justify-center items-center gap-4">
            {(banner.buttonText || banner.link) && (
              <Link
                to={banner.link || '/urunler'}
                className={theme.buttonClass}
              >
                {banner.buttonText || 'Ürünleri Keşfet'}
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
              </Link>
            )}
            {banner.showSecondButton && banner.secondButtonText && (
              <Link
                to={banner.secondButtonLink || '/iletisim'}
                className={theme.secondaryButtonClass}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="mr-1"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                {banner.secondButtonText}
              </Link>
            )}
          </m.div>
        </m.div>
      </div>

      {/* Feature Bar at bottom */}
      <m.div 
        variants={sliderContentVariants}
        initial={isSliderActive ? 'hidden' : false}
        animate={isSliderActive === false ? 'hidden' : 'visible'}
        className="relative z-20 w-full bg-black/60 backdrop-blur-md border-t border-white/10"
      >
        <div className="grid grid-cols-2 md:grid-cols-4 max-w-7xl mx-auto">
          {/* Item 1 */}
          <div className="flex flex-col items-center justify-center p-6 border-r border-b md:border-b-0 border-white/5 text-center group">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 group-hover:scale-110 transition-transform"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            <span className="text-[11px] font-bold text-white uppercase tracking-wider mb-1">UZUN YILLAR DAYANIM</span>
            <span className="text-[10px] text-stone-400">Dış mekan koşullarına dirençli</span>
          </div>
          {/* Item 2 */}
          <div className="flex flex-col items-center justify-center p-6 md:border-r border-b md:border-b-0 border-white/5 text-center group">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 group-hover:scale-110 transition-transform"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10"></path></svg>
            <span className="text-[11px] font-bold text-white uppercase tracking-wider mb-1">%100 DOĞAL AHŞAP</span>
            <span className="text-[10px] text-stone-400">Sertifikalı birinci malzeme</span>
          </div>
          {/* Item 3 */}
          <div className="flex flex-col items-center justify-center p-6 border-r border-white/5 text-center group">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 group-hover:scale-110 transition-transform"><path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"></path><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"></path></svg>
            <span className="text-[11px] font-bold text-white uppercase tracking-wider mb-1">EL İŞÇİLİĞİ</span>
            <span className="text-[10px] text-stone-400">Her parça usta ellerden çıkar</span>
          </div>
          {/* Item 4 */}
          <div className="flex flex-col items-center justify-center p-6 text-center group">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-3 group-hover:scale-110 transition-transform"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            <span className="text-[11px] font-bold text-white uppercase tracking-wider mb-1">ÖZEL ÖLÇÜ</span>
            <span className="text-[10px] text-stone-400">Projelere mimari Üretim</span>
          </div>
        </div>
      </m.div>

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
  const isSplitLikeTemplate = template === 'split-showcase' || template === 'video-split' || template === 'nature-split';
  const isBrandStoryTemplate = template === 'brand-story-card';
  const isElegantCraftsmanshipTemplate = template === 'elegant-craftsmanship';
  const isCraftsmanshipGridTemplate = template === 'craftsmanship-grid';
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
    ? isBrandStoryTemplate || isElegantCraftsmanshipTemplate || isCraftsmanshipGridTemplate
      ? 'h-auto min-h-[520px]'
      : 'h-[520px]'
    : isBrandStoryTemplate || isElegantCraftsmanshipTemplate || isCraftsmanshipGridTemplate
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
        {template === 'nature-split' && (
          <NatureSplitBanner
            banner={banner}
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
