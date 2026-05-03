import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Check, ShieldCheck, Truck, Package, Phone, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Heart, Minus, Plus, Maximize2, X, TrendingDown, Percent, Sparkles, Award, Clock } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Seo from '../components/Seo';
import LiteYouTube from '../components/LiteYouTube';
import { Product } from '../types';
import { getResponsiveImageProps, type ResponsiveImageVariant } from '../utils/imageVariants';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';
import { fetchActiveProductById, fetchSimilarProducts } from '../services/productQueries';
import {
  absoluteUrl,
  buildBreadcrumbSchema,
  buildProductStructuredData,
  canonicalUrl,
  getCategoryPath,
  getProductPath,
  truncateSeoDescription,
} from '../utils/seo';

interface ProductDetailProps {
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

type ProductDetailBadge = {
  key: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  imageClassName: string;
  chipClassName: string;
  showIcon?: boolean;
  imageSizeClassName?: string;
};

const ProductDetail = React.memo(function ProductDetail({ addToCart, favorites, toggleFavorite }: ProductDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoadingProduct, setIsLoadingProduct] = useState(true);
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

  useEffect(() => {
    let isMounted = true;
    let cancelSimilarLoad: (() => void) | undefined;

    window.scrollTo(0, 0);

    if (!id) {
      setProduct(null);
      setProducts([]);
      setIsLoadingProduct(false);
      return () => {
        isMounted = false;
      };
    }

    setIsLoadingProduct(true);
    setProduct(null);
    setProducts([]);

    fetchActiveProductById(id)
      .then((foundProduct) => {
        if (!isMounted) return;

        setProduct(foundProduct);
        setCurrentImageIndex(0);
        setQuantity(1);
        setIsLoadingProduct(false);

        if (!foundProduct) return;

        try {
          const saved = localStorage.getItem('recentlyViewed');
          let viewedIds: string[] = saved ? JSON.parse(saved) : [];

          viewedIds = viewedIds.filter(vId => vId !== foundProduct.id);
          viewedIds.unshift(foundProduct.id);

          if (viewedIds.length > 10) {
            viewedIds = viewedIds.slice(0, 10);
          }

          localStorage.setItem('recentlyViewed', JSON.stringify(viewedIds));
        } catch (e) {
          console.error("Recently viewed error:", e);
        }

        cancelSimilarLoad = runAfterCriticalPaint(() => {
          fetchSimilarProducts(foundProduct)
            .then((similarProducts) => {
              if (isMounted) setProducts(similarProducts);
            })
            .catch((err) => {
              console.error('Benzer urunler cekilirken hata:', err);
              if (isMounted) setProducts([]);
            });
        }, 1200);
      })
      .catch((err) => {
        console.error('Urun detay urunleri cekilirken hata:', err);
        if (isMounted) {
          setProduct(null);
          setProducts([]);
          setIsLoadingProduct(false);
        }
      });

    return () => {
      isMounted = false;
      cancelSimilarLoad?.();
    };
  }, [id]);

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


  const extractYoutubeId = (url: string | undefined) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    return match ? match[1] : null;
  };

