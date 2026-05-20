import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LiteYouTube from '../LiteYouTube';
import './heroBanners.css';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { getBannerImageSizes, getResponsiveImageProps, getResponsiveImageSourceProps } from '../../utils/imageVariants';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';
import { extractYoutubeId } from '../../utils/youtube';
import { FeatureCell } from './HeroFeatureCell';
import {
  getHeroBannerTheme,
  resolveBannerTemplate,
  HERO_TITLE_FONT_FAMILY,
  type HeroBannerThemeTokens,
} from './heroBannerThemes';

const TITLE_STYLE: React.CSSProperties = { fontFamily: HERO_TITLE_FONT_FAMILY };

const heroContentClass = (isSliderActive?: boolean) =>
  isSliderActive === false ? 'hero-content-hidden' : 'hero-content-fade';

type ResolvedTitleHighlightMode = Exclude<NonNullable<HeroBanner['titleHighlightMode']>, 'template'>;

const escapeHighlightPattern = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const resolveManualTitleBaseClass = (banner: HeroBanner): string | undefined => {
  const template = resolveBannerTemplate(banner);
  if (template === 'brand-story-card') return 'text-[#0a261d]';
  if (
    template === 'standard' ||
    template === 'video-split' ||
    template === 'nature-card' ||
    template === 'nature-split' ||
    template === 'elegant-craftsmanship' ||
    template === 'craftsmanship-grid'
  ) {
    return 'text-white';
  }
  return undefined;
};

const renderPlainTitleLine = (line: string, key: string, baseTextClass?: string) =>
  baseTextClass ? <span key={key} className={baseTextClass}>{line}</span> : line;

const renderCustomHighlightedLine = (
  line: string,
  lineIndex: number,
  customText: string,
  accentClass: string,
  baseTextClass?: string,
) => {
  const parts = line.split(new RegExp(`(${escapeHighlightPattern(customText)})`, 'gi'));
  const normalizedCustomText = customText.toLocaleLowerCase('tr-TR');

  return parts.map((part, partIndex) => {
    if (!part) return null;
    const key = `${lineIndex}-${partIndex}`;
    if (part.toLocaleLowerCase('tr-TR') === normalizedCustomText) {
      return <span key={key} className={accentClass}>{part}</span>;
    }
    return renderPlainTitleLine(part, key, baseTextClass);
  });
};

const renderHighlightedTitle = (
  title: string,
  banner: HeroBanner,
  accentClass: string,
  fallbackMode: ResolvedTitleHighlightMode = 'none',
  fallbackText = '',
  fallbackBaseTextClass?: string,
): React.ReactNode => {
  const requestedMode = banner.titleHighlightMode || 'template';
  const mode: ResolvedTitleHighlightMode = requestedMode === 'template' ? fallbackMode : requestedMode;
  const customText = (requestedMode === 'template' ? fallbackText : banner.titleHighlightText || '').trim();
  const baseTextClass = requestedMode === 'template' ? fallbackBaseTextClass : resolveManualTitleBaseClass(banner);
  const lines = title.split('\n');

  return lines.map((line, lineIndex) => {
    const shouldHighlightLine =
      mode === 'all' ||
      (mode === 'first-line' && lineIndex === 0) ||
      (mode === 'last-line' && lineIndex === lines.length - 1);
    let content: React.ReactNode = renderPlainTitleLine(line, `${lineIndex}-line`, baseTextClass);

    if (shouldHighlightLine) {
      content = <span className={accentClass}>{line}</span>;
    } else if (mode === 'custom' && customText) {
      content = renderCustomHighlightedLine(line, lineIndex, customText, accentClass, baseTextClass);
    }

    return (
      <React.Fragment key={lineIndex}>
        {content}
        {lineIndex < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
};

interface SliderAnimationProps {
  isSliderActive?: boolean;
  sliderAnimationKey?: string | number;
  showSliderArrows?: boolean;
  showSliderDots?: boolean;
  shouldAnimateMedia?: boolean;
}

const SPLIT_HERO_MEDIA_IMAGE_SIZES = '(max-width: 768px) 50vw, (max-width: 1280px) 50vw, 800px';
const FULL_HERO_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 100vw, 1600px';
const POLAROID_HERO_IMAGE_SIZES = '(max-width: 768px) 80vw, 320px';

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

const getHeroImageFitStyle = (objectPosition?: string, objectPositionMobile?: string): React.CSSProperties => ({
  aspectRatio: 'auto',
  ['--obj-pos' as string]: objectPosition || 'center',
  ['--obj-pos-mobile' as string]: objectPositionMobile || objectPosition || 'center',
} as React.CSSProperties);

type HeroMotionImageProps = {
  imageUrl: string;
  banner: HeroBanner;
  imageSizes: string;
  className: string;
  isPriorityImage: boolean;
  isVisibleSlide?: boolean;
  motionKey?: string;
};

const HeroMotionImage = React.forwardRef<HTMLImageElement, HeroMotionImageProps>(({
  imageUrl,
  banner,
  imageSizes,
  className,
  isPriorityImage,
  isVisibleSlide = true,
  motionKey,
}, ref) => {
  const avifSource = getResponsiveImageSourceProps(banner.imageVariants, imageSizes, 'avif');
  const image = (
    <img
      key={motionKey}
      ref={ref}
      {...getResponsiveImageProps(
        imageUrl,
        'banner',
        undefined,
        getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile),
        imageUrl === banner.imageUrl ? banner.imageVariants : undefined,
        imageSizes
      )}
      alt={banner.title}
      width={1200}
      height={675}
      className={className}
      loading={isPriorityImage ? 'eager' : 'lazy'}
      fetchPriority={isPriorityImage ? 'high' : 'auto'}
      decoding={isPriorityImage ? 'sync' : 'async'}
    />
  );

  if (!avifSource || imageUrl !== banner.imageUrl) return image;

  return (
    <picture key={motionKey} aria-hidden={!isVisibleSlide}>
      <source {...avifSource} />
      {image}
    </picture>
  );
});

HeroMotionImage.displayName = 'HeroMotionImage';

const isUsableYoutubeId = (id: string | null | undefined): id is string =>
  !!id && !/your[_-]?video[_-]?id/i.test(id);

const resolveBannerHeightValue = (value: unknown, maxHeight = 560): string | undefined => {
  if (value === 'auto' || value === '' || value == null) return undefined;
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
  return `${Math.min(maxHeight, Math.round(numeric))}px`;
};

const resolveBannerHeightStyle = (value: unknown, maxHeight = 560): React.CSSProperties | undefined => {
  const height = resolveBannerHeightValue(value, maxHeight);
  return height ? { height } : undefined;
};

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
  hideBadge?: boolean;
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
  hideBadge,
}) => {
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);

  return (
    <div
      key={`${contentKey}-${sliderAnimationKey ?? banner.id}`}
      className={`${heroContentClass(isSliderActive)} relative z-10 flex h-full w-full flex-col gap-2 sm:gap-3 md:gap-4 lg:gap-5 ${justifyClass[vertical]} ${textAlignClass[align]}`}
    >
      {!hideBadge && banner.badge && (
        <span className={`hero-content-item hidden sm:inline-flex w-fit ${theme.badgeClass}`}>
          {banner.badge}
        </span>
      )}

      {banner.title && (
        <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
          {renderHighlightedTitle(banner.title, banner, theme.accentTextClass)}
        </h2>
      )}

      {banner.subtitle && (
        <p className={`hero-content-item block max-w-xl [text-wrap:balance] ${theme.subtitleClass}`}>
          {banner.subtitle}
        </p>
      )}

      {showSubtitleDivider && (
        <div
          className="hero-content-item hidden md:block h-px w-full max-w-md bg-stone-300/60"
          aria-hidden
        />
      )}

      {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
        <div className="hero-content-item flex flex-wrap items-center gap-1.5 sm:gap-3">
          {(banner.buttonText || banner.link) && (
            <Link
              to={banner.link || '/urunler'}
              className={`pointer-events-auto hero-content-primary-btn ${theme.buttonClass}`}
            >
              {banner.buttonText || primaryButtonFallback || 'Keşfet'}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </Link>
          )}
          {banner.showSecondButton && banner.secondButtonText && (
            <Link
              to={banner.secondButtonLink || '/iletisim'}
              className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
            >
              {banner.secondButtonText}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </Link>
          )}
        </div>
      )}

      {showFeatureRow && (
        <div className="hero-content-item grid w-full grid-cols-3 gap-1.5 sm:gap-3 lg:gap-8 mt-auto pt-3 sm:pt-4">
          <FeatureCell icon="leaf" label="DOĞAL YAPI" value="100% Ahşap" accentClass={theme.accentTextClass} />
          <FeatureCell icon="shield" label="DAYANIKLI" value="Membran Koruma" accentClass={theme.accentTextClass} />
          <FeatureCell icon="award" label="KALİTE" value="El İşçiliği" accentClass={theme.accentTextClass} />
        </div>
      )}
    </div>
  );
};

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
      <HeroMotionImage
        ref={setSliderElement}
        imageUrl={images[0] || ''}
        banner={banner}
        imageSizes={imageSizes}
        className="img-focus-responsive absolute inset-0 h-full w-full object-cover transform transition-transform duration-[10s] ease-out"
        isPriorityImage={isPriorityImage}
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
          <HeroMotionImage
            key={`${imageUrl}-${i}-${isSliderActive ? sliderAnimationKey : 'idle'}`}
            motionKey={`${imageUrl}-${i}-${isSliderActive ? sliderAnimationKey : 'idle'}-image`}
            imageUrl={imageUrl}
            banner={banner}
            imageSizes={imageSizes}
            className={`img-focus-responsive absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out transform ${i === currentIdx ? 'opacity-100 z-0' : 'opacity-0 -z-10'}`}
            isPriorityImage={isPriorityImage && i === 0}
            isVisibleSlide={i === currentIdx}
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


const NatureSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = isUsableYoutubeId(videoId) && banner.type !== 'text';
  const [, setIsVideoPlaying] = useState(false);

  const mediaSizing = 'w-1/2 h-full';
  const contentSizing = 'w-1/2 h-full';
  const align = resolveAlign(banner);
  const contentBoxAlignClass =
    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : 'mr-auto';
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';

  return (
    <div className={`hero-template hero-template-nature-split relative w-full h-full overflow-hidden flex flex-row ${theme.rootBgClass}`}>

      <div
        className={`hero-template-pad hero-nature-split-copy-panel relative flex min-w-0 items-center justify-center overflow-hidden ${theme.contentBgClass} ${contentSizing}`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        <div className="hero-nature-split-ornaments pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
          <span className="hero-nature-split-corner hero-nature-split-corner--top" />
          <span className="hero-nature-split-corner hero-nature-split-corner--bottom" />
        </div>
        {/* Decorative brand initial background */}
        <div className="absolute left-0 top-[60%] -translate-y-1/2 text-[230px] sm:text-[340px] md:left-10 md:text-[520px] font-serif font-black text-white/[0.055] select-none pointer-events-none z-0 leading-none">
          İ
        </div>
        
        <div className={`relative z-10 w-full max-w-lg ${contentBoxAlignClass}`}>
          <div
            key={`nature-split-content-${sliderAnimationKey ?? banner.id}`}
            className={`${heroContentClass(isSliderActive)} flex h-full w-full flex-col gap-2 sm:gap-3 md:gap-4 ${textAlignClass[align]}`}
          >
            {banner.badge && (
              <div className={`hero-content-item hidden sm:flex w-full items-center gap-3 ${rowJustifyClass}`}>
                <div className="w-8 h-[1.5px] bg-[#D4AF37]"></div>
                <span className="text-[9px] md:text-[11px] font-bold uppercase tracking-[0.24em] text-[#D4AF37]">
                  {banner.badge}
                </span>
              </div>
            )}

            {banner.title && (
              <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
                {renderHighlightedTitle(
                  banner.title,
                  banner,
                  theme.accentTextClass,
                  'last-line',
                  '',
                  'text-[#D4AF37] md:text-white',
                )}
              </h2>
            )}

            {banner.subtitle && (
              <p className={`hero-content-item block max-w-md ${theme.subtitleClass}`}>
                {banner.subtitle}
              </p>
            )}

            {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
              <div className={`hero-content-item mt-1 sm:mt-3 flex w-full flex-wrap items-center gap-1.5 sm:gap-3 md:gap-4 ${rowJustifyClass}`}>
                {(banner.buttonText || banner.link) && (
                  <Link
                    to={banner.link || '/urunler'}
                    className={`pointer-events-auto ${theme.buttonClass}`}
                  >
                    {banner.buttonText || 'KOLEKSİYONU İNCELE'}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </Link>
                )}
                {banner.showSecondButton && banner.secondButtonText && (
                  <Link
                    to={banner.secondButtonLink || '/iletisim'}
                    className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
                  >
                    {banner.secondButtonText}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </Link>
                )}
              </div>
            )}
          </div>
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
            playButtonVariant="youtube"
            onPlay={() => setIsVideoPlaying(true)}
          />
        ) : banner.imageUrl ? (
          <img
            {...getResponsiveImageProps(
              banner.imageUrl,
              'banner',
              undefined,
              {
                ['--obj-pos' as string]: banner.imageObjectPosition || 'center',
                ['--obj-pos-mobile' as string]: banner.imageObjectPositionMobile || banner.imageObjectPosition || 'center',
              } as React.CSSProperties,
              banner.imageVariants,
              SPLIT_HERO_MEDIA_IMAGE_SIZES
            )}
            alt={banner.title || 'Nature Split'}
            className="img-focus-responsive absolute inset-0 w-full h-full object-cover"
            loading={isSliderActive ? 'eager' : 'lazy'}
            decoding={isSliderActive ? 'sync' : 'async'}
            fetchPriority={isSliderActive ? 'high' : 'auto'}
          />
        ) : (
          <div className="absolute inset-0 bg-stone-800" />
        )}
      </div>
    </div>
  );
});


const VideoSplitBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoFirst = banner.splitMediaSide === 'left';
  const videoId = extractYoutubeId(banner.youtubeUrl);

  return (
    <div className={`hero-template hero-template-video-split relative flex h-full min-h-0 overflow-hidden flex-row ${theme.rootBgClass}`}>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_22%,rgba(212,175,55,0.18),transparent_34%),linear-gradient(135deg,rgba(255,255,255,0.06),transparent_32%)]" />
      <div
        className={`hero-template-pad relative flex min-w-0 flex-1 flex-col overflow-hidden ${theme.contentBgClass}`}
        style={{ order: videoFirst ? 2 : 1 }}
      >
        <span className="pointer-events-none absolute -left-10 bottom-0 font-serif text-[110px] sm:text-[150px] md:text-[190px] leading-none text-white/[0.035]" aria-hidden>İ</span>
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
        className="relative flex min-w-0 flex-1 flex-col justify-center p-2 sm:p-4 md:p-7"
        style={{ order: videoFirst ? 1 : 2 }}
      >
        {banner.videoTitle && (
          <div className="mb-1 text-center text-[9px] font-bold uppercase tracking-[0.16em] text-[#D4AF37] sm:mb-3 sm:text-[11px] sm:tracking-[0.22em]">
            {banner.videoTitle}
          </div>
        )}
        <div className="hero-video-frame group relative aspect-video overflow-hidden rounded-[28px] border border-white/12 bg-black/35 shadow-[0_24px_70px_rgba(0,0,0,0.42)] ring-1 ring-[#D4AF37]/25">
          {videoId ? (
            <LiteYouTube
              videoId={videoId}
              title={banner.videoTitle || banner.title || 'Hero video'}
              className="h-full w-full pointer-events-auto"
              thumbnailQuality="maxres"
              playButtonVariant="glass"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#10271b] px-6 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-white/8 text-[#D4AF37]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
              </div>
              <span className="text-sm font-semibold text-white">Video bağlantısı ekleyin</span>
              <span className="mt-1 text-xs text-white/45">YouTube URL girildiğinde burada oynatılır</span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 rounded-[28px] border border-white/10" />
        </div>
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
        <div className="relative block w-[44%] max-w-[158px] shrink-0 md:w-[220px] md:max-w-none lg:w-[380px] xl:w-[420px] mt-0 pb-0">
          <div
            className={`${heroContentClass(isSliderActive)} rounded-2xl border border-white/10 bg-stone-900/60 backdrop-blur-xl p-2.5 shadow-2xl md:rounded-3xl md:p-3 lg:p-6`}
          >
            <div className="mb-2 flex items-center justify-between gap-2 lg:mb-6">
              <div className="flex h-7 w-7 md:h-9 md:w-9 lg:h-12 lg:w-12 items-center justify-center rounded-xl md:rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37]">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="lg:h-5 lg:w-5">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20z" />
                  <path d="M2 22s2-7 9-10" />
                </svg>
              </div>
              <div className="grid grid-cols-3 gap-1.5" aria-hidden>
                {['UV', 'SU', 'VİDA'].map((item) => (
                  <span key={item} className="flex h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8 items-center justify-center rounded-lg md:rounded-xl border border-white/10 bg-black/20 text-[6px] md:text-[7px] lg:text-[8px] font-bold text-[#D4AF37]">
                    {item}
                  </span>
                ))}
              </div>
            </div>
            
            <h3 className="text-[12px] leading-tight md:text-base lg:text-xl font-bold text-white mb-1 md:mb-2 lg:mb-3" style={TITLE_STYLE}>Tescilli Tasarımlar</h3>
            <p className="hero-nature-proof-copy text-[10px] md:text-xs lg:text-sm text-stone-300 mb-0 md:mb-3 lg:mb-6 leading-snug lg:leading-relaxed">Her bir ürünümüz, koruyucu membran uygulaması ve vida bağlantı sistemi ile dış mekan koşullarına tam dayanıklı olarak üretilir.</p>
            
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

const BrandStoryCardBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; idx: number; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const videoId = extractYoutubeId(banner.youtubeUrl);
  const hasVideo = !!videoId && banner.type !== 'text';
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const showOverlayBadge = !isVideoPlaying && !!banner.badge;

  const mediaSizing = 'w-1/2 h-full';
  const contentSizing = 'w-1/2 h-full';

  return (
    <div className={`hero-template hero-template-brand-story relative w-full h-full overflow-hidden flex flex-row ${theme.rootBgClass}`}>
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
            {...getResponsiveImageProps(
              banner.imageUrl,
              'banner',
              undefined,
              {
                ['--obj-pos' as string]: banner.imageObjectPosition || 'center',
                ['--obj-pos-mobile' as string]: banner.imageObjectPositionMobile || banner.imageObjectPosition || 'center',
              } as React.CSSProperties,
              banner.imageVariants,
              SPLIT_HERO_MEDIA_IMAGE_SIZES
            )}
            alt={banner.title || 'Brand Story'}
            className="img-focus-responsive absolute inset-0 w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
            loading={isSliderActive ? 'eager' : 'lazy'}
            decoding={isSliderActive ? 'sync' : 'async'}
            fetchPriority={isSliderActive ? 'high' : 'auto'}
          />
        ) : null}

        {!hasVideo && banner.imageUrl && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        )}

        {showOverlayBadge && (
          <div className="absolute left-0 top-4 md:top-7 z-10 max-w-[88%] sm:max-w-[82%] transition-opacity duration-500 hidden md:block">
            <div className="relative rounded-tr-[22px] rounded-br-[22px] md:rounded-tr-[28px] md:rounded-br-[28px] bg-[#0a261d]/92 backdrop-blur-sm pl-4 pr-5 py-3 md:pl-6 md:pr-7 md:py-5 shadow-xl">
              <span className="absolute left-0 top-0 h-full w-[3px] bg-[#D4AF37]" aria-hidden />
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
                <p className="text-[10px] md:text-[11px] font-bold uppercase tracking-[0.22em] md:tracking-[0.24em]">{banner.badge}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`relative flex flex-col overflow-hidden ${contentSizing}`}>
        <div className="relative flex flex-1 min-h-0 items-center justify-center px-3 sm:px-5 md:px-6 lg:px-14 py-3 sm:py-6 md:py-6 lg:py-12">
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--top-right pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-[#D4AF37]/12 sm:-top-10 sm:-right-10 sm:h-40 sm:w-40 md:-top-12 md:-right-12 md:h-60 md:w-60"
          />
          <span
            aria-hidden
            className="hero-brand-story-decor hero-brand-story-decor--bottom-left pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#D4AF37]/10 sm:-bottom-10 sm:-left-10 sm:h-36 sm:w-36 md:h-52 md:w-52"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-6 left-4 h-10 w-10 rounded-full border border-[#D4AF37]/30 sm:top-10 sm:left-6 sm:h-16 sm:w-16 md:top-14 md:left-8 md:h-20 md:w-20"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-10 right-6 h-1.5 w-1.5 rounded-full bg-[#D4AF37]/45 sm:bottom-14 sm:right-10 sm:h-2 sm:w-2 md:bottom-16 md:right-14 md:h-2.5 md:w-2.5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 h-1 w-1 -translate-y-1/2 rounded-full bg-[#D4AF37]/50 sm:right-5 sm:h-1.5 sm:w-1.5 md:right-7"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute top-3 right-1/3 h-1 w-1 rounded-full bg-[#D4AF37]/40 sm:top-6 sm:h-1.5 sm:w-1.5"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-6 left-1/3 hidden h-px w-8 -rotate-12 bg-gradient-to-r from-transparent via-[#D4AF37]/50 to-transparent sm:block sm:w-12 md:w-16"
          />
          <svg
            aria-hidden
            viewBox="0 0 80 80"
            className="pointer-events-none absolute -bottom-2 -right-2 h-16 w-16 text-[#D4AF37]/15 sm:-bottom-3 sm:-right-3 sm:h-24 sm:w-24 md:h-32 md:w-32"
          >
            <path d="M0 80 Q 40 40 80 0" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <path d="M10 80 Q 50 40 80 10" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
          <div className="relative z-10 w-full max-w-lg">
            <HeroContentBlock
              banner={banner}
              theme={theme}
              sliderAnimationKey={sliderAnimationKey}
              isSliderActive={isSliderActive}
              contentKey="brand-story-content"
              primaryButtonFallback="Tümünü Keşfet"
              showSubtitleDivider
              hideBadge
            />
          </div>
        </div>

        <div
          className={`${heroContentClass(isSliderActive)} relative z-20 w-full`}
        >
          <div className="grid grid-cols-3 px-3 py-2 sm:px-4 sm:py-3 md:px-5 md:py-3.5 lg:px-6 lg:py-4 gap-1.5 sm:gap-2 lg:gap-4">
            <FeatureCell icon="leaf" label="DOĞAL YAPI" value="100% Ahşap" accentClass={theme.accentTextClass} />
            <FeatureCell icon="shield" label="DAYANIKLI" value="Membran Koruma" accentClass={theme.accentTextClass} />
            <FeatureCell icon="award" label="KALİTE" value="El İşçiliği" accentClass={theme.accentTextClass} />
          </div>
        </div>
      </div>
    </div>
  );
});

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
          key={`craft-media-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} hidden md:flex min-h-0 w-full flex-1 flex-col gap-2 lg:gap-3 h-full md:max-w-[46%] lg:max-w-[520px]`}
        >
          <div className="flex gap-2 lg:gap-4 flex-[2] min-h-0">
            <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 group bg-stone-900">
              {banner.imageUrl && (
                <img src={banner.imageUrl} alt="Main media" className="absolute inset-0 w-full h-full object-cover" />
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
                  <img src={detailPanelImages[0]} alt="Doku görseli" className="absolute inset-0 h-full w-full object-cover" />
                )}
              </div>
              <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/5 bg-[#0f281b] p-3 lg:p-4">
                {detailPanelImages[1] ? (
                  <img src={detailPanelImages[1]} alt="Atölye detayı" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="h-full rounded-xl bg-white/[0.03]" aria-hidden />
                )}
              </div>
            </div>
          </div>

          <div className="relative min-h-[78px] lg:min-h-[92px] flex-1 overflow-hidden rounded-2xl border border-white/5 bg-[#10271b] p-3 lg:p-4">
            {detailPanelImages[2] && (
              <img src={detailPanelImages[2]} alt="Atölye notu" className="absolute inset-0 h-full w-full object-cover" />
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
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">UZUN YILLAR DAYANIM</span>
            <span className="hidden md:block text-[10px] text-stone-400">Dış mekan koşullarına dirençli</span>
          </div>
          {/* Item 2 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 border-r border-white/5 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-1 md:mb-2 lg:mb-3 md:h-[22px] md:w-[22px] lg:h-6 lg:w-6 group-hover:scale-110 transition-transform"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10"></path></svg>
            <span className="flex min-h-[2.2em] items-center justify-center text-[8px] md:min-h-0 md:text-[10px] lg:text-[11px] font-bold text-white uppercase tracking-wider mb-0.5 md:mb-1 leading-tight line-clamp-2">%100 DOĞAL AHŞAP</span>
            <span className="hidden md:block text-[10px] text-stone-400">Sertifikalı birinci malzeme</span>
          </div>
          {/* Item 3 */}
          <div className="flex flex-col items-center justify-center px-1 py-1.5 md:p-3 lg:p-4 border-r border-white/5 text-center group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-1 md:mb-2 lg:mb-3 md:h-[22px] md:w-[22px] lg:h-6 lg:w-6 group-hover:scale-110 transition-transform"><path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"></path><path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12"></path></svg>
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

const EditorialMagazineBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
  idx,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; idx: number } & SliderAnimationProps) => {
  const issueNumber = String((idx % 24) + 1).padStart(2, '0');
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const galleryImages = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean) as string[],
    [banner.imageUrl, banner.gallery]
  );
  const heroImage = galleryImages[0];
  const accentImage = galleryImages[1];
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';

  return (
    <div className={`hero-template hero-template-editorial-magazine relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_10%_10%,rgba(212,175,55,0.10),transparent_55%),radial-gradient(circle_at_90%_90%,rgba(10,38,29,0.10),transparent_55%)]" />

      {/* Background issue number, Times serif, anchored right */}
      <div
        aria-hidden
        style={{ fontFamily: '"Times New Roman", Times, serif' }}
        className="editorial-bg-number pointer-events-none absolute right-0 top-1/2 z-0 hidden -translate-y-1/2 select-none whitespace-nowrap text-[#0a261d]/[0.06] md:flex flex-col items-center max-w-[45%] pr-2 lg:pr-6 pt-[0.35em]"
      >
        <span className="block font-bold tracking-[0.02em] text-[clamp(180px,22vw,360px)] leading-[1]">{issueNumber}</span>
        <span className="editorial-bg-issue block font-normal uppercase tracking-[0.5em] text-[clamp(22px,2.4vw,40px)] leading-none mt-2 lg:mt-4 self-center pl-[0.5em]">ISSUE</span>
      </div>

      {/* Decorative corner ornaments */}
      <span aria-hidden className="editorial-corner pointer-events-none absolute left-4 top-4 hidden h-10 w-10 border-l border-t border-[#D4AF37]/55 md:block lg:left-8 lg:top-8 lg:h-14 lg:w-14" />
      <span aria-hidden className="editorial-corner pointer-events-none absolute right-4 bottom-4 hidden h-10 w-10 border-r border-b border-[#D4AF37]/55 md:block lg:right-8 lg:bottom-8 lg:h-14 lg:w-14" />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col md:flex-row md:items-stretch gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-5 md:gap-6 md:py-8 lg:px-12">
        {/* Content */}
        <div
          key={`editorial-content-${sliderAnimationKey ?? banner.id}`}
          className={`${heroContentClass(isSliderActive)} relative flex w-full flex-col gap-2 sm:gap-3 md:w-[55%] md:gap-5 order-2 md:order-1 ${justifyClass[vertical]} ${textAlignClass[align]}`}
        >
          {/* Top meta row */}
          <div className={`hero-content-item hidden md:flex items-center gap-3 ${rowJustifyClass}`}>
            <span className="h-[1px] w-10 bg-[#D4AF37]" aria-hidden />
            <span className="editorial-meta text-[10px] font-bold uppercase tracking-[0.32em] text-[#D4AF37]">İlen Editorial</span>
          </div>

          {/* Issue line */}
          <div className={`hero-content-item flex flex-wrap items-baseline gap-x-3 gap-y-1 ${rowJustifyClass}`}>
            <span className="editorial-no font-serif text-xl sm:text-3xl text-[#D4AF37] leading-none" style={{ fontFamily: '"Times New Roman", Times, serif' }}>№</span>
            <span className="editorial-number font-serif text-xl sm:text-3xl text-[#0a261d] leading-none" style={{ fontFamily: '"Times New Roman", Times, serif' }}>{issueNumber}</span>
            <span className="editorial-divider ml-1 hidden sm:inline-block h-[1px] w-10 sm:w-14 bg-[#0a261d]/30" aria-hidden />
            {banner.badge && (
              <span className={theme.badgeClass}>{banner.badge}</span>
            )}
          </div>

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#0a261d]')}
            </h2>
          )}

          {/* Drop-cap subtitle - first letter styled like magazine */}
          {banner.subtitle && (
            <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
              {banner.subtitle}
            </p>
          )}

          {/* Chapter label */}
          <div className={`hero-content-item flex items-center gap-3 pt-1 ${rowJustifyClass}`}>
            <span className="editorial-chapter font-serif text-[10px] sm:text-[11px] uppercase tracking-[0.32em] text-[#0a261d]/60" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
              Atölye Hikâyesi
            </span>
            <span className="editorial-divider h-[1px] flex-1 max-w-[60px] bg-[#0a261d]/30" aria-hidden />
          </div>

          {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
            <div className={`hero-content-item flex flex-wrap items-center gap-1.5 sm:gap-3 ${rowJustifyClass}`}>
              {(banner.buttonText || banner.link) && (
                <Link
                  to={banner.link || '/urunler'}
                  className={`pointer-events-auto ${theme.buttonClass}`}
                >
                  {banner.buttonText || 'Koleksiyonu Oku'}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
              {banner.showSecondButton && banner.secondButtonText && (
                <Link
                  to={banner.secondButtonLink || '/iletisim'}
                  className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
                >
                  {banner.secondButtonText}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
            </div>
          )}

          {/* Bottom credits strip */}
          <div className={`hero-content-item hidden md:grid grid-cols-3 gap-4 pt-3 max-w-md ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`}>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Özel</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">Ölçü</div>
            </div>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>İroko</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">Malzeme</div>
            </div>
            <div className="editorial-stat border-l border-[#D4AF37]/40 pl-3">
              <div className="editorial-stat-num font-serif text-lg text-[#0a261d]" style={{ fontFamily: '"Times New Roman", Times, serif' }}>El</div>
              <div className="editorial-stat-label text-[10px] uppercase tracking-[0.22em] text-[#0a261d]/55 mt-0.5">İşçiliği</div>
            </div>
          </div>
        </div>

        {/* Image side */}
        <div className="relative w-full md:flex-1 md:w-[45%] h-[140px] sm:h-[180px] md:h-auto md:min-h-0 order-1 md:order-2 shrink-0">
          <div className="group relative h-full w-full overflow-hidden rounded-sm bg-[#0a261d]/10 shadow-[0_24px_60px_rgba(10,38,29,0.25)]">
            {heroImage && (
              <img
                src={heroImage}
                alt={banner.title || 'Editorial'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]"
                loading="lazy"
                decoding="async"
              />
            )}
            <span aria-hidden className="editorial-image-ring pointer-events-none absolute inset-0 rounded-sm ring-1 ring-inset ring-[#0a261d]/10" />

            {/* Top-left number tag inside image */}
            <div className="absolute left-3 top-3 sm:left-4 sm:top-4 flex items-center gap-2">
              <span className="font-serif text-2xl sm:text-3xl text-white leading-none drop-shadow" style={{ fontFamily: '"Times New Roman", Times, serif' }}>01</span>
              <span className="h-[1px] w-8 bg-[#D4AF37]" aria-hidden />
            </div>

            {/* Image caption strip */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4">
              <span className="block text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.28em] text-[#D4AF37]">Koleksiyon</span>
              <span className="mt-1 block font-serif text-base sm:text-lg text-white leading-tight" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Doğanın İzi</span>
            </div>
          </div>

          {/* Accent thumbnail */}
          {accentImage && (
            <div className="editorial-accent-thumb absolute -bottom-3 -left-3 hidden h-20 w-20 overflow-hidden rounded-sm border-4 border-[#f7f3ea] shadow-2xl md:block lg:-bottom-5 lg:-left-5 lg:h-28 lg:w-28">
              <img
                src={accentImage}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          )}

          {/* Vol stamp */}
          <div className="editorial-vol pointer-events-none absolute -top-2 right-2 hidden flex-col items-end gap-1 md:flex lg:-top-3 lg:right-4">
            <span className="font-serif text-[10px] uppercase tracking-[0.32em] text-[#0a261d]/65" style={{ fontFamily: '"Times New Roman", Times, serif' }}>Vol. 01</span>
            <span className="h-[2px] w-10 bg-[#D4AF37]" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
});

EditorialMagazineBanner.displayName = 'EditorialMagazineBanner';

const MosaicShowcaseBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const galleryImages = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean) as string[],
    [banner.imageUrl, banner.gallery]
  );
  const heroImage = galleryImages[0];
  const tileA = galleryImages[1] || galleryImages[0];
  const tileB = galleryImages[2] || galleryImages[0];

  return (
    <div className={`hero-template hero-template-mosaic-showcase relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Ambient gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_12%_88%,rgba(212,175,55,0.2),transparent_55%),radial-gradient(circle_at_88%_8%,rgba(212,175,55,0.08),transparent_50%),radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.04),transparent_70%),linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.4)_100%)]" />

      {/* Subtle diagonal texture lines */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.07] bg-[repeating-linear-gradient(45deg,rgba(212,175,55,0.6)_0_1px,transparent_1px_22px)]"
      />

      {/* Background wordmark: large Times serif, uppercase — DESIGN centered under İLEN like the logo */}
      <div
        aria-hidden
        style={{ fontFamily: '"Times New Roman", Times, serif' }}
        className="hero-mosaic-wordmark pointer-events-none absolute left-0 top-1/2 z-0 hidden -translate-y-1/2 select-none whitespace-nowrap text-white/[0.07] md:flex flex-col items-center pl-4 lg:pl-10"
      >
        <span className="block font-bold uppercase tracking-[0.08em] text-[clamp(150px,18vw,300px)] leading-[0.95] overflow-visible">İLEN</span>
        <span className="mt-1 h-[1px] w-[55%] bg-current opacity-60" aria-hidden />
        <span className="mt-1 block font-normal uppercase tracking-[0.32em] text-[clamp(34px,4.6vw,78px)] leading-none">DESIGN</span>
      </div>

      {/* Decorative corner ornaments — top-left & bottom-right */}
      <span aria-hidden className="pointer-events-none absolute left-4 top-4 hidden h-10 w-10 border-l border-t border-[#D4AF37]/45 md:block lg:left-8 lg:top-8 lg:h-14 lg:w-14" />
      <span aria-hidden className="pointer-events-none absolute right-4 bottom-4 hidden h-10 w-10 border-r border-b border-[#D4AF37]/45 md:block lg:right-8 lg:bottom-8 lg:h-14 lg:w-14" />
      {/* Inner thin gold strokes */}
      <span aria-hidden className="pointer-events-none absolute left-6 top-6 hidden h-4 w-4 border-l border-t border-[#D4AF37]/25 md:block lg:left-12 lg:top-12 lg:h-6 lg:w-6" />
      <span aria-hidden className="pointer-events-none absolute right-6 bottom-6 hidden h-4 w-4 border-r border-b border-[#D4AF37]/25 md:block lg:right-12 lg:bottom-12 lg:h-6 lg:w-6" />

      {/* Floating accent dots */}
      <span aria-hidden className="pointer-events-none absolute top-1/3 right-10 hidden h-1.5 w-1.5 rounded-full bg-[#D4AF37]/55 shadow-[0_0_10px_rgba(212,175,55,0.5)] md:block" />
      <span aria-hidden className="pointer-events-none absolute bottom-12 left-12 hidden h-1 w-1 rounded-full bg-[#D4AF37]/45 md:block" />
      <span aria-hidden className="pointer-events-none absolute top-10 right-1/3 hidden h-1 w-1 rounded-full bg-white/40 md:block" />

      {/* Diagonal gold accent strokes — top-right & bottom-left */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-7 right-7 hidden h-px w-16 origin-right -rotate-45 bg-gradient-to-l from-[#D4AF37]/60 to-transparent md:block lg:right-12 lg:top-12 lg:w-24"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-7 left-7 hidden h-px w-16 origin-left -rotate-45 bg-gradient-to-r from-[#D4AF37]/60 to-transparent md:block lg:left-12 lg:bottom-12 lg:w-24"
      />

      {/* Botanical ornament SVG — bottom-right corner */}
      <svg
        aria-hidden
        viewBox="0 0 200 120"
        className="pointer-events-none absolute -right-2 bottom-2 hidden h-16 w-28 text-[#D4AF37]/35 md:block lg:right-4 lg:bottom-6 lg:h-20 lg:w-36"
      >
        <path d="M10 110 Q50 80 90 60 T190 10" fill="none" stroke="currentColor" strokeWidth="0.9" />
        <ellipse cx="48" cy="88" rx="7" ry="2.8" fill="currentColor" opacity="0.6" transform="rotate(-30 48 88)" />
        <ellipse cx="92" cy="60" rx="8" ry="3" fill="currentColor" opacity="0.7" transform="rotate(-38 92 60)" />
        <ellipse cx="140" cy="32" rx="7" ry="2.8" fill="currentColor" opacity="0.6" transform="rotate(-44 140 32)" />
      </svg>

      {/* Vertical text — left edge mark */}
      <span
        aria-hidden
        style={{ writingMode: 'vertical-rl', fontFamily: '"Times New Roman", Times, serif' }}
        className="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 select-none text-[9px] uppercase tracking-[0.5em] text-[#D4AF37]/45 md:block lg:left-4 lg:text-[10px]"
      >
        Atölye · Vitrin
      </span>

      <div className="hero-mosaic-layout relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col md:flex-row md:items-stretch gap-2 px-3 py-3 sm:gap-3 sm:px-6 sm:py-5 md:gap-6 md:py-8 lg:px-12">
        <div
          key={`mosaic-content-${sliderAnimationKey ?? banner.id}`}
          className={`hero-mosaic-content ${heroContentClass(isSliderActive)} relative flex w-full flex-col gap-2 sm:gap-3 md:w-[48%] md:gap-4 lg:gap-5 order-2 md:order-1 ${justifyClass[vertical]} ${textAlignClass[align]}`}
        >
          {/* Top eyebrow line */}
          <div className={`hero-content-item hidden md:flex items-center gap-3 ${rowJustifyClass}`}>
            <span className="h-[1px] w-10 bg-[#D4AF37]" aria-hidden />
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4AF37]/80">İlen Atölyesi</span>
          </div>

          {banner.badge && (
            <span className={`hero-content-item ${theme.badgeClass} w-fit`}>
              {banner.badge}
            </span>
          )}

          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#D4AF37] md:text-white')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
              {banner.subtitle}
            </p>
          )}

          {/* Stat strip */}
          <div className={`hero-content-item hidden md:grid grid-cols-3 gap-4 pt-2 max-w-md ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`}>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">100%</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">Doğal Ahşap</div>
            </div>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">Özel</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">Ölçü</div>
            </div>
            <div className="border-l border-[#D4AF37]/30 pl-3">
              <div className="font-serif text-xl text-white">∞</div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/55 mt-0.5">El İşçiliği</div>
            </div>
          </div>

          {(banner.buttonText || banner.link || (banner.showSecondButton && banner.secondButtonText)) && (
            <div className={`hero-content-item flex flex-wrap items-center gap-1.5 sm:gap-3 pt-1 ${rowJustifyClass}`}>
              {(banner.buttonText || banner.link) && (
                <Link
                  to={banner.link || '/urunler'}
                  className={`pointer-events-auto ${theme.buttonClass}`}
                >
                  {banner.buttonText || 'Vitrini Keşfet'}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
              {banner.showSecondButton && banner.secondButtonText && (
                <Link
                  to={banner.secondButtonLink || '/iletisim'}
                  className={`pointer-events-auto hidden sm:inline-flex ${theme.secondaryButtonClass}`}
                >
                  {banner.secondButtonText}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1 h-3 w-3 sm:h-[18px] sm:w-[18px]"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="hero-mosaic-media-grid relative w-full md:flex-1 md:w-[52%] h-[150px] sm:h-[200px] md:h-auto md:min-h-0 grid grid-cols-5 grid-rows-2 gap-2 sm:gap-2.5 md:gap-3 order-1 md:order-2 shrink-0">
          <div className="group relative col-span-3 row-span-2 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            {heroImage && (
              <img
                src={heroImage}
                alt={banner.title || 'Mozaik ana görsel'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]"
                loading="lazy"
                decoding="async"
              />
            )}
            {/* Inner border highlight */}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            {/* Number tag */}
            <div className="absolute left-3 top-3 sm:left-4 sm:top-4 flex items-center gap-2">
              <span className="font-serif text-2xl sm:text-3xl text-white/85 leading-none">01</span>
              <span className="h-[1px] w-8 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 md:bottom-4 md:left-4 right-4">
              <span className="block text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.28em] text-[#D4AF37]">Atölyemiz</span>
              <span className="mt-1 block font-serif text-base sm:text-lg md:text-xl text-white leading-tight">El Emeği</span>
            </div>
          </div>

          <div className="group relative col-span-2 row-span-1 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
            {tileA && (
              <img
                src={tileA}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.08]"
                loading="lazy"
                decoding="async"
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex items-center gap-1.5">
              <span className="font-serif text-base sm:text-lg text-white/85 leading-none">02</span>
              <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/40" />
          </div>

          <div className="group relative col-span-2 row-span-1 overflow-hidden rounded-2xl border border-white/10 bg-stone-900 shadow-[0_12px_40px_rgba(0,0,0,0.4)]">
            {tileB && (
              <img
                src={tileB}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.08]"
                loading="lazy"
                decoding="async"
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/8" />
            <div className="absolute left-2 top-2 sm:left-3 sm:top-3 flex items-center gap-1.5">
              <span className="font-serif text-base sm:text-lg text-white/85 leading-none">03</span>
              <span className="h-[1px] w-5 bg-[#D4AF37]" aria-hidden />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tl from-[#D4AF37]/20 via-transparent to-black/35" />
          </div>
        </div>
      </div>
    </div>
  );
});

MosaicShowcaseBanner.displayName = 'MosaicShowcaseBanner';

const FullscreenImageMobileBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens } & SliderAnimationProps) => {
  const align = resolveAlign(banner);
  const vertical = resolveVertical(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const overlayClass =
    vertical === 'center'
      ? 'bg-gradient-to-b from-black/55 via-black/35 to-black/55'
      : vertical === 'top'
        ? 'bg-gradient-to-b from-black/85 via-black/45 to-black/15'
        : theme.overlayClass;
  const imageUrl = banner.imageUrl;

  return (
    <div className={`hero-template hero-template-mobile-fullscreen relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {imageUrl && (
        <img
          {...getResponsiveImageProps(
            imageUrl,
            'banner',
            undefined,
            getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile),
            banner.imageVariants,
            FULL_HERO_IMAGE_SIZES
          )}
          alt={banner.title || 'Mobil'}
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
      )}

      {/* Overlay gradient */}
      <div className={`absolute inset-0 z-10 ${overlayClass}`} />

      {/* Top decorative gold line */}
      <span aria-hidden className="pointer-events-none absolute left-4 right-4 top-4 z-20 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent" />

      {/* Content stacked vertically based on textPosition */}
      <div
        key={`mfs-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} absolute inset-0 z-20 flex flex-col gap-2 px-4 py-7 sm:gap-3 sm:px-6 sm:py-9 ${justifyClass[vertical]} ${textAlignClass[align]}`}
      >
        {banner.badge && (
          <span className={`hero-content-item ${theme.badgeClass} w-fit`}>{banner.badge}</span>
        )}

        {banner.title && (
          <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
            {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-white')}
          </h2>
        )}

        {banner.subtitle && (
          <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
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

        {/* Brand mark */}
        <div className={`hero-content-item mt-2 flex items-center gap-2 ${rowJustifyClass}`}>
          <span className="h-[1px] w-8 bg-[#D4AF37]" aria-hidden />
          <span className="text-[9px] font-bold uppercase tracking-[0.32em] text-white/70">İlen Design</span>
        </div>
      </div>
    </div>
  );
});

FullscreenImageMobileBanner.displayName = 'FullscreenImageMobileBanner';

const PolaroidStickerMobileBanner = React.memo(({
  banner,
  isSliderActive,
  sliderAnimationKey,
  theme,
  idx,
}: { banner: HeroBanner; theme: HeroBannerThemeTokens; idx: number } & SliderAnimationProps) => {
  const align = resolveAlign(banner);
  const rowJustifyClass =
    align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : 'justify-start';
  const imageUrl = banner.imageUrl;
  // Light deterministic rotation based on idx (-2deg / +2deg)
  const rotation = idx % 2 === 0 ? '-2.2deg' : '2.2deg';

  return (
    <div className={`hero-template hero-template-mobile-polaroid relative h-full w-full overflow-hidden ${theme.rootBgClass}`}>
      {/* Subtle paper texture via radial gradients */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_20%_15%,rgba(212,175,55,0.08),transparent_45%),radial-gradient(circle_at_85%_85%,rgba(10,38,29,0.06),transparent_45%)]" />

      {/* Decorative dashes */}
      <span aria-hidden className="pointer-events-none absolute top-3 left-3 right-3 h-[1px] bg-[repeating-linear-gradient(to_right,rgba(10,38,29,0.18)_0_8px,transparent_8px_14px)]" />
      <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 right-3 h-[1px] bg-[repeating-linear-gradient(to_right,rgba(10,38,29,0.18)_0_8px,transparent_8px_14px)]" />

      <div
        key={`mpl-content-${sliderAnimationKey ?? banner.id}`}
        className={`${heroContentClass(isSliderActive)} relative z-10 flex h-full w-full flex-col items-center justify-between gap-3 px-4 py-5 sm:py-7 ${textAlignClass[align]}`}
      >
        {/* Top label */}
        {banner.badge && (
          <div className={`hero-content-item flex items-center gap-2 ${rowJustifyClass}`}>
            <span className="h-[1px] w-6 bg-[#D4AF37]" aria-hidden />
            <span className={theme.badgeClass}>{banner.badge}</span>
            <span className="h-[1px] w-6 bg-[#D4AF37]" aria-hidden />
          </div>
        )}

        {/* Polaroid frame */}
        <div
          className="hero-content-item relative w-[78%] max-w-[260px] bg-white p-2 pb-8 shadow-[0_18px_40px_rgba(10,38,29,0.25)]"
          style={{ transform: `rotate(${rotation})` }}
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-100">
            {imageUrl && (
              <img
                {...getResponsiveImageProps(
                  imageUrl,
                  'banner',
                  undefined,
                  getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile),
                  banner.imageVariants,
                  POLAROID_HERO_IMAGE_SIZES
                )}
                alt={banner.title || 'Polaroid'}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
            )}
            <span aria-hidden className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5" />
          </div>
          <span
            className="absolute bottom-1.5 left-1/2 -translate-x-1/2 font-serif text-[11px] tracking-[0.32em] uppercase text-[#0a261d]/65"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
          >
            İlen · Atölye
          </span>
          {/* Tape accents */}
          <span
            aria-hidden
            className="absolute -top-2 left-3 h-3 w-10 rotate-[-8deg] bg-[#D4AF37]/40 shadow-sm"
          />
          <span
            aria-hidden
            className="absolute -top-2 right-3 h-3 w-10 rotate-[8deg] bg-[#D4AF37]/40 shadow-sm"
          />
        </div>

        {/* Bottom content */}
        <div className={`hero-content-item flex w-full flex-col gap-2 ${textAlignClass[align]}`}>
          {banner.title && (
            <h2 className={`hero-content-item ${theme.titleClass}`} style={TITLE_STYLE}>
              {renderHighlightedTitle(banner.title, banner, theme.accentTextClass, 'last-line', '', 'text-[#0a261d]')}
            </h2>
          )}

          {banner.subtitle && (
            <p className={`hero-content-item block max-w-xl ${theme.subtitleClass}`}>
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

PolaroidStickerMobileBanner.displayName = 'PolaroidStickerMobileBanner';

export const HeroBannerItem = React.memo(({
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
