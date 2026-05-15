import React, { memo, useEffect, useRef, useState } from 'react';
import { Clock, Flame, Heart, Percent, ShoppingBag, Sparkles, TrendingDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  AddToCart,
  Product,
  ProductCustomBadge,
  ProductCustomBadgeCardPlacement,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../types';
import { getResponsiveImageProps } from '../utils/imageVariants';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
  getVisibleCustomProductBadges,
} from '../utils/productCustomBadges';
import {
  getProductCardMessageIcon,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
} from '../utils/productCardMessages';
import { getProductPath } from '../utils/seo';

interface ProductCardProps {
  product: Product;
  addToCart: AddToCart;
  isFavorite?: boolean;
  toggleFavorite?: (id: string) => void;
  deferImages?: boolean;
  prioritizeImage?: boolean;
}

type ProductCardSystemBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  settings: ProductSystemBadgeSettings;
};

const DEFERRED_IMAGE_VERTICAL_MARGIN = 360;
const DEFERRED_IMAGE_HORIZONTAL_MARGIN = 720;
const DEFERRED_IMAGE_OBSERVER_OPTIONS: IntersectionObserverInit = {
  rootMargin: `${DEFERRED_IMAGE_VERTICAL_MARGIN}px ${DEFERRED_IMAGE_HORIZONTAL_MARGIN}px`,
};

type DeferredImageRegistry = {
  callbacks: Map<Element, () => void>;
  observer: IntersectionObserver | null;
  observe: (element: Element, onVisible: () => void) => () => void;
  reset: () => void;
};

const createDeferredImageRegistry = (): DeferredImageRegistry => {
  const callbacks = new Map<Element, () => void>();
  const registry: DeferredImageRegistry = {
    callbacks,
    observer: null,
    observe: () => () => undefined,
    reset: () => undefined,
  };

  const isElementWithinBounds = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    return (
      rect.bottom >= -DEFERRED_IMAGE_VERTICAL_MARGIN &&
      rect.top <= viewportHeight + DEFERRED_IMAGE_VERTICAL_MARGIN &&
      rect.right >= -DEFERRED_IMAGE_HORIZONTAL_MARGIN &&
      rect.left <= viewportWidth + DEFERRED_IMAGE_HORIZONTAL_MARGIN
    );
  };

  const disconnectIfIdle = () => {
    if (callbacks.size > 0) return;
    registry.observer?.disconnect();
    registry.observer = null;
  };

  registry.observe = (element, onVisible) => {
    if (typeof IntersectionObserver === 'undefined') {
      onVisible();
      return () => undefined;
    }

    if (isElementWithinBounds(element)) {
      onVisible();
      return () => undefined;
    }

    if (!registry.observer) {
      registry.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const callback = callbacks.get(entry.target);
          if (!callback) return;

          callbacks.delete(entry.target);
          registry.observer?.unobserve(entry.target);
          callback();
        });
        disconnectIfIdle();
      }, DEFERRED_IMAGE_OBSERVER_OPTIONS);
    }

    callbacks.set(element, onVisible);
    registry.observer.observe(element);

    return () => {
      callbacks.delete(element);
      registry.observer?.unobserve(element);
      disconnectIfIdle();
    };
  };

  registry.reset = () => {
    registry.observer?.disconnect();
    registry.observer = null;
    callbacks.clear();
  };

  return registry;
};

const deferredImageRegistry = createDeferredImageRegistry();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    deferredImageRegistry.reset();
  });
}

const observeDeferredProductImage = (element: Element, onVisible: () => void) =>
  deferredImageRegistry.observe(element, onVisible);

const isBadgeAt = (
  placement: ProductCustomBadgeCardPlacement | undefined,
  target: ProductCustomBadgeCardPlacement
) => placement === target;

type ProductBadgesCache = {
  discountValue: string;
  badgeSettingsProduct: {
    cardBadgeVisibility?: Product['cardBadgeVisibility'];
    systemBadgeSettings?: Product['systemBadgeSettings'];
  };
  systemBadges: ProductCardSystemBadge[];
  customBadges: ProductCustomBadge[];
  imageLeftSystemBadges: ProductCardSystemBadge[];
  imageRightSystemBadges: ProductCardSystemBadge[];
  mobileDiscountBadge?: ProductCardSystemBadge;
  titleSystemBadges: ProductCardSystemBadge[];
  priceSystemBadges: ProductCardSystemBadge[];
  imageLeftCustomBadges: ProductCustomBadge[];
  imageRightCustomBadges: ProductCustomBadge[];
  titleCustomBadges: ProductCustomBadge[];
  priceCustomBadges: ProductCustomBadge[];
  shouldShowTitleBadges: boolean;
  shouldShowPriceBadges: boolean;
};

