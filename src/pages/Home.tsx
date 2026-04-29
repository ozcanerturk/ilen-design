import React, { useState, useEffect } from 'react';
import { Percent, ArrowRight, Plus, Minus, Star, Quote, X, ChevronLeft, ChevronRight, Instagram } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../types';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Helmet } from 'react-helmet-async';
import ProductCard from '../components/ProductCard';
import ProductCarousel from '../components/ProductCarousel';
import LiteYouTube from '../components/LiteYouTube';

interface HomeProps {
  products: Product[];
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const BannerImageSlider = React.memo(({ banner, idx }: { banner: any, idx: number }) => {
  const images = [banner.imageUrl, ...(banner.gallery || [])].filter(Boolean);
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev: number) => (prev + 1) % images.length);
    }, 4000); // 4 saniyede bir değişsin
    return () => clearInterval(interval);
  }, [images.length]);

  if (images.length <= 1) {
    return (
      <img
        src={images[0] || ''}
        alt={banner.title}
        className="absolute inset-0 w-full h-full object-cover transform transition-transform duration-[10s] ease-out"
        loading={idx === 0 ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full">
      {images.map((img, i) => (
        <img
          key={i}
          src={img}
          alt={banner.title}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-out transform ${i === currentIdx ? 'opacity-100 z-0' : 'opacity-0 -z-10'}`}
          loading={idx === 0 && i === 0 ? "eager" : "lazy"}
          decoding="async"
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

export default function Home({ products, addToCart, favorites, toggleFavorite }: HomeProps) {
  // Top deals (Discounts > 20%)
  const deals = React.useMemo(() => products.filter(p => {
    if (!p.discount) return false;
    const discountVal = parseInt(p.discount.replace(/[^0-9]/g, ''));
    return discountVal > 0;
  }).slice(0, 8), [products]);

  const bestSellers = React.useMemo(() => products.filter(p => p.isBestSeller).slice(0, 8), [products]);
  const newArrivals = React.useMemo(() => products.filter(p => p.isNewArrival).slice(0, 8), [products]);

  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [faqs, setFaqs] = useState<{ id: string, question: string, answer: string, order: number }[]>([]);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const [heroBanners, setHeroBanners] = useState<{ id: string, imageUrl: string, gallery?: string[], title: string, subtitle: string, badge?: string, link: string, youtubeUrl?: string, order?: number, type?: 'image'|'video'|'text', textAlign?: 'left'|'center'|'right', textPosition?: 'top'|'center'|'bottom', textSize?: string, subtitleSize?: string, bgColor?: string, textColor?: string, width?: string }[]>([]);
  const [testimonials, setTestimonials] = useState<{ id: string, name: string, role: string, comment: string, rating: number, order: number }[]>([]);
  const [showAllTestimonials, setShowAllTestimonials] = useState(false);

  const extractYoutubeId = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    return match ? match[1] : null;
  };
  const [stories, setStories] = useState<any[]>([]);
  const [activeStory, setActiveStory] = useState<number | null>(null);
  const [activeStoryItem, setActiveStoryItem] = useState<number>(0);

  const handleNextStoryItem = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (activeStory === null) return;
    const story = stories[activeStory];
    const itemsCount = story.items && story.items.length > 0 ? story.items.length : 1;
    if (activeStoryItem < itemsCount - 1) {
      setActiveStoryItem(prev => prev + 1);
    } else if (activeStory < stories.length - 1) {
      setActiveStory(activeStory + 1);
      setActiveStoryItem(0);
    } else {
      setActiveStory(null);
    }
  };

  const handlePrevStoryItem = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (activeStory === null) return;
    if (activeStoryItem > 0) {
      setActiveStoryItem(prev => prev - 1);
    } else if (activeStory > 0) {
      const prevStory = stories[activeStory - 1];
      const prevItemsCount = prevStory.items && prevStory.items.length > 0 ? prevStory.items.length : 1;
      setActiveStory(activeStory - 1);
      setActiveStoryItem(prevItemsCount - 1);
    }
  };

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'faqs'), (snapshot) => {
      const items: { id: string, question: string, answer: string, order: number }[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as any);
      });
      items.sort((a, b) => a.order - b.order);
      setFaqs(items);
    });

    const unsubHero = onSnapshot(collection(db, 'heroBanners'), (snapshot) => {
      const items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setHeroBanners(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    });

    const unsubTestimonials = onSnapshot(collection(db, 'testimonials'), (snapshot) => {
      const items: any[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() });
      });
      setTestimonials(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    });

    const unsubStories = onSnapshot(collection(db, 'stories'), (snapshot) => {
      const items: any[] = [];
      snapshot.forEach(doc => items.push({ id: doc.id, ...doc.data() }));
      setStories(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
    });

    return () => {
      unsub();
      unsubHero();
      unsubTestimonials();
      unsubStories();
    };
  }, []);



  return (
    <>
      <Helmet>
        <title>ilen Design | Doğal Dokunuş, Özgün Tasarım</title>
        <meta name="description" content="Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri." />
        <meta property="og:title" content="ilen Design | Doğal Dokunuş, Özgün Tasarım" />
        <meta property="og:description" content="Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri." />
      </Helmet>

      {/* Story Viewer Modal */}
      <AnimatePresence>
        {activeStory !== null && stories.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center"
            onClick={() => setActiveStory(null)}
          >
            <button
              onClick={() => setActiveStory(null)}
              className="absolute top-4 right-4 text-white/80 hover:text-white p-2 z-10"
            >
              <X className="w-7 h-7" />
            </button>
            
            <button
              onClick={handlePrevStoryItem}
              className={`absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-10 ${activeStory === 0 && activeStoryItem === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
              disabled={activeStory === 0 && activeStoryItem === 0}
            >
              <ChevronLeft className="w-7 h-7" />
            </button>

            <button
              onClick={handleNextStoryItem}
              className={`absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-2 bg-white/10 rounded-full z-10`}
            >
              <ChevronRight className="w-7 h-7" />
            </button>

            <div className="flex flex-col items-center justify-center max-w-lg w-full h-full max-h-[90vh] px-4">
              <motion.div
                key={`${activeStory}-${activeStoryItem}`}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative flex-1 min-h-0 w-full rounded-3xl overflow-hidden shadow-2xl bg-stone-900"
                onClick={(e) => { e.stopPropagation(); handleNextStoryItem(); }}
              >
                {(() => {
                  const currentStory = stories[activeStory];
                  let type = 'image';
                  let src = currentStory.imageUrl;

                  if (currentStory.items && currentStory.items.length > 0) {
                    const item = currentStory.items[activeStoryItem];
                    if (item) {
                      type = item.type;
                      src = item.url;
                    }
                  }

                  if (type === 'video') {
                    return (
                      <video
                        src={src}
                        autoPlay
                        playsInline
                        muted={false}
                        controls
                        className="w-full h-full object-contain bg-black"
                      />
                    );
                  } else if (type === 'youtube') {
                    const videoId = src.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                    return videoId ? (
                      <div className="w-full h-full flex items-center justify-center bg-black" onClick={e => e.stopPropagation()}>
                        <iframe
                          className="w-full aspect-video"
                          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                          title="YouTube video player"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        ></iframe>
                      </div>
                    ) : null;
                  } else {
                    return (
                      <img
                        src={src}
                        alt={currentStory.title || 'Hikaye'}
                        className="w-full h-full object-contain bg-black"
                        referrerPolicy="no-referrer"
                      />
                    );
                  }
                })()}

                <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent flex flex-col gap-2 pointer-events-none">
                  <div className="flex gap-1">
                    {(() => {
                      const currentStory = stories[activeStory];
                      const itemsCount = currentStory.items && currentStory.items.length > 0 ? currentStory.items.length : 1;
                      return Array.from({ length: itemsCount }).map((_, i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full ${i === activeStoryItem ? 'bg-white' : 'bg-white/30'}`} />
                      ));
                    })()}
                  </div>
                </div>

                {stories[activeStory].title && (
                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                    <p className="text-white font-bold text-lg text-center">{stories[activeStory].title}</p>
                  </div>
                )}
              </motion.div>

              {/* Alttaki küçük galeri (Eğer 1'den fazla item varsa göster) */}
              {stories[activeStory].items && stories[activeStory].items.length > 1 && (
                <div className="mt-4 w-full overflow-x-auto flex gap-2 justify-center pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onClick={e => e.stopPropagation()}>
                  {stories[activeStory].items.map((item: any, i: number) => {
                    let thumbSrc = item.url;
                    if (item.type === 'youtube') {
                      const videoId = item.url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/)?.[1];
                      if (videoId) thumbSrc = `https://img.youtube.com/vi/${videoId}/default.jpg`;
                    }

                    return (
                      <button
                        key={i}
                        onClick={() => setActiveStoryItem(i)}
                        className={`relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${activeStoryItem === i ? 'border-[#D4AF37] scale-110' : 'border-transparent opacity-60 hover:opacity-100'}`}
                      >
                        {item.type === 'video' ? (
                          <video src={item.url} className="w-full h-full object-cover" />
                        ) : (
                          <img src={thumbSrc} className="w-full h-full object-cover" alt="thumb" referrerPolicy="no-referrer" />
                        )}
                        {(item.type === 'video' || item.type === 'youtube') && (
                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                            <div className="w-0 h-0 border-t-4 border-t-transparent border-l-[6px] border-l-white border-b-4 border-b-transparent ml-0.5"></div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ürün Hikayeleri (Stories) */}
      {stories.length > 0 && (
        <div className="pt-[132px] lg:pt-[140px] bg-white dark:bg-stone-900 border-b border-stone-100 dark:border-stone-800 transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6 overflow-x-auto px-1 py-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {stories.map((story, idx) => (
                <motion.button
                  key={story.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.05, duration: 0.3 }}
                  onClick={() => { setActiveStory(idx); setActiveStoryItem(0); }}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0 group hover:scale-105 transition-transform duration-300 origin-bottom"
                >
                  <div className="p-[3px] rounded-full bg-gradient-to-tr from-[#D4AF37] via-amber-400 to-[#0A261D] dark:from-[#D4AF37] dark:to-[#0A261D] shadow-sm group-hover:shadow-[0_0_14px_rgba(212,175,55,0.55)] transition-shadow duration-300">
                    <div className="p-[3px] bg-white dark:bg-stone-900 rounded-full flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center bg-stone-100 dark:bg-stone-800">
                        {story.thumbnailUrl || story.imageUrl || (story.items && story.items.length > 0 && story.items[0].type === 'image' && story.items[0].url) ? (
                          <img
                            src={story.thumbnailUrl || story.imageUrl || (story.items && story.items[0].url)}
                            alt={story.title || 'Hikaye'}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (story.items && story.items.length > 0 && story.items[0].type === 'video' ? (
                          <video src={story.items[0].url} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-stone-200 dark:bg-stone-700"></div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 group-hover:text-[#c09d2f] dark:group-hover:text-[#D4AF37] transition-colors text-center w-16 truncate leading-none">
                    {story.title || 'İsimsiz'}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Hero Section (Banners) */}
      <header className={`${stories.length > 0 ? 'pt-6' : 'pt-[144px] lg:pt-[152px]'} pb-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full`}>
        <div className="flex flex-wrap lg:flex-nowrap gap-3 lg:h-[560px]">
          {heroBanners.map((banner, idx) => {
            const isFirst = idx === 0 && heroBanners.length > 1; // Make first banner larger if there are multiple
            
            let widthClass = isFirst ? 'flex-[2] lg:w-auto w-full' : 'flex-1 lg:w-auto w-full';
            if (banner.width && banner.width !== 'auto') {
              if (banner.width === '1/4') widthClass = 'lg:w-[25%] lg:flex-none w-full';
              else if (banner.width === '1/3') widthClass = 'lg:w-[33.333333%] lg:flex-none w-full';
              else if (banner.width === '1/2') widthClass = 'lg:w-[50%] lg:flex-none w-full';
              else if (banner.width === '2/3') widthClass = 'lg:w-[66.666667%] lg:flex-none w-full';
              else if (banner.width === '3/4') widthClass = 'lg:w-[75%] lg:flex-none w-full';
              else if (banner.width === 'full') widthClass = 'w-full lg:flex-none';
            }

            return (
              <Link 
                key={banner.id} 
                to={banner.link || "/urunler"} 
                className={`relative rounded-2xl overflow-hidden group block shadow-lg ${widthClass} ${isFirst ? 'h-[400px] lg:h-full' : 'h-[350px] lg:h-full'} min-w-[280px]`}
                style={banner.type === 'text' ? { 
                  backgroundColor: banner.imageUrl ? 'transparent' : (banner.bgColor || '#0A261D'),
                  backgroundImage: banner.imageUrl ? `url("${banner.imageUrl}")` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                } : {}}
              >
                {(banner.type === 'video' || (banner.type !== 'text' && extractYoutubeId(banner.youtubeUrl))) ? (
                  <LiteYouTube 
                    videoId={extractYoutubeId(banner.youtubeUrl)!} 
                    title={banner.title || "Banner Video"} 
                    className="absolute inset-0 w-full h-full pointer-events-auto"
                  />
                ) : banner.type === 'text' ? (
                  null
                ) : (
                  <BannerImageSlider banner={banner} idx={idx} />
                )}
                {(banner.title || banner.subtitle || banner.badge || banner.link) && (
                  <>
                    {banner.type !== 'text' && <div className="absolute inset-0 bg-gradient-to-t from-stone-900/90 via-stone-900/30 to-transparent pointer-events-none"></div>}
                    <div className={`absolute inset-0 p-6 md:p-10 flex flex-col pointer-events-none ${banner.textPosition === 'top' ? 'justify-start' : banner.textPosition === 'bottom' ? 'justify-end' : 'justify-center'} ${banner.type === 'text' ? (banner.textAlign === 'center' ? 'items-center text-center' : banner.textAlign === 'right' ? 'items-end text-right' : 'items-start text-left') : (banner.textAlign === 'center' ? 'items-center text-center' : banner.textAlign === 'right' ? 'items-end text-right' : 'items-start text-left')}`}>
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }} 
                        animate={{ opacity: 1, y: 0 }} 
                        transition={{ delay: 0.1 + (idx * 0.1) }}
                        className={`max-w-2xl w-full ${banner.type !== 'text' ? 'bg-black/30 backdrop-blur-md p-6 md:p-8 rounded-2xl border border-white/20 shadow-2xl' : ''}`}
                      >
                        {banner.title && (
                          <h2 
                            style={banner.type === 'text' ? { 
                              color: banner.textColor || '#FFFFFF',
                              fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `${banner.textSize}px` : undefined
                            } : {
                              fontSize: (!isNaN(Number(banner.textSize)) && banner.textSize) ? `${banner.textSize}px` : undefined
                            }}
                            className={`font-sans font-extrabold tracking-tight text-white mb-3 leading-tight drop-shadow-xl whitespace-pre-line break-words ${
                              (!isNaN(Number(banner.textSize)) && banner.textSize) ? '' : (
                                banner.type === 'text' ? (
                                  banner.textSize === 'xl' ? 'text-4xl md:text-6xl lg:text-7xl' :
                                  banner.textSize === 'large' ? 'text-3xl md:text-5xl lg:text-6xl' :
                                  banner.textSize === 'small' ? 'text-2xl md:text-3xl' :
                                  'text-3xl md:text-4xl lg:text-5xl'
                                ) : (
                                  isFirst ? 'text-4xl md:text-5xl lg:text-6xl' : 'text-3xl md:text-4xl'
                                )
                              )
                            }`}
                          >
                            {banner.title}
                          </h2>
                        )}
                        {banner.subtitle && (
                          <p 
                            style={banner.type === 'text' ? { 
                              color: banner.textColor || '#FFFFFF', 
                              opacity: 0.95,
                              fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `${banner.subtitleSize}px` : undefined
                            } : {
                              fontSize: (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? `${banner.subtitleSize}px` : undefined
                            }}
                            className={`font-sans text-stone-100 font-medium drop-shadow-lg mb-6 break-words ${
                              (!isNaN(Number(banner.subtitleSize)) && banner.subtitleSize) ? '' : (
                                banner.type === 'text' ? (
                                  banner.textSize === 'xl' || banner.textSize === 'large' ? 'text-lg md:text-xl' : 'text-base md:text-lg'
                                ) : (
                                  isFirst ? 'text-base md:text-lg max-w-lg hidden md:block' : 'text-sm md:text-base line-clamp-2'
                                )
                              )
                            }`}
                          >
                            {banner.subtitle}
                          </p>
                        )}
                        {banner.link && (
                          <div 
                            style={banner.type === 'text' ? { backgroundColor: banner.textColor || '#FFFFFF', color: banner.bgColor || '#0A261D' } : {}}
                            className={`inline-flex items-center justify-center px-6 py-3 text-sm font-bold tracking-wider uppercase rounded-full pointer-events-auto transition-all duration-300 shadow-xl ${
                              banner.type !== 'text' ? 'bg-white text-stone-900 hover:bg-[#D4AF37] hover:text-white' : 'hover:opacity-90'
                            }`}
                          >
                            Hemen İncele <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                          </div>
                        )}
                      </motion.div>
                    </div>
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </header>

      {/* Fırsatlar (Deals Section) */}
      <section className="py-6 md:py-10 bg-stone-100 dark:bg-stone-800/50 overflow-hidden transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-6 md:mb-8 text-center md:text-left gap-4 md:gap-0">
            <div className="flex flex-col items-center md:items-start">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#D4AF37] to-[#F1C40F] text-[#0A261D] rounded-full text-xs font-extrabold uppercase tracking-widest mb-3 shadow-lg shadow-[#D4AF37]/40 border border-[#D4AF37] relative">
                <Percent className="w-4 h-4 animate-pulse text-[#0A261D]" /> <span>En Büyük İndirimler</span>
              </div>
              <h2 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">Ayın Fırsatları</h2>
            </div>
            <Link
              to="/urunler?kategori=indirimli"
              className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0A261D] dark:hover:text-white transition-colors"
            >
              Tümünü Gör <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductCarousel
            products={deals}
            addToCart={addToCart}
            favorites={favorites}
            toggleFavorite={toggleFavorite}
            seeAllLink="/urunler?kategori=indirimli"
            seeAllLabel="Tüm Fırsatları Gör"
            keyPrefix="deal"
          />
        </div>
      </section>

      {/* En Çok Satanlar (Best Sellers) */}
      <section className="py-6 md:py-10 bg-white dark:bg-stone-900 overflow-hidden transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-6 md:mb-8 text-center md:text-left gap-4 md:gap-0">
            <div className="flex flex-col items-center md:items-start">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4AF37]/10 text-[#c09d2f] dark:text-[#D4AF37] rounded-full text-xs font-bold uppercase tracking-wider mb-2 shadow-sm border border-[#D4AF37]/20">
                Popüler
              </div>
              <h2 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">En Çok Satanlar</h2>
            </div>
            <Link
              to="/urunler"
              className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0A261D] dark:hover:text-white transition-colors"
            >
              Tüm Ürünler <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductCarousel
            products={bestSellers}
            addToCart={addToCart}
            favorites={favorites}
            toggleFavorite={toggleFavorite}
            seeAllLink="/urunler"
            seeAllLabel="Tüm Ürünleri Gör"
            keyPrefix="best"
          />
        </div>
      </section>

      {/* Yeni Gelenler (New Arrivals) */}
      <section className="py-6 md:py-10 bg-stone-50 dark:bg-stone-900/50 overflow-hidden transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-6 md:mb-8 text-center md:text-left gap-4 md:gap-0">
            <div className="flex flex-col items-center md:items-start">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0A261D]/10 dark:bg-[#D4AF37]/10 text-[#0A261D] dark:text-[#D4AF37] rounded-full text-xs font-bold uppercase tracking-wider mb-2 shadow-sm border border-[#0A261D]/20 dark:border-[#D4AF37]/20">
                Yeni
              </div>
              <h2 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">Yeni Gelenler</h2>
            </div>
            <Link
              to="/urunler"
              className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0A261D] dark:hover:text-white transition-colors"
            >
              Tüm Ürünler <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <ProductCarousel
            products={newArrivals}
            addToCart={addToCart}
            favorites={favorites}
            toggleFavorite={toggleFavorite}
            seeAllLink="/urunler"
            seeAllLabel="Tüm Ürünleri Gör"
            keyPrefix="new"
          />
        </div>
      </section>

      {/* Explore Everything Banner */}
      <section className="bg-stone-50 dark:bg-stone-800 py-12 border-t border-stone-200 dark:border-stone-700 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 mb-4">Ahşabın En Doğal Haliyle Tanışın</h2>
            <div className="h-px w-24 bg-[#D4AF37] mx-auto mb-6"></div>
            <p className="text-stone-500 dark:text-stone-300 max-w-2xl mx-auto mb-10 text-lg">
              Saksılardan bahçe çitlerine kadar yaşam alanlarınıza değer katan, %100 el işçiliğiyle hazırladığımız tüm tasarımlarımızı keşfedin.
            </p>
            <Link
              to="/urunler"
              className="inline-flex items-center justify-center px-10 py-4 text-sm font-semibold tracking-wider uppercase rounded-full text-white bg-[#0A261D] hover:bg-[#D4AF37] hover:text-stone-900 shadow-xl transition-all duration-300"
            >
              Tüm Ürünleri İncele
            </Link>
          </div>
        </div>
      </section>

      {/* Müşterilerimiz Ne Diyor? (Testimonials) */}
      <section className="py-12 md:py-16 bg-stone-50 dark:bg-stone-900 overflow-hidden transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 md:mb-12">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-[#c09d2f] dark:text-[#D4AF37] font-sans font-bold uppercase tracking-[0.3em] text-[10px] md:text-xs mb-2 block"
            >
              Deneyimler
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 mb-6"
            >
              Müşterilerimiz Ne Diyor?
            </motion.h2>
            <div className="h-px w-24 bg-[#D4AF37] mx-auto"></div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 md:gap-8">
            {(showAllTestimonials ? testimonials : testimonials.slice(0, 8)).map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (idx % 8) * 0.1 }}
                className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.5rem)] bg-white dark:bg-stone-800 p-6 md:p-8 rounded-3xl shadow-sm hover:shadow-xl transition-all duration-500 border border-stone-100 dark:border-stone-700 flex flex-col relative group"
              >
                <div className="absolute top-6 right-6 text-stone-100 dark:text-stone-700 group-hover:text-[#D4AF37]/20 transition-colors duration-500">
                  <Quote className="w-10 h-10 md:w-12 md:h-12" />
                </div>

                <div className="flex gap-1 mb-4">
                  {[...Array(item.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
                  ))}
                </div>

                <p className="text-stone-600 dark:text-stone-300 font-sans italic leading-relaxed mb-6 relative z-10 text-sm md:text-base">
                  "{item.comment}"
                </p>

                <div className="mt-auto pt-4 border-t border-stone-50 dark:border-stone-700">
                  <h4 className="font-sans font-bold text-stone-900 dark:text-stone-100 text-sm md:text-base">{item.name}</h4>
                  <p className="text-xs text-stone-400 dark:text-stone-500 uppercase tracking-widest mt-0.5">{item.role}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {testimonials.length > 8 && (
            <div className="mt-10 text-center">
              <button
                onClick={() => setShowAllTestimonials(!showAllTestimonials)}
                className="inline-flex items-center justify-center px-8 py-3 text-sm font-semibold tracking-wider uppercase rounded-full text-[#0A261D] dark:text-[#D4AF37] bg-white dark:bg-stone-800 border border-[#0A261D] dark:border-[#D4AF37] hover:bg-[#0A261D] hover:text-white dark:hover:bg-[#D4AF37] dark:hover:text-[#0A261D] transition-all duration-300 shadow-sm"
              >
                {showAllTestimonials ? 'Daha Az Göster' : 'Daha Fazla Göster'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Sıkça Sorulan Sorular (FAQ) */}
      <section className="py-10 md:py-12 bg-white dark:bg-stone-900 border-t border-stone-100 dark:border-stone-800 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-stone-100 mb-4 drop-shadow-sm">Sıkça Sorulan Sorular</h2>
            <div className="h-px w-24 bg-[#D4AF37] mx-auto mb-4"></div>
            <p className="text-stone-500 dark:text-stone-400 font-sans md:text-lg">
              Aklınıza takılan soruların yanıtlarını sizin için derledik.
            </p>
          </div>

          <div className="space-y-4">
            {(showAllFaqs ? faqs : faqs.slice(0, 4)).map((faq, index) => (
              <div
                key={faq.id}
                className={`border border-stone-200 dark:border-stone-700 rounded-2xl overflow-hidden transition-all duration-300 ${openFaq === index ? 'bg-stone-50 dark:bg-stone-800 shadow-md border-[#D4AF37]/50 dark:border-[#D4AF37]/50' : 'bg-white dark:bg-stone-800/50 hover:border-stone-300 dark:hover:border-stone-600'}`}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="w-full px-6 py-6 flex items-center justify-between focus:outline-none"
                >
                  <span className={`font-sans text-left font-semibold text-lg transition-colors ${openFaq === index ? 'text-[#0A261D] dark:text-[#D4AF37]' : 'text-stone-800 dark:text-stone-200'}`}>
                    {faq.question}
                  </span>
                  <div className={`flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full border transition-colors ${openFaq === index ? 'bg-[#0A261D] text-white border-[#0A261D] dark:bg-[#D4AF37] dark:text-[#0A261D] dark:border-[#D4AF37]' : 'bg-white dark:bg-stone-800 text-stone-400 border-stone-200 dark:border-stone-700'}`}>
                    {openFaq === index ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </div>
                </button>
                <AnimatePresence>
                  {openFaq === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                      <div className="px-6 pb-6 text-stone-600 dark:text-stone-400 leading-relaxed font-sans border-t border-stone-200/60 dark:border-stone-700/60 pt-4">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          {faqs.length > 4 && (
            <div className="mt-10 text-center">
              <button
                onClick={() => setShowAllFaqs(!showAllFaqs)}
                className="inline-flex items-center justify-center px-8 py-3 text-sm font-semibold tracking-wider uppercase rounded-full text-[#0A261D] dark:text-[#D4AF37] bg-white dark:bg-stone-800 border border-[#0A261D] dark:border-[#D4AF37] hover:bg-[#0A261D] hover:text-white dark:hover:bg-[#D4AF37] dark:hover:text-[#0A261D] transition-all duration-300 shadow-sm"
              >
                {showAllFaqs ? 'Daha Az Göster' : 'Tüm Soruları Gör'}
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
