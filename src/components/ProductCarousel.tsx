import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Link } from '@/src/lib/navigation';
import { ArrowRight, Sparkles, ChevronLeftIcon as ChevronLeft, ChevronRightIcon as ChevronRight } from './ui/InlineIcons';
import type { AddToCart, Product } from '../types';
import ProductCard from './ProductCard';
import { observeResize } from '../utils/sharedResizeObserver';
import { requestProductsScrollTop } from '../utils/productsScroll';

interface ProductCarouselProps {
  products: Product[];
  addToCart: AddToCart;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  seeAllLink: string;
  seeAllLabel?: string;
  eagerImagesCount?: number;
  keyPrefix: string;
}

// Özel smooth scroll - easeOutCubic eğrisi ile çok daha akıcı
function smoothScrollBy(el: HTMLElement, amount: number, duration = 480) {
  const start = el.scrollLeft;
  const target = Math.max(0, Math.min(start + amount, el.scrollWidth - el.clientWidth));
  const diff = target - start;
  if (diff === 0) return () => undefined;

  let startTime: number | null = null;
  let animationFrameId: number | null = null;
  let isCancelled = false;

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  const step = (timestamp: number) => {
    if (isCancelled) return;
    if (!startTime) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    el.scrollLeft = start + diff * easeOutCubic(progress);
    if (progress < 1) {
      animationFrameId = requestAnimationFrame(step);
    }
  };

  animationFrameId = requestAnimationFrame(step);

  return () => {
    isCancelled = true;
    if (animationFrameId !== null) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  };
}

