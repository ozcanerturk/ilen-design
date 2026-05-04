import React, { useState, useRef, memo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, TrendingDown, Clock, Percent, Sparkles, Award } from 'lucide-react';
import { Product, ProductSystemBadgeKey, ProductSystemBadgeSettings } from '../types';
import { getResponsiveImageProps } from '../utils/imageVariants';
import { getProductPath } from '../utils/seo';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
} from '../utils/productCustomBadges';

interface ProductCardProps {
  product: Product;
  addToCart: (product: Product) => void;
  isFavorite?: boolean;
  toggleFavorite?: (id: string) => void;
  deferImages?: boolean;
  prioritizeImage?: boolean;
}

type ProductBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  settings: ProductSystemBadgeSettings;
};

const deferredImageCallbacks = new Map<Element, () => void>();
let deferredImageObserver: IntersectionObserver | null = null;

const observeDeferredProductImage = (element: Element, onVisible: () => void) => {
  if (typeof IntersectionObserver === 'undefined') {
    onVisible();
    return () => undefined;
  }

  if (!deferredImageObserver) {
    deferredImageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const callback = deferredImageCallbacks.get(entry.target);
        if (!callback) return;

        deferredImageCallbacks.delete(entry.target);
        deferredImageObserver?.unobserve(entry.target);
        callback();
      });
    }, { rootMargin: '220px' });
  }

  deferredImageCallbacks.set(element, onVisible);
  deferredImageObserver.observe(element);

  return () => {
    deferredImageCallbacks.delete(element);
    deferredImageObserver?.unobserve(element);
  };
};

