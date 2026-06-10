import React, { useState, useEffect } from 'react';
import { Images, Instagram, X } from '@/src/components/ui/InlineIcons';
import LiteYouTube from '@/src/components/LiteYouTube';
import Seo from '@/src/components/Seo';
import { PublicPageHero } from '@/src/components/layout/PublicPageHero';
import { ResponsivePicture } from '@/src/components/ui/ResponsivePicture';
import { readCachedPublicPortfolioItems, type PublicPortfolioItem } from '@/src/services/publicContentQueries';
import { useModalAccessibility } from '@/src/hooks/useModalAccessibility';
import { CONTACT_INSTAGRAM_URL } from '@/src/constants/contact';
import { canonicalUrl } from '@/src/utils/seo';
import { buildPortfolioImageAlt } from '@/src/utils/portfolioAlt';
import { runAfterPageSettled } from '@/src/utils/runAfterCriticalPaint';
import { extractYoutubeId } from '@/src/utils/youtube';
import {
  buildImageSrcSet,
  getSmallestImageVariantUrl,
  type ResponsiveImageVariant,
} from '@/src/utils/imageVariants';

type PortfolioItem = PublicPortfolioItem;

const PORTFOLIO_INITIAL_IMAGE_COUNT = 4;
const PORTFOLIO_DEFERRED_IMAGE_VERTICAL_MARGIN = 900;
const PORTFOLIO_DEFERRED_IMAGE_HORIZONTAL_MARGIN = 480;
const PORTFOLIO_DEFERRED_IMAGE_OBSERVER_OPTIONS: IntersectionObserverInit = {
  rootMargin: `${PORTFOLIO_DEFERRED_IMAGE_VERTICAL_MARGIN}px ${PORTFOLIO_DEFERRED_IMAGE_HORIZONTAL_MARGIN}px`,
};

type SelectedPortfolioImage = Pick<
  PortfolioItem,
  'imageUrl' | 'imageVariants' | 'gallery' | 'galleryImageVariants' | 'projectName' | 'description' | 'caption' | 'category' | 'location' | 'year'
>;

interface PortfolioCardProps {
  item: PortfolioItem;
  index: number;
  setCurrentGalleryIndex: React.Dispatch<React.SetStateAction<number>>;
  setSelectedImage: React.Dispatch<React.SetStateAction<SelectedPortfolioImage | null>>;
}

const isUsablePortfolioImageUrl = (url: unknown): url is string =>
  typeof url === 'string' && url.trim().length > 0;

