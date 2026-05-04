import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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

const BannerImageSlider = React.memo(({ banner, idx }: { banner: any, idx: number }) => {
  const images = [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean);
  const isPriorityImage = true;
  const imageSizes = getBannerImageSizes(banner.width);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isGalleryReady, setIsGalleryReady] = useState(images.length <= 1);
  const observerRef = React.useRef<IntersectionObserver | null>(null);
  const scrollIdleTimerRef = React.useRef<number | null>(null);
  const isUserScrollingRef = React.useRef(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [isUserScrolling, setIsUserScrolling] = useState(false);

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
  }, [banner.imageUrl, idx, images.length]);

  useEffect(() => {
    if (images.length <= 1) return;

    const handleScroll = () => {
      if (!isUserScrollingRef.current) {
        isUserScrollingRef.current = true;
        setIsUserScrolling(true);
      }

      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
      }

      scrollIdleTimerRef.current = window.setTimeout(() => {
        isUserScrollingRef.current = false;
        setIsUserScrolling(false);
        scrollIdleTimerRef.current = null;
      }, 180);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
    };
  }, [images.length]);

  useEffect(() => {
    if (!isGalleryReady || images.length <= 1 || !isInViewport || !isPageVisible || isUserScrolling) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentIdx((prev: number) => (prev + 1) % images.length);
    }, 4000); // 4 saniyede bir değişsin
    return () => window.clearInterval(interval);
  }, [images.length, isGalleryReady, isInViewport, isPageVisible, isUserScrolling]);

  if (images.length <= 1 || !isGalleryReady) {
    return (
      <img
        ref={setSliderElement}
        {...getResponsiveImageProps(images[0] || '', 'banner', undefined, undefined, banner.imageVariants, imageSizes)}
        alt={banner.title}
        width={1200}
        height={675}
        className="absolute inset-0 w-full h-full object-cover transform transition-transform duration-[10s] ease-out"
        loading={isPriorityImage ? "eager" : "lazy"}
        fetchPriority={isPriorityImage ? "high" : "auto"}
        decoding={isPriorityImage ? "sync" : "async"}
      />
    );
  }

  return (
    <div
      ref={setSliderElement}
      className="absolute inset-0 w-full h-full"
    >
      {images.map((img, i) => (
        <img
          key={i}
          {...getResponsiveImageProps(img, 'banner', undefined, undefined, img === banner.imageUrl ? banner.imageVariants : undefined, imageSizes)}
          alt={banner.title}
          width={1200}
          height={675}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-out transform ${i === currentIdx ? 'opacity-100 z-0' : 'opacity-0 -z-10'}`}
          loading={isPriorityImage && i === 0 ? "eager" : "lazy"}
          fetchPriority={isPriorityImage && i === 0 ? "high" : "auto"}
          decoding={isPriorityImage && i === 0 ? "sync" : "async"}
        />
      ))}
      {/* Indicator dots */}
      <div className="absolute top-4 inset-x-0 flex justify-center gap-1.5 z-20 pointer-events-none">
        {images.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 shadow-sm ${
              i === currentIdx ? 'w-6 bg-white/90' : 'w-2 bg-white/40'
            }`}
          />
        ))}
      </div>
    </div>
  );
});

