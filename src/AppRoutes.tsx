import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import { PublicPageHero } from './components/layout/PublicPageHero';
import { FALLBACK_PUBLIC_FAQS, FALLBACK_PUBLIC_TESTIMONIALS } from './data/publicContentFallbacks';

const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const Testimonials = React.lazy(() => import('./pages/Testimonials'));
const Faqs = React.lazy(() => import('./pages/Faqs'));
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const TermsOfUse = React.lazy(() => import('./pages/TermsOfUse'));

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

function PublicDataRouteFallback({
  eyebrow,
  title,
  imageBase,
  children,
}: {
  eyebrow: string;
  title: string;
  imageBase: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen public-page-surface bg-stone-50 text-stone-900 transition-colors duration-300">
      <PublicPageHero eyebrow={eyebrow} title={title} imageBase={imageBase} />
      {children}
    </div>
  );
}

function withRouteFallback(element: React.ReactElement, fallback: React.ReactNode = <RouteLoadingFallback />) {
  return <React.Suspense fallback={fallback}>{element}</React.Suspense>;
}

function FaqsFallbackContent() {
  return (
    <main className="mx-auto max-w-4xl px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6">
      <div className="faq-list space-y-3 sm:space-y-5 lg:space-y-6">
        {FALLBACK_PUBLIC_FAQS.map((faq) => (
          <article key={faq.id} className="faq-card">
            <div className="faq-card-trigger">
              <span className="faq-card-dot-shell" aria-hidden="true">
                <span className="faq-card-dot" />
              </span>
              <span className="faq-card-question">{faq.question}</span>
              <span className="faq-card-icon" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

function TestimonialsFallbackContent() {
  return (
    <main className="mx-auto max-w-7xl px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6 xl:px-0">
      <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {FALLBACK_PUBLIC_TESTIMONIALS.map((item) => (
          <article
            key={item.id}
            className="group relative flex min-w-0 flex-col rounded-2xl border border-stone-100 bg-white p-3 shadow-sm sm:p-3.5 md:rounded-3xl md:p-5 lg:p-6"
          >
            <div className="mb-2 flex gap-0.5 md:mb-4 md:gap-1 text-[#D4AF37]" aria-hidden="true">
              {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, index) => (
                <span key={index}>★</span>
              ))}
            </div>
            <p className="relative z-10 text-xs italic leading-5 text-stone-600 md:text-base md:leading-7">
              "{item.comment}"
            </p>
            <div className="mt-auto flex items-start justify-between gap-3 border-t border-stone-100 pt-2.5 md:pt-4">
              <div>
                <h2 className="text-sm font-normal text-stone-950 md:text-base">{item.name}</h2>
                {item.role && (
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-stone-400 md:mt-1 md:text-[11px] md:tracking-[0.18em]">
                    {item.role}
                  </p>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

export function AppRoutes() {
  const portfolioFallback = (
    <PublicDataRouteFallback
      eyebrow="PORTFOLYO"
      title="Öne Çıkan Projeler"
      imageBase="/portfolyo_bg"
    />
  );
  const testimonialsFallback = (
    <PublicDataRouteFallback
      eyebrow="SİZDEN GELENLER"
      title="Müşteri Yorumları"
      imageBase="/comment_bg"
    >
      <TestimonialsFallbackContent />
    </PublicDataRouteFallback>
  );
  const faqsFallback = (
    <PublicDataRouteFallback
      eyebrow="MERAK EDİLENLER"
      title="Sıkça Sorulan Sorular"
      imageBase="/comment_bg"
    >
      <FaqsFallbackContent />
    </PublicDataRouteFallback>
  );
  const favoritesFallback = (
    <PublicDataRouteFallback
      eyebrow="BEĞENDİĞİNİZ TASARIMLAR"
      title="Favorilerim"
      imageBase="/comment_bg"
    />
  );

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/urun/:id" element={withRouteFallback(<ProductDetail />)} />
      <Route path="/urun/:id/:slug" element={withRouteFallback(<ProductDetail />)} />
      <Route path="/urunler" element={withRouteFallback(<ProductsPage />)} />
      <Route path="/urunler/:categorySlug" element={withRouteFallback(<ProductsPage />)} />
      <Route path="/calismalarimiz" element={withRouteFallback(<Portfolio />, portfolioFallback)} />
      <Route path="/musteri-yorumlari" element={withRouteFallback(<Testimonials />, testimonialsFallback)} />
      <Route path="/sikca-sorulan-sorular" element={withRouteFallback(<Faqs />, faqsFallback)} />
      <Route path="/hakkimizda" element={withRouteFallback(<About />)} />
      <Route path="/iletisim" element={withRouteFallback(<Contact />)} />
      <Route path="/favoriler" element={withRouteFallback(<FavoritesPage />, favoritesFallback)} />
      <Route path="/kullanim-sartlari" element={withRouteFallback(<TermsOfUse />)} />
      <Route path="/cerez-politikasi" element={withRouteFallback(<CookiePolicy />)} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
