import React, { useState, useRef, memo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShoppingBag, Heart, TrendingDown, Clock } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  addToCart: (product: Product) => void;
  isFavorite?: boolean;
  toggleFavorite?: (id: string) => void;
}

const ProductCard = memo(function ProductCard({ product, addToCart, isFavorite = false, toggleFavorite }: ProductCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const gallery = [product.imageUrl, ...(product.gallery || [])].filter(Boolean);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || gallery.length <= 1) return;
    
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    
    const index = Math.floor((x / width) * gallery.length);
    if (index >= 0 && index < gallery.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  }, [activeIndex, gallery.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "100px" }}
      className="group bg-white dark:bg-stone-800/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 dark:hover:shadow-[#D4AF37]/10 transition-all duration-300 border border-stone-100 dark:border-stone-700 dark:hover:border-stone-600 flex flex-col h-full"
    >
      <div 
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setActiveIndex(0)}
        className="relative aspect-[5/4] overflow-hidden bg-stone-100 dark:bg-stone-800"
      >
        <Link to={`/urun/${product.id}`} className="relative block w-full h-full">
          {gallery.map((imgUrl, i) => (
            <img
              key={i}
              src={imgUrl}
              alt={`${product.name} - ${i + 1}`}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ease-in-out ${i === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
              loading={i === 0 ? "lazy" : undefined}
              referrerPolicy="no-referrer"
              decoding="async"
            />
          ))}
        </Link>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (toggleFavorite) {
              toggleFavorite(product.id);
            }
          }}
          className="absolute top-3 right-3 z-30 p-2 rounded-full bg-white/90 dark:bg-stone-900/90 backdrop-blur-md shadow-lg hover:bg-white dark:hover:bg-stone-900 hover:scale-110 active:scale-95 transition-all duration-300 group/fav border border-stone-100 dark:border-stone-800 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0"
        >
          <Heart 
            className={`w-4 h-4 transition-all duration-300 ${
              isFavorite ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-400 group-hover/fav:text-[#D4AF37]'
            }`} 
          />
        </button>

        {/* Gallery Indicator Bars */}
        {gallery.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
            {gallery.map((_, i) => (
              <div 
                key={i} 
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === activeIndex ? 'bg-[#D4AF37] w-3' : 'bg-white/60 w-1.5 backdrop-blur-md'
                }`}
              />
            ))}
          </div>
        )}

        {/* Discount Badge */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
          {product.discount && (
            <span className="bg-[#D4AF37] text-[#0A261D] text-[9px] font-black px-2.5 py-1.5 rounded-full uppercase tracking-widest shadow-md shadow-[#D4AF37]/20 w-fit">
              %{product.discount.replace(/[^0-9]/g, '')} İNDİRİM
            </span>
          )}
        </div>

        {/* Price Drop Bottom Ribbon */}
        {product.isPriceDropped && (
          <div className="absolute bottom-0 left-0 right-0 bg-red-600 text-white text-[10px] font-bold py-1.5 flex items-center justify-center gap-1.5 tracking-widest uppercase shadow-md z-20">
            <TrendingDown className="w-3.5 h-3.5" />
            Fiyatı Düştü!
          </div>
        )}
      </div>

      <div className="p-4 md:p-5 flex flex-col flex-1">
        <Link to={`/urun/${product.id}`} className="flex-1">
          <p className="text-[9px] text-stone-400 dark:text-stone-500 uppercase tracking-[0.2em] mb-1 font-bold font-sans">{product.category}</p>
          <h3 className="font-sans font-bold text-stone-900 dark:text-stone-100 text-sm md:text-base leading-snug mb-1.5 group-hover:text-[#c09d2f] dark:group-hover:text-[#D4AF37] transition-colors line-clamp-2">
            {product.name}
          </h3>
          {product.isLowStock && (
            <div className="mb-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-red-500/10 text-red-600 border border-red-500/20">
                <Clock className="w-3 h-3" />
                Tükeniyor
              </span>
            </div>
          )}
        </Link>

        <div className="mt-auto">
          <div className="flex items-baseline gap-1.5 mb-2.5">
            <span className="font-sans font-bold text-stone-950 dark:text-stone-50 text-lg md:text-xl tracking-tighter">
              {product.price.toLocaleString('tr-TR')}
            </span>
            <span className="text-[10px] font-bold text-stone-900 dark:text-stone-200 uppercase">TL</span>
            {product.oldPrice && (
              <span className="text-[10px] md:text-xs text-stone-400 dark:text-stone-500 line-through font-medium ml-1">
                {product.oldPrice.toLocaleString('tr-TR')} TL
              </span>
            )}
          </div>
          
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product); }}
            className="w-full py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-[#0A261D] dark:hover:bg-[#D4AF37] hover:border-[#0A261D] dark:hover:border-[#D4AF37] hover:text-[#D4AF37] dark:hover:text-[#0A261D] rounded-xl font-bold transition-all duration-300 text-[10px] md:text-[11px] uppercase tracking-widest flex items-center justify-center gap-1.5 group/btn shadow-sm hover:shadow-md"
          >
            <ShoppingBag className="w-4 h-4 transition-transform group-hover/btn:-translate-y-0.5" />
            Sepete Ekle
          </button>
        </div>
      </div>
    </motion.div>
  );
});

export default ProductCard;
