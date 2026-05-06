import React, { useState } from 'react';
import type { AddToCart, Product } from '../types';
import {
  fetchPublicHomepageSnapshot,
  hasSnapshotHomeProducts,
  readCachedHomepageSnapshot,
} from '../services/homepageSnapshot';
import { useIntersectionLoader } from '../utils/useIntersectionLoader';
import {
  scheduleHomeDealsReveal,
  scheduleHomeDeferredSections,
  scheduleHomeHeroHydration,
} from '../utils/homeOrchestration';

import StoriesSection from '../components/home/StoriesSection';
import PromoPostersSection from '../components/home/PromoPostersSection';
import Seo from '../components/Seo';
import {
  DEFAULT_OG_IMAGE,
  buildLocalBusinessSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  canonicalUrl,
} from '../utils/seo';

const BestSellersSection = React.lazy(() => import('../components/home/BestSellersSection'));
const HeroBannersSection = React.lazy(() => import('../components/home/HeroBannersSection'));
const loadDealsSection = () => import('../components/home/DealsSection');
const DealsSection = React.lazy(loadDealsSection);
const NewArrivalsSection = React.lazy(() => import('../components/home/NewArrivalsSection'));
const TestimonialsSection = React.lazy(() => import('../components/home/TestimonialsSection'));
const FaqsSection = React.lazy(() => import('../components/home/FaqsSection'));

const DeferredHomeSectionFallback = ({ heightClass = 'min-h-[520px]' }: { heightClass?: string }) => (
  <div className={heightClass} aria-hidden="true" />
);

const DeferredHeroBannersFallback = ({ hasStories = false }: { hasStories?: boolean }) => (
  <header
    className="pb-4 px-4 sm:px-6 lg:px-8 xl:px-0 max-w-7xl mx-auto w-full overflow-hidden"
    style={{ paddingTop: hasStories ? 8 : 'calc(var(--app-header-height, 112px) + 12px)' }}
    aria-hidden="true"
  >
    <div className="h-[400px] rounded-2xl bg-transparent md:h-[420px] lg:h-[560px]" />
  </header>
);

const areHomeProductListsEqual = (current: Product[], next: Product[]) =>
  current.length === next.length &&
  current.every((product, index) => {
    const nextProduct = next[index];
    if (!nextProduct) return false;

    return (
      product.id === nextProduct.id &&
      product.imageUrl === nextProduct.imageUrl &&
      product.price === nextProduct.price &&
      product.oldPrice === nextProduct.oldPrice
    );
  });

