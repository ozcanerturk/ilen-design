import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  computePromoPostersReservedHeight,
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  snapshotPromoPostersConfirmedEmpty,
  snapshotPromoPostersKnown,
  type PromoPoster,
} from '../../services/homepageSnapshot';
import { getResponsiveImageProps } from '../../utils/imageVariants';

const posterSignature = (posters: PromoPoster[] | undefined) =>
  (posters || []).map((poster) => `${poster.id}:${poster.title}:${poster.imageUrl || ''}:${poster.order || 0}:${poster.width || ''}:${poster.layout || ''}:${poster.posterHeight || ''}:${poster.borderRadius || ''}:${poster.textAlign || ''}:${poster.badgePosition || ''}:${poster.isActive !== false}`).join('|');

const posterWidthClass = (width?: PromoPoster['width']) => {
  if (width === '1/4') return 'md:w-[calc(25%-9px)]';
  if (width === '1/3') return 'md:w-[calc(33.333333%-8px)]';
  if (width === '1/2') return 'md:w-[calc(50%-6px)]';
  if (width === '2/3') return 'md:w-[calc(66.666667%-4px)]';
  if (width === 'full') return 'md:w-full';
  return 'md:w-[calc(33.333333%-8px)]';
};

const posterImageSizes = (width?: PromoPoster['width']) => {
  if (width === '1/4') return '(max-width: 767px) 44vw, (max-width: 1280px) 12vw, 160px';
  if (width === '1/2') return '(max-width: 767px) 44vw, (max-width: 1280px) 24vw, 300px';
  if (width === '2/3') return '(max-width: 767px) 44vw, (max-width: 1280px) 32vw, 410px';
  if (width === 'full') return '(max-width: 767px) 44vw, (max-width: 1280px) 48vw, 620px';
  return '(max-width: 767px) 44vw, (max-width: 1280px) 16vw, 210px';
};

const fontSizeStyle = (value?: string, fallback = 16): React.CSSProperties => {
  const next = Number(value);
  return { fontSize: `${Number.isFinite(next) ? next : fallback}px` };
};

const posterHeightStyle = (value?: string, fallback = 168): React.CSSProperties => {
  const next = Number(value);
  const height = Number.isFinite(next) ? Math.max(96, Math.min(360, next)) : fallback;
  return { height: `${height}px` };
};

const PosterImage = ({
  url,
  variants,
  title,
  sizes,
  compact,
  priority,
  objectPosition,
}: {
  url?: string;
  variants?: PromoPoster['imageVariants'];
  title?: string;
  sizes: string;
  compact?: boolean;
  priority?: boolean;
  objectPosition?: string;
}) => {
  const frameClass = 'block h-full min-h-0 overflow-hidden rounded-lg border-[3px] border-white/85 bg-white/10 shadow-sm';

  if (!url) {
    return <div className={`${frameClass} border-dashed border-white/45`} />;
  }

  return (
    <span className={frameClass}>
      <img
        {...getResponsiveImageProps(url, 'banner', 'h-full min-h-0 w-full object-cover', { aspectRatio: 'auto', objectPosition: objectPosition || 'center' }, variants, sizes)}
        alt={title}
        width={420}
        height={300}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </span>
  );
};

