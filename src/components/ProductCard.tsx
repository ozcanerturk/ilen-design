import React, { useState, useRef, memo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, TrendingDown, Clock, Percent, Sparkles, Award } from 'lucide-react';
import { Product } from '../types';
import { getResponsiveImageProps } from '../utils/imageVariants';
import { getProductPath } from '../utils/seo';

interface ProductCardProps {
  product: Product;
  addToCart: (product: Product) => void;
  isFavorite?: boolean;
  toggleFavorite?: (id: string) => void;
  deferImages?: boolean;
}

type ProductBadge = {
  key: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  showIcon?: boolean;
  imageSizeClassName?: string;
  imageClassName: string;
  chipClassName: string;
};

const ProductCard = memo(function ProductCard({ product, addToCart, isFavorite = false, toggleFavorite, deferImages = false }: ProductCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const gallery = [product.imageUrl, ...(product.gallery || [])].filter(Boolean);
  const cardRef = useRef<HTMLDivElement>(null);
  const [shouldLoadImages, setShouldLoadImages] = useState(!deferImages);
  const [shouldLoadHoverImage, setShouldLoadHoverImage] = useState(false);
  const discountValue = product.discount?.replace(/[^0-9]/g, '');
  const badgeVisibility = product.cardBadgeVisibility || {};
  const isBadgeVisible = (key: keyof NonNullable<Product['cardBadgeVisibility']>) => badgeVisibility[key] !== false;

  const badges = [
    discountValue && isBadgeVisible('discount') && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      showIcon: false,
      imageSizeClassName: 'h-6 md:h-7 px-2.5 md:px-3 text-[10px] md:text-[11px] tracking-[0.07em]',
      imageClassName: 'bg-gradient-to-r from-[#F6D65B] via-[#D4AF37] to-[#B88A1B] text-[#0A261D] border-[#FFE28A]/80 shadow-[#D4AF37]/30',
      chipClassName: 'bg-[#FFF4C2] text-[#6B4E00] border-[#D4AF37]/35 dark:bg-[#D4AF37]/14 dark:text-[#F6D65B] dark:border-[#D4AF37]/30',
    },
    product.isPriceDropped && isBadgeVisible('priceDropped') && {
      key: 'price-dropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      imageClassName: 'bg-emerald-950/90 text-emerald-50 border-emerald-700/50 shadow-emerald-950/20',
      chipClassName: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-400/10 dark:text-emerald-200 dark:border-emerald-400/25 [&_svg]:dark:text-emerald-300',
    },
    product.isNewArrival && isBadgeVisible('newArrival') && {
      key: 'new-arrival',
      label: 'Yeni',
      icon: Sparkles,
      imageClassName: 'bg-white/90 text-[#0A261D] border-white/80 shadow-black/10 [&_svg]:text-[#D4AF37]',
      chipClassName: 'bg-stone-50 text-stone-600 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700 [&_svg]:text-[#D4AF37]',
    },
    product.isBestSeller && isBadgeVisible('bestSeller') && {
      key: 'best-seller',
      label: 'Çok Satan',
      shortLabel: 'Popüler',
      icon: Award,
      showIcon: false,
      imageClassName: 'bg-[#FFF8E1]/92 text-[#0A261D] border-[#D4AF37]/45 shadow-[#D4AF37]/15 [&_svg]:text-[#D4AF37]',
      chipClassName: 'bg-[#FFF8E1] text-[#0A261D] border-[#D4AF37]/35 dark:bg-[#D4AF37]/12 dark:text-[#D4AF37] dark:border-[#D4AF37]/25 [&_svg]:text-[#D4AF37]',
    },
    product.isLowStock && isBadgeVisible('lowStock') && {
      key: 'low-stock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      imageClassName: 'bg-red-600/90 text-white border-red-300/40 shadow-red-900/20',
      chipClassName: 'bg-red-50 text-red-600 border-red-100 dark:bg-red-950/35 dark:text-red-300 dark:border-red-900',
    },
  ].filter(Boolean) as ProductBadge[];

  const imageBadge = badges[0];
  const detailBadges = badges.slice(1, 4);
  const productPath = getProductPath(product);
  const productImageAlt = product.seoImageAlt || `${product.name} - ilen Design`;

  useEffect(() => {
    if (!deferImages) {
      setShouldLoadImages(true);
      return;
    }

    if (shouldLoadImages) return;
    const el = cardRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadImages(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [deferImages, shouldLoadImages]);

  return (
    <div className="group cursor-pointer bg-white dark:bg-stone-900/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-stone-900/10 hover:-translate-y-1 dark:hover:shadow-[#D4AF37]/10 transition-all duration-300 border border-stone-100 dark:border-stone-800 dark:hover:border-stone-700 flex flex-col h-full">
      <div
        ref={cardRef}
        onMouseEnter={() => {
          if (gallery.length > 1) {
            setShouldLoadHoverImage(true);
            setActiveIndex(1);
          }
        }}
        onMouseLeave={() => setActiveIndex(0)}
        className="relative overflow-hidden bg-stone-100 dark:bg-stone-800 aspect-[5/4]"
      >
        <Link to={productPath} className="relative block w-full h-full">
          {shouldLoadImages ? (
            gallery.slice(0, shouldLoadHoverImage ? 2 : 1).map((imgUrl, i) => (
              <img
                key={i}
                {...getResponsiveImageProps(
                  imgUrl,
                  'product',
                  `absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-out group-hover:scale-[1.035] ${i === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`,
                  undefined,
                  i === 0 ? product.imageVariants : undefined
                )}
                alt={i === 0 ? productImageAlt : `${product.name} - ${i + 1}`}
                width={500}
                height={500}
                referrerPolicy="no-referrer"
                loading={deferImages ? 'lazy' : 'eager'}
                fetchPriority={deferImages ? 'auto' : 'low'}
                decoding="async"
              />
            ))
          ) : (
            <div className="absolute inset-0 bg-stone-100 dark:bg-stone-800" aria-hidden="true" />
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
          className="absolute top-2 right-2 md:top-3 md:right-3 z-30 p-1.5 md:p-2 rounded-full bg-white/90 dark:bg-stone-950/90 backdrop-blur-md shadow-lg hover:bg-white dark:hover:bg-stone-950 hover:scale-110 active:scale-95 transition-all duration-300 group/fav border border-white/70 dark:border-stone-800 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:translate-y-2 md:group-hover:translate-y-0"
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

        {imageBadge && (
          <div className="absolute top-2 left-2 md:top-3 md:left-3 z-20 max-w-[calc(100%-3.25rem)]">
            {(() => {
              const BadgeIcon = imageBadge.icon;
              return (
                <span
                  className={`inline-flex items-center gap-0.5 md:gap-1 rounded-full border font-black uppercase shadow-md backdrop-blur-md ${imageBadge.imageSizeClassName || 'h-5 md:h-6 px-1.5 md:px-2 text-[8px] md:text-[9px] tracking-[0.06em]'} ${imageBadge.imageClassName}`}
                >
                  {imageBadge.showIcon !== false && (
                    <BadgeIcon className="h-2.5 w-2.5 md:h-3 md:w-3 shrink-0" />
                  )}
                  <span className="leading-none whitespace-nowrap sm:hidden">{imageBadge.shortLabel || imageBadge.label}</span>
                  <span className="hidden leading-none whitespace-nowrap sm:inline">{imageBadge.label}</span>
                </span>
              );
            })()}
          </div>
        )}
      </div>

      <div className="p-3 md:p-4 flex flex-1 flex-col gap-2.5 md:gap-3">
        <Link to={productPath}>
          <p className="mb-1 text-[9px] text-stone-400 dark:text-stone-500 uppercase tracking-[0.16em] md:tracking-[0.2em] font-bold font-sans line-clamp-1">{product.category}</p>
          <h3 className="font-sans font-bold text-stone-950 dark:text-stone-100 text-sm md:text-base leading-snug group-hover:text-[#b89223] dark:group-hover:text-[#D4AF37] transition-colors line-clamp-2">
            {product.name}
          </h3>
        </Link>

        {detailBadges.length > 0 && (
          <div className="-mx-0.5 flex min-h-6 gap-1.5 overflow-x-auto px-0.5 pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {detailBadges.map((badge) => {
              const BadgeIcon = badge.icon;
              return (
                <span
                  key={badge.key}
                  className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-[9px] font-black uppercase tracking-[0.06em] ${badge.chipClassName}`}
                >
                  {badge.showIcon !== false && <BadgeIcon className="h-3 w-3 shrink-0" />}
                  <span className="whitespace-nowrap">{badge.shortLabel || badge.label}</span>
                </span>
              );
            })}
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex min-h-9 items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className={`font-sans font-black text-lg md:text-xl tracking-tight ${product.discount || product.oldPrice ? 'text-emerald-900 dark:text-[#F6D65B]' : 'text-stone-950 dark:text-stone-50'}`}>
                  {product.price.toLocaleString('tr-TR')}
                </span>
                <span className={`text-[10px] font-black uppercase ${product.discount || product.oldPrice ? 'text-emerald-700 dark:text-[#D4AF37]' : 'text-stone-700 dark:text-stone-300'}`}>TL</span>
              </div>
              {product.oldPrice && (
                <span className="block text-[10px] md:text-xs text-stone-400 dark:text-stone-500 line-through font-medium">
                  {product.oldPrice.toLocaleString('tr-TR')} TL
                </span>
              )}
            </div>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="hidden sm:inline-flex shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-[10px] font-black text-emerald-700 dark:border-[#D4AF37]/25 dark:bg-[#D4AF37]/12 dark:text-[#F6D65B]">
                Kazanç {Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%
              </span>
            )}
          </div>

          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); }}
            className="w-full h-9 md:h-10 bg-[#0A261D] dark:bg-[#D4AF37] border border-[#0A261D] dark:border-[#D4AF37] text-[#D4AF37] dark:text-[#0A261D] hover:bg-[#123b2f] dark:hover:bg-white hover:border-[#123b2f] dark:hover:border-white rounded-xl font-black transition-all duration-300 text-[10px] md:text-[11px] uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 group/btn shadow-sm hover:shadow-md active:scale-[0.98]"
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