interface HomeProps {
  addToCart: AddToCart;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const Home = React.memo(function Home({ addToCart, favorites, toggleFavorite }: HomeProps) {
  const cachedSnapshot = readCachedHomepageSnapshot();
  const cachedHomeProducts = cachedSnapshot?.homeProducts;
  const hasCachedHomeProducts = hasSnapshotHomeProducts(cachedSnapshot);
  const [dealsProducts, setDealsProducts] = useState<Product[]>(() => cachedHomeProducts?.deals || []);
  const [bestSellerProducts, setBestSellerProducts] = useState<Product[]>(() => cachedHomeProducts?.bestSellers || []);
  const [newArrivalProducts, setNewArrivalProducts] = useState<Product[]>(() => cachedHomeProducts?.newArrivals || []);
  const [isHomeProductsLoading, setIsHomeProductsLoading] = useState(!hasCachedHomeProducts);
  const [bestSellersGateRef, shouldLoadBestSellers] = useIntersectionLoader<HTMLDivElement>('650px');
  const [newArrivalsGateRef, shouldLoadNewArrivals] = useIntersectionLoader<HTMLDivElement>('650px');
  const [testimonialsGateRef, shouldLoadTestimonials] = useIntersectionLoader<HTMLDivElement>('900px');
  const [faqsGateRef, shouldLoadFaqs] = useIntersectionLoader<HTMLDivElement>('900px');
  const [shouldLoadDeals, setShouldLoadDeals] = useState(hasCachedHomeProducts);
  const [shouldLoadHeroBanners, setShouldLoadHeroBanners] = useState(false);
  const [shouldPrioritizeDealImages, setShouldPrioritizeDealImages] = useState(false);
  const [shouldReleaseDeferredSections, setShouldReleaseDeferredSections] = useState(false);
  const canLoadBestSellers = shouldReleaseDeferredSections && shouldLoadBestSellers;
  const canLoadNewArrivals = shouldReleaseDeferredSections && shouldLoadNewArrivals;
  const seoDescription = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
  const structuredData = React.useMemo(() => [
    buildOrganizationSchema(),
    buildLocalBusinessSchema(),
    buildWebSiteSchema(),
    buildWebPageSchema('ilen Design | Doğal Dokunuş, Özgün Tasarım', seoDescription, '/'),
  ], [seoDescription]);
  const ignoreStoriesLoaded = React.useCallback(() => undefined, []);

  React.useEffect(() => {
    let isMounted = true;

    const applySnapshotProducts = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !hasSnapshotHomeProducts(snapshot)) return false;
      const nextDeals = snapshot?.homeProducts?.deals || [];
      const nextBestSellers = snapshot?.homeProducts?.bestSellers || [];
      const nextNewArrivals = snapshot?.homeProducts?.newArrivals || [];

      setDealsProducts((prev) => areHomeProductListsEqual(prev, nextDeals) ? prev : nextDeals);
      setBestSellerProducts((prev) => areHomeProductListsEqual(prev, nextBestSellers) ? prev : nextBestSellers);
      setNewArrivalProducts((prev) => areHomeProductListsEqual(prev, nextNewArrivals) ? prev : nextNewArrivals);
      setIsHomeProductsLoading(false);
      setShouldLoadDeals(true);
      return true;
    };

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        if (!applySnapshotProducts(snapshot) && isMounted) {
          setIsHomeProductsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Ana sayfa snapshot verisi okunurken hata:', err);
        if (isMounted) setIsHomeProductsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [hasCachedHomeProducts]);

  React.useEffect(() => {
    return scheduleHomeDeferredSections(() => setShouldReleaseDeferredSections(true));
  }, []);

  React.useEffect(() => {
    return scheduleHomeHeroHydration(() => setShouldLoadHeroBanners(true));
  }, []);

  React.useEffect(() => {
    return scheduleHomeDealsReveal(() => {
      setShouldLoadDeals(true);
      setShouldPrioritizeDealImages(true);
    });
  }, []);

  React.useEffect(() => {
    const preloadDealsTimer = window.setTimeout(() => {
      void loadDealsSection();
    }, 120);

    return () => window.clearTimeout(preloadDealsTimer);
  }, []);

  return (
    <>
      <Seo
        title="ilen Design | Doğal Dokunuş, Özgün Tasarım"
        description={seoDescription}
        canonical={canonicalUrl('/')}
        ogTitle="ilen Design | Doğal Dokunuş, Özgün Tasarım"
        ogDescription={seoDescription}
        ogImage={DEFAULT_OG_IMAGE}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={canonicalUrl('/')}
        twitterCard="summary_large_image"
        structuredData={structuredData}
      />

      <div className="home-page-surface transition-colors duration-300">
        <div className="pt-[calc(var(--app-header-height,112px)+1px)]">
          <StoriesSection reserveHeaderSpace={false} onStoriesLoaded={ignoreStoriesLoaded} />

          <PromoPostersSection hasStories />

          {shouldLoadHeroBanners ? (
            <React.Suspense fallback={<DeferredHeroBannersFallback hasStories />}>
              <HeroBannersSection hasStories />
            </React.Suspense>
          ) : (
            <DeferredHeroBannersFallback hasStories />
          )}
        </div>

        {shouldLoadDeals ? (
          <React.Suspense fallback={<DeferredHomeSectionFallback heightClass="min-h-[520px]" />}>
            <DealsSection
              products={dealsProducts}
              isLoading={isHomeProductsLoading}
              addToCart={addToCart}
              favorites={favorites}
              toggleFavorite={toggleFavorite}
              eagerImagesCount={shouldPrioritizeDealImages ? 4 : 0}
            />
          </React.Suspense>
        ) : (
          <DeferredHomeSectionFallback heightClass="min-h-[520px]" />
        )}

        <div ref={bestSellersGateRef}>
          {canLoadBestSellers ? (
            <React.Suspense fallback={<DeferredHomeSectionFallback />}>
              <BestSellersSection
                products={bestSellerProducts}
                isLoading={isHomeProductsLoading}
                addToCart={addToCart}
                favorites={favorites}
                toggleFavorite={toggleFavorite}
              />
            </React.Suspense>
          ) : (
            <DeferredHomeSectionFallback />
          )}
        </div>

        <div ref={newArrivalsGateRef}>
          {canLoadNewArrivals ? (
            <React.Suspense fallback={<DeferredHomeSectionFallback />}>
              <NewArrivalsSection
                products={newArrivalProducts}
                isLoading={isHomeProductsLoading}
                addToCart={addToCart}
                favorites={favorites}
                toggleFavorite={toggleFavorite}
              />
            </React.Suspense>
          ) : (
            <DeferredHomeSectionFallback />
          )}
        </div>

        <div ref={testimonialsGateRef}>
          {shouldLoadTestimonials && (
            <React.Suspense fallback={null}>
              <TestimonialsSection />
            </React.Suspense>
          )}
        </div>

        <div ref={faqsGateRef}>
          {shouldLoadFaqs && (
            <React.Suspense fallback={null}>
              <FaqsSection />
            </React.Suspense>
          )}
        </div>
      </div>
    </>
  );
});

export default Home;