const badgeCache = new WeakMap<Product, ProductBadgesCache>();

const getProductBadges = (product: Product): ProductBadgesCache => {
  let cached = badgeCache.get(product);
  if (cached) return cached;

  const explicitDiscount = product.discount?.replace(/[^0-9]/g, '');
  let discountValue = '';
  if (explicitDiscount) {
    discountValue = explicitDiscount;
  } else if (product.oldPrice && product.oldPrice > product.price) {
    discountValue = String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100));
  }

  const badgeSettingsProduct = {
    cardBadgeVisibility: product.cardBadgeVisibility,
    systemBadgeSettings: product.systemBadgeSettings,
  };

  const systemBadges = [
    discountValue && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'discount'),
    },
    product.isPriceDropped && {
      key: 'priceDropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'priceDropped'),
    },
    product.isNewArrival && {
      key: 'newArrival',
      label: 'Yeni',
      icon: Sparkles,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'newArrival'),
    },
    product.isBestSeller && {
      key: 'bestSeller',
      label: 'Popüler',
      icon: Flame,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'bestSeller'),
    },
    product.isLowStock && {
      key: 'lowStock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'lowStock'),
    },
  ].filter(Boolean) as ProductCardSystemBadge[];

  const customBadges = getVisibleCustomProductBadges(product.customBadges);

  const imageLeftSystemBadges = systemBadges.filter((badge) => isBadgeAt(badge.settings.cardPlacement, 'image-top-left'));
  const imageRightSystemBadges = systemBadges.filter((badge) => isBadgeAt(badge.settings.cardPlacement, 'image-top-right'));
  const mobileDiscountBadge = systemBadges.find((badge) => badge.key === 'discount');
  const titleSystemBadges = systemBadges.filter((badge) => isBadgeAt(badge.settings.cardPlacement, 'info-under-title'));
  const priceSystemBadges = systemBadges.filter((badge) => isBadgeAt(badge.settings.cardPlacement, 'info-above-price'));
  
  const imageLeftCustomBadges = customBadges.filter((badge) => isBadgeAt(badge.cardPlacement, 'image-top-left'));
  const imageRightCustomBadges = customBadges.filter((badge) => isBadgeAt(badge.cardPlacement, 'image-top-right'));
  const titleCustomBadges = customBadges.filter((badge) => isBadgeAt(badge.cardPlacement, 'info-under-title'));
  const priceCustomBadges = customBadges.filter((badge) => isBadgeAt(badge.cardPlacement, 'info-above-price'));
  
  const shouldShowTitleBadges = titleSystemBadges.length > 0 || titleCustomBadges.length > 0;
  const shouldShowPriceBadges = priceSystemBadges.length > 0 || priceCustomBadges.length > 0;

  cached = {
    discountValue,
    badgeSettingsProduct,
    systemBadges,
    customBadges,
    imageLeftSystemBadges,
    imageRightSystemBadges,
    mobileDiscountBadge,
    titleSystemBadges,
    priceSystemBadges,
    imageLeftCustomBadges,
    imageRightCustomBadges,
    titleCustomBadges,
    priceCustomBadges,
    shouldShowTitleBadges,
    shouldShowPriceBadges,
  };

  badgeCache.set(product, cached);
  return cached;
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
  const [activeCardMessageIndex, setActiveCardMessageIndex] = useState(0);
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
  const [failedImageIndexes, setFailedImageIndexes] = useState<number[]>([]);
  const productPath = getProductPath(product);
  const productImageAlt = product.seoImageAlt || `${product.name} - ilen Design`;
  const productCategoryLabel = product.categoryName || product.category;
  const visibleCardMessages = React.useMemo(
    () => getVisibleProductCardMessages(product.cardMessages),
    [product.cardMessages]
  );
  const activeCardMessage = visibleCardMessages.length > 0
    ? visibleCardMessages[activeCardMessageIndex % visibleCardMessages.length]
    : null;
  const hasPriceDrop = Boolean(product.oldPrice && product.oldPrice > product.price);
  const {
    imageLeftSystemBadges,
    imageRightSystemBadges,
    mobileDiscountBadge,
    titleSystemBadges,
    priceSystemBadges,
    imageLeftCustomBadges,
    imageRightCustomBadges,
    titleCustomBadges,
    priceCustomBadges,
    shouldShowTitleBadges,
    shouldShowPriceBadges,
  } = getProductBadges(product);

  const handleAddToCart = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    addToCart(product);
  };

  const handleToggleFavorite = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleFavorite?.(product.id);
  };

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

  const markImageAsFailed = React.useCallback((galleryIndex: number) => {
    setFailedImageIndexes((prev) => (
      prev.includes(galleryIndex) ? prev : [...prev, galleryIndex].sort((a, b) => a - b)
    ));
  }, []);

  const setKeyboardGalleryIndex = (nextIndex: number) => {
    if (gallery.length <= 1) return;
    setShouldLoadImages(true);
    pendingActiveIndexRef.current = nextIndex;
    rememberHoverImageIndex(nextIndex);
    updateActiveGalleryIndex(nextIndex);
  };

  const handleGalleryKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (gallery.length <= 1) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setKeyboardGalleryIndex((activeIndexRef.current + 1) % gallery.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setKeyboardGalleryIndex((activeIndexRef.current - 1 + gallery.length) % gallery.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setKeyboardGalleryIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setKeyboardGalleryIndex(gallery.length - 1);
    }
  };

  const handleGalleryBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) return;
    resetGalleryPointerPreview();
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

  const renderSystemBadge = (
    badge: ProductCardSystemBadge,
    options: { compact?: boolean; floating?: boolean; hideDiscountLabel?: boolean } = {}
  ) => {
    const BadgeIcon = badge.icon;
    const badgeText = getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel, options.compact);

    if (badge.key === 'discount') {
      const discountText = badge.shortLabel || badgeText;

      return (
        <span
          key={badge.key}
          className="product-badge product-discount-badge inline-flex max-w-full shrink-0 items-center justify-center gap-0.5 overflow-hidden whitespace-nowrap border text-center leading-none shadow-md shadow-stone-950/12 md:gap-1"
          style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
          title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
        >
          <span className="product-discount-badge-rate flex min-w-0 items-center truncate text-[13px] font-semibold leading-none md:text-[14px]">{discountText}</span>
          {!options.hideDiscountLabel && (
            <span className="product-discount-badge-label flex items-center text-[8px] font-medium leading-none tracking-wide md:text-[8.5px]">İNDİRİM</span>
          )}
        </span>
      );
    }

    const isFeaturedBadge = badge.key === 'newArrival' || badge.key === 'bestSeller';

    return (
      <span
        key={badge.key}
        className={`product-badge inline-flex max-w-full shrink-0 items-center whitespace-nowrap border leading-none ${getProductSystemBadgeClassName(badge.key)}`}
        style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
        title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
      >
        {badge.settings.showDot && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
        )}
        {(badge.key === 'bestSeller' || badge.settings.showIcon !== false) && (
          <BadgeIcon
            className={getProductSystemBadgeIconClassName(badge.key, 'h-3 w-3')}
            style={getProductSystemBadgeIconStyle(badge.key)}
            aria-hidden="true"
          />
        )}
        <span className={`min-w-0 whitespace-nowrap ${isFeaturedBadge ? 'font-semibold tracking-[0.04em]' : ''}`}>
          {badgeText}
        </span>
      </span>
    );
  };

  const renderCustomBadge = (
    badge: ProductCustomBadge,
    options: { compact?: boolean; floating?: boolean } = {}
  ) => (
    <span
      key={badge.id}
      className="product-badge inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap border leading-none"
      style={getCustomProductBadgeStyle(badge, options)}
      title={badge.label}
    >
      {badge.showDot && (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" aria-hidden="true" />
      )}
      <span className="min-w-0 whitespace-nowrap">
        {getCustomProductBadgeText(badge, options.compact)}
      </span>
    </span>
  );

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

  useEffect(() => {
    setFailedImageIndexes([]);
  }, [product.id]);

  useEffect(() => {
    setActiveCardMessageIndex(0);
    if (visibleCardMessages.length <= 1) return undefined;

    const interval = window.setInterval(() => {
      setActiveCardMessageIndex((current) => (current + 1) % visibleCardMessages.length);
    }, 2800);

    return () => window.clearInterval(interval);
  }, [product.id, visibleCardMessages.length]);

  useEffect(() => () => {
    if (activeIndexFrameRef.current !== null) {
      window.cancelAnimationFrame(activeIndexFrameRef.current);
    }
  }, []);

  return (
    <article 
      onMouseEnter={() => import('../pages/ProductDetail').catch(() => {})}
      className="product-card group flex h-full flex-col overflow-hidden rounded-[10px] border border-stone-100 bg-white shadow-[0_8px_20px_rgba(28,25,23,0.07)] transition-all duration-300 [contain:layout_paint_style] [content-visibility:auto] [contain-intrinsic-size:330px_480px] hover:border-[#D4AF37]/50 focus-within:border-[#D4AF37]/70 md:rounded-lg md:border-stone-200 md:shadow-[0_10px_28px_rgba(28,25,23,0.06)] md:[contain-intrinsic-size:360px_540px] md:hover:-translate-y-0.5 md:hover:border-[#D4AF37]/60 md:hover:shadow-[0_18px_42px_rgba(28,25,23,0.12)]"
    >
      <div
        ref={cardRef}
        onPointerEnter={handleGalleryPointerEnter}
        onPointerMove={handleGalleryPointerMove}
        onPointerLeave={resetGalleryPointerPreview}
        onKeyDown={handleGalleryKeyDown}
        onBlur={handleGalleryBlur}
        className="relative aspect-square overflow-hidden bg-[#f4f1eb] md:aspect-[5/6] lg:aspect-[4/5]"
      >
        <Link
          to={productPath}
          className="relative block h-full w-full"
          aria-label={gallery.length > 1 ? `${product.name} ürün detayına git. Galeri görselleri için sağ ve sol ok tuşlarını kullanın.` : product.name}
        >
          {shouldLoadImages ? (
            <>
              {failedImageIndexes.includes(activeIndex) && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f4f1eb] px-4 text-center text-xs font-semibold text-stone-400">
                  Görsel yüklenemedi
                </div>
              )}
              {renderedGalleryIndexes.map((galleryIndex) => {
                const isPrimaryGalleryImage = galleryIndex === 0;

                return (
                  <img
                    key={`${galleryIndex}:${gallery[galleryIndex]}`}
                    {...getResponsiveImageProps(
                      gallery[galleryIndex],
                      'product',
                      `absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.035] ${galleryIndex === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`,
                      isPrimaryGalleryImage ? { objectPosition: product.imageObjectPosition || '50% 50%' } : undefined,
                      isPrimaryGalleryImage ? product.imageVariants : undefined,
                      '(max-width: 768px) 45vw, 250px'
                    )}
                    alt={isPrimaryGalleryImage ? productImageAlt : `${product.name} - ${galleryIndex + 1}`}
                    width={500}
                    height={625}
                    referrerPolicy="no-referrer"
                    loading={isPrimaryGalleryImage ? 'eager' : 'lazy'}
                    fetchPriority={isPrimaryGalleryImage && prioritizeImage ? 'high' : 'auto'}
                    decoding="async"
                    onError={(event) => {
                      event.currentTarget.style.visibility = 'hidden';
                      markImageAsFailed(galleryIndex);
                    }}
                  />
                );
              })}
            </>
          ) : (
            <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
          )}
        </Link>

        <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-stone-950/18 via-transparent to-stone-950/6 opacity-90 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100 md:from-stone-950/30 md:to-stone-950/8" aria-hidden="true" />

        {mobileDiscountBadge && (
          <div className="absolute left-1.5 top-1.5 z-30 md:hidden">
            {renderSystemBadge(mobileDiscountBadge, { compact: true, floating: true, hideDiscountLabel: true })}
          </div>
        )}

        {(imageLeftSystemBadges.length > 0 || imageLeftCustomBadges.length > 0) && (
          <div className="absolute left-1.5 top-1.5 z-30 hidden max-w-[calc(100%-4.75rem)] flex-col items-start gap-1 md:left-2 md:top-3 md:flex md:gap-1.5" aria-label="Ürün rozetleri">
            {imageLeftSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true, floating: true }))}
            {imageLeftCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true, floating: true }))}
          </div>
        )}

        <div className="absolute right-1.5 top-1.5 z-30 flex max-w-[calc(100%-4.75rem)] flex-col items-end gap-1 md:right-3 md:top-3 md:gap-1.5">
          {toggleFavorite && (
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label={isFavorite ? `${product.name} favorilerden çıkar` : `${product.name} favorilere ekle`}
              aria-pressed={isFavorite}
              title={isFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
              className={`product-card-favorite-button inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/85 bg-white/95 text-stone-950 shadow-lg shadow-stone-950/12 transition-all duration-200 hover:scale-105 hover:bg-white hover:text-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 md:h-9 md:w-9 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 ${isFavorite ? 'text-[#D4AF37]' : ''}`}
            >
              <Heart className={`h-[15px] w-[15px] transition-colors duration-200 md:h-[17px] md:w-[17px] ${isFavorite ? 'fill-[#D4AF37] text-[#D4AF37]' : 'fill-transparent text-current'}`} aria-hidden="true" />
            </button>
          )}
          <div className="hidden flex-col items-end gap-1 md:flex md:gap-1.5">
            {imageRightSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true, floating: true }))}
            {imageRightCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true, floating: true }))}
          </div>
        </div>

      </div>

      <div className="flex min-h-[96px] flex-1 flex-col px-2.5 pb-2 pt-1.5 md:min-h-[130px] md:px-4 md:pb-3 md:pt-2.5 lg:min-h-[148px]">
        <Link to={productPath} className="block min-w-0">
          <p className="mb-1 line-clamp-1 text-[9px] font-normal leading-none tracking-normal text-[#D4AF37] md:mb-2 md:text-[11px] md:font-medium">
            {productCategoryLabel}
          </p>
          <h3 className="line-clamp-2 min-h-0 text-[14px] font-semibold leading-[1.25] tracking-normal text-stone-950 transition-colors duration-200 group-hover:text-[#0A261D] md:mb-1 md:line-clamp-1 md:min-h-[23px] md:text-[17px] md:leading-[1.34]">
            {product.name}
          </h3>
        </Link>

        {shouldShowTitleBadges && (
            <div className="mt-1 hidden flex-wrap items-center gap-1 overflow-hidden md:mt-1 md:flex md:gap-1.5">
            {titleSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true }))}
            {titleCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true }))}
          </div>
        )}

        <div className="mt-auto pt-1 md:pt-1.5">
          {shouldShowPriceBadges && (
            <div className="mb-1 hidden flex-wrap items-center gap-1 overflow-hidden md:mb-1 md:flex md:gap-1.5">
              {priceSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true }))}
              {priceCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true }))}
            </div>
          )}

          {activeCardMessage && (() => {
            const CardMessageIcon = getProductCardMessageIcon(activeCardMessage.icon);
            return (
              <div className="mb-1 h-[20px] overflow-hidden md:h-[22px]">
                <div
                  key={`${product.id}-${activeCardMessage.id}-${activeCardMessageIndex}`}
                  className="product-card-message inline-flex max-w-full items-center gap-1.5 text-[10px] leading-none md:text-[11px]"
                  style={getProductCardMessageStyle(activeCardMessage)}
                  title={activeCardMessage.text}
                >
                  {CardMessageIcon && (
                    <CardMessageIcon
                      className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4"
                      strokeWidth={2.75}
                      aria-hidden
                    />
                  )}
                  <span className="truncate">{activeCardMessage.text}</span>
                </div>
              </div>
            );
          })()}

          <div className="flex min-w-0 items-end justify-between gap-1.5 border-t border-stone-100 pt-1.5 md:gap-2 md:pt-2">
            <div className="min-w-0">
              <div
                className={`mb-0.5 min-h-[10px] whitespace-nowrap text-[10px] font-medium leading-none tabular-nums text-stone-400 line-through md:mb-1 md:min-h-[12px] md:text-[12px] ${hasPriceDrop ? '' : 'hidden md:block md:invisible'}`}
                aria-hidden={!hasPriceDrop}
              >
                {hasPriceDrop ? product.oldPrice?.toLocaleString('tr-TR') : product.price.toLocaleString('tr-TR')} ₺
              </div>
              <div className="whitespace-nowrap text-[16px] font-semibold leading-tight tabular-nums text-stone-950 md:text-[20px]">
                {product.price.toLocaleString('tr-TR')} ₺
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#0A261D] p-1 text-white shadow-sm shadow-stone-950/10 transition-all duration-200 hover:scale-105 hover:!bg-[#D4AF37] hover:text-[#0A261D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/55 sm:h-9 sm:w-9 sm:p-1 md:h-10 md:w-10 md:p-1"
              aria-label={`${product.name} sepete ekle`}
              title="Sepete Ekle"
            >
              <ShoppingBag className="h-[20px] w-[20px] shrink-0 sm:h-[22px] sm:w-[22px] md:h-[24px] md:w-[24px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
