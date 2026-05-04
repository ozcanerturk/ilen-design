import React from 'react';
import { Route, Routes } from 'react-router-dom';
import type { Product } from './types';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));

type AppRoutesProps = {
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
};

export function AppRoutes({ addToCart, favorites, toggleFavorite }: AppRoutesProps) {
  return (
    <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div></div>}>
      <Routes>
        <Route path="/" element={<Home addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urun/:id" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urun/:id/:slug" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urunler" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urunler/:categorySlug" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/calismalarimiz" element={<Portfolio />} />
        <Route path="/hakkimizda" element={<About />} />
        <Route path="/iletisim" element={<Contact />} />
        <Route path="/favoriler" element={<FavoritesPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/cerez-politikasi" element={<CookiePolicy />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </React.Suspense>
  );
}