const ProductCarousel = React.memo(function ProductCarousel({
  products,
  addToCart,
  favorites,
  toggleFavorite,
  seeAllLink,
  seeAllLabel = 'Tümünü Gör',
  eagerImagesCount = 0,
  keyPrefix,
}: ProductCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cancelScrollAnimationRef = useRef<(() => void) | null>(null);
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
    
    let scrollTicking = false;
    const handleScroll = () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          updateArrows();
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    };
    
    el.addEventListener('scroll', handleScroll, { passive: true });

    let resizeTicking = false;
    const unobserveResize = observeResize(el, () => {
      if (resizeTicking) return;
      resizeTicking = true;
      window.requestAnimationFrame(() => {
        updateArrows();
        resizeTicking = false;
      });
    });

    return () => {
      el.removeEventListener('scroll', handleScroll);
      unobserveResize();
    };
  }, [updateArrows, products.length]);

  const cancelScrollAnimation = useCallback(() => {
    cancelScrollAnimationRef.current?.();
    cancelScrollAnimationRef.current = null;
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener('pointerdown', cancelScrollAnimation, { passive: true });
    el.addEventListener('touchstart', cancelScrollAnimation, { passive: true });
    el.addEventListener('wheel', cancelScrollAnimation, { passive: true });

    return () => {
      el.removeEventListener('pointerdown', cancelScrollAnimation);
      el.removeEventListener('touchstart', cancelScrollAnimation);
      el.removeEventListener('wheel', cancelScrollAnimation);
      cancelScrollAnimation();
    };
  }, [cancelScrollAnimation]);

  const handleScroll = useCallback((dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    cancelScrollAnimation();
    cancelScrollAnimationRef.current = smoothScrollBy(el, dir === 'right' ? SCROLL_AMOUNT : -SCROLL_AMOUNT);
  }, [cancelScrollAnimation]);

  if (products.length === 0) {
    // Bos-durum rezervi GERCEK kart yuksekligine esit olmali. Onceki 404/520px
    // degerleri gercek kartlardan (mobil ~266px, md ~460px) yuksekti; urunler
    // gelince carousel kuculuyor ve bolum "once buyuyup sonra kuculuyordu" (CLS).
    // Kart: image aspect-square(mobil)/[5/6](md) + metin min-h + padding.
    return <div className="h-[266px] md:h-[460px] w-full invisible"></div>;
  }

  return (
    <div className="product-carousel relative group/carousel">
      {/* Sol Ok Butonu - Sadece PC'de görünür, mobilde gizli */}
      <div className={`absolute top-1/2 -left-4 md:-left-5 -translate-y-1/2 z-20 hidden md:block transition-opacity duration-300 ${!canScrollLeft ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <button
          onClick={() => handleScroll('left')}
          disabled={!canScrollLeft}
          aria-label="Geri"
          className="w-12 h-12 cursor-pointer rounded-full bg-white border border-stone-200 text-stone-700 shadow-md flex items-center justify-center hover:bg-[#0a261d] hover:text-[#D4AF37] hover:border-[#0a261d] transition-colors disabled:cursor-not-allowed"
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
          className="w-12 h-12 cursor-pointer rounded-full bg-white border border-stone-200 text-stone-700 shadow-md flex items-center justify-center hover:bg-[#0a261d] hover:text-[#D4AF37] hover:border-[#0a261d] transition-colors disabled:cursor-not-allowed"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Kaydırılabilir satır */}
      <div
        ref={scrollRef}
        className="product-carousel-scroll flex gap-3 overflow-x-auto pb-1 pt-0.5 [-ms-overflow-style:none] [scrollbar-width:none] md:gap-4 md:pb-2 md:pt-1 [&::-webkit-scrollbar]:hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {products.map((product, idx) => (
          <div
            key={`${keyPrefix}-${product.id}`}
            className="flex w-[10.25rem] flex-shrink-0 flex-col sm:w-52 md:w-64"
          >
            <ProductCard
              product={product}
              addToCart={addToCart}
              isFavorite={favorites.has(product.id)}
              toggleFavorite={toggleFavorite}
              deferImages={idx >= eagerImagesCount}
            />
          </div>
        ))}

        {/* ── Tümünü Gör son kartı ── */}
        <div
          className="flex w-[10.25rem] flex-shrink-0 flex-col sm:w-48 md:w-56"
        >
          <Link
            to={seeAllLink}
            // /urunler* hedeflerinde Next scroll restorasyonunu kapat + scroll'u
            // requestProductsScrollTop'a birak (footer<->en ust ziplamasini onler).
            scroll={seeAllLink.startsWith('/urunler') ? false : undefined}
            onClick={() => { if (seeAllLink.startsWith('/urunler')) requestProductsScrollTop(seeAllLink); }}
            className="product-carousel-see-all-card group/see relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[10px] md:rounded-lg"
          >
            {/* Arka plan gradyanı */}
            <div className="product-carousel-see-all-bg absolute inset-0 bg-gradient-to-br from-[#0a261d] via-[#0e3328] to-[#1a4a36]" />
            {/* Altın dekoratif daire */}
            <div className="product-carousel-see-all-gold absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-[#D4AF37]/10 blur-xl" />
            <div className="product-carousel-see-all-light absolute -top-6 -left-6 w-24 h-24 rounded-full bg-white/5 blur-lg" />

            {/* İçerik */}
            <div className="relative z-10 flex flex-col items-center gap-3 p-4 text-center md:gap-4 md:p-6">
              {/* İkon halkası */}
              <div className="product-carousel-see-all-icon flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#D4AF37]/60 transition-all duration-300 group-hover/see:border-[#D4AF37] group-hover/see:bg-[#D4AF37]/10 md:h-14 md:w-14">
                <Sparkles className="h-5 w-5 text-[#D4AF37] transition-transform duration-300 group-hover/see:scale-110 md:h-6 md:w-6" />
              </div>

              <div className="flex flex-col gap-1">
                <span className="product-carousel-see-all-title max-w-[7.5rem] text-[15px] font-normal leading-[1.25] tracking-[0.01em] text-white [text-wrap:balance] sm:max-w-[8.25rem] sm:text-base md:max-w-[9.25rem] md:text-[18px] lg:text-[20px]">
                  {seeAllLabel}
                </span>
                <span className="product-carousel-see-all-count text-[11px] font-medium uppercase tracking-wider text-[#D4AF37]/70 md:text-xs">
                  {products.length}+ ürün
                </span>
              </div>

              {/* Buton */}
              <div className="product-carousel-see-all-button flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#0a261d] transition-colors duration-300 group-hover/see:bg-white md:px-4 md:text-xs md:font-bold">
                Keşfet
                <ArrowRight className="w-3.5 h-3.5 group-hover/see:translate-x-0.5 transition-transform duration-300" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
});

export default ProductCarousel;
