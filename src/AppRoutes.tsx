import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './legacy-pages/Home';

const About = React.lazy(() => import('./legacy-pages/About'));
const Contact = React.lazy(() => import('./legacy-pages/Contact'));
const CookiePolicy = React.lazy(() => import('./legacy-pages/CookiePolicy'));
const NotFound = React.lazy(() => import('./legacy-pages/NotFound'));
const ProductsPage = React.lazy(() => import('./legacy-pages/Products'));
const ProductDetail = React.lazy(() => import('./legacy-pages/ProductDetail'));
const Portfolio = React.lazy(() => import('./legacy-pages/Portfolio'));
const Testimonials = React.lazy(() => import('./legacy-pages/Testimonials'));
const Faqs = React.lazy(() => import('./legacy-pages/Faqs'));
const FavoritesPage = React.lazy(() => import('./legacy-pages/Favorites'));
const TermsOfUse = React.lazy(() => import('./legacy-pages/TermsOfUse'));
const Blog = React.lazy(() => import('./legacy-pages/Blog'));
const BlogPostPage = React.lazy(() => import('./legacy-pages/BlogPost'));
const ProductionProcess = React.lazy(() => import('./legacy-pages/ProductionProcess'));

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
