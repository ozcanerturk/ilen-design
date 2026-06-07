import React, { memo, useEffect, useRef, useState } from 'react';
import {
  HeartIcon as Heart,
  PercentIcon as Percent,
  ShoppingBagIcon as ShoppingBag,
} from './ui/InlineIcons';
import { Link } from 'react-router-dom';
import type {
  AddToCart,
  Product,
  ProductCustomBadge,
  ProductCustomBadgeCardPlacement,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../types';
import { getResponsiveImageProps, getResponsiveImageSourceProps } from '../utils/imageVariants';
import {
  getCustomProductBadgeStyle,
  getCustomProductBadgeText,
  getProductSystemBadgeClassName,
  getProductSystemBadgeIconClassName,
  getProductSystemBadgeIconStyle,
  getProductSystemBadgeSettings,
  getProductSystemBadgeStyle,
  getProductSystemBadgeText,
} from '../utils/productCustomBadges';
import {
  areProductCardMessagesEqual,
  getProductCardMessageIcon,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
  orderProductCardMessagesByIconSequence,
} from '../utils/productCardMessages';
import { getProductPrimaryCategoryName } from '../utils/productCategoryFields';
import { getProductColorDisplay } from '../utils/productColor';
import { getProductPath } from '../utils/seo';
import { fetchPriorityAttr } from '../utils/fetchPriorityAttr';

interface ProductCardProps {
  product: Product;
  addToCart: AddToCart;
  isFavorite?: boolean;
  toggleFavorite?: (id: string) => void;
  deferImages?: boolean;
  prioritizeImage?: boolean;
  /** Responsive image sizes hint passed to <img sizes>. Defaults to carousel card widths. */
  imageSizes?: string;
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

type CardMessageRotationRegistry = {
  subscribers: Set<(phase: number) => void>;
  interval: number | null;
  isListeningForVisibility: boolean;
  phase: number;
  subscribe: (callback: (phase: number) => void) => () => void;
  reset: () => void;
};

const createCardMessageRotationRegistry = (): CardMessageRotationRegistry => {
  const subscribers = new Set<(phase: number) => void>();
  const registry: CardMessageRotationRegistry = {
    subscribers,
    interval: null,
    isListeningForVisibility: false,
    phase: 0,
    subscribe: () => () => undefined,
    reset: () => undefined,
  };

  const stopTimer = () => {
    if (registry.interval === null) return;
    window.clearInterval(registry.interval);
    registry.interval = null;
  };

  const tick = () => {
    registry.phase += 1;
    subscribers.forEach((callback) => callback(registry.phase));
  };

  const startTimer = () => {
    if (registry.interval !== null || subscribers.size === 0) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    registry.interval = window.setInterval(tick, 2800);
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      stopTimer();
    } else {
      startTimer();
    }
  };

  const removeVisibilityListenerIfIdle = () => {
    if (!registry.isListeningForVisibility || subscribers.size > 0) return;
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    registry.isListeningForVisibility = false;
  };

  registry.subscribe = (callback) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return () => undefined;
    }

    subscribers.add(callback);
    callback(registry.phase);

    if (!registry.isListeningForVisibility) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      registry.isListeningForVisibility = true;
    }

    startTimer();

    return () => {
      subscribers.delete(callback);
      if (subscribers.size === 0) {
        stopTimer();
      }
      removeVisibilityListenerIfIdle();
    };
  };

  registry.reset = () => {
    stopTimer();
    if (registry.isListeningForVisibility && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    registry.isListeningForVisibility = false;
    registry.phase = 0;
    subscribers.clear();
  };

  return registry;
};

const cardMessageRotationRegistry = createCardMessageRotationRegistry();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    deferredImageRegistry.reset();
    cardMessageRotationRegistry.reset();
  });
}

const observeDeferredProductImage = (element: Element, onVisible: () => void) =>
  deferredImageRegistry.observe(element, onVisible);

