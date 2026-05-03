import React, { useState } from 'react';
import { Product } from '../types';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  hasSnapshotHomeProducts,
  readCachedHomepageSnapshot,
  snapshotHasStories,
} from '../services/homepageSnapshot';
import { useIntersectionLoader } from '../utils/useIntersectionLoader';
import { runAfterCriticalPaint, runAfterPageSettled } from '../utils/runAfterCriticalPaint';

import StoriesSection from '../components/home/StoriesSection';
import HeroBannersSection from '../components/home/HeroBannersSection';
import DealsSection from '../components/home/DealsSection';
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
const NewArrivalsSection = React.lazy(() => import('../components/home/NewArrivalsSection'));
const ExploreBannerSection = React.lazy(() => import('../components/home/ExploreBannerSection'));
const TestimonialsSection = React.lazy(() => import('../components/home/TestimonialsSection'));
const FaqsSection = React.lazy(() => import('../components/home/FaqsSection'));

const DeferredHomeSectionFallback = ({ heightClass = 'min-h-[520px]' }: { heightClass?: string }) => (
  <div className={heightClass} aria-hidden="true" />
);

const productListSignature = (products: Product[] | undefined) =>
  (products || []).map((product) => `${product.id}:${product.imageUrl}:${product.price}:${product.oldPrice || ''}`).join('|');

interface HomeProps {
  addToCart: (product: Product) => void;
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
  const [hasStories, setHasStories] = useState(() => snapshotHasStories(cachedSnapshot, true));
  const [bestSellersGateRef, shouldLoadBestSellers] = useIntersectionLoader<HTMLDivElement>('650px');
  const [newArrivalsGateRef, shouldLoadNewArrivals] = useIntersectionLoader<HTMLDivElement>('650px');
  const [exploreGateRef, shouldLoadExplore] = useIntersectionLoader<HTMLDivElement>('650px');
  const [testimonialsGateRef, shouldLoadTestimonials] = useIntersectionLoader<HTMLDivElement>('900px');
  const [faqsGateRef, shouldLoadFaqs] = useIntersectionLoader<HTMLDivElement>('900px');
  const [shouldLoadDeals, setShouldLoadDeals] = useState(hasCachedHomeProducts);
  const [shouldPrioritizeDealImages, setShouldPrioritizeDealImages] = useState(hasCachedHomeProducts);
  const [shouldReleaseDeferredSections, setShouldReleaseDeferredSections] = useState(false);
  const canLoadBestSellers = shouldReleaseDeferredSections && shouldLoadBestSellers;
  const canLoadNewArrivals = shouldReleaseDeferredSections && shouldLoadNewArrivals;
  const canLoadExplore = shouldReleaseDeferredSections && shouldLoadExplore;
  const seoDescription = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
  const structuredData = React.useMemo(() => [
    buildOrganizationSchema(),
    buildLocalBusinessSchema(),
    buildWebSiteSchema(),
    buildWebPageSchema('ilen Design | Doğal Dokunuş, Özgün Tasarım', seoDescription, '/'),
  ], [seoDescription]);

  React.useEffect(() => {
    let isMounted = true;

    const applySnapshotProducts = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !hasSnapshotHomeProducts(snapshot)) return false;
      const nextDeals = snapshot?.homeProducts?.deals || [];
      const nextBestSellers = snapshot?.homeProducts?.bestSellers || [];
      const nextNewArrivals = snapshot?.homeProducts?.newArrivals || [];

      setDealsProducts((prev) => productListSignature(prev) === productListSignature(nextDeals) ? prev : nextDeals);
      setBestSellerProducts((prev) => productListSignature(prev) === productListSignature(nextBestSellers) ? prev : nextBestSellers);
      setNewArrivalProducts((prev) => productListSignature(prev) === productListSignature(nextNewArrivals) ? prev : nextNewArrivals);
      setIsHomeProductsLoading(false);
      setShouldLoadDeals(true);
      return true;
    };

    fetchPublicHomepageSnapshot().then(applySnapshotProducts);

    const cancelRefresh = runAfterPageSettled(() => {
      fetchFirestoreHomepageSnapshot()
        .then((snapshot) => {
          if (applySnapshotProducts(snapshot)) return null;
          return import('../services/productQueries').then(({ fetchHomeProducts }) => fetchHomeProducts());
        })
        .then((products) => {
          if (!products || !isMounted) return;
          const { deals, bestSellers, newArrivals } = products;
          if (!isMounted) return;
          setDealsProducts(deals);
          setBestSellerProducts(bestSellers);
          setNewArrivalProducts(newArrivals);
        })
        .catch((err) => {
          console.error('Ana sayfa urunleri cekilirken hata:', err);
        })
        .finally(() => {
          if (isMounted) setIsHomeProductsLoading(false);
        });
    });
    return () => {
      isMounted = false;
      cancelRefresh();
    };
  }, []);

  React.useEffect(() => {
    return runAfterCriticalPaint(() => setShouldReleaseDeferredSections(true), 900);
  }, []);

  React.useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setShouldLoadDeals(true);
      setShouldPrioritizeDealImages(true);
    }, 1200);

    return () => window.clearTimeout(timeoutId);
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

      <StoriesSection onStoriesLoaded={setHasStories} />

      <HeroBannersSection hasStories={hasStories} />

      {shouldLoadDeals ? (
        <DealsSection
          products={dealsProducts}
          isLoading={isHomeProductsLoading}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          eagerImagesCount={shouldPrioritizeDealImages ? 4 : 0}
        />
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

      <div ref={exploreGateRef}>
        {canLoadExplore ? (
          <React.Suspense fallback={<DeferredHomeSectionFallback heightClass="min-h-[360px]" />}>
            <ExploreBannerSection />
          </React.Suspense>
        ) : (
          <DeferredHomeSectionFallback heightClass="min-h-[360px]" />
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
    </>
  );
});

export default Home;
