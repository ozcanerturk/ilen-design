import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ShieldCheck, Truck, Package, Phone, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Heart, Minus, Plus, Maximize2, X, TrendingDown } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import ProductCard from '../components/ProductCard';
import LiteYouTube from '../components/LiteYouTube';
import { Product } from '../types';

interface ProductDetailProps {
  products: Product[];
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export default function ProductDetail({ products, addToCart, favorites, toggleFavorite }: ProductDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [activeUrgencyIndex, setActiveUrgencyIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveUrgencyIndex(prev => (prev === 0 ? 1 : 0));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const getDailyRandomNumber = (productId: string, seedSuffix: string, min: number, max: number) => {
    const today = new Date().toISOString().split('T')[0];
    const seedString = `${productId}-${today}-${seedSuffix}`;
    let hash = 0;
    for (let i = 0; i < seedString.length; i++) {
      hash = ((hash << 5) - hash) + seedString.charCodeAt(i);
      hash |= 0;
    }
    const random = Math.abs(hash) / 2147483648;
    return Math.floor(random * (max - min + 1)) + min;
  };

  const viewsCount = product ? getDailyRandomNumber(product.id, 'views', 300, 1000) : 0;
  const inCartCount = product ? getDailyRandomNumber(product.id, 'cart', 100, 150) : 0;

  const changeQuantity = (delta: number) => {
    setQuantity(prev => Math.min(99, Math.max(1, prev + delta)));
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const { scrollLeft, clientWidth } = carouselRef.current;
      const scrollAmount = clientWidth * 0.8; // Scroll 80% of width
      carouselRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    const foundProduct = products.find(p => p.id === id);
    if (foundProduct) {
      setProduct(foundProduct);
      setCurrentImageIndex(0);
      setQuantity(1); // Ürün değişince adeti sıfırla

      // Son Gezilenlere Ekle
      try {
        const saved = localStorage.getItem('recentlyViewed');
        let viewedIds: string[] = saved ? JSON.parse(saved) : [];
        
        // Şimdiki ürünü listeden çıkar (varsa) ve en başa ekle
        viewedIds = viewedIds.filter(vId => vId !== foundProduct.id);
        viewedIds.unshift(foundProduct.id);
        
        // En fazla 10 ürün tutalım
        if (viewedIds.length > 10) {
          viewedIds = viewedIds.slice(0, 10);
        }
        
        localStorage.setItem('recentlyViewed', JSON.stringify(viewedIds));
      } catch (e) {
        console.error("Recently viewed error:", e);
      }

    } else if (products.length > 0) {
      setProduct(null);
    }
  }, [id, products]);

  const extractYoutubeId = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    return match ? match[1] : null;
  };

