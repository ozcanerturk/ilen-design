import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Product } from '../types';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Helmet } from 'react-helmet-async';
import ProductCard from '../components/ProductCard';

interface ProductsProps {
  products: Product[];
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export default function ProductsPage({ products, addToCart, favorites, toggleFavorite }: ProductsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState(() => {
    const kategori = searchParams.get('kategori');
    if (kategori === 'indirimli') return 'İndirimli Ürünler';
    if (kategori) return kategori;
    return 'Tüm Ürünler';
  });
  const [categories, setCategories] = useState<string[]>(['Tüm Ürünler']);
  const [sortBy, setSortBy] = useState<string>('default');

  // URL param değiştiğinde aktif kategoriyi güncelle
  useEffect(() => {
    const kategori = searchParams.get('kategori');
    if (kategori) {
      if (kategori === 'indirimli') {
        setActiveCategory('İndirimli Ürünler');
      } else {
        const matchedCategory = categories.find((c: string) => c.toLowerCase() === kategori.toLowerCase());
        if (matchedCategory) {
          setActiveCategory(matchedCategory);
        }
      }
    } else {
      setActiveCategory('Tüm Ürünler');
    }
  }, [searchParams, categories]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    if (cat === 'Tüm Ürünler') {
      setSearchParams({});
    } else if (cat === 'İndirimli Ürünler') {
      setSearchParams({ kategori: 'indirimli' });
    } else {
      setSearchParams({ kategori: cat });
    }
  };

  useEffect(() => {
    // onSnapshot ile gerçek zamanlı dinle — admin sıralamayı değiştirince anında güncellenir
    const unsub = onSnapshot(collection(db, 'categories'), (snapshot) => {
      const raw: { name: string; order: number }[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        // İndirimli Ürünler'i listeden atla — her zaman sabit ikinci sıraya ekleniyor
        if (d.name !== 'İndirimli Ürünler') {
          raw.push({ name: d.name, order: typeof d.order === 'number' ? d.order : 9999 });
        }
      });
      raw.sort((a, b) => a.order - b.order);

      // Sabit sıra: Tüm Ürünler → Çok Satanlar → İndirimli Ürünler → diğerleri (admin sıralamasına göre)
      const finalCategories = ['Tüm Ürünler', 'Çok Satanlar', 'İndirimli Ürünler', ...raw.map(r => r.name)];
      setCategories(finalCategories);
    }, (err) => {
      console.error('Kategoriler dinlenirken hata:', err);
    });

    return () => unsub();
  }, []);

  const filteredProducts = React.useMemo(() => {
    if (activeCategory === 'Tüm Ürünler') return products;
    if (activeCategory === 'Çok Satanlar') return products.filter(p => p.isBestSeller);
    if (activeCategory === 'İndirimli Ürünler') {
      return products.filter(p => (p.discount && p.discount.trim() !== '') || p.category === 'İndirimli Ürünler');
    }
    return products.filter(p => p.category.toLowerCase() === activeCategory.toLowerCase());
  }, [products, activeCategory]);

  const sortedProducts = React.useMemo(() => {
    return [...filteredProducts].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'newest') {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      }
      return 0; // default
    });
  }, [filteredProducts, sortBy]);

  const [visibleCount, setVisibleCount] = useState(12);
  const observerTarget = useRef<HTMLDivElement>(null);
  const visibleCountRef = useRef(visibleCount);

  useEffect(() => {
    visibleCountRef.current = visibleCount;
  }, [visibleCount]);

  useEffect(() => {
    // Reset visible count when category or sort changes
    setVisibleCount(12);
  }, [activeCategory, sortBy]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCountRef.current < sortedProducts.length) {
          setVisibleCount((prev: number) => prev + 12);
        }
      },
      { threshold: 0.1, rootMargin: "200px" }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [sortedProducts.length]);

  return (
    <div className="pt-28 md:pt-32 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300 pb-16 md:pb-24">
      <Helmet>
        <title>Tüm Ürünler | ilen Design</title>
        <meta name="description" content="Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin." />
        <meta property="og:title" content="Tüm Ürünler | ilen Design" />
        <meta property="og:description" content="Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin." />
      </Helmet>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">
        <div className="flex flex-col mb-6 w-full text-center items-center">
          
          <div className="flex gap-4 md:gap-6 text-sm font-medium border-b border-stone-200 dark:border-stone-700 pb-4 w-full max-w-4xl justify-center flex-wrap">
            {categories.map((cat) => (
               <button 
                 key={cat}
                 onClick={() => handleCategoryChange(cat)}
                 className={`pb-2 transition-colors ${activeCategory === cat ? 'text-stone-900 dark:text-white border-b-2 border-[#D4AF37]' : 'text-stone-400 dark:text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'}`}
               >
                 {cat}
               </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center mb-8 w-full max-w-7xl">
          <p className="text-stone-500 dark:text-stone-400 text-sm mb-4 md:mb-0">
            {sortedProducts.length} ürün bulundu
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-stone-600 dark:text-stone-300">Sırala:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-stone-200 dark:border-stone-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-stone-800 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#D4AF37] focus:border-[#D4AF37] cursor-pointer transition-colors"
            >
              <option value="default">Varsayılan</option>
              <option value="newest">En Yeniler</option>
              <option value="price-asc">En Düşük Fiyat</option>
              <option value="price-desc">En Yüksek Fiyat</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-8 sm:gap-6 sm:gap-y-10">
          {sortedProducts.slice(0, visibleCount).map((product) => (
            <div key={product.id}>
              <ProductCard
                product={product}
                addToCart={addToCart}
                isFavorite={favorites.includes(product.id)}
                toggleFavorite={toggleFavorite}
              />
            </div>
          ))}
        </div>

        {visibleCount < sortedProducts.length && (
          <div ref={observerTarget} className="mt-12 flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </main>
    </div>
  );
}
