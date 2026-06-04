import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import {
  FULL_BANNER_IMAGE_SIZES,
  getBannerImageSizes,
  getResponsiveImageProps,
  getResponsiveImageSourceProps,
  SPLIT_BANNER_IMAGE_SIZES,
} from '../../utils/imageVariants';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';
import {
  HERO_TITLE_FONT_FAMILY,
  resolveBannerTemplate,
  resolveBannerHeightValue,
  type HeroBannerThemeTokens,
} from './heroBannerThemes';
import { FeatureCell } from './HeroFeatureCell';

export const TITLE_STYLE: React.CSSProperties = { fontFamily: HERO_TITLE_FONT_FAMILY };

// SSR hero artik mobil + desktop banner setlerini AYNI ANDA render edip CSS
// (hidden md:block / block md:hidden) ile gorunurlugu secer. Sorun: tarayici
// display:none icindeki loading=eager gorselleri YINE indirir (deneyle dogrulandi),
// loading=lazy olanlari indirmez. Bu context true oldugunda hero gorselleri lazy
// olur -> GIZLI set (display:none) hic indirilmez, GORUNUR set viewport'ta oldugu
// icin hemen yuklenir + LCP gorseli media-scoped <link rel=preload> ile zaten
// yuksek oncelikli gelir. Default false: eski (priority/eager) davranis korunur,
// hicbir mevcut kullanim etkilenmez.
export const HeroDeferImagesContext = React.createContext(false);

export const heroContentClass = (isSliderActive?: boolean) =>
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