export const HeroBannerItem = React.memo(({ banner, isFirst, idx }: { banner: HeroBanner; isFirst: boolean; idx: number }) => {
  const bannerAny = banner as any;
  const isLeadBanner = idx === 0;
  let widthClass = isFirst ? 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666%-6px)]' : 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-6px)]';
  if (banner.width && banner.width !== 'auto') {
    if (banner.width === '1/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]`; }
    else if (banner.width === '1/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]`; }
    else if (banner.width === '1/2') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]`; }
    else if (banner.width === '2/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]`; }
    else if (banner.width === '3/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]`; }
    else if (banner.width === 'full') { widthClass = `w-full`; }
  } else if (!banner.width || banner.width === 'auto') {
    widthClass = 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
  }

  const elementStyles = React.useMemo(() => {
    const getVAlign = (el: string) => {
      if (el === 'badge') return bannerAny.badgeVAlign || 'center';
      if (el === 'title') return bannerAny.titleVAlign || 'center';
      if (el === 'subtitle') return bannerAny.subtitleVAlign || 'center';
      if (el === 'button') return bannerAny.buttonAlignV || 'center';
      return 'center';
    };
    const getHAlign = (el: string) => {
      if (el === 'badge') return bannerAny.badgeAlign || 'center';
      if (el === 'title') return bannerAny.titleAlign || 'center';
      if (el === 'subtitle') return bannerAny.subtitleAlign || 'center';
      if (el === 'button') return bannerAny.buttonAlignH || 'center';
      return 'center';
    };
    const getOffsetX = (el: string) => {
      if (el === 'badge') return bannerAny.badgeOffsetX || '0';
      if (el === 'title') return bannerAny.titleOffsetX || '0';
      if (el === 'subtitle') return bannerAny.subtitleOffsetX || '0';
      if (el === 'button') return bannerAny.buttonOffsetX || '0';
      return '0';
    };
    const getOffsetY = (el: string) => {
      if (el === 'badge') return bannerAny.badgeOffsetY || '0';
      if (el === 'title') return bannerAny.titleOffsetY || '0';
      if (el === 'subtitle') return bannerAny.subtitleOffsetY || '0';
      if (el === 'button') return bannerAny.buttonOffsetY || '0';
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
    bannerAny.badgeAlign,
    bannerAny.badgeOffsetX,
    bannerAny.badgeOffsetY,
    bannerAny.badgeVAlign,
    bannerAny.buttonAlignH,
    bannerAny.buttonAlignV,
    bannerAny.buttonOffsetX,
    bannerAny.buttonOffsetY,
    bannerAny.subtitleAlign,
    bannerAny.subtitleOffsetX,
    bannerAny.subtitleOffsetY,
    bannerAny.subtitleVAlign,
    bannerAny.titleAlign,
    bannerAny.titleOffsetX,
    bannerAny.titleOffsetY,
    bannerAny.titleVAlign,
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
        backgroundPosition: 'center',
        fontFamily: banner.fontFamily || 'sans-serif',
      }
      : {}
  ), [banner.bgColor, banner.bgTransparent, banner.fontFamily, banner.imageUrl, banner.type]);

  const badgeStyle = React.useMemo<React.CSSProperties>(() => ({
    color: banner.badgeColor || '#FFFFFF',
    backgroundColor: banner.badgeBgColor || '#DC2626',
    fontFamily: banner.badgeFontFamily || 'sans-serif',
    fontSize: (!isNaN(Number(bannerAny.badgeSize)) && bannerAny.badgeSize) ? `${bannerAny.badgeSize}px` : undefined,
    padding: '4px 12px',
    borderRadius: '4px',
  }), [banner.badgeBgColor, banner.badgeColor, banner.badgeFontFamily, bannerAny.badgeSize]);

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
    backgroundColor: bannerAny.secondButtonStyle === 'outline' || bannerAny.secondButtonStyle === 'ghost' ? 'transparent' : (bannerAny.secondButtonBgColor || '#FFFFFF'),
    color: bannerAny.secondButtonStyle === 'outline' ? (bannerAny.secondButtonBorderColor || '#FFFFFF') : bannerAny.secondButtonStyle === 'ghost' ? (bannerAny.secondButtonTextColor || '#0a261d') : (bannerAny.secondButtonTextColor || '#0a261d'),
    border: bannerAny.secondButtonStyle === 'ghost' ? 'none' : `2px solid ${bannerAny.secondButtonBorderColor || bannerAny.secondButtonBgColor || '#FFFFFF'}`,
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
    banner.buttonBorderRadius,
    banner.buttonFontFamily,
    banner.buttonFontSize,
    banner.buttonFontWeight,
    banner.buttonPaddingX,
    banner.buttonPaddingY,
    bannerAny.secondButtonBgColor,
    bannerAny.secondButtonBorderColor,
    bannerAny.secondButtonStyle,
    bannerAny.secondButtonTextColor,
  ]);

  return (
    <div
      className={`${widthClass} ${isLeadBanner ? 'h-[400px]' : 'h-[350px]'} md:h-[420px] lg:h-[560px] relative rounded-2xl overflow-hidden`}
      style={{ borderRadius: 16, overflow: 'hidden', clipPath: 'inset(0 round 16px)', transform: 'translateZ(0)' }}
    >
      <Link 
        to={banner.link || "/urunler"} 
        className={`relative rounded-2xl overflow-hidden group block shadow-lg w-full h-full`}
        style={linkStyle}
      >
        {(banner.type === 'video' || (banner.type !== 'text' && extractYoutubeId((banner as any).youtubeUrl))) ? (
            <LiteYouTube 
              videoId={extractYoutubeId((banner as any).youtubeUrl)!} 
              title={banner.title || "Banner Video"} 
              className="absolute inset-0 w-full h-full pointer-events-auto"
              thumbnailQuality="maxres"
            />
        ) : banner.type === 'text' ? (
          null
        ) : (
          <BannerImageSlider banner={banner} idx={idx} />
        )}

        {/* Overlay Katmanı */}
        {banner.type !== 'text' && (banner.overlayOpacity ?? 0) > 0 && (
          <div className="absolute inset-0 pointer-events-none z-10" style={overlayStyle} />
        )}

        {(banner.title || banner.subtitle || banner.badge || banner.link) && (
          <div className="absolute inset-0 pointer-events-none">
            {banner.badge && (
              <div
                style={elementStyles.badge}
              >
                <span 
                  style={badgeStyle}
                  className={`inline-block font-bold uppercase tracking-widest ${(!bannerAny.badgeSize) ? 'text-xs' : ''} shadow-lg`}
                >
                  {banner.badge}
                </span>
              </div>
            )}
            {banner.title && (
              <div
                style={elementStyles.title}
              >
                <h2 
                  style={titleStyle}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.textSize)) && banner.textSize) ? '' : (isFirst ? 'text-2xl md:text-5xl lg:text-6xl' : 'text-xl md:text-4xl')} font-bold`}
                >
                  {banner.title}
                </h2>
              </div>
            )}
            {banner.subtitle && (
              <div
                style={elementStyles.subtitle}
              >
                <p 
                  style={subtitleStyle}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? '' : (isFirst ? 'text-base md:text-lg' : 'text-sm md:text-base')}`}
                >
                  {banner.subtitle}
                </p>
              </div>
            )}
            {(banner.buttonText || banner.link) && (
              <div
                style={elementStyles.button}
              >
                <div
                  style={primaryButtonStyle}
                  className="hover:opacity-90 shadow-xl"
                >
                  {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                  {banner.buttonText || 'Hemen İncele'}
                  {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : <ArrowRight className="w-4 h-4" />}
                </div>
                {(banner as any).showSecondButton && (banner as any).secondButtonText && (
                  <div
                    style={secondaryButtonStyle}
                    className="hover:opacity-90 shadow-xl"
                  >
                    {(banner as any).secondButtonText}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Link>
    </div>
  );
});

export default HeroBannerItem;
