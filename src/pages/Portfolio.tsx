import React, { useState, useEffect } from 'react';
import { Instagram, X } from 'lucide-react';
import LiteYouTube from '../components/LiteYouTube';
import Seo from '../components/Seo';
import { buildWebPageSchema, canonicalUrl } from '../utils/seo';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { extractYoutubeId } from '../utils/youtube';

interface PortfolioItem {
  id: string;
  imageUrl: string;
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
  'imageUrl' | 'gallery' | 'projectName' | 'description' | 'caption' | 'category' | 'location' | 'year'
>;

interface PortfolioCardProps {
  item: PortfolioItem;
  index: number;
  setCurrentGalleryIndex: React.Dispatch<React.SetStateAction<number>>;
  setSelectedImage: React.Dispatch<React.SetStateAction<SelectedPortfolioImage | null>>;
}

const toSelectedPortfolioImage = (item: PortfolioItem): SelectedPortfolioImage => ({
  imageUrl: item.imageUrl,
  gallery: item.gallery || [],
  projectName: item.projectName,
  description: item.description,
  caption: item.caption,
  category: item.category,
  location: item.location,
  year: item.year,
});

const PortfolioCard = React.memo(function PortfolioCard({
  item,
  index,
  setCurrentGalleryIndex,
  setSelectedImage,
}: PortfolioCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [currentHoverIndex, setCurrentHoverIndex] = useState(0);
  const allImages = React.useMemo(() => [item.imageUrl, ...(item.gallery || [])], [item.gallery, item.imageUrl]);
  const currentImageUrl = allImages[currentHoverIndex] || item.imageUrl;
  const youtubeId = extractYoutubeId(item.youtubeUrl);

  const openImage = React.useCallback(
    (galleryIndex: number) => {
      setCurrentGalleryIndex(galleryIndex);
      setSelectedImage(toSelectedPortfolioImage(item));
    },
    [item, setCurrentGalleryIndex, setSelectedImage],
  );

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setCurrentHoverIndex(0);
      }}
      className="group relative flex flex-col bg-white rounded-2xl overflow-hidden border border-stone-200 hover:border-[#D4AF37]/50 transition-all duration-500 shadow-lg hover:shadow-[#D4AF37]/10"
    >
      <div className="relative overflow-hidden aspect-[4/3] bg-stone-100">
        {(item.category || item.caption) && (
          <div className="absolute top-4 left-4 z-20 bg-white/90 backdrop-blur-md text-[#D4AF37] px-3 py-1.5 rounded-full text-xs font-medium tracking-wider shadow-xl border border-stone-200">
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
              src={currentImageUrl}
              alt={item.projectName || `Çalışma ${index + 1}`}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
              referrerPolicy="no-referrer"
              loading={index < 4 ? "eager" : "lazy"}
            />

            {item.gallery && item.gallery.length > 0 && isHovered && (
              <div className="absolute inset-0 z-10 flex cursor-pointer">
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

            {item.gallery && item.gallery.length > 0 && isHovered && (
              <div className="absolute bottom-0 left-0 right-0 z-20 flex gap-1 p-2">
                {allImages.map((_, imageIndex) => (
                  <div
                    key={imageIndex}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${imageIndex === currentHoverIndex ? 'bg-[#D4AF37]' : 'bg-white/30 backdrop-blur-sm'}`}
                  />
                ))}
              </div>
            )}

            {item.gallery && item.gallery.length > 0 && !isHovered && (
              <div className="absolute top-4 right-4 z-20 bg-black/60 backdrop-blur-md text-white px-2 py-1 rounded text-[10px] font-medium tracking-wider shadow-sm flex items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                {allImages.length}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />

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

      <div className="p-4 relative z-10 flex flex-col justify-between flex-grow">
        <div>
          <h3 className="text-stone-900 text-sm font-serif mb-1 group-hover:text-[#D4AF37] transition-colors duration-300 line-clamp-1">
            {item.projectName || 'Özel Tasarım Proje'}
          </h3>
        </div>

        <div className="flex items-center text-[#D4AF37] text-[9px] font-medium tracking-wider uppercase mt-auto pt-2.5 border-t border-stone-100 gap-1.5">
          <span className="truncate">{item.location || 'Türkiye'}</span>
          {item.year && (
            <>
              <span className="w-1 h-1 shrink-0 rounded-full bg-[#D4AF37]"></span>
              <span className="shrink-0">{item.year}</span>
            </>
          )}
        </div>
      </div>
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
  const seoDescription = 'Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden bazı örnekler.';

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

  return (
    <div className="pt-[calc(var(--app-header-height,5rem)+1rem)] min-h-screen bg-stone-50 transition-colors duration-300">
      <Seo
        title="Çalışmalarımız | ilen Design"
        description={seoDescription}
        ogTitle="Çalışmalarımız | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={canonicalUrl('/calismalarimiz')}
        canonical={canonicalUrl('/calismalarimiz')}
        structuredData={buildWebPageSchema('Çalışmalarımız | ilen Design', seoDescription, '/calismalarimiz', 'CollectionPage')}
      />
      <section className="pt-0 pb-6 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-12">
             <span
              className="text-[#D4AF37] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-3 block"
             >
               İlham Alın
             </span>
             <h1
              className="font-serif text-2xl md:text-4xl lg:text-5xl text-stone-900 mb-4 md:mb-6"
             >
               Mekanlarınıza Değer Katan<br/>Çalışmalarımız
             </h1>
             <div className="h-px w-24 bg-[#D4AF37]/50 mx-auto mb-8"></div>
             <p
              className="text-stone-600 max-w-2xl mx-auto text-lg/relaxed"
             >
               Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden bazı örnekler. 
               Her biri el emeğiyle özenle tasarlandı.
             </p>
          </div>

           {loading ? (
             <div className="text-center text-stone-400 py-12">Yükleniyor...</div>
           ) : loadError ? (
             <div className="mx-auto flex max-w-xl flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white px-6 py-12 text-center shadow-sm">
               <h2 className="mb-3 font-serif text-2xl text-stone-900">Çalışmalar yüklenemedi</h2>
               <p className="mb-6 text-sm leading-relaxed text-stone-500">
                 Bağlantı sırasında bir sorun oluştu. Lütfen tekrar deneyin.
               </p>
               <button
                 type="button"
                 onClick={() => setLoadAttempt((attempt) => attempt + 1)}
                 className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0a261d] px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#D4AF37] transition-colors hover:bg-[#123b2f]"
               >
                 Tekrar Dene
               </button>
             </div>
           ) : portfolioImages.length === 0 ? (
             <div className="text-center text-stone-500 py-12">Henüz çalışma görseli eklenmemiş.</div>
           ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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
          
          <div className="mt-8 md:mt-16 text-center pb-8 border-b border-stone-200">
             <p className="text-stone-600 mb-6">Daha fazla referans görseli ve güncel projelerimiz için sosyal medya hesabımızı takip edebilirsiniz.</p>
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 md:p-12 cursor-zoom-out"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative flex flex-col md:flex-row bg-stone-900 border border-white/10 rounded-2xl overflow-hidden max-w-6xl w-full max-h-[90vh] cursor-default" onClick={e => e.stopPropagation()}>
            <div className="flex-1 bg-black flex flex-col items-center justify-center overflow-hidden relative">
              {selectedImage.gallery && selectedImage.gallery.length > 0 ? (
                <>
                  <div className="w-full h-full flex items-center justify-center relative">
                    <img 
                      src={currentGalleryIndex === 0 ? selectedImage.imageUrl : selectedImage.gallery[currentGalleryIndex - 1]} 
                      className="max-w-full max-h-[60vh] md:max-h-[80vh] object-contain transition-opacity duration-300" 
                      alt={selectedImage.projectName || "Tam Ekran Çalışma"} 
                    />
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentGalleryIndex(prev => prev === 0 ? (selectedImage.gallery?.length || 0) : prev - 1);
                      }}
                      className="absolute left-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm border border-white/10 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                    </button>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentGalleryIndex(prev => prev === (selectedImage.gallery?.length || 0) ? 0 : prev + 1);
                      }}
                      className="absolute right-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-sm border border-white/10 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                    </button>
                  </div>
                  
                  {/* Thumbnail Previews */}
                  <div className="absolute bottom-4 flex gap-2 bg-black/50 p-2 rounded-xl backdrop-blur-md border border-white/10 overflow-x-auto max-w-[90%] hide-scrollbar">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentGalleryIndex(0); }}
                      className={`relative w-12 h-12 shrink-0 rounded overflow-hidden border-2 transition-colors ${currentGalleryIndex === 0 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                    >
                      <img src={selectedImage.imageUrl} className="w-full h-full object-cover" alt="thumb-0" />
                    </button>
                    {selectedImage.gallery.map((gUrl, idx) => (
                      <button 
                        key={idx}
                        onClick={(e) => { e.stopPropagation(); setCurrentGalleryIndex(idx + 1); }}
                        className={`relative w-12 h-12 shrink-0 rounded overflow-hidden border-2 transition-colors ${currentGalleryIndex === idx + 1 ? 'border-[#D4AF37]' : 'border-transparent opacity-50 hover:opacity-100'}`}
                      >
                        <img src={gUrl} className="w-full h-full object-cover" alt={`thumb-${idx+1}`} />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <img 
                  src={selectedImage.imageUrl} 
                  className="max-w-full max-h-[60vh] md:max-h-full object-contain" 
                  alt={selectedImage.projectName || "Tam Ekran Çalışma"} 
                />
              )}
            </div>
            
            {(selectedImage.projectName || selectedImage.description || selectedImage.caption || selectedImage.category || selectedImage.location || selectedImage.year) && (
              <div className="w-full md:w-80 lg:w-[450px] flex flex-col bg-stone-900 border-t md:border-t-0 md:border-l border-white/5 overflow-y-auto overflow-x-hidden max-h-[50vh] md:max-h-[90vh] shrink-0">
                <div className="p-6 md:p-8 flex-1 flex flex-col w-full">
                  <div className="mb-6 w-full">
                    {(selectedImage.category || selectedImage.caption) && (
                      <span className="inline-block bg-[#D4AF37]/10 text-[#D4AF37] px-3 py-1 rounded-sm text-[10px] font-bold tracking-wider uppercase mb-4 break-words">
                        {selectedImage.category || selectedImage.caption}
                      </span>
                    )}
                    {selectedImage.projectName && (
                      <h2 className="text-xl md:text-2xl font-serif text-white mb-2 leading-tight pr-4 break-words whitespace-normal">{selectedImage.projectName}</h2>
                    )}
                    
                    {(selectedImage.location || selectedImage.year) && (
                      <div className="flex flex-wrap items-center text-stone-400 text-xs gap-2 mt-3 font-medium tracking-wide">
                        <span className="break-words max-w-full">{selectedImage.location || 'Türkiye'}</span>
                        {selectedImage.year && (
                          <>
                            <span className="w-1 h-1 shrink-0 rounded-full bg-stone-600"></span>
                            <span className="shrink-0">{selectedImage.year}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedImage.description && (
                    <div className="pt-6 border-t border-white/10 flex-1 w-full">
                      <h3 className="text-[#D4AF37] text-[11px] font-bold mb-4 uppercase tracking-[0.1em]">Proje Detayları</h3>
                      <div className="text-stone-300 leading-7 text-sm whitespace-pre-wrap break-words break-all text-justify font-light w-full max-w-full overflow-hidden">
                        {selectedImage.description}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <button 
              className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors bg-black/20 backdrop-blur-sm p-2 rounded-full border border-white/10 z-10"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImage(null);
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



