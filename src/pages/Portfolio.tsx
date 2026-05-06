import React, { useState, useEffect } from 'react';
import { Images, Instagram, X } from 'lucide-react';
import LiteYouTube from '../components/LiteYouTube';
import Seo from '../components/Seo';
import { buildWebPageSchema, canonicalUrl } from '../utils/seo';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { extractYoutubeId } from '../utils/youtube';
import {
  buildImageSrcSet,
  getSmallestImageVariantUrl,
  type ResponsiveImageVariant,
} from '../utils/imageVariants';

interface PortfolioItem {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  projectName?: string;
  category?: string;
  location?: string;
  year?: string;
  description?: string;
  caption?: string;
  order?: number;
  youtubeUrl?: string;
}

type SelectedPortfolioImage = Pick<
  PortfolioItem,
  'imageUrl' | 'imageVariants' | 'gallery' | 'projectName' | 'description' | 'caption' | 'category' | 'location' | 'year'
>;

interface PortfolioCardProps {
  item: PortfolioItem;
  index: number;
  setCurrentGalleryIndex: React.Dispatch<React.SetStateAction<number>>;
  setSelectedImage: React.Dispatch<React.SetStateAction<SelectedPortfolioImage | null>>;
}

const toSelectedPortfolioImage = (item: PortfolioItem): SelectedPortfolioImage => ({
  imageUrl: item.imageUrl,
  imageVariants: item.imageVariants,
  gallery: item.gallery || [],
  projectName: item.projectName,
  description: item.description,
  caption: item.caption,
  category: item.category,
  location: item.location,
  year: item.year,
});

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
  if (index < 4) return '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw';
  return '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 320px';
};

const getPortfolioAspectClass = (index: number) => {
  const variants = ['aspect-[4/5]', 'aspect-[3/4]', 'aspect-[1/1]', 'aspect-[4/6]', 'aspect-[5/6]'];
  return variants[index % variants.length];
};