const ProductCard = memo(function ProductCard({
  product,
  addToCart,
  isFavorite = false,
  toggleFavorite,
  deferImages = false,
  prioritizeImage = false,
}: ProductCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const gallery = React.useMemo(
    () => [product.imageUrl, ...(product.gallery || [])].filter(Boolean),
    [product.gallery, product.imageUrl]
  );
  const cardRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const pendingActiveIndexRef = useRef(0);
  const activeIndexFrameRef = useRef<number | null>(null);
  const galleryBoundsRef = useRef<{ left: number; width: number } | null>(null);
  const preloadedHoverImagesRef = useRef(new Set<string>());
  const [shouldLoadImages, setShouldLoadImages] = useState(!deferImages);
  const [hoverImageIndexes, setHoverImageIndexes] = useState<number[]>([]);
  const discountValue = React.useMemo(
    () => product.discount?.replace(/[^0-9]/g, '') ||
      (product.oldPrice && product.oldPrice > product.price
        ? String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100))
        : ''),
    [product.discount, product.oldPrice, product.price]
  );
  const hasHighlightedPrice = Boolean(discountValue || product.oldPrice || product.isPriceDropped);
  const badges = React.useMemo(() => [
    discountValue && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(product, 'discount'),
    },
    product.isPriceDropped && {
      key: 'priceDropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      settings: getProductSystemBadgeSettings(product, 'priceDropped'),
    },
    product.isNewArrival && {
      key: 'newArrival',
      label: 'Yeni',
      icon: Sparkles,
      settings: getProductSystemBadgeSettings(product, 'newArrival'),
    },
    product.isBestSeller && {
      key: 'bestSeller',
      label: 'Çok Satan',
      shortLabel: 'Popüler',
      icon: Award,
      settings: getProductSystemBadgeSettings(product, 'bestSeller'),
    },
    product.isLowStock && {
      key: 'lowStock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      settings: getProductSystemBadgeSettings(product, 'lowStock'),
    },
  ].filter(Boolean) as ProductBadge[], [discountValue, product]);

  const cardImageLeftBadges = React.useMemo(() => badges.filter((badge) => badge.settings.cardPlacement === 'image-top-left'), [badges]);
  const cardImageRightBadges = React.useMemo(() => badges.filter((badge) => badge.settings.cardPlacement === 'image-top-right'), [badges]);
  const cardUnderTitleBadges = React.useMemo(() => badges.filter((badge) => badge.settings.cardPlacement === 'info-under-title'), [badges]);
  const cardAbovePriceBadges = React.useMemo(() => badges.filter((badge) => badge.settings.cardPlacement === 'info-above-price'), [badges]);
  const customBadges = React.useMemo(() => getVisibleCustomProductBadges(product.customBadges), [product.customBadges]);
  const customCardImageLeftBadges = React.useMemo(() => customBadges.filter((badge) => badge.cardPlacement === 'image-top-left'), [customBadges]);
  const customCardImageRightBadges = React.useMemo(() => customBadges.filter((badge) => badge.cardPlacement === 'image-top-right'), [customBadges]);
  const customCardUnderTitleBadges = React.useMemo(() => customBadges.filter((badge) => badge.cardPlacement === 'info-under-title'), [customBadges]);
  const customCardAbovePriceBadges = React.useMemo(() => customBadges.filter((badge) => badge.cardPlacement === 'info-above-price'), [customBadges]);
  const productPath = getProductPath(product);
  const productImageAlt = product.seoImageAlt || `${product.name} - ilen Design`;

  const updateActiveGalleryIndex = (nextIndex: number) => {
    if (activeIndexRef.current === nextIndex) return;
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
  };

  const preloadHoverImage = React.useCallback((imageUrl?: string) => {
    if (!imageUrl || preloadedHoverImagesRef.current.has(imageUrl)) return;
    preloadedHoverImagesRef.current.add(imageUrl);

    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.src = imageUrl;
  }, []);

  const rememberHoverImageIndex = React.useCallback((nextIndex: number) => {
    if (nextIndex <= 0 || nextIndex >= gallery.length) return;

    preloadHoverImage(gallery[nextIndex]);
    setHoverImageIndexes((prev) => (
      prev.includes(nextIndex)
        ? prev
        : [...prev, nextIndex].sort((a, b) => a - b)
    ));
  }, [gallery, preloadHoverImage]);

  const refreshGalleryBounds = (element: HTMLDivElement) => {
    const rect = element.getBoundingClientRect();
    galleryBoundsRef.current = { left: rect.left, width: rect.width };
    return galleryBoundsRef.current;
  };

  const getGalleryIndexFromPointer = (clientX: number, element: HTMLDivElement) => {
    const bounds = galleryBoundsRef.current || refreshGalleryBounds(element);
    if (bounds.width <= 0) return 0;

    const relativeX = Math.min(bounds.width - 0.01, Math.max(0, clientX - bounds.left));
    return Math.min(
      gallery.length - 1,
      Math.floor((relativeX / bounds.width) * gallery.length)
    );
  };

  const scheduleActiveGalleryIndex = (nextIndex: number) => {
    if (activeIndexRef.current === nextIndex && pendingActiveIndexRef.current === nextIndex) return;

    pendingActiveIndexRef.current = nextIndex;
    rememberHoverImageIndex(nextIndex);

    if (activeIndexFrameRef.current !== null) return;
    activeIndexFrameRef.current = window.requestAnimationFrame(() => {
      activeIndexFrameRef.current = null;
      updateActiveGalleryIndex(pendingActiveIndexRef.current);
    });
  };

  const handleGalleryPointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (gallery.length <= 1 || event.pointerType === 'touch') return;

    refreshGalleryBounds(event.currentTarget);
    rememberHoverImageIndex(1);
    scheduleActiveGalleryIndex(getGalleryIndexFromPointer(event.clientX, event.currentTarget));
  };

  const handleGalleryPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (gallery.length <= 1 || event.pointerType === 'touch') return;
    scheduleActiveGalleryIndex(getGalleryIndexFromPointer(event.clientX, event.currentTarget));
  };

  const resetGalleryPointerPreview = () => {
    if (activeIndexFrameRef.current !== null) {
      window.cancelAnimationFrame(activeIndexFrameRef.current);
      activeIndexFrameRef.current = null;
    }
    galleryBoundsRef.current = null;
    pendingActiveIndexRef.current = 0;
    updateActiveGalleryIndex(0);
  };

  const renderedGalleryIndexes = shouldLoadImages
    ? [0, ...hoverImageIndexes.filter((index) => index > 0 && index < gallery.length)]
    : [];

  const renderCustomBadge = (
    badge: NonNullable<Product['customBadges']>[number],
    options: { compact?: boolean; floating?: boolean } = {}
  ) => (
    <span
      key={badge.id}
      className="inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
      style={getCustomProductBadgeStyle(badge, options)}
      title={badge.label}
    >
      {badge.showDot && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70"
          aria-hidden="true"
        />
      )}
      <span className="min-w-0 truncate">
        {getCustomProductBadgeText(badge, options.compact)}
      </span>
    </span>
  );

  const renderSystemBadge = (
    badge: ProductBadge,
    options: { compact?: boolean; floating?: boolean } = {}
  ) => {
    const BadgeIcon = badge.icon;
    return (
      <span
        key={badge.key}
        className="inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
        style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
        title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
      >
        {badge.settings.showDot && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
        )}
        {badge.settings.showIcon !== false && <BadgeIcon className="h-3 w-3 shrink-0" />}
        <span className="min-w-0 truncate">
          {getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, options.compact)}
        </span>
      </span>
    );
  };

  useEffect(() => {
    if (!deferImages) {
      setShouldLoadImages(true);
      return;
    }

    if (shouldLoadImages) return;
    const el = cardRef.current;
    if (!el) return;

    return observeDeferredProductImage(el, () => setShouldLoadImages(true));
  }, [deferImages, shouldLoadImages]);

  useEffect(() => () => {
    if (activeIndexFrameRef.current !== null) {
      window.cancelAnimationFrame(activeIndexFrameRef.current);
    }
  }, []);

  return (
    <div className="group cursor-pointer bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-stone-900/10 hover:-translate-y-1 transition-all duration-300 border border-stone-100 flex flex-col h-full">
      <div
        ref={cardRef}
        onPointerEnter={handleGalleryPointerEnter}
        onPointerMove={handleGalleryPointerMove}
        onPointerLeave={resetGalleryPointerPreview}
        className="relative overflow-hidden bg-stone-100 aspect-[5/4]"
      >
        <Link to={productPath} className="relative block w-full h-full">
          {shouldLoadImages ? (
            renderedGalleryIndexes.map((galleryIndex) => (
              <img
                key={`${galleryIndex}:${gallery[galleryIndex]}`}
                {...getResponsiveImageProps(
                  gallery[galleryIndex],
                  'product',
                  `absolute inset-0 w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-[1.035] ${galleryIndex === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`,
                  undefined,
                  galleryIndex === 0 ? product.imageVariants : undefined
                )}
                alt={galleryIndex === 0 ? productImageAlt : `${product.name} - ${galleryIndex + 1}`}
                width={500}
                height={500}
                referrerPolicy="no-referrer"
                loading={deferImages || galleryIndex > 0 ? 'lazy' : 'eager'}
                fetchPriority={deferImages || galleryIndex > 0 ? 'auto' : prioritizeImage ? 'high' : 'auto'}
                decoding="async"
              />
            ))
          ) : (
            <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
          )}
        </Link>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-black/30 via-black/5 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-90" />

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (toggleFavorite) {
              toggleFavorite(product.id);
            }
          }}
          aria-label={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
          className="absolute top-2 right-2 md:top-3 md:right-3 z-30 p-1.5 md:p-2 rounded-full bg-white/90 backdrop-blur-md shadow-lg hover:bg-white hover:scale-110 active:scale-95 transition-all duration-300 group/fav border border-white/70 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:translate-y-2 md:group-hover:translate-y-0"
        >
          <Heart
            className={`w-3 md:w-4 h-3 md:h-4 transition-all duration-300 ${
              isFavorite ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-400 group-hover/fav:text-[#D4AF37]'
            }`}
          />
        </button>

        {gallery.length > 1 && (
          <div className="absolute bottom-2 md:bottom-3 left-0 right-0 flex justify-center gap-1 md:gap-1.5 z-20">
            {gallery.map((_, i) => (
              <div
                key={i}
                className={`h-1 md:h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIndex ? 'bg-[#D4AF37] w-2 md:w-3' : 'bg-white/60 w-1 md:w-1.5 backdrop-blur-md'
                }`}
              />
            ))}
          </div>
        )}

        {(cardImageLeftBadges.length > 0 || customCardImageLeftBadges.length > 0) && (
          <div className="absolute top-2 left-2 md:top-3 md:left-3 z-20 flex max-w-[calc(100%-3.25rem)] flex-col items-start gap-1.5">
            {cardImageLeftBadges.map((badge) => renderSystemBadge(badge, { compact: true, floating: true }))}
            {customCardImageLeftBadges.map((badge) => renderCustomBadge(badge, { compact: true, floating: true }))}
          </div>
        )}

        {(cardImageRightBadges.length > 0 || customCardImageRightBadges.length > 0) && (
          <div className="absolute right-2 top-12 z-20 flex max-w-[calc(100%-3.25rem)] flex-col items-end gap-1.5 md:right-3 md:top-14">
            {cardImageRightBadges.map((badge) => renderSystemBadge(badge, { compact: true, floating: true }))}
            {customCardImageRightBadges.map((badge) => renderCustomBadge(badge, { compact: true, floating: true }))}
          </div>
        )}
      </div>

      <div className="p-3 md:p-4 flex flex-1 flex-col gap-2.5 md:gap-3">
        <Link to={productPath}>
          <p className="mb-1 text-[9px] md:text-[10px] text-stone-500 uppercase tracking-[0.08em] font-semibold font-sans line-clamp-1">{product.categoryName || product.category}</p>
          <h3 className="font-sans font-medium text-stone-950 text-[13px] md:text-[15px] leading-[1.32] tracking-normal group-hover:text-[#b89223] transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>

        {(cardUnderTitleBadges.length > 0 || customCardUnderTitleBadges.length > 0) && (
          <div className="-mx-0.5 flex min-h-6 gap-1.5 overflow-x-auto px-0.5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {cardUnderTitleBadges.map((badge) => renderSystemBadge(badge, { compact: true }))}
            {customCardUnderTitleBadges.map((badge) => renderCustomBadge(badge, { compact: true }))}
          </div>
        )}

        <div className="mt-auto space-y-2.5">
          {(cardAbovePriceBadges.length > 0 || customCardAbovePriceBadges.length > 0) && (
            <div className="-mx-0.5 flex min-h-6 gap-1.5 overflow-x-auto px-0.5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {cardAbovePriceBadges.map((badge) => renderSystemBadge(badge, { compact: true }))}
              {customCardAbovePriceBadges.map((badge) => renderCustomBadge(badge, { compact: true }))}
            </div>
          )}

          <div className="flex min-h-9 items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className={`font-sans font-semibold tabular-nums text-[17px] md:text-[19px] tracking-normal ${hasHighlightedPrice ? 'text-emerald-900' : 'text-stone-950'}`}>
                  {product.price.toLocaleString('tr-TR')}
                </span>
                <span className={`text-[10px] font-medium uppercase tracking-[0.03em] ${hasHighlightedPrice ? 'text-emerald-700' : 'text-stone-700'}`}>TL</span>
              </div>
              {product.oldPrice && (
                <span className="block text-[10px] md:text-xs text-stone-400 line-through font-normal tabular-nums">
                  {product.oldPrice.toLocaleString('tr-TR')} TL
                </span>
              )}
            </div>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="hidden sm:inline-flex shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-700">
                Kazanç {Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
              </span>
            )}
          </div>

          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); }}
            className="w-full h-9 md:h-10 bg-[#0A261D] border border-[#0A261D] text-[#D4AF37] hover:bg-[#123b2f] hover:border-[#123b2f] rounded-xl font-bold transition-all duration-300 text-[10px] md:text-[11px] uppercase tracking-[0.08em] flex items-center justify-center gap-1.5 group/btn shadow-sm hover:shadow-md active:scale-[0.98]"
          >
            <ShoppingBag className="w-3.5 md:w-4 h-3.5 md:h-4 transition-transform group-hover/btn:-translate-y-0.5" />
            <span className="hidden md:inline">Sepete </span>Ekle
          </button>
        </div>
      </div>
    </div>
  );
});

export default ProductCard;
