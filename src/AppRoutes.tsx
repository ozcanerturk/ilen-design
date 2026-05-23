import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home';

const loadPublicRoute = <T extends { default: React.ComponentType }>(
  loader: () => Promise<T>,
) =>
  Promise.all([import('./publicRouteStyles.css'), loader()]).then(([, module]) => module);

const About = React.lazy(() => loadPublicRoute(() => import('./pages/About')));
const Contact = React.lazy(() => loadPublicRoute(() => import('./pages/Contact')));
const CookiePolicy = React.lazy(() => loadPublicRoute(() => import('./pages/CookiePolicy')));
const NotFound = React.lazy(() => loadPublicRoute(() => import('./pages/NotFound')));
const ProductsPage = React.lazy(() => loadPublicRoute(() => import('./pages/Products')));
const ProductDetail = React.lazy(() => loadPublicRoute(() => import('./pages/ProductDetail')));
const Portfolio = React.lazy(() => loadPublicRoute(() => import('./pages/Portfolio')));
const Testimonials = React.lazy(() => loadPublicRoute(() => import('./pages/Testimonials')));
const Faqs = React.lazy(() => loadPublicRoute(() => import('./pages/Faqs')));
const FavoritesPage = React.lazy(() => loadPublicRoute(() => import('./pages/Favorites')));
const TermsOfUse = React.lazy(() => loadPublicRoute(() => import('./pages/TermsOfUse')));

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
      <Route path="/hakkimizda" element={withRouteFallback(<About />)} />
      <Route path="/iletisim" element={withRouteFallback(<Contact />)} />
      <Route path="/favoriler" element={withRouteFallback(<FavoritesPage />)} />
      <Route path="/kullanim-sartlari" element={withRouteFallback(<TermsOfUse />)} />
      <Route path="/cerez-politikasi" element={withRouteFallback(<CookiePolicy />)} />
      <Route path="*" element={withRouteFallback(<NotFound />)} />
    </Routes>
  );
}
