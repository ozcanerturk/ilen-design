import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home';

const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));
const NotFound = React.lazy(() => import('./pages/NotFound'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const Testimonials = React.lazy(() => import('./pages/Testimonials'));
const Faqs = React.lazy(() => import('./pages/Faqs'));
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const TermsOfUse = React.lazy(() => import('./pages/TermsOfUse'));
const Blog = React.lazy(() => import('./pages/Blog'));
const BlogPostPage = React.lazy(() => import('./pages/BlogPost'));
const ProductionProcess = React.lazy(() => import('./pages/ProductionProcess'));

function RouteLoadingFallback() {
  return <div className="min-h-screen bg-stone-50 transition-colors duration-300" aria-hidden="true" />;
}

function withRouteFallback(element: React.ReactElement) {
  return <React.Suspense fallback={<RouteLoadingFallback />}>{element}</React.Suspense>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/urun/:id" element={withRouteFallback(<ProductDetail />)} />
      <Route path="/urun/:id/:slug" element={withRouteFallback(<ProductDetail />)} />
      <Route path="/urunler" element={withRouteFallback(<ProductsPage />)} />
      <Route path="/urunler/:categorySlug" element={withRouteFallback(<ProductsPage />)} />
      <Route path="/calismalarimiz" element={withRouteFallback(<Portfolio />)} />
      <Route path="/musteri-yorumlari" element={withRouteFallback(<Testimonials />)} />
      <Route path="/sikca-sorulan-sorular" element={withRouteFallback(<Faqs />)} />
      <Route path="/blog" element={withRouteFallback(<Blog />)} />
      <Route path="/blog/:slug" element={withRouteFallback(<BlogPostPage />)} />
      <Route path="/hakkimizda" element={withRouteFallback(<About />)} />
      <Route path="/uretim-surecimiz" element={withRouteFallback(<ProductionProcess />)} />
      <Route path="/iletisim" element={withRouteFallback(<Contact />)} />
      <Route path="/favoriler" element={withRouteFallback(<FavoritesPage />)} />
      <Route path="/kullanim-sartlari" element={withRouteFallback(<TermsOfUse />)} />
      <Route path="/cerez-politikasi" element={withRouteFallback(<CookiePolicy />)} />
      <Route path="*" element={withRouteFallback(<NotFound />)} />
    </Routes>
  );
}