const subscribeToCardMessageRotation = (callback: (phase: number) => void) =>
  cardMessageRotationRegistry.subscribe(callback);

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
      label: `-%${discountValue}`,
      shortLabel: `-%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(badgeSettingsProduct, 'discount'),
    },
  ].filter(Boolean) as ProductCardSystemBadge[];

  const customBadges: ProductCustomBadge[] = [];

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

const PRODUCT_CARD_PRIMITIVE_FIELDS: ReadonlyArray<keyof Product> = [
  'id',
  'name',
  'price',
  'oldPrice',
  'discount',
  'imageUrl',
  'category',
  'categoryName',
  'categoryNames',
  'colorName',
  'colorHex',
  'isBestSeller',
  'isNewArrival',
  'isFeaturedDeal',
  'isLowStock',
  'isPriceDropped',
  'seoSlug',
  'seoImageAlt',
  'imageObjectPosition',
  'imageObjectPositionMobile',
];

const arrayShallowEqual = <T,>(a: T[] | undefined, b: T[] | undefined): boolean => {
  if (a === b) return true;
  const aLen = a?.length || 0;
  const bLen = b?.length || 0;
  if (aLen !== bLen) return false;
  if (aLen === 0) return true;
  for (let i = 0; i < aLen; i += 1) {
    if (a![i] !== b![i]) return false;
  }
  return true;
};

const productEqual = (a: Product, b: Product): boolean => {
  if (a === b) return true;
  for (const field of PRODUCT_CARD_PRIMITIVE_FIELDS) {
    if (a[field] !== b[field]) return false;
  }
  if (!arrayShallowEqual(a.gallery, b.gallery)) return false;
  const aVar = a.imageVariants;
  const bVar = b.imageVariants;
  if ((aVar?.length || 0) !== (bVar?.length || 0)) return false;
  if (aVar && bVar) {
    for (let i = 0; i < aVar.length; i += 1) {
      if (aVar[i].url !== bVar[i].url || aVar[i].width !== bVar[i].width) return false;
    }
  }
  if (!areProductCardMessagesEqual(a.cardMessages, b.cardMessages)) return false;
  return true;
};

const arePropsEqual = (prev: ProductCardProps, next: ProductCardProps): boolean => (
  prev.isFavorite === next.isFavorite &&
  prev.deferImages === next.deferImages &&
  prev.prioritizeImage === next.prioritizeImage &&
  prev.imageSizes === next.imageSizes &&
  prev.addToCart === next.addToCart &&
  prev.toggleFavorite === next.toggleFavorite &&
  productEqual(prev.product, next.product)
);

const ProductCard = memo(function ProductCard({
  product,
  addToCart,
  isFavorite = false,
  toggleFavorite,
  deferImages = false,
  prioritizeImage = false,
  imageSizes,
}: ProductCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeCardMessagePhase, setActiveCardMessagePhase] = useState(0);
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
  // Gec gelen gorseller bos gri kart birakiyordu; aktif gorsel decode edilene
  // kadar shimmer placeholder gosterip onLoad'da kaldiririz (bos gri -> yumusak
  // yukleniyor hissi). Yuklenen indeksleri saklariz (galeri/kategori degisiminde
  // dogru kalsin).
  const [loadedImageIndexes, setLoadedImageIndexes] = useState<number[]>([]);
  const shouldUseGalleryPreviewHandlers = React.useMemo(() => {
    if (typeof window === 'undefined') return false;

    const hasCoarseOrNoHoverPointer = window.matchMedia?.('(hover: none), (pointer: coarse)').matches ?? false;
    return !hasCoarseOrNoHoverPointer && !('ontouchstart' in window) && navigator.maxTouchPoints <= 0;
  }, []);
  const productPath = getProductPath(product);
  const productImageAlt = product.seoImageAlt || `${product.name} - İlen Design`;
  const productCategoryLabel = getProductPrimaryCategoryName(product);
  const productColor = getProductColorDisplay(product.colorName, product.colorHex);
  const visibleCardMessages = React.useMemo(
    () => orderProductCardMessagesByIconSequence(getVisibleProductCardMessages(product.cardMessages)),
    [product.cardMessages]
  );
  const activeCardMessage = visibleCardMessages.length > 0
    ? visibleCardMessages[activeCardMessagePhase % visibleCardMessages.length]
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

  const markImageAsLoaded = React.useCallback((galleryIndex: number) => {
    setLoadedImageIndexes((prev) => (
      prev.includes(galleryIndex) ? prev : [...prev, galleryIndex]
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
  const galleryImageObjectPositionStyle = React.useMemo(() => ({
    ['--obj-pos' as string]: product.imageObjectPosition || '50% 50%',
    ['--obj-pos-mobile' as string]: product.imageObjectPositionMobile || product.imageObjectPosition || '50% 50%',
  } as React.CSSProperties), [
    product.imageObjectPosition,
    product.imageObjectPositionMobile,
  ]);
  // activeIndex'i dependency'den cikardik: className'i runtime'da uygulayip
  // image props memo'sunun hover sirasinda her frame yeniden hesaplanmasini onluyoruz.
  // Defer'lenmis kartlarda (liste sayfasinda viewport dis) gorsel henuz render
  // edilmiyor — bu durumda srcSet string concat'lerini de hesaplama, bos array don.
  // Bir galeri indeksinin varyantlarini cozer: index 0 = ana gorsel (imageVariants),
  // digerleri = galleryImageVariants[url] (URL-anahtarli; eski urunlerde undefined).
  const getGalleryVariantsForIndex = React.useCallback((imageUrl: string, galleryIndex: number) => (
    galleryIndex === 0 ? product.imageVariants : product.galleryImageVariants?.[imageUrl]
  ), [product.imageVariants, product.galleryImageVariants]);

  const galleryImagePropsByIndex = React.useMemo(() => (
    shouldLoadImages
      ? gallery.map((imageUrl, galleryIndex) => getResponsiveImageProps(
          imageUrl,
          'product',
          'img-focus-responsive absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.035]',
          galleryImageObjectPositionStyle,
          getGalleryVariantsForIndex(imageUrl, galleryIndex),
          // imageSizes prop: caller (Products grid, Carousel, vb.) kendi layout genisligini gecer.
          // Default: carousel kart genisligi — mobile 164px, sm 208px, md/lg 256px, fallback 250px.
          // Products grid icin Products.tsx'ten daha buyuk degerler gecilir.
          imageSizes ?? '(max-width: 640px) 164px, (max-width: 768px) 208px, (max-width: 1024px) 256px, 250px'
        ))
      : []
  ), [
    shouldLoadImages,
    gallery,
    galleryImageObjectPositionStyle,
    getGalleryVariantsForIndex,
    imageSizes,
  ]);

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
          className="product-badge product-discount-badge inline-flex max-w-full shrink-0 items-center justify-center overflow-hidden whitespace-nowrap border text-center leading-none shadow-md shadow-stone-950/12"
          style={getProductSystemBadgeStyle(badge.key, badge.settings, options)}
          title={getProductSystemBadgeText(badge.settings, badge.label, badge.shortLabel)}
        >
          <span className="product-discount-badge-rate flex min-w-0 items-center truncate text-[13px] font-semibold leading-none md:text-[14px]">{discountText}</span>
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
    setLoadedImageIndexes([]);
  }, [product.id]);

  useEffect(() => {
    if (visibleCardMessages.length <= 1) return undefined;

    return subscribeToCardMessageRotation(setActiveCardMessagePhase);
  }, [product.id, visibleCardMessages.length]);

  useEffect(() => () => {
    if (activeIndexFrameRef.current !== null) {
      window.cancelAnimationFrame(activeIndexFrameRef.current);
    }
  }, []);

  const galleryPreviewHandlers: React.HTMLAttributes<HTMLDivElement> = shouldUseGalleryPreviewHandlers
    ? {
      onPointerEnter: handleGalleryPointerEnter,
      onPointerMove: handleGalleryPointerMove,
      onPointerLeave: resetGalleryPointerPreview,
      onKeyDown: handleGalleryKeyDown,
      onBlur: handleGalleryBlur,
    }
    : {};

  return (
    <article 
      onMouseEnter={() => import('../legacy-pages/ProductDetail').catch(() => {})}
      className="product-card group flex h-full flex-col overflow-hidden rounded-[10px] border border-stone-100 bg-white shadow-[0_8px_20px_rgba(28,25,23,0.07)] transition-all duration-300 [contain:layout_paint_style] hover:border-[#D4AF37]/50 focus-within:border-[#D4AF37]/70 md:rounded-lg md:border-stone-200 md:shadow-[0_10px_28px_rgba(28,25,23,0.06)] md:hover:-translate-y-0.5 md:hover:border-[#D4AF37]/60 md:hover:shadow-[0_18px_42px_rgba(28,25,23,0.12)]"
    >
      <div
        ref={cardRef}
        {...galleryPreviewHandlers}
        className="relative aspect-square overflow-hidden bg-[#f4f1eb] md:aspect-[5/6]"
      >
        <Link
          to={productPath}
          className="relative block h-full w-full"
          aria-label={gallery.length > 1 ? `${product.name} ürün detayına git. Galeri görselleri için sağ ve sol ok tuşlarını kullanın.` : product.name}
        >
          {shouldLoadImages ? (
            <>
              {/* Aktif gorsel henuz decode edilmediyse (ve hata almadiysa) shimmer
                  placeholder: bos gri yerine yumusak 'yukleniyor' efekti, gorsel
                  gelince fade-in ile yer degistirir. Kart boyutu degismez (CLS yok). */}
              {!loadedImageIndexes.includes(activeIndex) && !failedImageIndexes.includes(activeIndex) && (
                <div
                  className="absolute inset-0 z-0 animate-pulse bg-gradient-to-br from-stone-200 via-stone-100 to-stone-200"
                  aria-hidden="true"
                />
              )}
              {failedImageIndexes.includes(activeIndex) && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#f4f1eb] px-4 text-center text-xs font-semibold text-stone-400">
                  Görsel yüklenemedi
                </div>
              )}
              {renderedGalleryIndexes.map((galleryIndex) => {
                const isPrimaryGalleryImage = galleryIndex === 0;
                const baseProps = galleryImagePropsByIndex[galleryIndex] as { className?: string } & Record<string, unknown>;
                const isActive = galleryIndex === activeIndex;
                const visibilityClass = isActive ? ' opacity-100 z-10' : ' opacity-0 z-0';

                const variants = getGalleryVariantsForIndex(gallery[galleryIndex], galleryIndex);
                const avifSource = variants ? getResponsiveImageSourceProps(variants, baseProps.sizes as string, 'avif') : null;
                const webpSource = variants ? getResponsiveImageSourceProps(variants, baseProps.sizes as string, 'webp') : null;

                return (
                  <picture key={`${galleryIndex}:${gallery[galleryIndex]}`} className="contents">
                    {avifSource && <source {...avifSource} />}
                    {webpSource && <source {...webpSource} />}
                    <img
                      {...baseProps}
                      // Cache'ten gelen gorsel onLoad'dan ONCE tamamlanmis olabilir;
                      // ref'te img.complete kontrolu ile shimmer takili kalmaz.
                      ref={(node) => {
                        if (node?.complete && node.naturalWidth > 0) {
                          markImageAsLoaded(galleryIndex);
                        }
                      }}
                      className={`${baseProps.className || ''}${visibilityClass}`}
                      alt={isPrimaryGalleryImage ? productImageAlt : `${product.name} - ${galleryIndex + 1}`}
                      width={500}
                      height={625}
                      referrerPolicy="no-referrer"
                      loading={isPrimaryGalleryImage ? 'eager' : 'lazy'}
                      {...fetchPriorityAttr(isPrimaryGalleryImage && prioritizeImage ? 'high' : 'auto')}
                      decoding="async"
                      onLoad={() => markImageAsLoaded(galleryIndex)}
                      onError={(event) => {
                        event.currentTarget.style.visibility = 'hidden';
                        markImageAsFailed(galleryIndex);
                      }}
                    />
                  </picture>
                );
              })}
            </>
          ) : (
            <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
          )}
        </Link>

        <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-stone-950/18 via-transparent to-stone-950/6 opacity-90 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100 md:from-stone-950/30 md:to-stone-950/8" aria-hidden="true" />

        {mobileDiscountBadge && (
          <div className="product-card-mobile-discount absolute left-1.5 top-1.5 z-30 flex leading-none md:hidden">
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
              className={`product-card-favorite-button inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-white/25 text-white shadow-lg shadow-stone-950/10 backdrop-blur-[3px] transition-colors duration-200 hover:bg-[#D4AF37] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 md:h-9 md:w-9 md:translate-y-1 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 ${isFavorite ? 'text-[#D4AF37]' : ''}`}
            >
              <Heart className={`product-card-favorite-icon h-[14px] w-[14px] transition-colors duration-200 md:h-[17px] md:w-[17px] ${isFavorite ? 'fill-[#D4AF37] text-[#D4AF37]' : 'fill-transparent text-current'}`} aria-hidden="true" />
            </button>
          )}
          <div className="hidden flex-col items-end gap-1 md:flex md:gap-1.5">
            {imageRightSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true, floating: true }))}
            {imageRightCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true, floating: true }))}
          </div>
        </div>

      </div>

      <div className="flex min-h-[88px] flex-1 flex-col px-2.5 pb-2 pt-1.5 md:min-h-[120px] md:px-4 md:pb-3 md:pt-2.5">
        <Link to={productPath} className="block min-w-0">
          <div className="mb-1 flex min-w-0 items-center justify-between gap-2 md:mb-2">
            <p className="product-card-category min-w-0 truncate text-[10px] font-normal leading-none tracking-normal text-[#937200] md:text-[12px] md:font-medium">
              {productCategoryLabel}
            </p>
            {productColor && (
              <span className="inline-flex min-w-0 max-w-[48%] shrink-0 items-center gap-[3px] text-[9px] font-medium leading-none text-stone-600 md:gap-1 md:text-[11px]" title={productColor.name}>
                <span
                  className="-mt-px h-3 w-3 shrink-0 rounded-full border border-stone-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] md:h-[15px] md:w-[15px]"
                  style={{ backgroundColor: productColor.hex }}
                  aria-hidden="true"
                />
                <span className="min-w-0 truncate leading-none">{productColor.name}</span>
              </span>
            )}
          </div>
          <h3 className="mb-0 line-clamp-2 font-['Inter',sans-serif] text-[13px] font-medium leading-[1.35] tracking-[-0.02em] text-stone-950 transition-colors duration-200 md:text-[17px] md:leading-[1.35] lg:min-h-[48px]">
          {product.name}
          </h3>
        </Link>

        {shouldShowTitleBadges && (
            <div className="mt-1 hidden flex-wrap items-center gap-1 overflow-hidden md:mt-1 md:flex md:gap-1.5">
            {titleSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true }))}
            {titleCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true }))}
          </div>
        )}

        <div className="mt-auto pt-0.5 md:pt-1">
          {shouldShowPriceBadges && (
            <div className="mb-1 hidden flex-wrap items-center gap-1 overflow-hidden md:mb-1 md:flex md:gap-1.5">
              {priceSystemBadges.slice(0, 2).map((badge) => renderSystemBadge(badge, { compact: true }))}
              {priceCustomBadges.slice(0, 2).map((badge) => renderCustomBadge(badge, { compact: true }))}
            </div>
          )}

          {activeCardMessage && (() => {
            const CardMessageIcon = getProductCardMessageIcon(activeCardMessage.icon);
            return (
              <div className="mb-0 flex min-h-[22px] items-center md:mb-0.5 md:min-h-[26px]">
                <div
                  key={`${product.id}-${activeCardMessage.id}-${activeCardMessagePhase}`}
                  className="product-card-message inline-flex max-w-full items-center gap-[3px] text-[10px] font-semibold leading-[1.3] tracking-[0.01em] md:gap-1 md:text-[12px]"
                  style={getProductCardMessageStyle(activeCardMessage)}
                  title={activeCardMessage.text}
                >
                  {CardMessageIcon && (
                    <span
                      className="product-card-message__icon inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full md:h-[18px] md:w-[18px]"
                      aria-hidden
                    >
                      <CardMessageIcon
                        className="h-[11px] w-[11px] md:h-[12px] md:w-[12px]"
                        strokeWidth={2.75}
                      />
                    </span>
                  )}
                  <span className="min-w-0 truncate">{activeCardMessage.text}</span>
                </div>
              </div>
            );
          })()}

          <div className="flex min-w-0 items-end justify-between gap-1.5 border-t border-stone-100 pt-1 md:gap-2 md:pt-1">
            <div className="min-w-0">
              <div
                className={`mb-0 min-h-[10px] whitespace-nowrap text-[10px] font-medium leading-none tabular-nums text-stone-500 line-through md:mb-0.5 md:min-h-[12px] md:text-[12px] ${hasPriceDrop ? '' : 'hidden md:block md:invisible'}`}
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
}, arePropsEqual);

export default ProductCard;