  const allMedia: { type: 'image' | 'youtube', url: string, variants?: ResponsiveImageVariant[] }[] = [];
  if (product) {
    allMedia.push({ type: 'image', url: product.imageUrl, variants: product.imageVariants });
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

  if (isLoadingProduct) {
    return (
      <div className="pt-36 pb-24 min-h-[60vh] bg-stone-50 dark:bg-stone-900 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <div className="w-10 h-10 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-stone-500 dark:text-stone-400 font-medium">ÃƒÅ“rÃƒÂ¼n bilgileri yÃƒÂ¼kleniyor...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pt-36 pb-24 min-h-[60vh] bg-stone-50 dark:bg-stone-900 transition-colors duration-300 flex flex-col items-center justify-center text-center px-4">
        <h2 className="font-serif text-2xl md:text-3xl text-stone-900 dark:text-white mb-4">ÃƒÅ“rÃƒÂ¼n BulunamadÃ„Â±</h2>
        <p className="text-stone-500 dark:text-stone-400 mb-8">AradÃ„Â±Ã„Å¸Ã„Â±nÃ„Â±z ÃƒÂ¼rÃƒÂ¼n yayÃ„Â±ndan kaldÃ„Â±rÃ„Â±lmÃ„Â±Ã…Å¸ veya baÃ„Å¸lantÃ„Â± hatalÃ„Â± olabilir.</p>
        <button onClick={() => navigate('/urunler')} className="px-6 py-3 bg-[#0a261d] text-white rounded-lg hover:bg-[#c09d2f] transition-colors">
          TÃƒÂ¼m ÃƒÅ“rÃƒÂ¼nlere DÃƒÂ¶n
        </button>
      </div>
    );
  }

  const seoTitle = product.seoTitle || `${product.name} | ilen Design`;
  const seoDesc = product.seoDescription || truncateSeoDescription(product.description);
  const productCanonicalPath = getProductPath(product);
  const productCanonicalUrl = canonicalUrl(productCanonicalPath);
  const productImageAlt = product.seoImageAlt || `${product.name} - ilen Design`;
  const productStructuredData = [
    buildProductStructuredData(product),
    buildBreadcrumbSchema([
      { name: 'Ana Sayfa', path: '/' },
      { name: 'Ürünler', path: '/urunler' },
      ...(product.category ? [{ name: product.category, path: getCategoryPath(product.category) }] : []),
      { name: product.name, path: productCanonicalPath },
    ]),
  ];
  const discountValue = product.discount?.replace(/[^0-9]/g, '');
  const detailBadges = [
    discountValue && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      showIcon: false,
      imageSizeClassName: 'h-8 px-3 text-[11px] tracking-[0.08em]',
      imageClassName: 'bg-gradient-to-r from-[#F6D65B] via-[#D4AF37] to-[#B88A1B] text-[#0A261D] border-[#FFE28A]/80 shadow-[#D4AF37]/30',
      chipClassName: 'bg-[#FFF4C2] text-[#6B4E00] border-[#D4AF37]/35 dark:bg-[#D4AF37]/14 dark:text-[#F6D65B] dark:border-[#D4AF37]/30',
    },
    product.isPriceDropped && {
      key: 'price-dropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      imageClassName: 'bg-emerald-950/90 text-emerald-50 border-emerald-700/50 shadow-emerald-950/20',
      chipClassName: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
    },
    product.isNewArrival && {
      key: 'new-arrival',
      label: 'Yeni',
      icon: Sparkles,
      imageClassName: 'bg-white/90 text-[#0A261D] border-white/80 shadow-black/10 [&_svg]:text-[#D4AF37]',
      chipClassName: 'bg-stone-50 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700 [&_svg]:text-[#D4AF37]',
    },
    product.isBestSeller && {
      key: 'best-seller',
      label: 'Popüler',
      icon: Award,
      imageClassName: 'bg-[#FFF8E1]/92 text-[#0A261D] border-[#D4AF37]/45 shadow-[#D4AF37]/15 [&_svg]:text-[#D4AF37]',
      chipClassName: 'bg-[#FFF8E1] text-[#0A261D] border-[#D4AF37]/35 dark:bg-[#D4AF37]/12 dark:text-[#D4AF37] dark:border-[#D4AF37]/25 [&_svg]:text-[#D4AF37]',
    },
    product.isLowStock && {
      key: 'low-stock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      imageClassName: 'bg-red-600/90 text-white border-red-300/40 shadow-red-900/20',
      chipClassName: 'bg-red-50 text-red-600 border-red-100 dark:bg-red-950/35 dark:text-red-300 dark:border-red-900',
    },
  ].filter(Boolean) as ProductDetailBadge[];
  const imageBadge = detailBadges[0];
  const infoBadges = detailBadges.slice(1);

