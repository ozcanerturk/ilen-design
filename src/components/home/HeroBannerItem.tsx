import React, { useState, useEffect } from 'react';
import { m, type Variants } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import LiteYouTube from '../LiteYouTube';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { getBannerImageSizes, getResponsiveImageProps } from '../../utils/imageVariants';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';
import { extractYoutubeId } from '../../utils/youtube';

const vPosMap: Record<string, string> = { top: '0%', 'top-mid': '25%', center: '50%', 'bottom-mid': '75%', bottom: '100%' };
const hPosMap: Record<string, string> = { left: '0%', 'left-mid': '25%', center: '50%', 'right-mid': '75%', right: '100%' };
const vTranslate: Record<string, string> = { top: '0%', 'top-mid': '-25%', center: '-50%', 'bottom-mid': '-75%', bottom: '-100%' };
const hTranslate: Record<string, string> = { left: '0%', 'left-mid': '-25%', center: '-50%', 'right-mid': '-75%', right: '-100%' };
const textAlignMap: Record<string, React.CSSProperties['textAlign']> = { left: 'left', 'left-mid': 'left', center: 'center', 'right-mid': 'right', right: 'right' };
const blockAlignMap: Record<string, React.CSSProperties['alignItems']> = { left: 'flex-start', center: 'center', right: 'flex-end' };
const justifyPositionMap: Record<string, React.CSSProperties['justifyContent']> = { top: 'flex-start', center: 'center', bottom: 'flex-end' };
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

const clampNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.min(max, Math.max(min, next));
};

const getHeroImageFitStyle = (objectPosition?: string): React.CSSProperties => ({
  aspectRatio: 'auto',
  objectPosition: objectPosition || 'center',
});

const hexToRgba = (hex: string | undefined, opacity: unknown, fallback = 'rgba(0,0,0,0.18)') => {
  const raw = (hex || '').trim();
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) return fallback;
  const full = raw.length === 4
    ? `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`
    : raw;
  const alpha = clampNumber(opacity, 0, 100, 18) / 100;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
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

