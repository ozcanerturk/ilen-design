import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from 'lucide-react';
import { Product } from '../types';
import ProductCard from './ProductCard';

interface ProductCarouselProps {
  products: Product[];
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  seeAllLink: string;
  seeAllLabel?: string;
  keyPrefix: string;
}

// Özel smooth scroll — easeOutCubic eğrisi ile çok daha akıcı
function smoothScrollBy(el: HTMLElement, amount: number, duration = 480) {
  const start = el.scrollLeft;
  const target = Math.max(0, Math.min(start + amount, el.scrollWidth - el.clientWidth));
  const diff = target - start;
  if (diff === 0) return;

  let startTime: number | null = null;

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  const step = (timestamp: number) => {
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    el.scrollLeft = start + diff * easeOutCubic(progress);
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

export default function ProductCarousel({
  products,
  addToCart,
  favorites,
  toggleFavorite,
  seeAllLink,
  seeAllLabel = 'Tümünü Gör',
  keyPrefix,
}: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const SCROLL_AMOUNT = 560; // ~2 kart

  const updateArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener('scroll', updateArrows, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', updateArrows); ro.disconnect(); };
  }, [updateArrows, products.length]);

  const handleScroll = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    smoothScrollBy(el, dir === 'right' ? SCROLL_AMOUNT : -SCROLL_AMOUNT);
  };

  if (products.length === 0) return null;

  return (
    <div className="relative group/carousel">
      {/* Sol Ok Butonu - Sadece PC'de görünür, mobilde gizli */}
      <div className={`absolute top-1/2 -left-4 md:-left-5 -translate-y-1/2 z-20 hidden md:block transition-opacity duration-300 ${!canScrollLeft ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button
          onClick={() => handleScroll('left')}
          disabled={!canScrollLeft}
          aria-label="Geri"
          className="w-12 h-12 rounded-full bg-white border border-stone-200 text-stone-700 shadow-md flex items-center justify-center hover:bg-[#0A261D] hover:text-[#D4AF37] hover:border-[#0A261D] transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Sağ Ok Butonu - Sadece PC'de görünür, mobilde gizli */}
      <div className={`absolute top-1/2 -right-4 md:-right-5 -translate-y-1/2 z-20 hidden md:block transition-opacity duration-300 ${!canScrollRight ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button
          onClick={() => handleScroll('right')}
          disabled={!canScrollRight}
          aria-label="İleri"
          className="w-12 h-12 rounded-full bg-white border border-stone-200 text-stone-700 shadow-md flex items-center justify-center hover:bg-[#0A261D] hover:text-[#D4AF37] hover:border-[#0A261D] transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Kaydırılabilir satır */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto pb-4 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-1"
      >
        {products.map((product) => (
          <div key={`${keyPrefix}-${product.id}`} className="flex-shrink-0 w-56 sm:w-64">
            <ProductCard
              product={product}
              addToCart={addToCart}
              isFavorite={favorites.includes(product.id)}
              toggleFavorite={toggleFavorite}
            />
          </div>
        ))}

        {/* ── Tümünü Gör son kartı ── */}
        <div className="flex-shrink-0 w-48 sm:w-56">
          <Link
            to={seeAllLink}
            className="relative flex flex-col items-center justify-center h-full min-h-[280px] rounded-2xl overflow-hidden group/see"
          >
            {/* Arka plan gradyanı */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#0A261D] via-[#0e3328] to-[#1a4a36]" />
            {/* Altın dekoratif daire */}
            <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-[#D4AF37]/10 blur-xl" />
            <div className="absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/5 blur-lg" />

            {/* İçerik */}
            <div className="relative z-10 flex flex-col items-center gap-4 p-6 text-center">
              {/* İkon halkası */}
              <div className="w-14 h-14 rounded-full border-2 border-[#D4AF37]/60 flex items-center justify-center group-hover/see:border-[#D4AF37] group-hover/see:bg-[#D4AF37]/10 transition-all duration-300">
                <Sparkles className="w-6 h-6 text-[#D4AF37] group-hover/see:scale-110 transition-transform duration-300" />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-white font-serif text-lg leading-tight">
                  {seeAllLabel}
                </span>
                <span className="text-[#D4AF37]/70 text-xs font-medium tracking-wider uppercase">
                  {products.length}+ ürün
                </span>
              </div>

              {/* Buton */}
              <div className="flex items-center gap-1.5 px-4 py-2 bg-[#D4AF37] rounded-full text-[#0A261D] text-xs font-bold uppercase tracking-wider group-hover/see:bg-white transition-colors duration-300">
                Keşfet
                <ArrowRight className="w-3.5 h-3.5 group-hover/see:translate-x-0.5 transition-transform duration-300" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
