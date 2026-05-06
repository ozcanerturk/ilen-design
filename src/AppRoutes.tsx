import React from 'react';
import { Route, Routes } from 'react-router-dom';
import type { AddToCart } from './types';
import Home from './pages/Home';
import NotFound from './pages/NotFound';

const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const Testimonials = React.lazy(() => import('./pages/Testimonials'));
const Faqs = React.lazy(() => import('./pages/Faqs'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));
const TermsOfUse = React.lazy(() => import('./pages/TermsOfUse'));

type AppRoutesProps = {
  addToCart: AddToCart;
  favorites: string[];
  toggleFavorite: (id: string) => void;
};

function RouteLoadingFallback() {
  return (
    <div className="min-h-[260px] px-4 pt-[calc(var(--app-header-height,6rem)+1.5rem)] sm:px-6 lg:px-8" role="status" aria-live="polite">
      <div className="mx-auto max-w-7xl overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
        <div className="h-1 w-full overflow-hidden bg-stone-100">
          <div className="h-full w-1/3 animate-[pulse_1s_ease-in-out_infinite] bg-[#D4AF37]" />
        </div>
        <div className="flex items-center gap-3 px-4 py-4 text-sm font-semibold text-stone-500">
          <span className="h-5 w-5 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
          Sayfa yükleniyor...
        </div>
      </div>
    </div>
  );
}

export function AppRoutes({ addToCart, favorites, toggleFavorite }: AppRoutesProps) {
  return (
    <React.Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<Home addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urun/:id" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urun/:id/:slug" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urunler" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/urunler/:categorySlug" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/calismalarimiz" element={<Portfolio />} />
        <Route path="/musteri-yorumlari" element={<Testimonials />} />
        <Route path="/sikca-sorulan-sorular" element={<Faqs />} />
        <Route path="/hakkimizda" element={<About />} />
        <Route path="/iletisim" element={<Contact />} />
        <Route path="/favoriler" element={<FavoritesPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/kullanim-sartlari" element={<TermsOfUse />} />
        <Route path="/cerez-politikasi" element={<CookiePolicy />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </React.Suspense>
  );
}