const BannerImageSlider = React.memo(({ banner, idx, isSliderActive, sliderAnimationKey, showSliderDots, shouldAnimateMedia = true }: { banner: HeroBanner, idx: number } & SliderAnimationProps) => {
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
      ([entry]) => {
        setIsInViewport(entry.isIntersecting || entry.intersectionRatio > 0);
      },
      { rootMargin: '200px 0px', threshold: 0.01 }
    );
    observer.observe(node);
    observerRef.current = observer;
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };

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

  useEffect(() => {
    setCurrentIdx(0);
  }, [imagesKey]);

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
        loading={isPriorityImage ? "eager" : "lazy"}
        fetchPriority={isPriorityImage ? "high" : "auto"}
        decoding={isPriorityImage ? "sync" : "async"}
      />
    );
  }

  const renderedImageIndexes = getAdjacentImageIndexes(images.length, currentIdx);

  return (
    <div
      ref={setSliderElement}
      className="absolute inset-0 w-full h-full"
    >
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
          loading={isPriorityImage && i === 0 ? "eager" : "lazy"}
          fetchPriority={isPriorityImage && i === 0 ? "high" : "auto"}
          decoding={isPriorityImage && i === 0 ? "sync" : "async"}
        />
        );
      })}
      {/* Indicator dots */}
      {showSliderDots !== false && <div className="absolute top-4 inset-x-0 flex justify-center gap-1.5 z-20 pointer-events-none">
        {images.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 shadow-sm ${
              i === currentIdx ? 'w-6 bg-white/90' : 'w-2 bg-white/40'
            }`}
          />
        ))}
      </div>}
    </div>
  );
});

const SplitShowcaseBanner = React.memo(({ banner, idx, isSliderActive, sliderAnimationKey, forceMobileLayout }: { banner: HeroBanner; idx: number } & SliderAnimationProps) => {
  const isPriority = idx === 0;
  const mediaWidth = clampNumber(banner.splitMediaWidth, 45, 60, 50);
  const contentWidth = 100 - mediaWidth;
  const mediaFirst = banner.splitMediaSide === 'left';
  const gap = clampNumber(banner.splitGap, 0, 64, 0);
  const contentPadding = clampNumber(banner.splitContentPadding, 20, 120, 64);
  const stackOnMobile = banner.splitStackOnMobile !== false;
  const mainImageSizes = '(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 640px';
  const blockSide = (banner.textAlign || 'left') as 'left' | 'center' | 'right';
  const contentTextAlign = (banner.titleAlign || banner.textAlign || 'left') as 'left' | 'center' | 'right';
  const subtitleTextAlign = (banner.subtitleAlign || contentTextAlign) as 'left' | 'center' | 'right';
  const buttonAlign = (banner.buttonAlignH || contentTextAlign) as 'left' | 'center' | 'right';
  const textPosition = (banner.textPosition || 'bottom') as 'top' | 'center' | 'bottom';
  const gapBadgeTitle = clampNumber(banner.gapBadgeTitle, 0, 120, 12);
  const gapTitleSubtitle = clampNumber(banner.gapTitleSubtitle, 0, 120, 12);
  const gapSubtitleButton = clampNumber(banner.gapSubtitleButton, 0, 120, 20);
  const blockAlign = blockAlignMap[blockSide] || 'flex-start';
  const contentAlign = blockAlignMap[contentTextAlign] || 'flex-start';
  const subtitleBlockAlign = blockAlignMap[subtitleTextAlign] || contentAlign;
  const buttonBlockAlign = blockAlignMap[buttonAlign] || contentAlign;
  const splitContentBgOverlayOpacity = clampNumber(banner.splitContentBgOverlayOpacity, 0, 90, 30) / 100;

  const titleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.textColor || '#111111',
    fontFamily: banner.fontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `clamp(28px, 4vw, ${banner.textSize}px)` : 'clamp(30px, 4vw, 48px)',
    fontWeight: banner.fontWeight || '500',
    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
    lineHeight: banner.lineHeight || '1.08',
    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [banner.fontFamily, banner.fontWeight, banner.letterSpacing, banner.lineHeight, banner.textColor, banner.textSize, banner.titleTransform]);

  const subtitleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.subtitleColor || '#4B5563',
    fontFamily: banner.subtitleFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `clamp(14px, 1.4vw, ${banner.subtitleSize}px)` : 'clamp(14px, 1.4vw, 16px)',
    fontWeight: banner.subtitleFontWeight || '400',
    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [banner.subtitleColor, banner.subtitleFontFamily, banner.subtitleFontWeight, banner.subtitleLetterSpacing, banner.subtitleSize, banner.subtitleTransform]);

  const buttonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.buttonStyle === 'outline' || banner.buttonStyle === 'ghost' ? 'transparent' : (banner.buttonBgColor || '#000000'),
    color: banner.buttonStyle === 'outline' ? (banner.buttonBorderColor || '#000000') : banner.buttonStyle === 'ghost' ? (banner.textColor || '#111111') : (banner.buttonTextColor || '#FFFFFF'),
    border: banner.buttonStyle === 'ghost' ? 'none' : `2px solid ${banner.buttonBorderColor || banner.buttonBgColor || '#000000'}`,
    borderRadius: `${banner.buttonBorderRadius ?? 0}px`,
    padding: `${banner.buttonPaddingY || 13}px ${banner.buttonPaddingX || 28}px`,
    fontSize: `${banner.buttonFontSize || 14}px`,
    fontWeight: banner.buttonFontWeight || '700',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    letterSpacing: '0.05em',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    width: 'fit-content',
    boxShadow: `0 ${banner.buttonShadowOffsetY || 10}px ${banner.buttonShadowBlur || 18}px ${hexToRgba(banner.buttonShadowColor, banner.buttonShadowOpacity, 'rgba(0,0,0,0.14)')}`,
  }), [
    banner.buttonShadowBlur,
    banner.buttonShadowColor,
    banner.buttonShadowOffsetY,
    banner.buttonShadowOpacity,
    banner.buttonBgColor,
    banner.buttonBorderColor,
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.buttonStyle,
    banner.buttonTextColor,
    banner.textColor,
  ]);

  const rootStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.bgTransparent ? 'transparent' : (banner.bgColor || '#FFFFFF'),
    gap: `${gap}px`,
  }), [banner.bgColor, banner.bgTransparent, gap]);

  const mediaStyle = React.useMemo<React.CSSProperties>(
    () => getHeroImageFitStyle(banner.splitMediaObjectPosition || banner.imageObjectPosition),
    [banner.imageObjectPosition, banner.splitMediaObjectPosition]
  );

  const contentPanelStyle = React.useMemo<React.CSSProperties>(() => ({
    flexBasis: `${contentWidth}%`,
    order: mediaFirst ? 2 : 1,
    padding: `clamp(24px, 5vw, ${contentPadding}px)`,
    backgroundColor: banner.splitProductBgColor || '#FFFFFF',
    backgroundImage: banner.splitContentBgImageUrl ? `url(${banner.splitContentBgImageUrl})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: banner.splitContentBgObjectPosition || 'center',
  }), [
    banner.splitContentBgImageUrl,
    banner.splitContentBgObjectPosition,
    banner.splitProductBgColor,
    contentPadding,
    contentWidth,
    mediaFirst,
  ]);

  return (
    <div
      className={`flex h-full min-h-0 ${stackOnMobile ? (forceMobileLayout ? 'flex-col' : 'flex-col md:flex-row') : 'flex-row'}`}
      style={rootStyle}
    >
      <div
        className="relative flex min-w-0 flex-col overflow-hidden"
        style={contentPanelStyle}
      >
        {banner.splitContentBgImageUrl && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundColor: `rgba(0,0,0,${splitContentBgOverlayOpacity})` }}
          />
        )}

        <m.div
          key={`split-content-${sliderAnimationKey ?? banner.id}`}
          className="relative z-10 flex max-w-xl flex-1 flex-col"
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          style={{
            alignItems: contentAlign,
            justifyContent: justifyPositionMap[textPosition] || 'center',
            textAlign: contentTextAlign,
            alignSelf: blockAlign,
          }}
        >
          {banner.badge && (
            <m.span
              variants={sliderContentItemVariants}
              className="inline-block mb-3 font-bold uppercase tracking-widest"
              style={{
                color: banner.badgeColor || '#FFFFFF',
                backgroundColor: banner.badgeBgColor || '#DC2626',
                border: `1px solid ${banner.badgeBorderColor || 'transparent'}`,
                borderRadius: `${banner.badgeBorderRadius || 4}px`,
                fontFamily: banner.badgeFontFamily || 'sans-serif',
                fontSize: (!isNaN(Number(banner.badgeSize)) && banner.badgeSize) ? `${banner.badgeSize}px` : '12px',
                marginBottom: `${gapBadgeTitle}px`,
                padding: `${banner.badgePaddingY || 4}px ${banner.badgePaddingX || 12}px`,
              }}
            >
              {banner.badge}
            </m.span>
          )}
          {banner.title && (
            <m.h2 variants={sliderContentItemVariants} style={{ ...titleStyle, marginBottom: `${gapTitleSubtitle}px` }} className="whitespace-pre-line break-words">
              {banner.title}
            </m.h2>
          )}
          {banner.subtitle && (
            <m.p
              variants={sliderContentItemVariants}
              style={{
                ...subtitleStyle,
                alignSelf: subtitleBlockAlign,
                marginBottom: `${gapSubtitleButton}px`,
                textAlign: subtitleTextAlign,
              }}
              className="whitespace-pre-line break-words"
            >
              {banner.subtitle}
            </m.p>
          )}
          {(banner.buttonText || banner.link) && (
            <m.div variants={sliderContentItemVariants} style={{ alignSelf: buttonBlockAlign }}>
              <Link to={banner.link || "/urunler"} style={{...buttonStyle, pointerEvents: 'auto'}} className="hover:scale-105 transition-transform duration-300">
                {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                {banner.buttonText || 'Hemen İncele'}
                {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : null}
              </Link>
            </m.div>
          )}
        </m.div>
      </div>

      <div
        className={`relative min-w-0 ${forceMobileLayout ? 'h-[46%]' : 'h-[46%] md:h-full'}`}
        style={{
          flexBasis: `${mediaWidth}%`,
          order: mediaFirst ? 1 : 2,
        }}
      >
        {banner.imageUrl && (
          <m.img
            {...getResponsiveImageProps(banner.imageUrl, 'banner', undefined, mediaStyle, banner.imageVariants, mainImageSizes)}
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

const VideoSplitBanner = React.memo(({ banner, isSliderActive, sliderAnimationKey, forceMobileLayout }: { banner: HeroBanner } & SliderAnimationProps) => {
  const mediaWidth = clampNumber(banner.splitMediaWidth, 45, 60, 50);
  const contentWidth = 100 - mediaWidth;
  const videoFirst = banner.splitMediaSide === 'left';
  const gap = clampNumber(banner.splitGap, 0, 64, 0);
  const contentPadding = clampNumber(banner.splitContentPadding, 20, 120, 64);
  const stackOnMobile = banner.splitStackOnMobile !== false;
  const contentTextAlign = (banner.titleAlign || banner.textAlign || 'left') as 'left' | 'center' | 'right';
  const subtitleTextAlign = (banner.subtitleAlign || contentTextAlign) as 'left' | 'center' | 'right';
  const buttonAlign = (banner.buttonAlignH || contentTextAlign) as 'left' | 'center' | 'right';
  const textPosition = (banner.textPosition || 'center') as 'top' | 'center' | 'bottom';
  const contentAlign = blockAlignMap[contentTextAlign] || 'flex-start';
  const subtitleBlockAlign = blockAlignMap[subtitleTextAlign] || contentAlign;
  const buttonBlockAlign = blockAlignMap[buttonAlign] || contentAlign;
  const gapBadgeTitle = clampNumber(banner.gapBadgeTitle, 0, 120, 12);
  const gapTitleSubtitle = clampNumber(banner.gapTitleSubtitle, 0, 120, 12);
  const gapSubtitleButton = clampNumber(banner.gapSubtitleButton, 0, 120, 20);
  const videoId = extractYoutubeId(banner.youtubeUrl);

  const titleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.textColor || '#111111',
    fontFamily: banner.fontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `clamp(28px, 4vw, ${banner.textSize}px)` : 'clamp(30px, 4vw, 48px)',
    fontWeight: banner.fontWeight || '600',
    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
    lineHeight: banner.lineHeight || '1.08',
    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [banner.fontFamily, banner.fontWeight, banner.letterSpacing, banner.lineHeight, banner.textColor, banner.textSize, banner.titleTransform]);

  const subtitleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.subtitleColor || '#4B5563',
    fontFamily: banner.subtitleFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `clamp(14px, 1.4vw, ${banner.subtitleSize}px)` : 'clamp(14px, 1.4vw, 16px)',
    fontWeight: banner.subtitleFontWeight || '400',
    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [banner.subtitleColor, banner.subtitleFontFamily, banner.subtitleFontWeight, banner.subtitleLetterSpacing, banner.subtitleSize, banner.subtitleTransform]);

  const buttonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.buttonStyle === 'outline' || banner.buttonStyle === 'ghost' ? 'transparent' : (banner.buttonBgColor || '#0a261d'),
    color: banner.buttonStyle === 'outline' ? (banner.buttonBorderColor || '#0a261d') : banner.buttonStyle === 'ghost' ? (banner.textColor || '#111111') : (banner.buttonTextColor || '#FFFFFF'),
    border: banner.buttonStyle === 'ghost' ? 'none' : `2px solid ${banner.buttonBorderColor || banner.buttonBgColor || '#0a261d'}`,
    borderRadius: `${banner.buttonBorderRadius ?? 999}px`,
    padding: `${banner.buttonPaddingY || 13}px ${banner.buttonPaddingX || 28}px`,
    fontSize: `${banner.buttonFontSize || 14}px`,
    fontWeight: banner.buttonFontWeight || '700',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    letterSpacing: '0.05em',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    width: 'fit-content',
    boxShadow: `0 ${banner.buttonShadowOffsetY || 10}px ${banner.buttonShadowBlur || 18}px ${hexToRgba(banner.buttonShadowColor, banner.buttonShadowOpacity, 'rgba(0,0,0,0.14)')}`,
  }), [
    banner.buttonBgColor,
    banner.buttonBorderColor,
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.buttonShadowBlur,
    banner.buttonShadowColor,
    banner.buttonShadowOffsetY,
    banner.buttonShadowOpacity,
    banner.buttonStyle,
    banner.buttonTextColor,
    banner.textColor,
  ]);

  return (
    <div
      className={`flex h-full min-h-0 ${stackOnMobile ? (forceMobileLayout ? 'flex-col' : 'flex-col md:flex-row') : 'flex-row'}`}
      style={{
        backgroundColor: banner.bgTransparent ? 'transparent' : (banner.bgColor || '#FFFFFF'),
        gap: `${gap}px`,
      }}
    >
      <div
        className={`relative flex min-w-0 flex-col overflow-hidden ${stackOnMobile ? (forceMobileLayout ? '!basis-auto flex-1' : 'max-md:!basis-auto max-md:flex-1') : ''}`}
        style={{
          flexBasis: `${contentWidth}%`,
          order: videoFirst ? 2 : 1,
          padding: `clamp(24px, 5vw, ${contentPadding}px)`,
          backgroundColor: banner.splitProductBgColor || '#FFFFFF',
        }}
      >
        <m.div
          key={`video-split-content-${sliderAnimationKey ?? banner.id}`}
          className="relative z-10 flex max-w-xl flex-1 flex-col"
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          style={{
            alignItems: contentAlign,
            justifyContent: justifyPositionMap[textPosition] || 'center',
            textAlign: contentTextAlign,
          }}
        >
          {banner.badge && (
            <m.span
              variants={sliderContentItemVariants}
              className="inline-block font-bold uppercase tracking-widest"
              style={{
                color: banner.badgeColor || '#FFFFFF',
                backgroundColor: banner.badgeBgColor || '#DC2626',
                border: `1px solid ${banner.badgeBorderColor || 'transparent'}`,
                borderRadius: `${banner.badgeBorderRadius || 4}px`,
                fontFamily: banner.badgeFontFamily || 'sans-serif',
                fontSize: (!isNaN(Number(banner.badgeSize)) && banner.badgeSize) ? `${banner.badgeSize}px` : '12px',
                marginBottom: `${gapBadgeTitle}px`,
                padding: `${banner.badgePaddingY || 4}px ${banner.badgePaddingX || 12}px`,
              }}
            >
              {banner.badge}
            </m.span>
          )}
          {banner.title && (
            <m.h2 variants={sliderContentItemVariants} style={{ ...titleStyle, marginBottom: `${gapTitleSubtitle}px` }} className="whitespace-pre-line break-words">
              {banner.title}
            </m.h2>
          )}
          {banner.subtitle && (
            <m.p
              variants={sliderContentItemVariants}
              style={{
                ...subtitleStyle,
                alignSelf: subtitleBlockAlign,
                marginBottom: `${gapSubtitleButton}px`,
                textAlign: subtitleTextAlign,
              }}
              className="whitespace-pre-line break-words"
            >
              {banner.subtitle}
            </m.p>
          )}
          {(banner.buttonText || banner.link) && (
            <m.div variants={sliderContentItemVariants} style={{ alignSelf: buttonBlockAlign }}>
              <Link to={banner.link || "/urunler"} style={{...buttonStyle, pointerEvents: 'auto'}} className="hover:scale-105 transition-transform duration-300">
                {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                {banner.buttonText || 'Hemen İncele'}
                {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : null}
              </Link>
            </m.div>
          )}
        </m.div>
      </div>

      <div
        className={`flex min-w-0 flex-col justify-center p-4 sm:p-5 md:p-8 shrink-0 ${stackOnMobile ? (forceMobileLayout ? '!basis-auto' : 'max-md:!basis-auto') : ''}`}
        style={{
          flexBasis: `${mediaWidth}%`,
          order: videoFirst ? 1 : 2,
          backgroundColor: banner.videoFrameBgColor || '#FFFFFF',
        }}
      >
        {banner.videoTitle && (
          <div
            className="mb-4 text-center font-bold uppercase tracking-[0.18em]"
            style={{
              color: banner.videoTitleColor || '#292524',
              fontSize: banner.videoTitleSize ? `${banner.videoTitleSize}px` : '16px'
            }}
          >
            {banner.videoTitle}
          </div>
        )}
        <div
          className="relative aspect-video overflow-hidden shadow-2xl"
          style={{
            border: `${clampNumber(banner.videoFrameBorderWidth, 0, 28, 10)}px solid ${banner.videoFrameBorderColor || '#FFFFFF'}`,
            borderRadius: `${clampNumber(banner.videoFrameBorderRadius, 0, 48, 28)}px`,
          }}
        >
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

const LuxuryCardBanner = React.memo(({ banner, idx, isSliderActive, sliderAnimationKey, showSliderArrows, showSliderDots, shouldAnimateMedia = true }: { banner: HeroBanner; idx: number } & SliderAnimationProps) => {
  const images = React.useMemo(
    () => [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean),
    [banner.gallery, banner.imageUrl]
  );
  const imagesKey = React.useMemo(() => images.join('|'), [images]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const isPriority = idx === 0;
  const imageSizes = '(max-width: 767px) 100vw, (max-width: 1280px) 92vw, 1280px';
  const overlayOpacity = clampNumber(banner.overlayOpacity, 0, 90, 52) / 100;
  const contentMaxWidth = clampNumber(banner.contentMaxWidth, 320, 900, 600);
  const paddingX = clampNumber(banner.paddingX, 24, 160, 96);
  const paddingY = clampNumber(banner.paddingY, 24, 140, 86);
  const blockSide = (banner.textAlign || 'left') as 'left' | 'center' | 'right';
  const contentTextAlign = (banner.titleAlign || banner.textAlign || 'left') as 'left' | 'center' | 'right';
  const subtitleTextAlign = (banner.subtitleAlign || contentTextAlign) as 'left' | 'center' | 'right';
  const buttonAlign = (banner.buttonAlignH || contentTextAlign) as 'left' | 'center' | 'right';
  const textPosition = (banner.textPosition || 'center') as 'top' | 'center' | 'bottom';
  const gapBadgeTitle = clampNumber(banner.gapBadgeTitle, 0, 120, 28);
  const gapTitleSubtitle = clampNumber(banner.gapTitleSubtitle, 0, 120, 24);
  const gapSubtitleButton = clampNumber(banner.gapSubtitleButton, 0, 120, 32);
  const contentAlign = blockAlignMap[contentTextAlign] || 'flex-start';
  const subtitleBlockAlign = blockAlignMap[subtitleTextAlign] || contentAlign;
  const buttonBlockAlign = blockAlignMap[buttonAlign] || contentAlign;
  const textInsetStyle = blockSide === 'right'
    ? { right: 0 }
    : blockSide === 'center'
      ? { left: 0, right: 0, marginLeft: 'auto', marginRight: 'auto' }
      : { left: 0 };

  useEffect(() => {
    if (images.length <= 1 || !shouldAnimateMedia) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentIdx((prev) => (prev + 1) % images.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [images.length, shouldAnimateMedia]);

  useEffect(() => {
    setCurrentIdx(0);
  }, [imagesKey]);

  const titleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.textColor || '#FFFFFF',
    fontFamily: banner.fontFamily || "'Playfair Display', Georgia, serif",
    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `clamp(48px, 7vw, ${banner.textSize}px)` : 'clamp(48px, 7vw, 86px)',
    fontWeight: banner.fontWeight || '400',
    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
    lineHeight: banner.lineHeight || '0.98',
    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as React.CSSProperties['textTransform'] : undefined,
    textShadow: banner.textShadow
      ? `${banner.textShadowOffsetX || 2}px ${banner.textShadowOffsetY || 2}px ${banner.textShadowBlur || 8}px ${banner.textShadowColor || '#000'}`
      : '0 18px 42px rgba(0,0,0,0.35)',
  }), [
    banner.fontFamily,
    banner.fontWeight,
    banner.letterSpacing,
    banner.lineHeight,
    banner.textColor,
    banner.textShadow,
    banner.textShadowBlur,
    banner.textShadowColor,
    banner.textShadowOffsetX,
    banner.textShadowOffsetY,
    banner.textSize,
    banner.titleTransform,
  ]);

  const subtitleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.subtitleColor || '#F3F4F6',
    fontFamily: banner.subtitleFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `clamp(15px, 1.4vw, ${banner.subtitleSize}px)` : 'clamp(15px, 1.4vw, 18px)',
    fontWeight: banner.subtitleFontWeight || '700',
    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [
    banner.subtitleColor,
    banner.subtitleFontFamily,
    banner.subtitleFontWeight,
    banner.subtitleLetterSpacing,
    banner.subtitleSize,
    banner.subtitleTransform,
  ]);

  const buttonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.buttonStyle === 'outline' || banner.buttonStyle === 'ghost' ? 'transparent' : (banner.buttonBgColor || '#FFFFFF'),
    color: banner.buttonStyle === 'outline' ? (banner.buttonBorderColor || '#FFFFFF') : banner.buttonStyle === 'ghost' ? (banner.textColor || '#FFFFFF') : (banner.buttonTextColor || '#111111'),
    border: banner.buttonStyle === 'ghost' ? 'none' : `2px solid ${banner.buttonBorderColor || banner.buttonBgColor || '#FFFFFF'}`,
    borderRadius: `${banner.buttonBorderRadius || 999}px`,
    padding: `${banner.buttonPaddingY || 16}px ${banner.buttonPaddingX || 34}px`,
    fontSize: `${banner.buttonFontSize || 13}px`,
    fontWeight: banner.buttonFontWeight || '800',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '12px',
    width: 'fit-content',
    boxShadow: `0 ${banner.buttonShadowOffsetY || 18}px ${banner.buttonShadowBlur || 38}px ${hexToRgba(banner.buttonShadowColor, banner.buttonShadowOpacity, 'rgba(0,0,0,0.22)')}`,
  }), [
    banner.buttonShadowBlur,
    banner.buttonShadowColor,
    banner.buttonShadowOffsetY,
    banner.buttonShadowOpacity,
    banner.buttonBgColor,
    banner.buttonBorderColor,
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.buttonStyle,
    banner.buttonTextColor,
    banner.textColor,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#061016]">
      {getAdjacentImageIndexes(images.length, currentIdx).map((imageIdx) => {
        const imageUrl = images[imageIdx];
        if (!imageUrl) return null;

        return (
        <m.img
          key={`${imageUrl}-${imageIdx}-${isSliderActive ? sliderAnimationKey : 'idle'}`}
          {...getResponsiveImageProps(
            imageUrl,
            'banner',
            undefined,
            getHeroImageFitStyle(banner.imageObjectPosition),
            imageUrl === banner.imageUrl ? banner.imageVariants : undefined,
            imageSizes
          )}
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

      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(90deg, rgba(0,0,0,${Math.min(0.92, overlayOpacity + 0.18)}) 0%, rgba(0,0,0,${overlayOpacity}) 38%, rgba(0,0,0,${Math.max(0.12, overlayOpacity - 0.24)}) 68%, rgba(0,0,0,0.12) 100%)`,
          mixBlendMode: (banner.overlayBlendMode || 'normal') as React.CSSProperties['mixBlendMode'],
        }}
      />

      {images.length > 1 && showSliderArrows !== false && (
        <>
          <span className="absolute left-5 top-1/2 z-20 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white shadow-lg backdrop-blur-sm md:inline-flex">
            <ChevronLeft className="h-6 w-6" />
          </span>
          <span className="absolute right-5 top-1/2 z-20 hidden h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white shadow-lg backdrop-blur-sm md:inline-flex">
            <ChevronRight className="h-6 w-6" />
          </span>
        </>
      )}

      <m.div
        key={`luxury-content-${sliderAnimationKey ?? banner.id}`}
        className="absolute inset-y-0 z-10 flex flex-col text-white"
        variants={sliderContentVariants}
        initial={isSliderActive ? 'hidden' : false}
        animate={isSliderActive === false ? 'hidden' : 'visible'}
        style={{
          ...textInsetStyle,
          alignItems: contentAlign,
          boxSizing: 'border-box',
          justifyContent: justifyPositionMap[textPosition] || 'center',
          padding: `clamp(42px, 7vw, ${paddingY}px) clamp(28px, 7vw, ${paddingX}px)`,
          textAlign: contentTextAlign,
          width: `min(100%, ${contentMaxWidth + (paddingX * 2)}px)`,
        }}
      >
        {banner.badge && (
          <m.span
            variants={sliderContentItemVariants}
            className="w-fit rounded-full border border-white/30 px-5 py-2 text-[11px] font-bold uppercase tracking-[0.24em] shadow-lg backdrop-blur-sm"
            style={{
              color: banner.badgeColor || '#FFFFFF',
              backgroundColor: banner.badgeBgColor || 'rgba(255,255,255,0.14)',
              borderColor: banner.badgeBorderColor || 'rgba(255,255,255,0.3)',
              borderRadius: `${banner.badgeBorderRadius || 999}px`,
              fontFamily: banner.badgeFontFamily || 'sans-serif',
              fontSize: (!isNaN(Number(banner.badgeSize)) && banner.badgeSize) ? `${banner.badgeSize}px` : undefined,
              marginBottom: `${gapBadgeTitle}px`,
              padding: `${banner.badgePaddingY || 8}px ${banner.badgePaddingX || 20}px`,
            }}
          >
            {banner.badge}
          </m.span>
        )}

        {banner.title && (
          <m.h2 variants={sliderContentItemVariants} style={{ ...titleStyle, marginBottom: `${gapTitleSubtitle}px` }} className="whitespace-pre-line break-words">
            {banner.title}
          </m.h2>
        )}

        {banner.subtitle && (
          <m.p
            variants={sliderContentItemVariants}
            style={{
              ...subtitleStyle,
              alignSelf: subtitleBlockAlign,
              marginBottom: `${gapSubtitleButton}px`,
              borderLeft: subtitleTextAlign === 'left' ? '2px solid #D4AF37' : undefined,
              borderRight: subtitleTextAlign === 'right' ? '2px solid #D4AF37' : undefined,
              paddingLeft: subtitleTextAlign === 'left' ? '1.25rem' : undefined,
              paddingRight: subtitleTextAlign === 'right' ? '1.25rem' : undefined,
              textAlign: subtitleTextAlign,
            }}
            className="max-w-xl whitespace-pre-line break-words leading-relaxed"
          >
            {banner.subtitle}
          </m.p>
        )}

        {(banner.buttonText || banner.link) && (
          <m.div variants={sliderContentItemVariants} style={{ alignSelf: buttonBlockAlign }}>
            <Link to={banner.link || "/urunler"} style={{...buttonStyle, pointerEvents: 'auto'}} className="hover:scale-105 transition-transform duration-300">
              {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
              {banner.buttonText || 'KEŞFET'}
              {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : null}
            </Link>
          </m.div>
        )}
      </m.div>

      {images.length > 1 && showSliderDots !== false && (
        <div className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {images.map((_, imageIdx) => (
            <span
              key={imageIdx}
              className={`h-1.5 rounded-full transition-all duration-300 ${imageIdx === currentIdx ? 'w-10 bg-white' : 'w-2 bg-white/45'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

const ProductSpotlightBanner = React.memo(({ banner, idx, isSliderActive, sliderAnimationKey, forceMobileLayout }: { banner: HeroBanner; idx: number } & SliderAnimationProps) => {
  const isPriority = idx === 0;
  const imageScale = clampNumber(banner.spotlightImageScale, 50, 110, 86) / 100;
  const imageWidth = clampNumber(banner.spotlightImageWidth, 44, 74, 62);
  const imageOffsetX = clampNumber(banner.spotlightImageOffsetX, -16, 16, 0);
  const imageOffsetY = clampNumber(banner.spotlightImageOffsetY, -20, 20, 0);
  const contentWidth = clampNumber(banner.spotlightContentWidth, 28, 60, 38);
  const mainImageSizes = '(max-width: 767px) 86vw, (max-width: 1280px) 68vw, 860px';

  const titleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.textColor || '#FFFFFF',
    fontFamily: banner.fontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `clamp(28px, 4.8vw, ${banner.textSize}px)` : 'clamp(32px, 5vw, 56px)',
    fontWeight: banner.fontWeight || '900',
    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
    lineHeight: banner.lineHeight || '0.95',
    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as React.CSSProperties['textTransform'] : 'uppercase',
    textShadow: banner.textShadow
      ? `${banner.textShadowOffsetX || 2}px ${banner.textShadowOffsetY || 2}px ${banner.textShadowBlur || 8}px ${banner.textShadowColor || '#000'}`
      : undefined,
  }), [
    banner.fontFamily,
    banner.fontWeight,
    banner.letterSpacing,
    banner.lineHeight,
    banner.textColor,
    banner.textShadow,
    banner.textShadowBlur,
    banner.textShadowColor,
    banner.textShadowOffsetX,
    banner.textShadowOffsetY,
    banner.textSize,
    banner.titleTransform,
  ]);

  const subtitleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.subtitleColor || '#D6D6D6',
    fontFamily: banner.subtitleFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `clamp(12px, 1.1vw, ${banner.subtitleSize}px)` : 'clamp(12px, 1.1vw, 14px)',
    fontWeight: banner.subtitleFontWeight || '500',
    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [
    banner.subtitleColor,
    banner.subtitleFontFamily,
    banner.subtitleFontWeight,
    banner.subtitleLetterSpacing,
    banner.subtitleSize,
    banner.subtitleTransform,
  ]);

  const buttonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.buttonStyle === 'outline' || banner.buttonStyle === 'ghost' ? 'transparent' : (banner.buttonBgColor || '#FFFFFF'),
    color: banner.buttonStyle === 'outline' ? (banner.buttonBorderColor || '#FFFFFF') : banner.buttonStyle === 'ghost' ? (banner.textColor || '#FFFFFF') : (banner.buttonTextColor || '#111111'),
    border: banner.buttonStyle === 'ghost' ? 'none' : `2px solid ${banner.buttonBorderColor || banner.buttonBgColor || '#FFFFFF'}`,
    borderRadius: `${banner.buttonBorderRadius ?? 0}px`,
    padding: `${banner.buttonPaddingY || 12}px ${banner.buttonPaddingX || 26}px`,
    fontSize: `${banner.buttonFontSize || 13}px`,
    fontWeight: banner.buttonFontWeight || '800',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    letterSpacing: '0.05em',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    width: 'fit-content',
  }), [
    banner.buttonBgColor,
    banner.buttonBorderColor,
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.buttonStyle,
    banner.buttonTextColor,
    banner.textColor,
  ]);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ backgroundColor: banner.bgTransparent ? 'transparent' : (banner.bgColor || '#050505') }}
    >
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_73%_54%,rgba(255,255,255,0.22),transparent_32%),linear-gradient(to_bottom,rgba(255,255,255,0.06),transparent_26%,rgba(255,255,255,0.04)_100%)]" />
      <div className="relative z-10 flex h-full items-center px-7 sm:px-10 lg:px-14">
        <m.div
          key={`spotlight-content-${sliderAnimationKey ?? banner.id}`}
          className="relative z-20 max-w-[460px]"
          variants={sliderContentVariants}
          initial={isSliderActive ? 'hidden' : false}
          animate={isSliderActive === false ? 'hidden' : 'visible'}
          style={{ flexBasis: `${contentWidth}%` }}
        >
          {banner.badge && (
            <m.span
              variants={sliderContentItemVariants}
              className="inline-block mb-3 font-bold uppercase tracking-widest"
              style={{
                color: banner.badgeColor || '#111111',
                backgroundColor: banner.badgeBgColor || '#FFFFFF',
                fontFamily: banner.badgeFontFamily || 'sans-serif',
                fontSize: (!isNaN(Number(banner.badgeSize)) && banner.badgeSize) ? `${banner.badgeSize}px` : '12px',
                padding: `${banner.badgePaddingY || 4}px ${banner.badgePaddingX || 12}px`,
                borderRadius: '3px',
              }}
            >
              {banner.badge}
            </m.span>
          )}
          {banner.title && (
            <m.h2 variants={sliderContentItemVariants} style={titleStyle} className="whitespace-pre-line break-words">
              {banner.title}
            </m.h2>
          )}
          {banner.subtitle && (
            <m.p variants={sliderContentItemVariants} style={subtitleStyle} className="mt-3 max-w-sm whitespace-pre-line break-words">
              {banner.subtitle}
            </m.p>
          )}
          {(banner.buttonText || banner.link) && (
            <m.div variants={sliderContentItemVariants} className="mt-5">
              <Link to={banner.link || "/urunler"} style={{...buttonStyle, pointerEvents: 'auto'}} className="hover:scale-105 transition-transform duration-300">
                {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                {banner.buttonText || 'Hemen İncele'}
                {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : null}
              </Link>
            </m.div>
          )}
        </m.div>

        {banner.imageUrl && (
          <div
            className="absolute right-0 top-1/2 h-[72%] overflow-hidden md:h-[78%]"
            style={{
              width: `${imageWidth}%`,
              transform: `translate(${imageOffsetX}%, calc(-50% + ${imageOffsetY}%)) scale(${imageScale})`,
              transformOrigin: 'center',
            }}
          >
            <m.img
              {...getResponsiveImageProps(
                banner.imageUrl,
                'banner',
                undefined,
                getHeroImageFitStyle(banner.imageObjectPosition),
                banner.imageVariants,
                mainImageSizes
              )}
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
          </div>
        )}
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
  const isLeadBanner = idx === 0;
  const isLuxuryCardTemplate = banner.designTemplate === 'luxury-card';
  const isSplitLikeTemplate = banner.designTemplate === 'split-showcase' || banner.designTemplate === 'video-split';
  const isMobileOnly = banner.showOnlyOnMobile === true || banner.showOnlyOnMobile === 'true';
  const effectiveShowSliderArrows = showSliderArrows ?? banner.galleryShowArrows ?? true;
  const effectiveShowSliderDots = showSliderDots ?? banner.galleryShowDots ?? true;
  let widthClass = isMobileOnly ? 'w-full' : (isFirst ? 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666%-6px)]' : 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-6px)]');
  if (!isMobileOnly && banner.width && banner.width !== 'auto') {
    if (banner.width === '1/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]`; }
    else if (banner.width === '1/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]`; }
    else if (banner.width === '1/2') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]`; }
    else if (banner.width === '2/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]`; }
    else if (banner.width === '3/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]`; }
    else if (banner.width === 'full') { widthClass = `w-full`; }
  } else if (!isMobileOnly && (!banner.width || banner.width === 'auto')) {
    widthClass = 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
  }

  const elementStyles = React.useMemo(() => {
    const getVAlign = (el: string) => {
      if (el === 'badge') return banner.badgeVAlign || 'center';
      if (el === 'title') return banner.titleVAlign || 'center';
      if (el === 'subtitle') return banner.subtitleVAlign || 'center';
      if (el === 'button') return banner.buttonAlignV || 'center';
      return 'center';
    };
    const getHAlign = (el: string) => {
      if (el === 'badge') return banner.badgeAlign || 'center';
      if (el === 'title') return banner.titleAlign || 'center';
      if (el === 'subtitle') return banner.subtitleAlign || 'center';
      if (el === 'button') return banner.buttonAlignH || 'center';
      return 'center';
    };
    const getOffsetX = (el: string) => {
      if (el === 'badge') return banner.badgeOffsetX || '0';
      if (el === 'title') return banner.titleOffsetX || '0';
      if (el === 'subtitle') return banner.subtitleOffsetX || '0';
      if (el === 'button') return banner.buttonOffsetX || '0';
      return '0';
    };
    const getOffsetY = (el: string) => {
      if (el === 'badge') return banner.badgeOffsetY || '0';
      if (el === 'title') return banner.titleOffsetY || '0';
      if (el === 'subtitle') return banner.subtitleOffsetY || '0';
      if (el === 'button') return banner.buttonOffsetY || '0';
      return '0';
    };
    const buildStyle = (el: string): React.CSSProperties => {
      const vk = getVAlign(el) || 'center';
      const hk = getHAlign(el) || 'center';
      const ox = parseInt(getOffsetX(el)) || 0;
      const oy = parseInt(getOffsetY(el)) || 0;
      const vp = vPosMap[vk] ?? '50%';
      const hp = hPosMap[hk] ?? '50%';
      const vt = vTranslate[vk] ?? '-50%';
      const ht = hTranslate[hk] ?? '-50%';
      return {
        position: 'absolute',
        top: `calc(${vp} + ${oy}px)`,
        left: `calc(${hp} + ${ox}px)`,
        transform: `translate(calc(${ht}), calc(${vt}))`,
        maxWidth: `${banner.contentMaxWidth || 640}px`,
        textAlign: textAlignMap[hk] || 'center',
        zIndex: 30,
        pointerEvents: 'none',
        width: '100%',
        padding: `0 ${banner.paddingX || '24'}px`,
      };
    };

    const buttonAlign = textAlignMap[getHAlign('button')] || 'center';

    return {
      badge: buildStyle('badge'),
      title: buildStyle('title'),
      subtitle: buildStyle('subtitle'),
      button: {
        ...buildStyle('button'),
        display: 'flex',
        gap: '10px',
        flexWrap: 'wrap',
        justifyContent: buttonAlign === 'left' ? 'flex-start' : buttonAlign === 'right' ? 'flex-end' : 'center',
        pointerEvents: 'auto',
      } satisfies React.CSSProperties,
    };
  }, [
    banner.contentMaxWidth,
    banner.paddingX,
    banner.badgeAlign,
    banner.badgeOffsetX,
    banner.badgeOffsetY,
    banner.badgeVAlign,
    banner.buttonAlignH,
    banner.buttonAlignV,
    banner.buttonOffsetX,
    banner.buttonOffsetY,
    banner.subtitleAlign,
    banner.subtitleOffsetX,
    banner.subtitleOffsetY,
    banner.subtitleVAlign,
    banner.titleAlign,
    banner.titleOffsetX,
    banner.titleOffsetY,
    banner.titleVAlign,
  ]);

  const overlayStyle = React.useMemo<React.CSSProperties>(() => {
    const op = (banner.overlayOpacity ?? 30) / 100;
    const blend = (banner.overlayBlendMode || 'normal') as React.CSSProperties['mixBlendMode'];
    const opHex = Math.round(op * 255).toString(16).padStart(2, '0');
    if (banner.overlayGradient === 'left') {
      return { background: `linear-gradient(to right, ${banner.overlayColor || '#000000'}${opHex}, transparent)`, mixBlendMode: blend };
    }
    if (banner.overlayGradient === 'right') {
      return { background: `linear-gradient(to left, ${banner.overlayColor || '#000000'}${opHex}, transparent)`, mixBlendMode: blend };
    }
    if (banner.overlayGradient === 'bottom') {
      return { background: `linear-gradient(to top, ${banner.overlayColor || '#000000'}${opHex}, transparent)`, mixBlendMode: blend };
    }
    if (banner.overlayGradient === 'top') {
      return { background: `linear-gradient(to bottom, ${banner.overlayColor || '#000000'}${opHex}, transparent)`, mixBlendMode: blend };
    }
    const hex = banner.overlayColor || '#000000';
    const r = parseInt(hex.slice(1, 3), 16) || 0;
    const g = parseInt(hex.slice(3, 5), 16) || 0;
    const b = parseInt(hex.slice(5, 7), 16) || 0;
    return { backgroundColor: `rgba(${r},${g},${b},${op})`, mixBlendMode: blend };
  }, [banner.overlayBlendMode, banner.overlayColor, banner.overlayGradient, banner.overlayOpacity]);

  const linkStyle = React.useMemo<React.CSSProperties>(() => (
    banner.type === 'text'
      ? {
        backgroundColor: banner.bgTransparent ? 'transparent' : (banner.imageUrl ? 'transparent' : (banner.bgColor || '#0a261d')),
        backgroundImage: banner.imageUrl ? `url("${banner.imageUrl}")` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: banner.imageObjectPosition || 'center',
        fontFamily: banner.fontFamily || 'sans-serif',
      }
      : {}
  ), [banner.bgColor, banner.bgTransparent, banner.fontFamily, banner.imageObjectPosition, banner.imageUrl, banner.type]);

  const badgeStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.badgeColor || '#FFFFFF',
    backgroundColor: banner.badgeBgColor || '#DC2626',
    fontFamily: banner.badgeFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.badgeSize)) && banner.badgeSize) ? `${banner.badgeSize}px` : undefined,
    padding: `${banner.badgePaddingY || 4}px ${banner.badgePaddingX || 12}px`,
    borderRadius: '4px',
  }), [
    banner.badgeBgColor,
    banner.badgeColor,
    banner.badgeFontFamily,
    banner.badgePaddingX,
    banner.badgePaddingY,
    banner.badgeSize,
  ]);

  const titleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.textColor || '#FFFFFF',
    fontFamily: banner.fontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `${banner.textSize}px` : undefined,
    fontWeight: banner.fontWeight || '700',
    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
    lineHeight: banner.lineHeight || '1.2',
    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as React.CSSProperties['textTransform'] : undefined,
    textShadow: banner.textShadow
      ? `${banner.textShadowOffsetX || 2}px ${banner.textShadowOffsetY || 2}px ${banner.textShadowBlur || 8}px ${banner.textShadowColor || '#000'}`
      : undefined,
    WebkitTextStroke: banner.textStroke ? `${banner.textStrokeWidth || 1}px ${banner.textStrokeColor || '#000'}` : undefined,
  }), [
    banner.fontFamily,
    banner.fontWeight,
    banner.letterSpacing,
    banner.lineHeight,
    banner.textColor,
    banner.textShadow,
    banner.textShadowBlur,
    banner.textShadowColor,
    banner.textShadowOffsetX,
    banner.textShadowOffsetY,
    banner.textSize,
    banner.textStroke,
    banner.textStrokeColor,
    banner.textStrokeWidth,
    banner.titleTransform,
  ]);

  const subtitleStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.subtitleColor || '#CCCCCC',
    fontFamily: banner.subtitleFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `${banner.subtitleSize}px` : undefined,
    fontWeight: banner.subtitleFontWeight || '400',
    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as React.CSSProperties['textTransform'] : undefined,
  }), [
    banner.subtitleColor,
    banner.subtitleFontFamily,
    banner.subtitleFontWeight,
    banner.subtitleLetterSpacing,
    banner.subtitleSize,
    banner.subtitleTransform,
  ]);

  const primaryButtonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.buttonStyle === 'outline' || banner.buttonStyle === 'ghost' ? 'transparent' : (banner.buttonBgColor || '#D4AF37'),
    color: banner.buttonStyle === 'outline' ? (banner.buttonBorderColor || '#D4AF37') : banner.buttonStyle === 'ghost' ? (banner.textColor || '#FFFFFF') : (banner.buttonTextColor || '#0a261d'),
    border: banner.buttonStyle === 'ghost' ? 'none' : `2px solid ${banner.buttonBorderColor || banner.buttonBgColor || '#D4AF37'}`,
    borderRadius: `${banner.buttonBorderRadius || 8}px`,
    padding: `${banner.buttonPaddingY || 12}px ${banner.buttonPaddingX || 24}px`,
    fontSize: `${banner.buttonFontSize || 14}px`,
    fontWeight: banner.buttonFontWeight || '700',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease',
  }), [
    banner.buttonBgColor,
    banner.buttonBorderColor,
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.buttonStyle,
    banner.buttonTextColor,
    banner.textColor,
  ]);

  const secondaryButtonStyle = React.useMemo<React.CSSProperties>(() => ({
    backgroundColor: banner.secondButtonStyle === 'outline' || banner.secondButtonStyle === 'ghost' ? 'transparent' : (banner.secondButtonBgColor || '#FFFFFF'),
    color: banner.secondButtonStyle === 'outline' ? (banner.secondButtonBorderColor || '#FFFFFF') : banner.secondButtonStyle === 'ghost' ? (banner.secondButtonTextColor || '#0a261d') : (banner.secondButtonTextColor || '#0a261d'),
    border: banner.secondButtonStyle === 'ghost' ? 'none' : `2px solid ${banner.secondButtonBorderColor || banner.secondButtonBgColor || '#FFFFFF'}`,
    borderRadius: `${banner.buttonBorderRadius || 8}px`,
    padding: `${banner.buttonPaddingY || 12}px ${banner.buttonPaddingX || 24}px`,
    fontSize: `${banner.buttonFontSize || 14}px`,
    fontWeight: banner.buttonFontWeight || '700',
    fontFamily: banner.buttonFontFamily || 'sans-serif',
    letterSpacing: '0.05em',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease',
  }), [
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    banner.secondButtonBgColor,
    banner.secondButtonBorderColor,
    banner.secondButtonStyle,
    banner.secondButtonTextColor,
  ]);

  // Admin'den bannerHeight/mobileHeight gelirse inline style.height kullanilir; Tailwind
  // height class'lari KALDIRILIR ki ikisi çakışmasin (lg:h-[560px] vs inline 420px gibi
  // bir çakışma layout shift'ine yol açiyor). Admin değeri yoksa Tailwind responsive
  // default'lari etkin kalir (h-[400px] md:h-[420px] lg:h-[560px] vb.).
  const bannerRadius = Math.max(0, Math.min(56, Number(banner.borderRadius ?? (isLuxuryCardTemplate ? 32 : 16)) || (isLuxuryCardTemplate ? 32 : 16)));
  const luxuryHeight = banner.bannerHeight && banner.bannerHeight !== 'auto'
    ? Math.max(380, Math.min(820, Number(banner.bannerHeight) || 620))
    : null;
  const mobileHeight = banner.mobileHeight && banner.mobileHeight !== 'auto'
    ? Math.max(380, Math.min(720, Number(banner.mobileHeight) || 520))
    : null;
  const resolvedAdminHeight = isMobileOnly
    ? mobileHeight
    : luxuryHeight;
  const heightClass = resolvedAdminHeight
    ? ''
    : isMobileOnly
      ? 'h-[520px]'
      : isLuxuryCardTemplate
        ? 'h-[520px] md:h-[620px] lg:h-[680px]'
        : isSplitLikeTemplate
          ? 'h-[520px] md:h-[600px] lg:h-[620px]'
          : `${isLeadBanner ? 'h-[400px]' : 'h-[350px]'} md:h-[420px] lg:h-[560px]`;

  return (
    <div
        className={`${widthClass} ${heightClass} relative overflow-hidden`}
        style={{
          borderRadius: bannerRadius,
          overflow: 'hidden',
          clipPath: `inset(0 round ${bannerRadius}px)`,
          transform: 'translateZ(0)',
          height: resolvedAdminHeight ? `${resolvedAdminHeight}px` : undefined,
        }}
      >
        <div 
          className={`relative overflow-hidden group block shadow-lg w-full h-full`}
          style={{ ...linkStyle, borderRadius: 'inherit' }}
        >
          {isLuxuryCardTemplate ? (
            <LuxuryCardBanner banner={banner} idx={idx} isSliderActive={isSliderActive} sliderAnimationKey={sliderAnimationKey} showSliderArrows={effectiveShowSliderArrows} showSliderDots={effectiveShowSliderDots} shouldAnimateMedia={shouldAnimateMedia} />
          ) : banner.designTemplate === 'product-spotlight' ? (
            <ProductSpotlightBanner banner={banner} idx={idx} isSliderActive={isSliderActive} sliderAnimationKey={sliderAnimationKey} />
          ) : banner.designTemplate === 'split-showcase' ? (
            <SplitShowcaseBanner banner={banner} idx={idx} isSliderActive={isSliderActive} sliderAnimationKey={sliderAnimationKey} forceMobileLayout={forceMobileLayout} />
          ) : banner.designTemplate === 'video-split' ? (
            <VideoSplitBanner banner={banner} isSliderActive={isSliderActive} sliderAnimationKey={sliderAnimationKey} forceMobileLayout={forceMobileLayout} />
          ) : (
            <>
          {(banner.type === 'video' || (banner.type !== 'text' && extractYoutubeId(banner.youtubeUrl))) ? (
              <LiteYouTube 
                videoId={extractYoutubeId(banner.youtubeUrl)!} 
                title={banner.title || "Banner Video"} 
                className="absolute inset-0 w-full h-full pointer-events-auto"
                thumbnailQuality="maxres"
              />
          ) : banner.type === 'text' ? (
            null
          ) : (
            <BannerImageSlider banner={banner} idx={idx} isSliderActive={isSliderActive} sliderAnimationKey={sliderAnimationKey} showSliderDots={effectiveShowSliderDots} shouldAnimateMedia={shouldAnimateMedia} />
          )}

        {/* Overlay Katmanı */}
        {banner.type !== 'text' && (banner.overlayOpacity ?? 0) > 0 && (
          <div className="absolute inset-0 pointer-events-none z-10" style={overlayStyle} />
        )}

        {(banner.title || banner.subtitle || banner.badge || banner.link) && (
          <m.div
            key={`standard-content-${sliderAnimationKey ?? banner.id}`}
            className="absolute inset-0 pointer-events-none"
            variants={sliderContentVariants}
            initial={isSliderActive ? 'hidden' : false}
            animate={isSliderActive === false ? 'hidden' : 'visible'}
          >
            {banner.badge && (
              <m.div
                variants={sliderContentItemVariants}
                style={elementStyles.badge}
              >
                <span 
                  style={badgeStyle}
                  className={`inline-block font-bold uppercase tracking-widest ${(!banner.badgeSize) ? 'text-xs' : ''} shadow-lg`}
                >
                  {banner.badge}
                </span>
              </m.div>
            )}
            {banner.title && (
              <m.div
                variants={sliderContentItemVariants}
                style={elementStyles.title}
              >
                <h2 
                  style={titleStyle}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.textSize)) && banner.textSize) ? '' : (isFirst ? 'text-2xl md:text-5xl lg:text-6xl' : 'text-xl md:text-4xl')} font-bold`}
                >
                  {banner.title}
                </h2>
              </m.div>
            )}
            {banner.subtitle && (
              <m.div
                variants={sliderContentItemVariants}
                style={elementStyles.subtitle}
              >
                <p 
                  style={subtitleStyle}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? '' : (isFirst ? 'text-base md:text-lg' : 'text-sm md:text-base')}`}
                >
                  {banner.subtitle}
                </p>
              </m.div>
            )}
            {(banner.buttonText || banner.link) && (
              <m.div
                variants={sliderContentItemVariants}
                style={elementStyles.button}
              >
                <Link
                  to={banner.link || "/urunler"}
                  style={primaryButtonStyle}
                  className="hover:scale-105 transition-all duration-300 shadow-xl pointer-events-auto"
                >
                  {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                  {banner.buttonText || 'Hemen İncele'}
                  {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : null}
                </Link>
                {banner.showSecondButton && banner.secondButtonText && (
                  <Link
                    to={banner.link || "/urunler"}
                    style={secondaryButtonStyle}
                    className="hover:scale-105 transition-all duration-300 shadow-xl pointer-events-auto"
                  >
                    {banner.secondButtonText}
                  </Link>
                )}
              </m.div>
            )}
          </m.div>
        )}
          </>
          )}
        </div>
    </div>
  );
});

export default HeroBannerItem;
