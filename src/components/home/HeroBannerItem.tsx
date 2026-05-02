import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import LiteYouTube from '../LiteYouTube';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import { getResponsiveImageProps } from '../../utils/imageVariants';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';

const extractYoutubeId = (url: string | undefined) => {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
  return match ? match[1] : null;
};

const BannerImageSlider = React.memo(({ banner, idx }: { banner: any, idx: number }) => {
  const images = [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isGalleryReady, setIsGalleryReady] = useState(images.length <= 1);

  useEffect(() => {
    if (images.length <= 1) {
      setIsGalleryReady(true);
      return;
    }

    setIsGalleryReady(false);
    return runAfterCriticalPaint(() => setIsGalleryReady(true), idx === 0 ? 2400 : 1600);
  }, [banner.imageUrl, idx, images.length]);

  useEffect(() => {
    if (!isGalleryReady || images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev: number) => (prev + 1) % images.length);
    }, 4000); // 4 saniyede bir değişsin
    return () => clearInterval(interval);
  }, [images.length, isGalleryReady]);

  if (images.length <= 1 || !isGalleryReady) {
    return (
      <img
        {...getResponsiveImageProps(images[0] || '', 'banner', undefined, undefined, banner.imageVariants)}
        alt={banner.title}
        width={1200}
        height={675}
        className="absolute inset-0 w-full h-full object-cover transform transition-transform duration-[10s] ease-out"
        loading={idx <= 1 ? "eager" : "lazy"}
        fetchPriority={idx <= 1 ? "high" : "auto"}
        decoding={idx <= 1 ? "sync" : "async"}
      />
    );
  }

  return (
    <div
      className="absolute inset-0 w-full h-full"
    >
      {images.map((img, i) => (
        <img
          key={i}
          {...getResponsiveImageProps(img, 'banner', undefined, undefined, img === banner.imageUrl ? banner.imageVariants : undefined)}
          alt={banner.title}
          width={1200}
          height={675}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-out transform ${i === currentIdx ? 'opacity-100 z-0' : 'opacity-0 -z-10'}`}
          loading={idx <= 1 && i === 0 ? "eager" : "lazy"}
          fetchPriority={idx <= 1 && i === 0 ? "high" : "auto"}
          decoding={idx <= 1 && i === 0 ? "sync" : "async"}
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

  const vPosMap: Record<string, string> = { 'top': '0%', 'top-mid': '25%', 'center': '50%', 'bottom-mid': '75%', 'bottom': '100%' };
  const hPosMap: Record<string, string> = { 'left': '0%', 'left-mid': '25%', 'center': '50%', 'right-mid': '75%', 'right': '100%' };
  const vTranslate: Record<string, string> = { 'top': '0%', 'top-mid': '-25%', 'center': '-50%', 'bottom-mid': '-75%', 'bottom': '-100%' };
  const hTranslate: Record<string, string> = { 'left': '0%', 'left-mid': '-25%', 'center': '-50%', 'right-mid': '-75%', 'right': '-100%' };
  const textAlignMap: Record<string, string> = { 'left': 'left', 'left-mid': 'left', 'center': 'center', 'right-mid': 'right', 'right': 'right' };

  const getVAlign = (el: string) => {
    if (el === 'badge') return (banner as any).badgeVAlign || 'center';
    if (el === 'title') return (banner as any).titleVAlign || 'center';
    if (el === 'subtitle') return (banner as any).subtitleVAlign || 'center';
    if (el === 'button') return (banner as any).buttonAlignV || 'center';
    return 'center';
  };
  const getHAlign = (el: string) => {
    if (el === 'badge') return (banner as any).badgeAlign || 'center';
    if (el === 'title') return (banner as any).titleAlign || 'center';
    if (el === 'subtitle') return (banner as any).subtitleAlign || 'center';
    if (el === 'button') return (banner as any).buttonAlignH || 'center';
    return 'center';
  };
  const getOffsetX = (el: string) => {
    if (el === 'badge') return (banner as any).badgeOffsetX || '0';
    if (el === 'title') return (banner as any).titleOffsetX || '0';
    if (el === 'subtitle') return (banner as any).subtitleOffsetX || '0';
    if (el === 'button') return (banner as any).buttonOffsetX || '0';
    return '0';
  };
  const getOffsetY = (el: string) => {
    if (el === 'badge') return (banner as any).badgeOffsetY || '0';
    if (el === 'title') return (banner as any).titleOffsetY || '0';
    if (el === 'subtitle') return (banner as any).subtitleOffsetY || '0';
    if (el === 'button') return (banner as any).buttonOffsetY || '0';
    return '0';
  };

  const elStyle = (el: string): React.CSSProperties => {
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
      textAlign: (textAlignMap[hk] as any) || 'center',
      zIndex: 30,
      pointerEvents: 'none',
      width: '100%', 
      padding: `0 ${banner.paddingX || '24'}px`,
    };
  };

  const getOverlayStyle = (): React.CSSProperties => {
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
  };

  return (
    <div
      className={`${widthClass} ${isLeadBanner ? 'h-[400px] lg:h-[560px]' : 'h-[350px] lg:h-[560px]'}`}
    >
      <Link 
        to={banner.link || "/urunler"} 
        className={`relative rounded-2xl overflow-hidden group block shadow-lg w-full h-full`}
        style={{
          ...(banner.type === 'text' ? { 
            backgroundColor: banner.bgTransparent ? 'transparent' : (banner.imageUrl ? 'transparent' : (banner.bgColor || '#0a261d')),
            backgroundImage: banner.imageUrl ? `url("${banner.imageUrl}")` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            fontFamily: banner.fontFamily || 'sans-serif'
          } : {})
        }}
      >
        {(banner.type === 'video' || (banner.type !== 'text' && extractYoutubeId((banner as any).youtubeUrl))) ? (
          <LiteYouTube 
            videoId={extractYoutubeId((banner as any).youtubeUrl)!} 
            title={banner.title || "Banner Video"} 
            className="absolute inset-0 w-full h-full pointer-events-auto"
          />
        ) : banner.type === 'text' ? (
          null
        ) : (
          <BannerImageSlider banner={banner} idx={idx} />
        )}

        {/* Overlay Katmanı */}
        {banner.type !== 'text' && (banner.overlayOpacity ?? 0) > 0 && (
          <div className="absolute inset-0 pointer-events-none z-10" style={getOverlayStyle()} />
        )}

        {(banner.title || banner.subtitle || banner.badge || banner.link) && (
          <div className="absolute inset-0 pointer-events-none">
            {banner.badge && (
              <div
                style={elStyle('badge')}
              >
                <span 
                  style={{
                    color: banner.badgeColor || '#FFFFFF',
                    backgroundColor: banner.badgeBgColor || '#DC2626',
                    fontFamily: banner.badgeFontFamily || 'sans-serif',
                    fontSize: (!isNaN(Number((banner as any).badgeSize)) && (banner as any).badgeSize) ? `${(banner as any).badgeSize}px` : undefined,
                    padding: '4px 12px',
                    borderRadius: '4px',
                  }}
                  className={`inline-block font-bold uppercase tracking-widest ${(!(banner as any).badgeSize) ? 'text-xs' : ''} shadow-lg`}
                >
                  {banner.badge}
                </span>
              </div>
            )}
            {banner.title && (
              <div
                style={elStyle('title')}
              >
                <h2 
                  style={{
                    color: banner.textColor || '#FFFFFF',
                    fontFamily: banner.fontFamily || 'sans-serif',
                    fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `${banner.textSize}px` : undefined,
                    fontWeight: banner.fontWeight || '700',
                    letterSpacing: banner.letterSpacing ? `${banner.letterSpacing}px` : undefined,
                    lineHeight: banner.lineHeight || '1.2',
                    textTransform: banner.titleTransform !== 'none' ? banner.titleTransform as any : undefined,
                    textShadow: banner.textShadow 
                      ? `${banner.textShadowOffsetX || 2}px ${banner.textShadowOffsetY || 2}px ${banner.textShadowBlur || 8}px ${banner.textShadowColor || '#000'}` 
                      : undefined,
                    WebkitTextStroke: banner.textStroke ? `${banner.textStrokeWidth || 1}px ${banner.textStrokeColor || '#000'}` : undefined,
                  }}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.textSize)) && banner.textSize) ? '' : (isFirst ? 'text-2xl md:text-5xl lg:text-6xl' : 'text-xl md:text-4xl')} font-extrabold`}
                >
                  {banner.title}
                </h2>
              </div>
            )}
            {banner.subtitle && (
              <div
                style={elStyle('subtitle')}
              >
                <p 
                  style={{
                    color: banner.subtitleColor || '#CCCCCC',
                    fontFamily: banner.subtitleFontFamily || 'sans-serif',
                    fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `${banner.subtitleSize}px` : undefined,
                    fontWeight: banner.subtitleFontWeight || '400',
                    letterSpacing: banner.subtitleLetterSpacing ? `${banner.subtitleLetterSpacing}px` : undefined,
                    textTransform: banner.subtitleTransform !== 'none' ? banner.subtitleTransform as any : undefined,
                  }}
                  className={`whitespace-pre-line break-words ${(!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? '' : (isFirst ? 'text-base md:text-lg' : 'text-sm md:text-base')}`}
                >
                  {banner.subtitle}
                </p>
              </div>
            )}
            {(banner.buttonText || banner.link) && (
              <div
                style={{ ...elStyle('button'), display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: textAlignMap[getHAlign('button')] === 'left' ? 'flex-start' : textAlignMap[getHAlign('button')] === 'right' ? 'flex-end' : 'center', pointerEvents: 'auto' }}
              >
                <div
                  style={{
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
                  }}
                  className="hover:opacity-90 shadow-xl"
                >
                  {banner.buttonIconLeft && <span>{banner.buttonIconLeft}</span>}
                  {banner.buttonText || 'Hemen İncele'}
                  {banner.buttonIconRight ? <span>{banner.buttonIconRight}</span> : <ArrowRight className="w-4 h-4" />}
                </div>
                {(banner as any).showSecondButton && (banner as any).secondButtonText && (
                  <div
                    style={{
                      backgroundColor: (banner as any).secondButtonStyle === 'outline' || (banner as any).secondButtonStyle === 'ghost' ? 'transparent' : ((banner as any).secondButtonBgColor || '#FFFFFF'),
                      color: (banner as any).secondButtonStyle === 'outline' ? ((banner as any).secondButtonBorderColor || '#FFFFFF') : (banner as any).secondButtonStyle === 'ghost' ? ((banner as any).secondButtonTextColor || '#0a261d') : ((banner as any).secondButtonTextColor || '#0a261d'),
                      border: (banner as any).secondButtonStyle === 'ghost' ? 'none' : `2px solid ${(banner as any).secondButtonBorderColor || (banner as any).secondButtonBgColor || '#FFFFFF'}`,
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
                    }}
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