const getPortfolioImageUrls = (item: PortfolioItem) => {
  const seen = new Set<string>();
  return [item.imageUrl, ...(item.gallery || [])].filter((url): url is string => {
    if (!isUsablePortfolioImageUrl(url) || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
};

const toSelectedPortfolioImage = (
  item: PortfolioItem,
  imageUrls = getPortfolioImageUrls(item)
): SelectedPortfolioImage => ({
  imageUrl: imageUrls[0] || '',
  imageVariants: imageUrls[0] === item.imageUrl && isUsablePortfolioImageUrl(item.imageUrl) ? item.imageVariants : undefined,
  galleryImageVariants: item.galleryImageVariants,
  gallery: imageUrls.slice(1),
  projectName: item.projectName,
  description: item.description,
  caption: item.caption,
  category: item.category,
  location: item.location,
  year: item.year,
});

const getPortfolioVariantsForUrl = (item: PortfolioItem, imageUrl: string) =>
  imageUrl === item.imageUrl && isUsablePortfolioImageUrl(item.imageUrl)
    ? item.imageVariants
    : item.galleryImageVariants?.[imageUrl];

const getSelectedPortfolioVariantsForUrl = (item: SelectedPortfolioImage, imageUrl: string) =>
  imageUrl === item.imageUrl && isUsablePortfolioImageUrl(item.imageUrl)
    ? item.imageVariants
    : item.galleryImageVariants?.[imageUrl];

const getPortfolioImageAttrs = (
  url: string,
  variants: ResponsiveImageVariant[] | undefined,
  sizes: string
) => {
  const srcSet = buildImageSrcSet(variants);

  return {
    src: getSmallestImageVariantUrl(variants) || url,
    ...(srcSet ? { srcSet, sizes } : {}),
    decoding: 'async' as const,
    referrerPolicy: 'no-referrer' as const,
  };
};

const getPortfolioCardImageSizes = (index: number) => {
  if (index < 4) return '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, (max-width: 1535px) 25vw, 320px';
  return '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 320px';
};

const preloadInitialPortfolioImages = (items: PortfolioItem[]) => {
  if (typeof document === 'undefined') return;

  items.slice(0, PORTFOLIO_INITIAL_IMAGE_COUNT).forEach((item, index) => {
    const imageUrls = getPortfolioImageUrls(item);
    const imageUrl = imageUrls[0];
    if (!imageUrl) return;

    const variants = getPortfolioVariantsForUrl(item, imageUrl);
    const attrs = getPortfolioImageAttrs(imageUrl, variants, getPortfolioCardImageSizes(index));
    const preloadKey = `portfolio-card-${index}`;
    const href = new URL(attrs.src, window.location.href).href;
    const existing = document.querySelector<HTMLLinkElement>(`link[data-portfolio-preload="${preloadKey}"]`);

    if (existing?.href === href && existing.getAttribute('imagesrcset') === (attrs.srcSet || null)) return;
    existing?.remove();

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = attrs.src;
    link.fetchPriority = 'high';
    link.setAttribute('data-portfolio-preload', preloadKey);

    if (attrs.srcSet && attrs.sizes) {
      link.setAttribute('imagesrcset', attrs.srcSet);
      link.setAttribute('imagesizes', attrs.sizes);
    }

    document.head.appendChild(link);
  });
};

type DeferredPortfolioImageRegistry = {
  callbacks: Map<Element, () => void>;
  observer: IntersectionObserver | null;
  observe: (element: Element, onVisible: () => void) => () => void;
  reset: () => void;
};

const createDeferredPortfolioImageRegistry = (): DeferredPortfolioImageRegistry => {
  const callbacks = new Map<Element, () => void>();
  const registry: DeferredPortfolioImageRegistry = {
    callbacks,
    observer: null,
    observe: () => () => undefined,
    reset: () => undefined,
  };

  const isElementNearViewport = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    return (
      rect.bottom >= -PORTFOLIO_DEFERRED_IMAGE_VERTICAL_MARGIN &&
      rect.top <= viewportHeight + PORTFOLIO_DEFERRED_IMAGE_VERTICAL_MARGIN &&
      rect.right >= -PORTFOLIO_DEFERRED_IMAGE_HORIZONTAL_MARGIN &&
      rect.left <= viewportWidth + PORTFOLIO_DEFERRED_IMAGE_HORIZONTAL_MARGIN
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

    if (isElementNearViewport(element)) {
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
      }, PORTFOLIO_DEFERRED_IMAGE_OBSERVER_OPTIONS);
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

const deferredPortfolioImageRegistry = createDeferredPortfolioImageRegistry();

const useDeferredPortfolioImage = (loadImmediately: boolean) => {
  const [shouldLoad, setShouldLoad] = React.useState(loadImmediately);
  const elementRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (loadImmediately) {
      setShouldLoad(true);
    }
  }, [loadImmediately]);

  React.useEffect(() => {
    if (shouldLoad) return undefined;
    const element = elementRef.current;
    if (!element) return undefined;

    return deferredPortfolioImageRegistry.observe(element, () => setShouldLoad(true));
  }, [shouldLoad]);

  return [elementRef, shouldLoad] as const;
};

const isEditableKeyboardTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target.isContentEditable;
};

const PortfolioDetailPanel = React.memo(function PortfolioDetailPanel({
  selectedImage,
}: {
  selectedImage: SelectedPortfolioImage;
}) {
  if (!(selectedImage.projectName || selectedImage.description || selectedImage.caption || selectedImage.category || selectedImage.location || selectedImage.year)) {
    return null;
  }

  return (
    <div className="flex max-h-[36dvh] w-full shrink-0 flex-col overflow-y-auto overflow-x-hidden border-t border-white/10 bg-[#171717] sm:max-h-[34dvh] lg:h-full lg:max-h-none lg:w-80 lg:border-l lg:border-t-0 xl:w-[450px]">
      <div className="flex w-full flex-1 flex-col p-4 sm:p-5 lg:p-8">
        <div className="mb-4 w-full lg:mb-6">
          {(selectedImage.category || selectedImage.caption) && (
            <span className="mb-3 inline-block break-words rounded-sm bg-[#D4AF37]/10 px-2.5 py-1 text-[10px] font-normal uppercase tracking-wider text-[#D4AF37] lg:mb-4 lg:px-3">
              {selectedImage.category || selectedImage.caption}
            </span>
          )}
          {selectedImage.projectName && (
            <h2 className="mb-2 break-words pr-9 font-sans text-lg font-normal leading-tight text-white sm:text-xl lg:pr-4 lg:text-2xl">{selectedImage.projectName}</h2>
          )}

          {(selectedImage.location || selectedImage.year) && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-stone-400 lg:mt-3">
              {selectedImage.location && <span className="break-words max-w-full">{selectedImage.location}</span>}
              {selectedImage.location && selectedImage.year && <span className="w-1 h-1 shrink-0 rounded-full bg-stone-600"></span>}
              {selectedImage.year && <span className="shrink-0">{selectedImage.year}</span>}
            </div>
          )}
        </div>

        {selectedImage.description && (
          <div className="w-full flex-1 border-t border-white/10 pt-4 lg:pt-6">
            <h3 className="mb-3 text-[10px] font-normal uppercase tracking-[0.1em] text-[#D4AF37] lg:mb-4 lg:text-[11px]">Proje Detayları</h3>
            <div className="w-full max-w-full overflow-hidden whitespace-pre-wrap break-words text-left text-xs font-light leading-6 tracking-normal text-stone-300 sm:text-sm sm:leading-7">
              {selectedImage.description}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

const PortfolioCard = React.memo(function PortfolioCard({
  item,
  index,
  setCurrentGalleryIndex,
  setSelectedImage,
}: PortfolioCardProps) {
  const [currentHoverIndex, setCurrentHoverIndex] = useState(0);
  const [failedImageUrls, setFailedImageUrls] = useState<string[]>([]);
  const allImages = React.useMemo(() => getPortfolioImageUrls(item), [item]);
  const visibleImages = React.useMemo(
    () => allImages.filter((imageUrl) => !failedImageUrls.includes(imageUrl)),
    [allImages, failedImageUrls]
  );
  const currentImageUrl = visibleImages[Math.min(currentHoverIndex, Math.max(visibleImages.length - 1, 0))] || '';
  const youtubeId = extractYoutubeId(item.youtubeUrl);
  const imageSizes = getPortfolioCardImageSizes(index);
  const [imageFrameRef, shouldLoadImage] = useDeferredPortfolioImage(Boolean(youtubeId) || index < PORTFOLIO_INITIAL_IMAGE_COUNT);

  const openImage = React.useCallback(
    (galleryIndex: number) => {
      const maxGalleryIndex = Math.max(0, visibleImages.length - 1);
      setCurrentGalleryIndex(Math.min(Math.max(galleryIndex, 0), maxGalleryIndex));
      setSelectedImage(toSelectedPortfolioImage(item, visibleImages));
    },
    [item, setCurrentGalleryIndex, setSelectedImage, visibleImages],
  );

  useEffect(() => {
    setFailedImageUrls([]);
    setCurrentHoverIndex(0);
  }, [item.id]);

  useEffect(() => {
    if (currentHoverIndex < visibleImages.length) return;
    setCurrentHoverIndex(Math.max(visibleImages.length - 1, 0));
  }, [currentHoverIndex, visibleImages.length]);

  const markCurrentImageAsFailed = React.useCallback(() => {
    if (!currentImageUrl) return;
    setFailedImageUrls((currentFailedUrls) => (
      currentFailedUrls.includes(currentImageUrl)
        ? currentFailedUrls
        : [...currentFailedUrls, currentImageUrl]
    ));
  }, [currentImageUrl]);

  const handleImageFrameClick = React.useCallback(() => {
    if (youtubeId || !currentImageUrl) return;
    if (window.matchMedia('(min-width: 1024px)').matches) return;
    openImage(currentHoverIndex);
  }, [currentHoverIndex, currentImageUrl, openImage, youtubeId]);

  return (
    <div
      onMouseLeave={() => {
        setCurrentHoverIndex(0);
      }}
      className="group relative flex h-full min-h-[420px] flex-col overflow-hidden rounded-[1.35rem] border border-stone-200/50 bg-white shadow-sm shadow-stone-900/5 transition-all duration-300 lg:hover:-translate-y-1 lg:hover:border-[#D4AF37]/60 lg:hover:shadow-xl lg:hover:shadow-stone-900/10"
    >
      <div
        ref={imageFrameRef}
        onClick={handleImageFrameClick}
        className={`relative aspect-[4/5] flex-none overflow-hidden bg-stone-100 ${!youtubeId && currentImageUrl ? 'cursor-zoom-in lg:cursor-default' : ''}`}
      >
        {(item.category || item.caption) && (
          <div className="absolute left-3 top-3 z-20 rounded-full border border-[#D4AF37]/25 bg-black/65 px-3 py-1 text-[10px] font-normal uppercase tracking-[0.14em] text-[#D4AF37] shadow-sm backdrop-blur-md">
            {item.category || item.caption}
          </div>
        )}

        {youtubeId ? (
          <div className="w-full h-full z-10 relative">
            <LiteYouTube
              videoId={youtubeId}
              className="w-full h-full"
            />
          </div>
        ) : (
          <>
            {shouldLoadImage && currentImageUrl ? (
              // HOVER FLASH FIX: Eskiden tek <img key={currentHoverIndex}> vardi;
              // key degisince React img'i UNMOUNT + yeniden MOUNT ediyordu -> yeni
              // gorsel decode olana kadar altta bos bg-stone-100 (beyaz) bir an
              // gorunuyordu (kullanicinin bildirdigi "once beyaz sonra resim").
              // Cozum: tum galeri gorsellerini ust uste (absolute) yiginla; gorsel
              // hic remount olmaz, bir kez yuklenen img DOM'da kalir. Aktif olan
              // EN USTE (z-index) ve opaque cizilir; digerleri altinda opaque kalir.
              // Boylece aktif gorsel HENUZ inmemis olsa bile (ilk hover) altindaki
              // birincil/onceki gorsel gorunur -> beyaz bosluk asla olmaz. Aktif-disi
              // gorseller loading="lazy" oldugu icin ilk yuklemede hepsi birden inmez.
              visibleImages.map((imageUrl, imageIndex) => {
                const isActiveImage = imageIndex === Math.min(currentHoverIndex, Math.max(visibleImages.length - 1, 0));
                const isPrimaryImage = imageIndex === 0;
                return (
                  <ResponsivePicture
                    key={imageUrl}
                    src={imageUrl}
                    variants={getPortfolioVariantsForUrl(item, imageUrl)}
                    sizes={imageSizes}
                    alt={isPrimaryImage ? buildPortfolioImageAlt(item, index) : ''}
                    width={400}
                    height={500}
                    className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-in-out lg:group-hover:scale-105 ${isActiveImage ? 'z-[2]' : isPrimaryImage ? 'z-[1]' : 'z-0'}`}
                    loading={isPrimaryImage && index < PORTFOLIO_INITIAL_IMAGE_COUNT ? "eager" : "lazy"}
                    fetchPriority={isPrimaryImage && index < PORTFOLIO_INITIAL_IMAGE_COUNT ? "high" : "low"}
                    decoding={isPrimaryImage && index < PORTFOLIO_INITIAL_IMAGE_COUNT ? "sync" : "async"}
                    onError={isActiveImage ? markCurrentImageAsFailed : undefined}
                    aria-hidden={isPrimaryImage ? undefined : true}
                  />
                );
              })
            ) : (
              <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
            )}

            {visibleImages.length > 1 && (
              <div className="pointer-events-none absolute inset-0 z-10 hidden cursor-pointer opacity-0 transition-opacity duration-200 lg:flex lg:group-hover:pointer-events-auto lg:group-hover:opacity-100">
                {visibleImages.map((_, imageIndex) => (
                  <div
                    key={imageIndex}
                    className="flex-1 h-full"
                    onMouseEnter={() => setCurrentHoverIndex(imageIndex)}
                    onClick={(e) => {
                      e.stopPropagation();
                      openImage(imageIndex);
                    }}
                  />
                ))}
              </div>
            )}

            {visibleImages.length > 1 && (
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 hidden gap-1 p-2 opacity-0 transition-opacity duration-300 lg:flex lg:group-hover:opacity-100">
                {visibleImages.map((_, imageIndex) => (
                  <div
                    key={imageIndex}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${imageIndex === currentHoverIndex ? 'bg-[#D4AF37]' : 'bg-white/30 backdrop-blur-sm'}`}
                  />
                ))}
              </div>
            )}

            {visibleImages.length > 1 && (
              <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium tracking-wider text-white shadow-sm backdrop-blur-md transition-opacity duration-300 lg:group-hover:opacity-0">
                <Images className="h-3 w-3" />
                {visibleImages.length}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 transition-opacity duration-500 z-10 pointer-events-none lg:group-hover:opacity-100" />
            <div className="pointer-events-none absolute inset-x-0 -bottom-px z-10 h-4 bg-gradient-to-t from-black/85 to-transparent opacity-0 transition-opacity duration-500 lg:group-hover:opacity-100" />

            <div className="pointer-events-none absolute inset-0 z-20 hidden items-center justify-center opacity-0 transition-all duration-500 lg:flex lg:group-hover:opacity-100">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openImage(currentHoverIndex);
                }}
                className="pointer-events-auto flex cursor-pointer items-center gap-2 text-white bg-black/60 backdrop-blur-sm border border-white/20 px-6 py-2.5 rounded-full tracking-wide text-sm font-medium transform translate-y-4 group-hover:translate-y-0 transition-all duration-500 hover:bg-[#D4AF37] hover:text-stone-900 hover:border-[#D4AF37]"
              >
                <span>İncele</span>
              </button>
            </div>
          </>
        )}
      </div>

      <div className="relative z-10 -mt-px flex min-h-[88px] flex-col justify-center bg-white p-4">
        {item.projectName && (
        <div>
          <h3 className="mb-1 line-clamp-1 font-sans text-sm font-normal text-stone-900 transition-colors duration-300 lg:group-hover:text-[#D4AF37]">
            {item.projectName}
          </h3>
        </div>
        )}

        {(item.location || item.year) && (
          <div className={`${item.projectName ? 'mt-3 border-t border-stone-200/50 pt-2.5' : ''} flex items-center gap-1.5 text-[9px] font-normal uppercase tracking-wider text-[#D4AF37]`}>
            {item.location && <span className="truncate">{item.location}</span>}
            {item.location && item.year && <span className="h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]"></span>}
            {item.year && <span className="shrink-0">{item.year}</span>}
          </div>
        )}
      </div>
    </div>
  );
});

interface PortfolioProps {
  // Interaktif liste GERCEK proje kartlarini bastiginda cagrilir. PortfolioClient
  // bu sinyalle statik SSR ilk-satirini gizler (StaticPortfolioGate). Products ile
  // ayni flash fix: kartlar boyanmadan statik satir kaldirilmasin (yoksa sayfa
  // cokup hero/baslik alani bir an ziplar).
  onInteractiveReady?: () => void;
}

const Portfolio = React.memo(function Portfolio({ onInteractiveReady }: PortfolioProps = {}) {
  // CLS FIX: ilk render'da kartlar HEMEN hazir olsun diye baslangic state'i
  // bundle'a gomulu snapshot'tan SENKRON okunur (readCachedPublicPortfolioItems).
  // Onceden [] + loading=true ile baslayip veriyi async dynamic import effect'inde
  // cekiyorduk; o sirada StaticPortfolioGate statik SSR kartlarini kaldirinca
  // interaktif liste "Yukleniyor..." (kisa, yuksekligi ~0) gosteriyor, footer YUKARI
  // ziplayip veri gelince tekrar ASAGI iniyordu. Snapshot ilk render'da varsa
  // loading=false baslar; kartlar aninda cizilir -> footer sabit kalir.
  // (Products.tsx ile ayni kalip: initialSnapshotProducts ile seed.)
  const [portfolioImages, setPortfolioImages] = useState<PortfolioItem[]>(() => readCachedPublicPortfolioItems() || []);
  const [loading, setLoading] = useState(portfolioImages.length === 0);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedImage, setSelectedImage] = useState<SelectedPortfolioImage | null>(null);
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);
  const seoDescription = 'Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden seçilmiş portfolyo örnekleri.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/calismalarimiz'), []);

  // React Compiler useMemo icinde DOM yan etkisi (preload link yazma) istemez.
  // Baslangic kartlarini state initializer ile senkron okuyor, preload'u render
  // sonrasi layout effect'e tasiyoruz; boylece CLS fix korunur, memo saf kalir.
  const hasPreloadedInitialPortfolioImagesRef = React.useRef(false);
  React.useLayoutEffect(() => {
    if (hasPreloadedInitialPortfolioImagesRef.current) return;
    if (portfolioImages.length === 0) return;
    hasPreloadedInitialPortfolioImagesRef.current = true;
    preloadInitialPortfolioImages(portfolioImages);
  }, [portfolioImages]);

  // Statik SSR ilk-satirini ANCAK gercek proje kartlari DOM'a bastiktan SONRA
  // gizlettir (flash fix; Products.tsx ile ayni mantik). useLayoutEffect: paint'ten
  // once ama kartlar render edildikten sonra -> takas kesintisiz, hero/baslik
  // alani ziplamaz.
  const hasSignaledInteractiveReadyRef = React.useRef(false);
  React.useLayoutEffect(() => {
    if (hasSignaledInteractiveReadyRef.current) return;
    if (loading || portfolioImages.length === 0) return;
    hasSignaledInteractiveReadyRef.current = true;
    onInteractiveReady?.();
  }, [loading, portfolioImages.length, onInteractiveReady]);

  useEffect(() => {
    let isMounted = true;

    const loadPortfolioImages = (fetchPublicPortfolioItems: () => Promise<PortfolioItem[]>, updateLoading: boolean) => {
      if (updateLoading) setLoading(true);
      setLoadError(false);

      fetchPublicPortfolioItems()
        .then((images) => {
          if (isMounted) {
            preloadInitialPortfolioImages(images);
            setPortfolioImages(images);
          }
        })
        .catch((err) => {
          console.error('Portfolyo cekilemedi', err);
          if (isMounted && updateLoading) setLoadError(true);
        })
        .finally(() => {
          if (isMounted && updateLoading) setLoading(false);
        });
    };

    let cancelRefresh: (() => void) | undefined;

    import('@/src/services/publicContentQueries')
      .then(({ fetchPublicPortfolioItems, readCachedPublicPortfolioItems }) => {
        const cachedPortfolioImages = readCachedPublicPortfolioItems();
        if (isMounted && cachedPortfolioImages && loadAttempt === 0) {
          preloadInitialPortfolioImages(cachedPortfolioImages);
          setPortfolioImages(cachedPortfolioImages);
          setLoading(false);
          cancelRefresh = runAfterPageSettled(() => {
            loadPortfolioImages(fetchPublicPortfolioItems, false);
          }, 600);
          return;
        }

        loadPortfolioImages(fetchPublicPortfolioItems, true);
      })
      .catch((err) => {
        console.error('Portfolyo servisi yuklenemedi', err);
        if (isMounted) {
          setLoadError(true);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
      cancelRefresh?.();
    };
  }, [loadAttempt]);

  const selectedGalleryLength = selectedImage?.gallery?.length || 0;
  const maxGalleryIndex = selectedGalleryLength;
  const boundedGalleryIndex = selectedImage
    ? Math.min(Math.max(currentGalleryIndex, 0), maxGalleryIndex)
    : 0;
  // Aktif modal gorseli artik render'da stacked listeden (opacity) secilir;
  // tekil url/variant degiskenlerine gerek kalmadi (gecikme fix'i, asagida).

  useEffect(() => {
    if (!selectedImage) return;

    setCurrentGalleryIndex((prev) => {
      const nextIndex = Math.min(Math.max(prev, 0), maxGalleryIndex);
      return nextIndex === prev ? prev : nextIndex;
    });
  }, [maxGalleryIndex, selectedImage]);

  const closePortfolioModal = React.useCallback(() => {
    setSelectedImage(null);
  }, []);

  const showPreviousPortfolioImage = React.useCallback(() => {
    if (selectedGalleryLength === 0) return;
    setCurrentGalleryIndex((prev) => (prev === 0 ? selectedGalleryLength : prev - 1));
  }, [selectedGalleryLength]);

  const showNextPortfolioImage = React.useCallback(() => {
    if (selectedGalleryLength === 0) return;
    setCurrentGalleryIndex((prev) => (prev === selectedGalleryLength ? 0 : prev + 1));
  }, [selectedGalleryLength]);

  const handlePortfolioModalKeyDown = React.useCallback((event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' && selectedGalleryLength > 0 && !isEditableKeyboardTarget(event.target)) {
      event.preventDefault();
      showPreviousPortfolioImage();
      return;
    }

    if (event.key === 'ArrowRight' && selectedGalleryLength > 0 && !isEditableKeyboardTarget(event.target)) {
      event.preventDefault();
      showNextPortfolioImage();
    }
  }, [selectedGalleryLength, showNextPortfolioImage, showPreviousPortfolioImage]);

  const modalRef = useModalAccessibility<HTMLDivElement>({
    enabled: !!selectedImage,
    onClose: closePortfolioModal,
    onKeyDown: handlePortfolioModalKeyDown,
  });

  return (
    <div className="min-h-screen public-page-surface bg-stone-50 text-stone-900 transition-colors duration-300">
      <Seo
        title="Portfolyo | İlen Design"
        description={seoDescription}
        ogTitle="Portfolyo | İlen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={seoCanonicalUrl}
        canonical={seoCanonicalUrl}
      />
      <PublicPageHero eyebrow="PORTFOLYO" title="Öne Çıkan Projeler" imageBase="/header-bg-1" />

      <section className="relative overflow-hidden pt-3 pb-3 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0">
           {loading ? (
             <div className="text-center text-stone-400 py-12">Yükleniyor...</div>
           ) : loadError ? (
              <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-stone-200/50 bg-white px-6 py-12 text-center shadow-sm shadow-stone-900/5">
                <h2 className="mb-3 font-sans text-2xl font-normal text-stone-950">Çalışmalar yüklenemedi</h2>
                <p className="mb-6 text-sm leading-relaxed text-stone-600">
                 Bağlantı sırasında bir sorun oluştu. Lütfen tekrar deneyin.
               </p>
               <button
                 type="button"
                 onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                 className="inline-flex h-11 items-center justify-center rounded-xl bg-stone-100 px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37] transition-colors hover:bg-stone-200"
               >
                 Tekrar Dene
               </button>
             </div>
           ) : portfolioImages.length === 0 ? (
             <div className="text-center text-stone-400 py-12">Henüz çalışma görseli eklenmemiş.</div>
           ) : (
             <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
                {portfolioImages.map((img, idx) => (
                  <PortfolioCard
                    key={img.id}
                    item={img}
                    index={idx}
                    setCurrentGalleryIndex={setCurrentGalleryIndex}
                    setSelectedImage={setSelectedImage}
                  />
                ))}
             </div>
           )}
          
          <div className="mt-3 border-b border-stone-200/50 pb-3 text-center sm:mt-5 sm:pb-5 lg:mt-8 lg:pb-8">
             <p className="text-stone-600 mb-6">Daha fazla referans görseli ve güncel projelerimiz için sosyal medya hesabımızı takip edebilirsiniz.</p>
             <a
               href={CONTACT_INSTAGRAM_URL}
               target="_blank"
               rel="noopener noreferrer"
               className="inline-flex items-center gap-2 text-[#D4AF37] border border-[#D4AF37]/30 px-8 py-3.5 rounded-full hover:bg-[#D4AF37] hover:text-white transition-all font-semibold uppercase tracking-wider text-sm shadow-lg shadow-[#D4AF37]/10"
             >
               <Instagram className="w-5 h-5" /> Instagram'da İncele
             </a>
          </div>
        </div>
      </section>

      {/* Tam Ekran Resim Modalı */}
      {selectedImage && (
        <div 
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-label="Portfolyo görsel görüntüleyici"
          tabIndex={-1}
          className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/95 p-2 sm:p-4 lg:p-12"
          onClick={closePortfolioModal}
        >
          <div className="relative flex h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-full max-w-6xl cursor-default flex-col overflow-hidden rounded-xl border border-white/10 bg-[#171717] sm:h-[92dvh] sm:max-h-[92dvh] sm:rounded-2xl lg:h-[90vh] lg:max-h-[90vh] lg:flex-row" onClick={e => e.stopPropagation()}>
            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-black">
              {selectedImage.gallery && selectedImage.gallery.length > 0 ? (
                <>
                  <div className="relative flex h-full w-full items-center justify-center">
                    {/* GECIKME FIX: Eskiden tek <ResponsivePicture src={aktif}> vardi;
                        ok tusuna basinca src degisiyor ve tarayici YENI buyuk gorseli
                        indirene kadar eski kare ekranda kaliyordu (gec degisme).
                        Artik ana gorsel + tum galeri AYNI anda mount edilir (urun
                        detay galerisindeki hover-flash fix kalibi): aktif olan
                        opacity-100, digerleri opacity-0. Gecis aninda state degisir
                        degismez gorunur; gorseller modal acilir acilmaz arka planda
                        inmeye baslar ve bir kez inen tekrar indirilmez. */}
                    {[selectedImage.imageUrl, ...selectedImage.gallery].map((modalUrl, modalIdx) => (
                      <ResponsivePicture
                        key={`${modalIdx}-${modalUrl}`}
                        src={modalUrl}
                        variants={getSelectedPortfolioVariantsForUrl(selectedImage, modalUrl)}
                        sizes="(max-width: 1023px) 100vw, (max-width: 1279px) 70vw, 900px"
                        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ${modalIdx === boundedGalleryIndex ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                        alt={`${selectedImage.projectName || 'Tam Ekran Çalışma'} - ${modalIdx + 1}`}
                        loading={modalIdx === boundedGalleryIndex ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                    ))}
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        showPreviousPortfolioImage();
                      }}
                      aria-label="Önceki görsel"
                      className="absolute left-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/80 sm:left-4 sm:h-11 sm:w-11"
                    >
                      <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        showNextPortfolioImage();
                      }}
                      aria-label="Sonraki görsel"
                      className="absolute right-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/80 sm:right-4 sm:h-11 sm:w-11"
                    >
                      <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                  </div>
                  
                  {/* Thumbnail Previews */}
                  <div className="hide-scrollbar absolute bottom-2 flex max-w-[calc(100%-1rem)] gap-1.5 overflow-x-auto rounded-lg border border-white/10 bg-black/50 p-1.5 backdrop-blur-md sm:bottom-4 sm:max-w-[90%] sm:gap-2 sm:rounded-xl sm:p-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentGalleryIndex(0); }}
                      aria-label="Ana görseli göster"
                      className={`relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded border-2 transition-colors sm:h-12 sm:w-12 ${boundedGalleryIndex === 0 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                    >
                      <ResponsivePicture
                        src={selectedImage.imageUrl}
                        variants={selectedImage.imageVariants}
                        sizes="48px"
                        className="w-full h-full object-cover"
                        alt="thumb-0"
                        loading="lazy"
                      />
                    </button>
                    {selectedImage.gallery.map((gUrl, idx) => (
                      <button 
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); setCurrentGalleryIndex(idx + 1); }}
                        aria-label={`${idx + 2}. görseli göster`}
                        className={`relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded border-2 transition-colors sm:h-12 sm:w-12 ${boundedGalleryIndex === idx + 1 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                      >
                        <ResponsivePicture
                          src={gUrl}
                          variants={getSelectedPortfolioVariantsForUrl(selectedImage, gUrl)}
                          sizes="48px"
                          className="w-full h-full object-cover"
                          alt={`thumb-${idx+1}`}
                        />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <ResponsivePicture
                  src={selectedImage.imageUrl}
                  variants={selectedImage.imageVariants}
                  sizes="(max-width: 1023px) 100vw, (max-width: 1279px) 70vw, 900px"
                  className="h-full max-h-full max-w-full object-contain" 
                  alt={selectedImage.projectName || "Tam Ekran Çalışma"} 
                />
              )}
            </div>
            
            <PortfolioDetailPanel selectedImage={selectedImage} />
            
            <button 
              className="absolute right-2 top-2 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/35 text-white/60 backdrop-blur-sm transition-colors hover:text-white sm:right-4 sm:top-4"
              aria-label="Portfolyo modalını kapat"
              onClick={(e) => {
                e.stopPropagation();
                closePortfolioModal();
              }}
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default Portfolio;