const PromoPosterCard = React.memo(({ poster, priority = false }: { poster: PromoPoster; priority?: boolean }) => {
  const layout = poster.layout || 'image-left';
  const isCompact = poster.width === '1/4' || poster.width === '1/3' || !poster.width;
  const isBackground = layout === 'background-cover';
  const isProductCutout = layout === 'product-cutout';
  const isCatalog = layout === 'catalog-center';
  const isTypography = layout === 'typography';
  const isTextOnly = layout === 'text-banner' || isTypography;
  const isImageRight = layout === 'image-right';
  const sizes = posterImageSizes(poster.width);
  const heightStyle = posterHeightStyle(poster.posterHeight, isCompact ? 152 : 168);
  const radius = `${Number(poster.borderRadius) || 8}px`;
  const textAlignClass = poster.textAlign === 'left'
    ? 'items-start text-left'
    : poster.textAlign === 'right'
      ? 'items-end text-right'
      : 'items-center text-center';
  const imageWidthClass = layout === 'two-images-left'
    ? isCompact ? 'w-[50%] grid-cols-2' : 'w-[48%] grid-cols-2'
    : isCompact ? 'w-[42%]' : 'w-[48%]';
  const dateSpacerWidthClass = layout === 'two-images-left'
    ? isCompact ? 'w-[50%]' : 'w-[48%]'
    : isCompact ? 'w-[42%]' : 'w-[48%]';
  const badge = poster.dateLabel && poster.badgePosition !== 'hidden' ? (
    <div
      className={`${poster.badgePosition === 'text-top' ? isTypography ? 'mb-4 rounded-xl' : 'mb-3' : 'w-fit rounded-b-md rounded-t-none'} ${isTypography ? 'px-6 py-2' : 'px-4 py-1'} text-[11px] font-semibold leading-none shadow-sm`}
      style={{ backgroundColor: poster.accentColor || '#0b6b2e', color: poster.textColor || '#ffffff', ...fontSizeStyle(poster.dateSize, isTypography ? 18 : 11) }}
    >
      {poster.dateLabel}
    </div>
  ) : null;
  const textBlock = (
    <div className={`relative z-20 flex min-w-0 flex-1 self-stretch flex-col justify-center ${layout === 'logo-top' ? 'items-end pr-5 text-right' : textAlignClass}`}>
      {poster.badgePosition === 'text-top' && badge}
      {poster.eyebrow && <p className="mb-2 font-bold uppercase tracking-widest opacity-80" style={fontSizeStyle(poster.eyebrowSize, 11)}>{poster.eyebrow}</p>}
      {poster.title && <h2 className={`${isTypography ? 'max-w-[420px] uppercase tracking-wide' : 'max-w-[260px]'} font-black leading-tight`} style={fontSizeStyle(poster.titleSize, isTypography ? 44 : isCompact ? 20 : 24)}>{poster.title}</h2>}
      {poster.subtitle && <p className="mt-2 max-w-[260px] font-medium leading-snug opacity-90" style={fontSizeStyle(poster.subtitleSize, isCompact ? 14 : 16)}>{poster.subtitle}</p>}
    </div>
  );
  const cutoutPositionClass = 'absolute inset-0 h-full w-full';
  const content = (
    <article
      className={`relative flex overflow-hidden shadow-sm transition-transform duration-200 hover:-translate-y-0.5 ${isCompact ? 'p-2.5' : 'p-3'}`}
      style={{
        ...heightStyle,
        borderRadius: radius,
        backgroundColor: poster.bgColor || '#159447',
        color: poster.textColor || '#ffffff',
      }}
    >
      {isBackground && poster.imageUrl && (
        <>
          <img
            {...getResponsiveImageProps(poster.imageUrl, 'banner', 'absolute inset-0 h-full w-full object-cover', { objectPosition: poster.imageObjectPosition || 'center', aspectRatio: 'auto' }, poster.imageVariants, '(max-width: 767px) 100vw, 760px')}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
          />
          <div className="absolute inset-0 z-10 bg-black" style={{ opacity: Math.max(0, Math.min(90, Number(poster.overlayOpacity) || 0)) / 100 }} />
        </>
      )}
      {layout === 'logo-top' && poster.logoText && (
        <div className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded bg-white px-4 py-2 text-center font-black leading-none text-stone-900 shadow-sm"
          style={fontSizeStyle(poster.logoSize, 20)}>
          {poster.logoText}
        </div>
      )}
      {isProductCutout && poster.imageUrl && (
        <img
          {...getResponsiveImageProps(poster.imageUrl, 'banner', `z-10 object-cover ${cutoutPositionClass}`, { objectPosition: poster.imageObjectPosition || 'center', aspectRatio: 'auto' }, poster.imageVariants, sizes)}
          alt=""
          width={420}
          height={300}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
        />
      )}
      {badge && poster.badgePosition !== 'text-top' && (
        <div className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex ${layout === 'logo-top' ? 'justify-end pr-8' : ''}`}>
          {poster.badgePosition !== 'top-right' && layout !== 'logo-top' && !isBackground && !isTextOnly && !isImageRight && !isProductCutout && !isCatalog && <div className={`shrink-0 ${dateSpacerWidthClass}`} />}
          {poster.badgePosition !== 'top-right' && layout !== 'logo-top' && !isBackground && !isTextOnly && !isImageRight && !isProductCutout && !isCatalog && <div className="w-4 shrink-0" />}
          <div className={`flex min-w-0 flex-1 ${poster.badgePosition === 'top-right' || layout === 'logo-top' ? 'justify-end pr-4' : 'justify-center'}`}>
            {badge}
          </div>
        </div>
      )}

      <div className={`relative z-20 flex h-full min-h-0 w-full items-center gap-4 overflow-hidden ${layout === 'logo-top' ? 'justify-end pt-10' : ''} ${isImageRight ? 'flex-row-reverse' : ''} ${isBackground || isTextOnly || isProductCutout ? 'px-4' : ''}`}>
        {isCatalog && (
          <div className="grid h-full min-h-0 w-full grid-cols-[1fr_minmax(120px,0.9fr)_1fr] items-center gap-3 overflow-hidden">
            <PosterImage url={poster.imageUrl} variants={poster.imageVariants} title={poster.title} sizes={sizes} compact={isCompact} priority={priority} objectPosition={poster.imageObjectPosition} />
            {textBlock}
            <PosterImage url={poster.secondImageUrl} variants={poster.secondImageVariants} title={poster.title} sizes={sizes} compact={isCompact} priority={priority} />
          </div>
        )}
        {!isCatalog && !isBackground && !isTextOnly && !isProductCutout && layout !== 'logo-top' && (
          <div className={`grid h-full min-h-0 shrink-0 auto-rows-fr gap-2 overflow-hidden ${imageWidthClass}`}>
            <PosterImage url={poster.imageUrl} variants={poster.imageVariants} title={poster.title} sizes={sizes} compact={isCompact} priority={priority} objectPosition={poster.imageObjectPosition} />
            {layout === 'two-images-left' && (
              <PosterImage url={poster.secondImageUrl} variants={poster.secondImageVariants} title={poster.title} sizes={sizes} compact={isCompact} priority={priority} />
            )}
          </div>
        )}

        {!isCatalog && textBlock}
      </div>
    </article>
  );

  if (!poster.link) return content;

  return (
    <Link to={poster.link} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2">
      {content}
    </Link>
  );
});

interface PromoPostersSectionProps {
  hasStories?: boolean;
  onPostersLoaded?: (hasPosters: boolean) => void;
}

const PromoPostersSection: React.FC<PromoPostersSectionProps> = ({ hasStories = false, onPostersLoaded }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const [posters, setPosters] = useState<PromoPoster[]>(() => initialSnapshot?.promoPosters || []);
  const [postersKnown, setPostersKnown] = useState<boolean>(() => snapshotPromoPostersKnown(initialSnapshot));
  const [postersConfirmedEmpty, setPostersConfirmedEmpty] = useState<boolean>(
    () => snapshotPromoPostersConfirmedEmpty(initialSnapshot)
  );
  const onPostersLoadedRef = React.useRef(onPostersLoaded);

  useEffect(() => {
    onPostersLoadedRef.current = onPostersLoaded;
  }, [onPostersLoaded]);

  useEffect(() => {
    let isMounted = true;
    const applySnapshotPosters = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshot) return false;

      const nextPosters = snapshot?.promoPosters || [];
      const hasKnownPosters = snapshotPromoPostersKnown(snapshot);
      if (!hasKnownPosters && nextPosters.length === 0) return false;

      setPosters((prev) => posterSignature(prev) === posterSignature(nextPosters) ? prev : nextPosters);
      if (hasKnownPosters) {
        setPostersKnown(true);
      }
      if (snapshotPromoPostersConfirmedEmpty(snapshot)) {
        setPostersConfirmedEmpty(true);
      } else if (nextPosters.length > 0) {
        setPostersConfirmedEmpty(false);
      }
      return true;
    };

    const unsubscribeSnapshotCache = onHomepageSnapshotCached((snapshot) => {
      applySnapshotPosters(snapshot);
    });

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        applySnapshotPosters(snapshot);
        return fetchFirestoreHomepageSnapshot();
      })
      .then((snapshot) => {
        if (!applySnapshotPosters(snapshot) && isMounted) {
          setPostersKnown(true);
          onPostersLoadedRef.current?.(false);
        }
      })
      .catch((err) => {
        console.error('Posterler yuklenirken hata:', err);
        if (isMounted) onPostersLoadedRef.current?.(false);
      });

    return () => {
      isMounted = false;
      unsubscribeSnapshotCache();
    };
  }, []);

  useEffect(() => {
    onPostersLoadedRef.current?.(posters.some((poster) => poster.isActive !== false));
  }, [posters]);

  const activePosters = useMemo(
    () => posters.filter((poster) => poster.isActive !== false).slice(0, 6),
    [posters]
  );

  // Posterin gercek yuksekligine en yakin tahmin: snapshot biliniyorsa
  // hesaplanan deger, bilinmiyorsa olasi en yuksek non-compact default (168).
  // Once render edilen deger ile sonradan render edilen deger arasinda fark
  // olursa CLS olusur — bu yuzden initial mount sirasinda hesaplanan degeri
  // ref'te tutup, banner gelene kadar onu sabit veriyoruz.
  const initialReservedRef = React.useRef<number | null>(null);
  const reservedPosterHeight = useMemo(() => {
    const computed = computePromoPostersReservedHeight(activePosters);
    if (computed > 0) {
      initialReservedRef.current = computed;
      return computed;
    }
    if (initialReservedRef.current !== null) return initialReservedRef.current;
    if (!postersKnown) return 168;
    return 0;
  }, [activePosters, postersKnown]);

  // Sadece Firestore DOGRULANMIS "poster yok" durumunda hic render etme. Inline/public
  // snapshot bos JSON ile deploy edilmis olabilir; Firestore'da poster varsa null
  // donmek alttaki bolumlerin yukari kaymasina (CLS) yol acar.
  if (postersConfirmedEmpty && activePosters.length === 0) return null;

  const sectionStyle: React.CSSProperties = {
    paddingTop: hasStories ? 16 : 'calc(var(--app-header-height, 112px) + 12px)',
  };
  if (reservedPosterHeight > 0) {
    sectionStyle.minHeight = `${reservedPosterHeight}px`;
  }

  return (
    <section className="bg-stone-100 pt-2 transition-colors duration-300">
      <div
        className="mx-auto w-full max-w-7xl px-4 pb-2 sm:px-6 lg:px-8 xl:px-0"
        style={sectionStyle}
      >
        <div className="flex flex-wrap gap-3">
          {activePosters.map((poster, index) => (
            <div key={poster.id} className={`w-full ${posterWidthClass(poster.width)}`}>
              <PromoPosterCard poster={poster} priority={index === 0} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoPostersSection;