const PORTFOLIO_MODAL_FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'iframe',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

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
    <div className="w-full md:h-full md:w-80 lg:w-[450px] flex flex-col bg-[#171717] border-t md:border-t-0 md:border-l border-white/10 overflow-y-auto overflow-x-hidden max-h-[50vh] md:max-h-none shrink-0">
      <div className="p-6 md:p-8 flex-1 flex flex-col w-full">
        <div className="mb-6 w-full">
          {(selectedImage.category || selectedImage.caption) && (
            <span className="mb-4 inline-block break-words rounded-sm bg-[#D4AF37]/10 px-3 py-1 text-[10px] font-normal uppercase tracking-wider text-[#D4AF37]">
              {selectedImage.category || selectedImage.caption}
            </span>
          )}
          {selectedImage.projectName && (
            <h2 className="mb-2 break-words pr-4 font-sans text-xl font-normal leading-tight text-white md:text-2xl">{selectedImage.projectName}</h2>
          )}

          {(selectedImage.location || selectedImage.year) && (
            <div className="flex flex-wrap items-center text-stone-400 text-xs gap-2 mt-3 font-medium tracking-wide">
              {selectedImage.location && <span className="break-words max-w-full">{selectedImage.location}</span>}
              {selectedImage.location && selectedImage.year && <span className="w-1 h-1 shrink-0 rounded-full bg-stone-600"></span>}
              {selectedImage.year && <span className="shrink-0">{selectedImage.year}</span>}
            </div>
          )}
        </div>

        {selectedImage.description && (
          <div className="pt-6 border-t border-white/10 flex-1 w-full">
            <h3 className="mb-4 text-[11px] font-normal uppercase tracking-[0.1em] text-[#D4AF37]">Proje Detayları</h3>
            <div className="text-stone-300 leading-7 text-sm whitespace-pre-wrap break-words break-all text-justify font-light w-full max-w-full overflow-hidden">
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
  const allImages = React.useMemo(() => [item.imageUrl, ...(item.gallery || [])], [item.gallery, item.imageUrl]);
  const currentImageUrl = allImages[currentHoverIndex] || item.imageUrl;
  const youtubeId = extractYoutubeId(item.youtubeUrl);
  const aspectClass = getPortfolioAspectClass(index);
  const hasFooterContent = Boolean(item.projectName || item.location || item.year);
  const imageSizes = getPortfolioCardImageSizes(index);

  const openImage = React.useCallback(
    (galleryIndex: number) => {
      setCurrentGalleryIndex(galleryIndex);
      setSelectedImage(toSelectedPortfolioImage(item));
    },
    [item, setCurrentGalleryIndex, setSelectedImage],
  );

  return (
    <div
      onMouseLeave={() => {
        setCurrentHoverIndex(0);
      }}
      className="group relative mb-5 break-inside-avoid overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#1b1b1b] shadow-sm shadow-black/30 transition-all duration-500 hover:-translate-y-1 hover:border-[#D4AF37]/60 hover:bg-[#222222] hover:shadow-xl hover:shadow-black/40"
    >
      <div className={`relative overflow-hidden bg-[#101010] ${youtubeId ? 'aspect-[4/5]' : aspectClass}`}>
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
            <img
              key={currentHoverIndex}
              {...getPortfolioImageAttrs(
                currentImageUrl,
                currentImageUrl === item.imageUrl ? item.imageVariants : undefined,
                imageSizes
              )}
              alt={item.projectName || `Çalışma ${index + 1}`}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
            />

            {item.gallery && item.gallery.length > 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex cursor-pointer opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100">
                {allImages.map((_, imageIndex) => (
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

            {item.gallery && item.gallery.length > 0 && (
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 flex gap-1 p-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {allImages.map((_, imageIndex) => (
                  <div
                    key={imageIndex}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${imageIndex === currentHoverIndex ? 'bg-[#D4AF37]' : 'bg-white/30 backdrop-blur-sm'}`}
                  />
                ))}
              </div>
            )}

            {item.gallery && item.gallery.length > 0 && (
              <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium tracking-wider text-white shadow-sm backdrop-blur-md transition-opacity duration-300 group-hover:opacity-0">
                <Images className="h-3 w-3" />
                {allImages.length}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />

            <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openImage(currentHoverIndex);
                }}
                className="pointer-events-auto flex items-center gap-2 text-white bg-black/60 backdrop-blur-sm border border-white/20 px-6 py-2.5 rounded-full tracking-wide text-sm font-medium transform translate-y-4 group-hover:translate-y-0 transition-all duration-500 hover:bg-[#D4AF37] hover:text-stone-900 hover:border-[#D4AF37]"
              >
                <span>İncele</span>
              </button>
            </div>
          </>
        )}
      </div>

      {hasFooterContent && (
      <div className="relative z-10 p-4">
        {item.projectName && (
        <div>
          <h3 className="mb-1 line-clamp-1 font-sans text-sm font-normal text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]">
            {item.projectName}
          </h3>
        </div>
        )}

        {(item.location || item.year) && (
          <div className={`${item.projectName ? 'mt-3 border-t border-white/10 pt-2.5' : ''} flex items-center gap-1.5 text-[9px] font-normal uppercase tracking-wider text-[#D4AF37]`}>
            {item.location && <span className="truncate">{item.location}</span>}
            {item.location && item.year && <span className="h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]"></span>}
            {item.year && <span className="shrink-0">{item.year}</span>}
          </div>
        )}
      </div>
      )}
    </div>
  );
});

const Portfolio = React.memo(function Portfolio() {
  const [portfolioImages, setPortfolioImages] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedImage, setSelectedImage] = useState<SelectedPortfolioImage | null>(null);
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);
  const modalRef = React.useRef<HTMLDivElement | null>(null);
  const previousFocusedElementRef = React.useRef<HTMLElement | null>(null);
  const seoDescription = 'Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden seçilmiş portfolyo örnekleri.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/calismalarimiz'), []);
  const seoStructuredData = React.useMemo(
    () => buildWebPageSchema('Portfolyo | ilen Design', seoDescription, '/calismalarimiz', 'CollectionPage'),
    [seoDescription]
  );

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError(false);
    const cancelFetch = runAfterPageSettled(() => {
      void (async () => {
        try {
          const [{ collection, getDocs, orderBy, query }, { dbLite }, { ensureAppCheck }] = await Promise.all([
            import('firebase/firestore/lite'),
            import('../services/firebaseDbLite'),
            import('../services/firebaseAppCheck'),
          ]);

          await ensureAppCheck();
          const portfolioQuery = query(collection(dbLite, 'portfolio'), orderBy('order', 'asc'));
          const snapshot = await getDocs(portfolioQuery);
          const images: PortfolioItem[] = snapshot.docs.map((portfolioDoc) => {
            const d = portfolioDoc.data();
            return {
              id: portfolioDoc.id,
              imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
              imageVariants: Array.isArray(d.imageVariants)
                ? d.imageVariants.filter((variant): variant is ResponsiveImageVariant => (
                  typeof variant?.url === 'string' &&
                  typeof variant?.width === 'number' &&
                  variant.width > 0
                ))
                : [],
              gallery: Array.isArray(d.gallery) ? d.gallery.filter((item): item is string => typeof item === 'string') : [],
              projectName: typeof d.projectName === 'string' ? d.projectName : '',
              location:
                typeof d.location === 'string'
                  ? d.location
                  : typeof d.clientLocation === 'string'
                    ? d.clientLocation
                    : '',
              category:
                typeof d.category === 'string'
                  ? d.category
                  : typeof d.caption === 'string'
                    ? d.caption
                    : '',
              description: typeof d.description === 'string' ? d.description : '',
              caption:
                typeof d.caption === 'string'
                  ? d.caption
                  : typeof d.category === 'string'
                    ? d.category
                    : '',
              youtubeUrl: typeof d.youtubeUrl === 'string' ? d.youtubeUrl : '',
              year: typeof d.year === 'string' ? d.year : '',
              order: typeof d.order === 'number' ? d.order : 9999,
            };
          });

          images.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
          if (isMounted) setPortfolioImages(images);
        } catch (err) {
          console.error('Portfolyo çekilemedi', err);
          if (isMounted) setLoadError(true);
        } finally {
          if (isMounted) setLoading(false);
        }
      })();
    });

    return () => {
      isMounted = false;
      cancelFetch();
    };
  }, [loadAttempt]);

  const selectedGalleryLength = selectedImage?.gallery?.length || 0;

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

  useEffect(() => {
    if (!selectedImage) return undefined;

    previousFocusedElementRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusFrameId = window.requestAnimationFrame(() => {
      modalRef.current?.focus();
    });

    const handleModalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closePortfolioModal();
        return;
      }

      if (event.key === 'ArrowLeft' && selectedGalleryLength > 0 && !isEditableKeyboardTarget(event.target)) {
        event.preventDefault();
        showPreviousPortfolioImage();
        return;
      }

      if (event.key === 'ArrowRight' && selectedGalleryLength > 0 && !isEditableKeyboardTarget(event.target)) {
        event.preventDefault();
        showNextPortfolioImage();
        return;
      }

      if (event.key !== 'Tab') return;
      const modalElement = modalRef.current;
      if (!modalElement) return;

      const focusableElements = Array.from(
        modalElement.querySelectorAll<HTMLElement>(PORTFOLIO_MODAL_FOCUSABLE_SELECTOR)
      ).filter((element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true');

      if (focusableElements.length === 0) {
        event.preventDefault();
        modalElement.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener('keydown', handleModalKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrameId);
      window.removeEventListener('keydown', handleModalKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousFocusedElementRef.current?.focus();
    };
  }, [
    closePortfolioModal,
    selectedGalleryLength,
    selectedImage,
    showNextPortfolioImage,
    showPreviousPortfolioImage,
  ]);

  return (
    <div className="min-h-screen bg-[#141414] pt-[calc(var(--app-header-height,6rem)+1rem)] text-stone-100 transition-colors duration-300">
      <Seo
        title="Portfolyo | ilen Design"
        description={seoDescription}
        ogTitle="Portfolyo | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        canonical={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />
      <section className="relative overflow-hidden pt-6 pb-6 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
          <div className="relative text-center mb-10 md:mb-12">
             <span
              className="mb-3 block font-sans text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs"
             >
               Portfolyo
             </span>
             <h1
              className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-50 md:mb-6 md:text-5xl"
             >
               Mekanlarınıza Değer Katan<br/>Seçilmiş Projeler
             </h1>
             <div className="h-px w-24 bg-[#D4AF37]/50 mx-auto"></div>
          </div>

           {loading ? (
             <div className="text-center text-stone-400 py-12">Yükleniyor...</div>
           ) : loadError ? (
             <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#1b1b1b] px-6 py-12 text-center shadow-sm shadow-black/30">
               <h2 className="mb-3 font-sans text-2xl font-normal text-stone-50">Çalışmalar yüklenemedi</h2>
               <p className="mb-6 text-sm leading-relaxed text-stone-300">
                 Bağlantı sırasında bir sorun oluştu. Lütfen tekrar deneyin.
               </p>
               <button
                 type="button"
                 onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                 className="inline-flex h-11 items-center justify-center rounded-xl bg-[#242424] px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37] transition-colors hover:bg-[#303030]"
               >
                 Tekrar Dene
               </button>
             </div>
           ) : portfolioImages.length === 0 ? (
             <div className="text-center text-stone-400 py-12">Henüz çalışma görseli eklenmemiş.</div>
           ) : (
             <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4 [column-fill:_balance]">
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
          
          <div className="mt-8 md:mt-16 text-center pb-8 border-b border-white/10">
             <p className="text-stone-300 mb-6">Daha fazla referans görseli ve güncel projelerimiz için sosyal medya hesabımızı takip edebilirsiniz.</p>
             <a
               href="https://www.instagram.com/ilen.designn/"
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 md:p-12 cursor-zoom-out"
          onClick={closePortfolioModal}
        >
          <div className="relative flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#171717] cursor-default md:flex-row" onClick={e => e.stopPropagation()}>
            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-black">
              {selectedImage.gallery && selectedImage.gallery.length > 0 ? (
                <>
                  <div className="relative flex h-full w-full items-center justify-center">
                    <img 
                      {...getPortfolioImageAttrs(
                        currentGalleryIndex === 0 ? selectedImage.imageUrl : selectedImage.gallery[currentGalleryIndex - 1],
                        currentGalleryIndex === 0 ? selectedImage.imageVariants : undefined,
                        '(max-width: 767px) 100vw, (max-width: 1279px) 70vw, 900px'
                      )}
                      className="h-full max-h-full max-w-full object-contain transition-opacity duration-300" 
                      alt={selectedImage.projectName || "Tam Ekran Çalışma"} 
                    />
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        showPreviousPortfolioImage();
                      }}
                      aria-label="Önceki görsel"
                      className="absolute left-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm border border-white/10 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        showNextPortfolioImage();
                      }}
                      aria-label="Sonraki görsel"
                      className="absolute right-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm border border-white/10 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                  </div>
                  
                  {/* Thumbnail Previews */}
                  <div className="absolute bottom-4 flex gap-2 bg-black/50 p-2 rounded-xl backdrop-blur-md border border-white/10 overflow-x-auto max-w-[90%] hide-scrollbar">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentGalleryIndex(0); }}
                      aria-label="Ana görseli göster"
                      className={`relative w-12 h-12 shrink-0 rounded overflow-hidden border-2 transition-colors ${currentGalleryIndex === 0 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                    >
                      <img
                        {...getPortfolioImageAttrs(selectedImage.imageUrl, selectedImage.imageVariants, '48px')}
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
                        className={`relative w-12 h-12 shrink-0 rounded overflow-hidden border-2 transition-colors ${currentGalleryIndex === idx + 1 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                      >
                        <img src={gUrl} className="w-full h-full object-cover" alt={`thumb-${idx+1}`} />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <img 
                  {...getPortfolioImageAttrs(
                    selectedImage.imageUrl,
                    selectedImage.imageVariants,
                    '(max-width: 767px) 100vw, (max-width: 1279px) 70vw, 900px'
                  )}
                  className="h-full max-h-full max-w-full object-contain" 
                  alt={selectedImage.projectName || "Tam Ekran Çalışma"} 
                />
              )}
            </div>
            
            <PortfolioDetailPanel selectedImage={selectedImage} />
            
            <button 
              className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors bg-black/20 backdrop-blur-sm p-2 rounded-full border border-white/10 z-10"
              aria-label="Portfolyo modalını kapat"
              onClick={(e) => {
                e.stopPropagation();
                closePortfolioModal();
              }}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default Portfolio;



