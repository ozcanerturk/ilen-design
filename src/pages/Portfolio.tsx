import React, { useState, useEffect } from 'react';
import { Instagram, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../services/firebase';
import LiteYouTube from '../components/LiteYouTube';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Helmet } from 'react-helmet-async';

export default function Portfolio() {
  const [portfolioImages, setPortfolioImages] = useState<{id: string, imageUrl: string, gallery?: string[], projectName?: string, category?: string, location?: string, year?: string, description?: string, caption?: string, order?: number, youtubeUrl?: string}[]>([]);

  const extractYoutubeId = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    return match ? match[1] : null;
  };
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<{imageUrl: string, gallery?: string[], projectName?: string, description?: string, caption?: string, category?: string, location?: string, year?: string} | null>(null);
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [hoverGalleryIndexes, setHoverGalleryIndexes] = useState<{[key: string]: number}>({});

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        const q = query(collection(db, 'portfolio'), orderBy('order', 'asc'));
        const snapshot = await getDocs(q);
        const images: {id: string, imageUrl: string, gallery?: string[], projectName?: string, category?: string, location?: string, year?: string, description?: string, caption?: string, order?: number, youtubeUrl?: string}[] = [];
        snapshot.forEach(doc => {
          const d = doc.data();
          images.push({ 
            id: doc.id, 
            imageUrl: d.imageUrl, 
            gallery: d.gallery || [],
            projectName: d.projectName || '',
            location: d.location || d.clientLocation || '',
            category: d.category || d.caption || '',
            description: d.description || '',
            caption: d.caption || d.category || '', 
            youtubeUrl: d.youtubeUrl || '',
            year: d.year || '',
            order: typeof d.order === 'number' ? d.order : 9999 
          });
        });
        images.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
        setPortfolioImages(images);
      } catch (err) {
        console.error("Portfolyo çekilemedi", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPortfolio();
  }, []);

  return (
    <div className="pt-28 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300">
      <Helmet>
        <title>Çalışmalarımız | ilen Design</title>
        <meta name="description" content="Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden bazı örnekler." />
        <meta property="og:title" content="Çalışmalarımız | ilen Design" />
        <meta property="og:description" content="Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden bazı örnekler." />
      </Helmet>
      <section className="py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-12">
             <motion.span 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[#D4AF37] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-3 block"
             >
               İlham Alın
             </motion.span>
             <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-serif text-4xl md:text-5xl lg:text-6xl text-stone-900 dark:text-white mb-6"
             >
               Mekanlarınıza Değer Katan<br/>Çalışmalarımız
             </motion.h1>
             <div className="h-px w-24 bg-[#D4AF37]/50 mx-auto mb-8"></div>
             <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-stone-600 dark:text-stone-400 max-w-2xl mx-auto text-lg/relaxed"
             >
               Müşterilerimizin alanlarına özel olarak ürettiğimiz ahşap saksı, bahçe çiti ve dekorasyon projelerimizden bazı örnekler. 
               Her biri el emeğiyle özenle tasarlandı.
             </motion.p>
          </div>

           {loading ? (
             <div className="text-center text-stone-400 py-12">Yükleniyor...</div>
           ) : portfolioImages.length === 0 ? (
             <div className="text-center text-stone-500 py-12">Henüz çalışma görseli eklenmemiş.</div>
           ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {portfolioImages.map((img, idx) => {
                   const isHovered = hoveredCardId === img.id;
                   const allImages = [img.imageUrl, ...(img.gallery || [])];
                   const currentHoverIndex = hoverGalleryIndexes[img.id] || 0;
                   const currentImageUrl = allImages[currentHoverIndex];

                   return (
                   <motion.div
                      key={img.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-50px" }}
                      transition={{ duration: 0.5, delay: (idx % 3) * 0.1 }}
                      onMouseEnter={() => setHoveredCardId(img.id)}
                      onMouseLeave={() => {
                        setHoveredCardId(null);
                        // Reset hover index back to 0 when leaving
                        setHoverGalleryIndexes(prev => ({...prev, [img.id]: 0}));
                      }}
                      className="group relative flex flex-col bg-white dark:bg-stone-800/30 rounded-2xl overflow-hidden border border-stone-200 dark:border-white/5 hover:border-[#D4AF37]/50 dark:hover:border-[#D4AF37]/30 transition-all duration-500 shadow-lg hover:shadow-[#D4AF37]/10 dark:hover:shadow-[#D4AF37]/5"
                    >
                      <div className="relative overflow-hidden aspect-[4/3] bg-stone-100 dark:bg-stone-900/50">
                        {/* Kategori/Açıklama Etiketi */}
                        {(img.category || img.caption) && (
                          <div className="absolute top-4 left-4 z-20 bg-white/90 dark:bg-stone-900/80 backdrop-blur-md text-[#D4AF37] px-3 py-1.5 rounded-full text-xs font-medium tracking-wider shadow-xl border border-stone-200 dark:border-white/10">
                            {img.category || img.caption}
                          </div>
                        )}

                        {extractYoutubeId(img.youtubeUrl) ? (
                          <div className="w-full h-full z-10 relative">
                            <LiteYouTube
                              videoId={extractYoutubeId(img.youtubeUrl)!}
                              className="w-full h-full"
                            />
                          </div>
                        ) : (
                          <>
                            <AnimatePresence mode="popLayout">
                              <motion.img 
                                key={currentHoverIndex}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.3 }}
                                src={currentImageUrl} 
                                alt={img.projectName || `Çalışma ${idx+1}`} 
                                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
                                referrerPolicy="no-referrer"
                                loading={idx < 4 ? "eager" : "lazy"}
                              />
                            </AnimatePresence>

                            {/* Hover Navigation Areas */}
                            {img.gallery && img.gallery.length > 0 && isHovered && (
                              <div className="absolute inset-0 z-10 flex cursor-pointer">
                                {allImages.map((_, i) => (
                                  <div 
                                    key={i}
                                    className="flex-1 h-full"
                                    onMouseEnter={() => setHoverGalleryIndexes(prev => ({...prev, [img.id]: i}))}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCurrentGalleryIndex(i);
                                      setSelectedImage({
                                        imageUrl: img.imageUrl,
                                        gallery: img.gallery || [],
                                        projectName: img.projectName,
                                        description: img.description,
                                        caption: img.caption,
                                        category: img.category,
                                        location: img.location,
                                        year: img.year
                                      });
                                    }}
                                  />
                                ))}
                              </div>
                            )}

                            {/* Progress Bars for Multi-image */}
                            {img.gallery && img.gallery.length > 0 && isHovered && (
                              <div className="absolute bottom-0 left-0 right-0 z-20 flex gap-1 p-2">
                                {allImages.map((_, i) => (
                                  <div 
                                    key={i} 
                                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i === currentHoverIndex ? 'bg-[#D4AF37]' : 'bg-white/30 backdrop-blur-sm'}`}
                                  />
                                ))}
                              </div>
                            )}
                            
                            {/* Çoklu resim göstergesi (Sadece hover değilken gösterelim) */}
                            {img.gallery && img.gallery.length > 0 && !isHovered && (
                              <div className="absolute top-4 right-4 z-20 bg-black/60 backdrop-blur-md text-white px-2 py-1 rounded text-[10px] font-medium tracking-wider shadow-sm flex items-center gap-1">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                                {allImages.length}
                              </div>
                            )}

                            {/* Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
                            
                            {/* İncele Butonu */}
                            <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCurrentGalleryIndex(currentHoverIndex);
                                  setSelectedImage({
                                    imageUrl: img.imageUrl,
                                    gallery: img.gallery || [],
                                    projectName: img.projectName,
                                    description: img.description,
                                    caption: img.caption,
                                    category: img.category,
                                    location: img.location,
                                    year: img.year
                                  });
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
                          <h3 className="text-stone-900 dark:text-white text-sm font-serif mb-1 group-hover:text-[#D4AF37] transition-colors duration-300 line-clamp-1">
                            {img.projectName || 'Özel Tasarım Proje'}
                          </h3>
                        </div>
                        
                        {/* Lokasyon + Yıl Bilgisi */}
                        <div className="flex items-center text-[#D4AF37] text-[9px] font-medium tracking-wider uppercase mt-auto pt-2.5 border-t border-stone-100 dark:border-white/5 gap-1.5">
                          <span className="truncate">{img.location || 'Türkiye'}</span>
                          {img.year && (
                            <>
                              <span className="w-1 h-1 shrink-0 rounded-full bg-[#D4AF37]"></span>
                              <span className="shrink-0">{img.year}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </motion.div>
                )})}
             </div>
           )}
          
          <div className="mt-16 text-center pb-8 border-b border-stone-200 dark:border-stone-800">
             <p className="text-stone-600 dark:text-stone-400 mb-6">Daha fazla referans görseli ve güncel projelerimiz için sosyal medya hesabımızı takip edebilirsiniz.</p>
             <a
               href="https://www.instagram.com/ilen.designn/"
               target="_blank"
               rel="noopener noreferrer"
               className="inline-flex items-center gap-2 text-[#D4AF37] border border-[#D4AF37]/30 px-8 py-3.5 rounded-full hover:bg-[#D4AF37] hover:text-white dark:hover:text-stone-900 transition-all font-semibold uppercase tracking-wider text-sm shadow-lg shadow-[#D4AF37]/10"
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
}