  return (
    <div className="pt-32 md:pt-40 pb-12 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300">
      <Seo
        title={seoTitle}
        description={seoDesc}
        canonical={productCanonicalUrl}
        robots={product.seoNoIndex ? 'noindex,nofollow,noarchive' : 'index,follow'}
        ogTitle={seoTitle}
        ogDescription={seoDesc}
        ogImage={absoluteUrl(product.imageUrl)}
        ogImageAlt={productImageAlt}
        ogType="product"
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={productCanonicalUrl}
        twitterCard="summary_large_image"
        twitterImageAlt={productImageAlt}
        structuredData={productStructuredData}
      />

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
                {...getResponsiveImageProps(allMedia[currentImageIndex].url, 'product', "max-w-[85%] max-h-[70vh] md:max-h-[65vh] object-contain select-none drop-shadow-2xl rounded-lg", undefined, allMedia[currentImageIndex].variants)}
                alt={productImageAlt} 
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
                      <img {...getResponsiveImageProps(media.url, 'product', "w-full h-full object-cover", undefined, media.variants)} alt={`thumbnail ${idx + 1}`} />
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
              <Link to="/" className="hover:text-[#0a261d] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">Ana Sayfa</Link>
            </li>
            <li className="flex items-center">
              <ChevronRight className="w-4 h-4 text-stone-400 dark:text-stone-500 mx-1" />
              <Link to="/urunler" className="hover:text-[#0a261d] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">ÃƒÅ“rÃƒÂ¼nler</Link>
            </li>
            {product.category && (
              <li className="flex items-center">
                <ChevronRight className="w-4 h-4 text-stone-400 dark:text-stone-500 mx-1" />
                <Link to={getCategoryPath(product.category)} className="hover:text-[#0a261d] dark:hover:text-[#D4AF37] transition-colors whitespace-nowrap">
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
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 mb-12">

          {/* Image */}
          <div
            className="w-full md:w-5/12 lg:w-5/12 mx-auto relative flex-shrink-0"
          >
            {imageBadge && !(allMedia.length > 0 && allMedia[currentImageIndex].type === 'youtube') && (
              <div className="absolute top-4 left-4 z-10 pointer-events-none max-w-[calc(100%-5rem)]">
                {(() => {
                  const BadgeIcon = imageBadge.icon;
                  return (
                    <span className={`inline-flex items-center gap-1 rounded-full border font-black uppercase shadow-md backdrop-blur-md ${imageBadge.imageSizeClassName || 'h-7 px-2.5 text-[10px] tracking-[0.08em]'} ${imageBadge.imageClassName}`}>
                      {imageBadge.showIcon !== false && <BadgeIcon className="h-3.5 w-3.5 shrink-0" />}
                      <span className="leading-none whitespace-nowrap">{imageBadge.label}</span>
                    </span>
                  );
                })()}
              </div>
            )}
            <div className="aspect-square bg-stone-200 dark:bg-stone-800 rounded-3xl overflow-hidden shadow-2xl border border-stone-100 dark:border-stone-700 relative group">
              {allMedia.length > 0 && allMedia[currentImageIndex].type === 'youtube' ? (
                <LiteYouTube
                  videoId={extractYoutubeId(allMedia[currentImageIndex].url)!}
                  className="absolute inset-0 w-full h-full"
                />
              ) : (
                <>
                  <img 
                    {...getResponsiveImageProps(allMedia.length > 0 ? allMedia[currentImageIndex].url : '', 'product', "w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out cursor-pointer", undefined, allMedia[currentImageIndex]?.variants)}
                    alt={`${product.name} - ${currentImageIndex + 1}`} 
                    referrerPolicy="no-referrer"
                    onClick={() => setIsFullscreen(true)}
                  />
                  <button
                    onClick={() => setIsFullscreen(true)}
                    className="absolute top-4 right-4 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] shadow-md z-20"
                  >
                    <Maximize2 className="w-5 h-5" />
                  </button>
                </>
              )}
              
              {allMedia.length > 1 && (
                <>
                  <button 
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] shadow-md z-20"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button 
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 backdrop-blur rounded-full flex items-center justify-center text-stone-800 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white hover:text-[#0a261d] shadow-md z-20"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 z-20">
                    {allMedia.map((_, idx) => (
                      <button 
                        key={idx}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all ${currentImageIndex === idx ? 'bg-[#0a261d] w-4' : 'bg-white/60 hover:bg-white'}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            
            {/* KÃƒÂ¼ÃƒÂ§ÃƒÂ¼k Resimler (Thumbnails) */}
            {allMedia.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-2 hide-scrollbar">
                {allMedia.map((media, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${currentImageIndex === idx ? 'border-[#0a261d] opacity-100' : 'border-transparent opacity-60 hover:opacity-100'}`}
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
                      <img {...getResponsiveImageProps(media.url, 'product', "w-full h-full object-cover", undefined, media.variants)} alt="thumbnail" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div
            className="w-full md:w-7/12 lg:w-7/12 flex flex-col justify-center"
          >
            <span className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-2 block">
              {product.category}
            </span>
            <h1 className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-white mb-2 leading-snug">
              {product.name}
            </h1>
            {infoBadges.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6 pointer-events-none">
                {infoBadges.map((badge) => {
                  const BadgeIcon = badge.icon;
                  return (
                    <span
                      key={badge.key}
                      className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-black uppercase tracking-[0.08em] ${badge.chipClassName}`}
                    >
                      <BadgeIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{badge.label}</span>
                    </span>
                  );
                })}
              </div>
            )}
            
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
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 text-sm font-bold rounded-full whitespace-nowrap border border-emerald-100 dark:border-emerald-900">
                        {(product.oldPrice - product.price).toLocaleString('tr-TR')} TL kazanç
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Urgency indicators */}
            <div className="mb-6 relative min-h-[24px] flex items-center overflow-hidden">
              <>
                {activeUrgencyIndex === 0 ? (
                  <div
                    key="views"
                    className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 absolute left-0 right-0"
                  >
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                    </span>
                    <span className="font-medium">
                      Bu ÃƒÂ¼rÃƒÂ¼nÃƒÂ¼ son 24 saatte <strong className="font-bold text-red-700 dark:text-red-300">{viewsCount}</strong> kiÃ…Å¸i inceledi.
                    </span>
                  </div>
                ) : (
                  <div
                    key="cart"
                    className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 absolute left-0 right-0"
                  >
                    <Package className="w-4 h-4 shrink-0" />
                    <span className="font-medium">
                      Ã…Å¾u an <strong className="font-bold text-red-700 dark:text-red-300">{inCartCount}</strong> kiÃ…Å¸inin sepetinde, tÃƒÂ¼kenmeden al!
                    </span>
                  </div>
                )}
              </>
            </div>

            {product.dimensions && (product.dimensions.width || product.dimensions.depth || product.dimensions.height) && (
              <div className="flex flex-wrap gap-3 mb-6">
                {product.dimensions.height && (
                  <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-widest mb-0.5">YÃƒÂ¼kseklik</span>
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
                  className="text-sm font-semibold text-[#0a261d] dark:text-[#D4AF37] hover:opacity-80 mt-2 flex items-center gap-1 focus:outline-none transition-opacity"
                >
                  {showFullDescription ? (
                    <>Daha Az GÃƒÂ¶ster <ChevronUp className="w-4 h-4" /></>
                  ) : (
                    <>Daha Fazla GÃƒÂ¶ster <ChevronDown className="w-4 h-4" /></>
                  )}
                </button>
              )}
            </div>

            {/* Adet Seçici */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className="text-xs font-black text-stone-500 dark:text-stone-400 uppercase tracking-[0.16em]">Adet</span>
              <div className="flex h-11 items-center border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden bg-white dark:bg-stone-800 shadow-sm">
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
                  className="w-14 text-center text-base font-black text-stone-900 dark:text-white bg-transparent border-x border-stone-100 dark:border-stone-700 focus:outline-none focus:ring-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                <div className="text-xs text-stone-500 dark:text-stone-400 font-medium mb-2 pl-1">
                  Toplam Tutar: <span className="text-stone-900 dark:text-white font-bold ml-1">{(product.price * quantity).toLocaleString('tr-TR')} TL</span>
                </div>
              )}
              <div className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_auto] gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => {
                    for (let i = 0; i < quantity; i++) addToCart(product);
                  }}
                  className="h-12 sm:h-14 w-full bg-[#0a261d] hover:bg-[#D4AF37] hover:text-stone-900 text-white rounded-xl font-black tracking-[0.08em] uppercase flex items-center justify-center gap-2 transition-all duration-300 shadow-lg shadow-[#0a261d]/10 text-xs sm:text-sm active:scale-[0.98]"
                >
                  <Package className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  Sepete Ekle
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  className={`h-12 w-12 sm:h-14 sm:w-14 border rounded-xl transition-all duration-300 flex items-center justify-center shrink-0 active:scale-[0.96] ${
                    favorites.includes(product.id)
                    ? 'bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37]'
                    : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-400 hover:text-[#D4AF37] hover:border-[#D4AF37]/50'
                  }`}
                  title={favorites.includes(product.id) ? "Favorilerden Çıkar" : "Favorilere Ekle"}
                >
                  <Heart className={`w-5 h-5 ${favorites.includes(product.id) ? 'fill-current' : ''}`} />
                </button>
                <a
                  href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=${encodeURIComponent(`Merhaba, "${product.name}" ürünü hakkında bilgi almak istiyorum.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="col-span-2 sm:col-span-1 h-12 sm:h-14 px-4 sm:px-5 bg-green-50 text-green-700 border border-green-200 hover:bg-green-600 hover:text-white rounded-xl font-black tracking-[0.06em] uppercase flex items-center justify-center gap-2 transition-all duration-300 text-xs sm:text-sm shrink-0 active:scale-[0.98]"
                >
                  <Phone className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>Özel Ölçü</span>
                </a>
              </div>
            </div>

            <p className="text-xs text-stone-400 mt-4 text-center sm:text-left">
              Farklı ebat ve ağaç türü talepleriniz için WhatsApp'tan iletişime geçebilirsiniz.
            </p>
          </div>
        </div>

        {/* Video Section - Tam GeniÃ…Å¸lik (Container Ã„Â°ÃƒÂ§i) */}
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
          <div
            className="bg-white dark:bg-stone-800 p-8 md:p-12 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-700"
          >
            <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-xl flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6 text-[#c09d2f]" />
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-stone-900 dark:text-white mb-4">Kalite ve DayanÃ„Â±klÃ„Â±lÃ„Â±k</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300"><strong>2 kat boya</strong> uygulamasÃ„Â± ile ahÃ…Å¸abÃ„Â±n nefes almasÃ„Â± kesilmeden renklendirilir.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">DÃ„Â±Ã…Å¸ etkenlere karÃ…Å¸Ã„Â± <strong>1 kat koruyucu vernik</strong> uygulanÃ„Â±r.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Ã„Â°ÃƒÂ§ yapÃ„Â±sÃ„Â±nda topraÃ„Å¸a ve neme karÃ…Å¸Ã„Â± koruyan <strong>membran destekli yapÃ„Â±</strong> kullanÃ„Â±lÃ„Â±r.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">DÃ„Â±Ã…Å¸ mekan, <strong>suya ve hava koÃ…Å¸ullarÃ„Â±na (gÃƒÂ¼neÃ…Å¸/yaÃ„Å¸mur) dayanÃ„Â±klÃ„Â±dÃ„Â±r.</strong></span>
              </li>
            </ul>
          </div>

          {/* Delivery & Process */}
          <div
            className="bg-white dark:bg-stone-800 p-8 md:p-12 rounded-3xl shadow-sm border border-stone-100 dark:border-stone-700"
          >
            <div className="w-12 h-12 bg-[#0a261d]/5 dark:bg-[#0a261d]/20 rounded-xl flex items-center justify-center mb-4">
              <Truck className="w-6 h-6 text-[#0a261d] dark:text-[#D4AF37]" />
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-stone-900 dark:text-white mb-4">Teslimat ve ÃƒÅ“retim SÃƒÂ¼reci</h3>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0a261d] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300"><strong>TÃƒÂ¼rkiye'nin her yerine kargo</strong> imkanÃ„Â± bulunmaktadÃ„Â±r. GÃƒÂ¼venli ambalajlama ile sorunsuz teslimat saÃ„Å¸lanÃ„Â±r.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0a261d] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Stoklu deÃ„Å¸il, tamamen size ÃƒÂ¶zel <strong>sipariÃ…Å¸ ÃƒÂ¼zerine el iÃ…Å¸ÃƒÂ§iliÃ„Å¸iyle ÃƒÂ¼retim</strong> yapÃ„Â±lÃ„Â±r.</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0a261d] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Ortalama ÃƒÂ¼retim ve <strong>teslim sÃƒÂ¼resi 3 ila 7 iÃ…Å¸ gÃƒÂ¼nÃƒÂ¼dÃƒÂ¼r.</strong></span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-[#0a261d] dark:text-[#D4AF37] shrink-0 mt-0.5" />
                <span className="text-stone-600 dark:text-stone-300">Ãƒâ€“zel ÃƒÂ¶lÃƒÂ§ÃƒÂ¼ taleplerinde termin sÃƒÂ¼resi deÃ„Å¸iÃ…Å¸iklik gÃƒÂ¶sterebileceÃ„Å¸inden mÃƒÂ¼Ã…Å¸teri ile ÃƒÂ¶nceden teyit edilir.</span>
              </li>
            </ul>
          </div>

        </div>
        
        {/* Similar Products */}
        <div className="mt-16 pt-12 border-t border-stone-200 dark:border-stone-700">
          <div className="flex flex-col md:flex-row items-center justify-between mb-6">
            <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0">
              <span className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-2 block">
                Benzer TasarÃ„Â±mlar
              </span>
              <h3 className="font-serif text-2xl md:text-4xl text-stone-900 dark:text-white">Ã„Â°lginizi Ãƒâ€¡ekebilecek ÃƒÅ“rÃƒÂ¼nler</h3>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => scrollCarousel('left')}
                className="w-12 h-12 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-400 hover:bg-[#0a261d] dark:hover:bg-[#0a261d] hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors shadow-sm"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button 
                onClick={() => scrollCarousel('right')}
                className="w-12 h-12 rounded-full border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 flex items-center justify-center text-stone-600 dark:text-stone-400 hover:bg-[#0a261d] dark:hover:bg-[#0a261d] hover:text-[#D4AF37] dark:hover:text-[#D4AF37] transition-colors shadow-sm"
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
                  deferImages
                />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
});

export default ProductDetail;