  const allMedia: { type: 'image' | 'youtube', url: string }[] = [];
  if (product) {
    allMedia.push({ type: 'image', url: product.imageUrl });
    (product.gallery || []).forEach(img => {
      allMedia.push({ type: 'image', url: img });
    });
    if (product.youtubeUrl && product.youtubePosition === 'gallery' && extractYoutubeId(product.youtubeUrl)) {
      allMedia.push({ type: 'youtube', url: product.youtubeUrl });
    }
  }

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % allMedia.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? allMedia.length - 1 : prev - 1));
  };

  if (products.length === 0) {
    return (
      <div className="pt-36 pb-24 min-h-[60vh] bg-stone-50 dark:bg-stone-900 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <div className="w-10 h-10 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-stone-500 dark:text-stone-400 font-medium">Ürün bilgileri yükleniyor...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-36 pb-24 min-h-[60vh] bg-stone-50 dark:bg-stone-900 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <h2 className="font-serif text-3xl text-stone-900 dark:text-white mb-4">Ürün Bulunamadı</h2>
        <p className="text-stone-500 dark:text-stone-400 mb-8">Aradığınız ürün yayından kaldırılmış veya bağlantı hatalı olabilir.</p>
        <button onClick={() => navigate('/urunler')} className="px-6 py-3 bg-[#0A261D] text-white rounded-lg hover:bg-[#c09d2f] transition-colors">
          Tüm Ürünlere Dön
        </button>
      </div>
    );
  }

  const seoTitle = product.seoTitle || `${product.name} | ilen Design`;
  const seoDesc = product.seoDescription || (product.description.length > 150 ? product.description.substring(0, 150) + '...' : product.description);

  return (
    <div className="pt-36 md:pt-40 pb-12 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDesc} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDesc} />
        <meta property="og:image" content={product.imageUrl} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      {/* Fullscreen Image Modal */}
      {isFullscreen && allMedia.length > 0 && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center backdrop-blur-sm transition-opacity duration-300">
          <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/80 to-transparent pointer-events-none z-[105]"></div>
          
          <button 
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 w-12 h-12 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white/90 hover:text-white transition-all z-[110] shadow-xl"
            title="Kapat"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="absolute top-6 left-6 text-white/70 font-sans text-sm tracking-widest z-[110] bg-black/50 px-4 py-2 rounded-full backdrop-blur-sm">
            {currentImageIndex + 1} / {allMedia.length}
          </div>

          {allMedia.length > 1 && (
            <>
              <button 
                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                className="absolute left-4 md:left-10 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[110] shadow-xl"
              >
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                className="absolute right-4 md:right-10 top-1/2 -translate-y-1/2 w-14 h-14 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all z-[110] shadow-xl"
              >
                <ChevronRight className="w-8 h-8" />
              </button>
            </>
          )}

          <div className="relative w-full flex-1 flex items-center justify-center p-4 md:p-12 mb-24" onClick={() => setIsFullscreen(false)}>
            {allMedia[currentImageIndex].type === 'youtube' ? (
              <div className="w-full max-w-3xl aspect-video rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
                <LiteYouTube
                  videoId={extractYoutubeId(allMedia[currentImageIndex].url)!}
                  className="w-full h-full"
                />
              </div>
            ) : (
              <img 
                src={allMedia[currentImageIndex].url} 
                alt={product.name} 
                className="max-w-[85%] max-h-[70vh] md:max-h-[65vh] object-contain select-none drop-shadow-2xl rounded-lg"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
          
          {/* Thumbnails in Fullscreen */}
          {allMedia.length > 1 && (
            <div className="absolute bottom-0 w-full p-6 bg-gradient-to-t from-black via-black/80 to-transparent z-[110] flex flex-col items-center">
              <div className="flex gap-4 overflow-x-auto justify-center pb-2 hide-scrollbar max-w-5xl mx-auto px-4">
                {allMedia.map((media, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`relative w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all duration-300 ${currentImageIndex === idx ? 'border-white opacity-100 scale-110 shadow-[0_0_20px_rgba(255,255,255,0.3)]' : 'border-white/10 opacity-50 hover:opacity-100 hover:scale-105 hover:border-white/30'}`}
                  >
                    {media.type === 'youtube' ? (
                      <div className="w-full h-full bg-stone-900 flex items-center justify-center relative">
                        <img src={`https://img.youtube.com/vi/${extractYoutubeId(media.url)}/default.jpg`} className="w-full h-full object-cover opacity-60" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center shadow-lg backdrop-blur-sm">
                            <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[6px] border-l-white border-b-[4px] border-b-transparent ml-0.5"></div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img src={media.url} alt={`thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb */}
        <nav className="flex text-sm text-stone-500 dark:text-stone-400 mb-6 font-medium">
          <ol className="flex items-center space-x-2 flex-wrap gap-y-1">
            <li className="flex items-center">
              <Link to="/" className="hover:text-[#0A261D] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">Ana Sayfa</Link>
            </li>
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-stone-400 dark:text-stone-500 mx-1" />
              <Link to="/urunler" className="hover:text-[#0A261D] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">Ürünler</Link>
            </li>
            {product.category && (
              <li className="flex items-center">
                <ChevronRight className="w-4 h-4 text-stone-400 dark:text-stone-500 mx-1" />
                <Link to={`/urunler?kategori=${encodeURIComponent(product.category)}`} className="hover:text-[#0A261D] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">
                  {product.category}
                </Link>
              </li>
            )}
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-stone-400 dark:text-stone-500 mx-1" />
              <span className="text-stone-900 dark:text-white truncate max-w-[150px] sm:max-w-[300px]" title={product.name}>
                {product.name}
              </span>
            </li>
          </ol>
        </nav>

        {/* Product Top Section */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 mb-12">
          
          {/* Image */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full lg:w-5/12 mx-auto relative"
          >
            {!(allMedia.length > 0 && allMedia[currentImageIndex].type === 'youtube') && (
              <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 pointer-events-none">
                {product.discount && (
                  <div className="px-3 py-1.5 bg-[#D4AF37] text-[#0A261D] text-xs font-bold uppercase tracking-wider rounded-full shadow-md shadow-[#D4AF37]/20">
                    {product.discount.toLowerCase().includes('indirim') ? product.discount : `${product.discount} İNDİRİM`}
                  </div>
                )}
              </div>
            )}
            <div className="aspect-[4/5] md:aspect-square bg-stone-200 dark:bg-stone-800 rounded-3xl overflow-hidden shadow-2xl border border-stone-100 dark:border-stone-700 relative group">
              {allMedia.length > 0 && allMedia[currentImageIndex].type === 'youtube' ? (
                <LiteYouTube
                  videoId={extractYoutubeId(allMedia[currentImageIndex].url)!}
                  className="absolute inset-0 w-full h-full"
                />
              ) : (
                <>
                  <img 
                    src={allMedia.length > 0 ? allMedia[currentImageIndex].url : ''} 
                    alt={`${product.name} - ${currentImageIndex + 1}`} 
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out cursor-pointer"
                    referrerPolicy="no-referrer"
                    onClick={() => setIsFullscreen(true)}
                  />
                  <button
                    onClick={() => setIsFullscreen(true)}
                    className="absolute top-4 right-4 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0A261D] shadow-md z-20"
                  >
                    <Maximize2 className="w-5 h-5" />
                  </button>
                </>
              )}
              
              {allMedia.length > 1 && (
                <>
                  <button 
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0A261D] shadow-md z-20"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0A261D] shadow-md z-20"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20">
                    {allMedia.map((_, idx) => (
                      <button 
                        key={idx}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all ${currentImageIndex === idx ? 'bg-[#0A261D] w-4' : 'bg-white/60 hover:bg-white'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            
            {/* Küçük Resimler (Thumbnails) */}
            {allMedia.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-2 hide-scrollbar">
                {allMedia.map((media, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${currentImageIndex === idx ? 'border-[#0A261D] opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
                  >
                    {media.type === 'youtube' ? (
                      <div className="w-full h-full bg-stone-800 flex items-center justify-center relative">
                        <img src={`https://img.youtube.com/vi/${extractYoutubeId(media.url)}/default.jpg`} className="w-full h-full object-cover opacity-50" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center shadow-lg">
                            <div className="w-0 h-0 border-t-4 border-t-transparent border-l-[6px] border-l-white border-b-4 border-b-transparent ml-1"></div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <img src={media.url} alt="thumbnail" className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Info */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-full lg:w-7/12 flex flex-col justify-center"
          >
            <span className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-2 block">
              {product.category}
            </span>
            <h1 className="font-sans font-extrabold tracking-tight text-3xl md:text-4xl text-stone-900 dark:text-white mb-2 leading-snug">
              {product.name}
            </h1>
            <div className="flex flex-wrap gap-2 mb-6 pointer-events-none">
              {product.isBestSeller && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-amber-100 text-amber-800 border border-amber-200">
                  Çok Satan
                </span>
              )}
              {product.isNewArrival && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Yeni
                </span>
              )}
              {product.isPriceDropped && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-600 border border-red-500/20">
                  <TrendingDown className="w-3.5 h-3.5" />
                  Fiyatı Düştü
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-stone-200 dark:border-stone-700 relative">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-4">
                  <span className="font-sans font-bold text-3xl text-stone-900 dark:text-white">
                    {product.price.toLocaleString('tr-TR')} TL
                  </span>
                  {product.oldPrice && (
                    <div className="flex items-center gap-3">
                      <span className="font-sans text-stone-400 dark:text-stone-500 text-lg line-through">
                        {product.oldPrice.toLocaleString('tr-TR')} TL
                      </span>
                      <span className="px-3 py-1 bg-green-100 text-green-800 text-sm font-bold rounded-lg whitespace-nowrap">
                        {(product.oldPrice - product.price).toLocaleString('tr-TR')} TL kazanç
                      </span>
                    </div>
                  )}
                </div>
                {product.isLowStock && (
                  <span className="text-red-600 text-sm font-bold animate-pulse mt-1 inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-600"></span>
                    Tükeniyor
                  </span>
                )}
              </div>
            </div>

            {/* Urgency indicators */}
            <div className="mb-6 relative min-h-[24px] flex items-center overflow-hidden">
              <AnimatePresence mode="wait">
                {activeUrgencyIndex === 0 ? (
                  <motion.div
                    key="views"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 absolute left-0 right-0"
                  >
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                    </span>
                    <span className="font-medium">
                      Bu ürünü son 24 saatte <strong className="font-bold text-red-700 dark:text-red-300">{viewsCount}</strong> kişi inceledi.
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="cart"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 absolute left-0 right-0"
                  >
                    <Package className="w-4 h-4 shrink-0" />
                    <span className="font-medium">
                      Şu an <strong className="font-bold text-red-700 dark:text-red-300">{inCartCount}</strong> kişinin sepetinde, tükenmeden al!
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {product.dimensions && (product.dimensions.width || product.dimensions.depth || product.dimensions.height) && (
              <div className="flex flex-wrap gap-3 mb-6">
                {product.dimensions.height && (
                  <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-0.5">Yükseklik</span>
                    <span className="font-bold text-stone-900 dark:text-white text-sm">{product.dimensions.height} cm</span>
                  </div>
                )}
                {product.dimensions.width && (
                  <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-0.5">En</span>
                    <span className="font-bold text-stone-900 dark:text-white text-sm">{product.dimensions.width} cm</span>
                  </div>
                )}
                {product.dimensions.depth && (
                  <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-0.5">Uzunluk</span>
                    <span className="font-bold text-stone-900 dark:text-white text-sm">{product.dimensions.depth} cm</span>
                  </div>
                )}
              </div>
            )}

            <div className="mb-6">
              <p className={`text-stone-600 dark:text-stone-300 text-base leading-relaxed ${!showFullDescription && product.description.length > 200 ? 'line-clamp-3' : ''}`}>
                {product.description}
              </p>
              {product.description.length > 200 && (
                <button
                  onClick={() => setShowFullDescription(!showFullDescription)}
                  className="text-sm font-semibold text-[#0A261D] dark:text-[#D4AF37] hover:opacity-80 mt-2 flex items-center gap-1 focus:outline-none transition-opacity"
                >
                  {showFullDescription ? (
                    <>Daha Az Göster <ChevronUp className="w-4 h-4" /></>
                  ) : (
                    <>Daha Fazla Göster <ChevronDown className="w-4 h-4" /></>
                  )}
                </button>
              )}
            </div>

            {/* Adet Seçici */}
            <div className="flex items-center gap-4 mb-6">
              <span className="text-sm font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">Adet</span>
              <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden bg-stone-50 dark:bg-stone-800">
                <button
                  type="button"
                  onClick={() => changeQuantity(-1)}
                  disabled={quantity <= 1}
                  className="w-11 h-11 flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={e => {
                    const val = parseInt(e.target.value);
                    if (!isNaN(val)) setQuantity(Math.min(99, Math.max(1, val)));
                  }}
                  className="w-14 text-center text-base font-bold text-stone-900 dark:text-white bg-transparent border-none focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => changeQuantity(1)}
                  disabled={quantity >= 99}
                  className="w-11 h-11 flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="mt-auto flex flex-col">
              {quantity > 1 && (
                <div className="text-xs text-stone-500 dark:text-stone-400 font-medium mb-1.5 pl-1">
                  Toplam Tutar: <span className="text-stone-900 dark:text-white font-bold ml-1">{(product.price * quantity).toLocaleString('tr-TR')} TL</span>
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                onClick={() => {
                  for (let i = 0; i < quantity; i++) addToCart(product);
                }}
                className="flex-1 py-4 px-6 bg-[#0A261D] hover:bg-[#D4AF37] hover:text-stone-900 text-white rounded-xl font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-[#0A261D]/10"
              >
                <Package className="w-5 h-5" />
                Sepete Ekle
              </button>
              <button
                onClick={() => toggleFavorite(product.id)}
                className={`py-4 px-5 border rounded-xl transition-all duration-300 flex items-center justify-center ${
                  favorites.includes(product.id)
                  ? 'bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37]'
                  : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-400 hover:text-[#D4AF37] hover:border-[#D4AF37]/50'
                }`}
                title={favorites.includes(product.id) ? "Favorilerden Çıkar" : "Favorilere Ekle"}
              >
                <Heart className={`w-6 h-6 ${favorites.includes(product.id) ? 'fill-current' : ''}`} />
              </button>
                <a
                  href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=${encodeURIComponent(`Merhaba, "${product.name}" ürünü hakkında bilgi almak istiyorum.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-[0.6] py-4 px-6 bg-green-50 text-green-700 border border-green-200 hover:bg-green-600 hover:text-white rounded-xl font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-300"
                >
                  <Phone className="w-5 h-5" />
                  Özel Ölçü
                </a>
              </div>
            </div>

            <p className="text-xs text-stone-400 mt-4 text-center sm:text-left">
              Farklı ebat ve ağaç türü talepleriniz için WhatsApp'tan iletişime geçebilirsiniz.
            </p>
          </motion.div>
        </div>

        {/* Video Section - Tam Genişlik (Container İçi) */}
        {product.youtubeUrl && (!product.youtubePosition || product.youtubePosition === 'description') && extractYoutubeId(product.youtubeUrl) && (
          <section className="w-full mb-12">
            <div className="w-full h-[250px] md:h-[350px] lg:h-[400px] rounded-3xl overflow-hidden shadow-xl border border-stone-100 bg-black">
              <LiteYouTube
                videoId={extractYoutubeId(product.youtubeUrl)!}
                className="w-full h-full"
              />
            </div>
          </section>
        )}

        {/* Detailed Info Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 pt-12 border-t border-stone-200 dark:border-stone-700">
          
          {/* Features */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="bg-white dark:bg-stone-800 p-8 md:p-12 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-700"
          >
            <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-xl flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6 text-[#c09d2f]" />
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-stone-900 dark:text-white mb-4">Kalite ve Dayanıklılık</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300"><strong>2 kat boya</strong> uygulaması ile ahşabın nefes alması kesilmeden renklendirilir.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Dış etkenlere karşı <strong>1 kat koruyucu vernik</strong> uygulanır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">İç yapısında toprağa ve neme karşı koruyan <strong>membran destekli yapı</strong> kullanılır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Dış mekan, <strong>suya ve hava koşullarına (güneş/yağmur) dayanıklıdır.</strong></span>
              </li>
            </ul>
          </motion.div>

          {/* Delivery & Process */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-stone-800 p-8 md:p-12 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-700"
          >
            <div className="w-12 h-12 bg-[#0A261D]/5 dark:bg-[#0A261D]/20 rounded-xl flex items-center justify-center mb-4">
              <Truck className="w-6 h-6 text-[#0A261D] dark:text-[#D4AF37]" />
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-stone-900 dark:text-white mb-4">Teslimat ve Üretim Süreci</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0A261D] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300"><strong>Türkiye'nin her yerine kargo</strong> imkanı bulunmaktadır. Güvenli ambalajlama ile sorunsuz teslimat sağlanır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0A261D] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Stoklu değil, tamamen size özel <strong>sipariş üzerine el işçiliğiyle üretim</strong> yapılır.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0A261D] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Ortalama üretim ve <strong>teslim süresi 3 ila 7 iş günüdür.</strong></span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0A261D] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Özel ölçü taleplerinde termin süresi değişiklik gösterebileceğinden müşteri ile önceden teyit edilir.</span>
              </li>
            </ul>
          </motion.div>

        </div>
        
        {/* Similar Products */}
        <div className="mt-16 pt-12 border-t border-stone-200 dark:border-stone-700">
          <div className="flex flex-col md:flex-row items-center justify-between mb-6">
            <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0">
              <span className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-2 block">
                Benzer Tasarımlar
              </span>
              <h3 className="font-serif text-3xl md:text-4xl text-stone-900 dark:text-white">İlginizi Çekebilecek Ürünler</h3>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => scrollCarousel('left')}
                className="w-12 h-12 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-400 hover:bg-[#0A261D] dark:hover:bg-[#0A261D] hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors shadow-sm"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button 
                onClick={() => scrollCarousel('right')}
                className="w-12 h-12 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-400 hover:bg-[#0A261D] dark:hover:bg-[#0A261D] hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors shadow-sm"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          {/* Custom style for hiding scrollbar added inline for simplicity, or relies on standard classes */}
          <div 
            ref={carouselRef}
            className="flex gap-6 overflow-x-auto pb-8 snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth"
          >
            {products.filter(p => p.id !== product.id).slice(0, 6).map((similarProduct, idx) => (
              <div 
                key={similarProduct.id}
                className="flex-none w-64 md:w-72 snap-start"
              >
                <ProductCard
                  product={similarProduct}
                  addToCart={addToCart}
                  isFavorite={favorites.includes(similarProduct.id)}
                  toggleFavorite={toggleFavorite}
                />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
