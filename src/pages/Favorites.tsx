import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, ShoppingBag, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../components/ProductCard';

interface FavoritesProps {
  products: Product[];
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export default function FavoritesPage({ products, addToCart, favorites, toggleFavorite }: FavoritesProps) {
  const favoriteProducts = products.filter(p => favorites.includes(p.id));

  return (
    <div className="pt-36 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300 pb-16 md:pb-24">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-16">
        <div className="flex flex-col mb-10 w-full text-center items-center">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-red-500 font-sans font-bold uppercase tracking-[0.2em] text-xs mb-3 block"
          >
            Sizin İçin Seçtikleriniz
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="font-serif text-3xl md:text-5xl text-stone-900 dark:text-white mb-6"
          >
            Favorilerim
          </motion.h1>
          <div className="h-px w-24 bg-[#D4AF37] mb-8"></div>
        </div>

        {favoriteProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 gap-y-10">
            {favoriteProducts.map((product) => (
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
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 bg-white dark:bg-stone-800 rounded-[3rem] border border-stone-100 dark:border-stone-700 shadow-sm px-6 text-center"
          >
            <div className="w-20 h-20 bg-stone-50 dark:bg-stone-700 rounded-full flex items-center justify-center mb-6">
              <Heart className="w-10 h-10 text-stone-200 dark:text-stone-500" />
            </div>
            <h2 className="font-serif text-2xl text-stone-900 dark:text-white mb-4">Henüz favori ürününüz yok</h2>
            <p className="text-stone-500 dark:text-stone-400 mb-8 max-w-sm">
              Beğendiğiniz ürünleri daha sonra kolayca bulmak için kalp ikonuna tıklayarak favorilerinize ekleyebilirsiniz.
            </p>
            <Link 
              to="/urunler" 
              className="inline-flex items-center gap-2 px-8 py-4 bg-[#0A261D] text-white rounded-full font-bold hover:bg-[#D4AF37] hover:text-stone-900 transition-all duration-300 shadow-xl"
            >
              Ürünleri Keşfet <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        )}
      </main>
    </div>
  );
}