export const renderHighlightedTitle = (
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

export interface SliderAnimationProps {
  isSliderActive?: boolean;
  sliderAnimationKey?: string | number;
  showSliderArrows?: boolean;
  showSliderDots?: boolean;
  shouldAnimateMedia?: boolean;
}

export const SPLIT_HERO_MEDIA_IMAGE_SIZES = SPLIT_BANNER_IMAGE_SIZES;
export const FULL_HERO_IMAGE_SIZES = FULL_BANNER_IMAGE_SIZES;
export const POLAROID_HERO_IMAGE_SIZES = '(max-width: 768px) 80vw, 320px';

export const textAlignClass: Record<string, string> = {
  left: 'text-left items-start',
  center: 'text-center items-center',
  right: 'text-right items-end',
};

export const justifyClass: Record<string, string> = {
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

export const getHeroImageFitStyle = (objectPosition?: string, objectPositionMobile?: string): React.CSSProperties => ({
  aspectRatio: 'auto',
  ['--obj-pos' as string]: objectPosition || 'center',
  ['--obj-pos-mobile' as string]: objectPositionMobile || objectPosition || 'center',
} as React.CSSProperties);

export const getHeroImageVariantsForUrl = (banner: HeroBanner, imageUrl: string) =>
  imageUrl === banner.imageUrl
    ? banner.imageVariants
    : banner.galleryImageVariants?.[imageUrl];

type HeroMotionImageProps = {
  imageUrl: string;
  banner: HeroBanner;
  imageSizes: string;
  className: string;
  isPriorityImage: boolean;
  /**
   * LCP adayi: anasayfa hero'sunun GERCEK LCP gorseli (ilk banner'in ana gorseli).
   * deferImages true olsa bile bu gorsel eager + fetchPriority=high kalir.
   *
   * NEDEN: deferImages tum hero gorsellerini lazy yapip gizli (display:none)
   * mobil/desktop set'inin indirilmemesini sagliyordu. Ama bu, GORUNUR set'in
   * LCP gorselini de lazy + fetchPriority=auto yapiyordu. Olcum (Lighthouse mobil,
   * canli): LCP gorseli media-scoped <link rel=preload> ile 0.5sn'de INIYOR ama
   * lazy+auto oldugu icin hydration main-thread isine (3.7sn) paint yarisini
   * kaybedip LCP 4.4sn'ye cikiyordu. Bu gorsel icin eager+high, gorunur set'te
   * dogru varyantin erken commit edilmesini saglar. Gizli set'in ayni gorseli
   * de eager olur; modern tarayici display:none subtree'deki gorseli RENDER
   * etmedigi icin indirmez (preload zaten media query ile yalniz dogru
   * viewport'un varyantini yuksek oncelikli ceker).
   */
  isLcpCandidate?: boolean;
  alt?: string;
  isVisibleSlide?: boolean;
  motionKey?: string;
};

const HeroMotionImage = React.forwardRef<HTMLImageElement, HeroMotionImageProps>(({
  imageUrl,
  banner,
  imageSizes,
  className,
  isPriorityImage,
  isLcpCandidate = false,
  alt,
  isVisibleSlide = true,
  motionKey,
}, ref) => {
  // deferImages: bu set CSS ile gizlenebilir (mobil/desktop SSR cift-render).
  // Gizli set display:none olur; lazy gorsel indirilmez. Bu yuzden priority'yi
  // bastirir -> lazy. Gorunur sette img viewport'ta oldugu icin yine hemen yuklenir,
  // LCP'yi media-scoped preload garanti eder.
  //
  // ISTISNA: LCP adayi gorsel (isLcpCandidate) defer edilse bile eager + high
  // kalir — boylece preload ile inen varyant gorunur set'te aninda paint edilir
  // ve hydration isine paint yarisini kaybetmez (bkz. isLcpCandidate JSDoc).
  const deferImages = React.useContext(HeroDeferImagesContext);
  const effectivePriority = isLcpCandidate || (isPriorityImage && !deferImages);
  const imageVariants = getHeroImageVariantsForUrl(banner, imageUrl);
  const avifSource = getResponsiveImageSourceProps(imageVariants, imageSizes, 'avif');
  const image = (
    <img
      key={motionKey}
      ref={ref}
      {...getResponsiveImageProps(
        imageUrl,
        'banner',
        undefined,
        getHeroImageFitStyle(banner.imageObjectPosition, banner.imageObjectPositionMobile),
        imageVariants,
        imageSizes
      )}
      alt={alt ?? banner.title}
      width={1200}
      height={675}
      className={className}
      loading={effectivePriority ? 'eager' : 'lazy'}
      fetchPriority={effectivePriority ? 'high' : 'auto'}
      decoding={effectivePriority ? 'sync' : 'async'}
    />
  );

  if (!avifSource) return image;

  return (
    <picture key={motionKey} aria-hidden={!isVisibleSlide}>
      <source {...avifSource} />
      {image}
    </picture>
  );
});

HeroMotionImage.displayName = 'HeroMotionImage';

export { HeroMotionImage };

export const isUsableYoutubeId = (id: string | null | undefined): id is string =>
  !!id && !/your[_-]?video[_-]?id/i.test(id);

// resolveBannerHeightValue heroBannerThemes'a tasindi (wrapper'dan da kullanildigi icin
// shared chunk gerektirmesin diye). Geriye uyumluluk icin re-export.
export { resolveBannerHeightValue };

export const resolveAlign = (banner: HeroBanner): 'left' | 'center' | 'right' => {
  const a = banner.textAlign || banner.titleAlign;
  if (a === 'left' || a === 'center' || a === 'right') return a;
  return 'left';
};

export const resolveVertical = (banner: HeroBanner): 'top' | 'center' | 'bottom' => {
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

export const HeroContentBlock: React.FC<ContentBlockProps> = ({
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

export const BannerImageSlider = React.memo(({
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
  // LCP adayi yalnizca ilk banner'in (idx === 0) ana (ilk) gorseli. Bu gorsel
  // defer edilse bile eager + fetchPriority=high kalir (bkz. HeroMotionImage).
  const isLcpBanner = idx === 0;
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
        isLcpCandidate={isLcpBanner}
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
            isLcpCandidate={isLcpBanner && i === 0}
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

BannerImageSlider.displayName = 'BannerImageSlider';

export type TemplateBannerProps = {
  banner: HeroBanner;
  idx: number;
  isFirst: boolean;
  theme: HeroBannerThemeTokens;
  isMobileOnly?: boolean;
} & SliderAnimationProps;
