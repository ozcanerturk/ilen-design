import type { Metadata } from 'next';
import Link from 'next/link';
import type { Product } from '@/src/types';
import {
  absoluteUrl,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  canonicalUrl,
} from '@/src/utils/seo';
import { seoToMetadata } from '../_lib/seoToMetadata';
import StructuredData from '../_lib/StructuredData';
import { getAllProducts, getHomeProducts } from '../_lib/productSnapshot';
import { getHeroPreloadLinks } from '../_lib/heroPreload';
import {
  getHeroBanners,
  getHeroLayout,
  getHeroSliderSettings,
  getHeroBannersKnown,
} from '../_lib/heroSnapshot';
import HeroBannersSection from '@/src/components/home/HeroBannersSection';
import HomeBestSellersSsrSection from '@/src/components/home/HomeBestSellersSsrSection';
import HomeDealsSsrSection from '@/src/components/home/HomeDealsSsrSection';
import HomeClient from './HomeClient';

// Anasayfa basligi marka-once formatinda ve TEK parca olmali:
// "İlen Design - Doğal ve Özgün Ahşap Saksılar". Root layout template'i
// (%s - İlen Design) cocuk sayfalara son ek ekler; burada cift olmamasi icin
// title'i `absolute` veriyoruz (template uygulanmaz).
const seoTitle = 'İlen Design - Doğal ve Özgün Ahşap Saksılar';
const seoDescription = 'Dış mekan ahşap saksı, bahçe çiti, ahşap pervazlı saksı ve deck döşeme ürünlerini keşfedin. El işçiliği dayanıklı ahşap tasarımları güncel fiyatlarla inceleyin.';
const seoCanonicalUrl = canonicalUrl('/');
const ogImage = absoluteUrl('/favicon/favicon-512x512.png');

export const metadata: Metadata = {
  ...seoToMetadata({
    title: seoTitle,
    description: seoDescription,
    canonical: seoCanonicalUrl,
    ogTitle: seoTitle,
    ogDescription: seoDescription,
    ogImage,
    ogImageAlt: 'İlen Design — el işçiliği ahşap saksılar',
    ogUrl: seoCanonicalUrl,
  }),
  title: { absolute: seoTitle },
};

export default function HomePage() {
  const products = getAllProducts();
  const homeProducts = getHomeProducts();
  const shouldRenderSsrDeals = homeProducts.deals.length > 0;
  const shouldRenderSsrBestSellers = homeProducts.bestSellers.length > 0;
  const heroPreloads = getHeroPreloadLinks();
  // PERF: hero artik SERVER-render — gercek LCP gorseli + baslik ham HTML'de.
  // Veri build-time snapshot'tan; HeroBannersSection bunu initial state olarak
  // alir, client-ilk-render ayni veriyle seed'lenir (hydration mismatch yok).
  const heroBanners = getHeroBanners();
  const heroLayout = getHeroLayout();
  const heroSliderSettings = getHeroSliderSettings();
  const heroBannersKnown = getHeroBannersKnown();

  // SEO: anasayfanin ham HTML'inde gorunur baslik + marka aciklamasi + urun
  // ic linkleri bulunmali (Googlebot JS calistirmadan da indeksleyebilsin).
  // Gercek gorunur tasarim HomeClient'ta (hero/slider/carousel) client'ta render.
  return (
    <>
      {/* PERF: hero LCP gorselini server HTML head'inde preload et; tarayici
          HTML'i alir almaz indirmeye baslar (legacy hero client'ta gec mount
          oldugu icin LCP'yi ~1s iyilestirir). */}
      {heroPreloads.map((link, i) => (
        <link
          key={i}
          rel="preload"
          as="image"
          href={link.href}
          {...(link.imageSrcSet ? { imageSrcSet: link.imageSrcSet } : {})}
          {...(link.imageSizes ? { imageSizes: link.imageSizes } : {})}
          {...(link.type ? { type: link.type } : {})}
          {...(link.media ? { media: link.media } : {})}
          fetchPriority="high"
        />
      ))}

      <StructuredData
        data={[
          buildOrganizationSchema(),
          buildWebSiteSchema(),
          buildWebPageSchema(seoTitle, seoDescription, '/', 'WebPage'),
        ]}
      />

      {/* PERF: hero server-render — LCP gorseli + baslik ham HTML'de, JS beklemez.
          HomeClient (legacy Home) bunun ALTINDAKI urun bolumlerini client'ta mount eder. */}
      <HeroBannersSection
        initialBanners={heroBanners}
        initialHeroLayout={heroLayout}
        initialHeroSliderSettings={heroSliderSettings}
        initialHeroBannersKnown={heroBannersKnown}
      />

      {shouldRenderSsrDeals && (
        <HomeDealsSsrSection initialProducts={homeProducts.deals as Product[]} />
      )}

      {shouldRenderSsrBestSellers && (
        <HomeBestSellersSsrSection initialProducts={homeProducts.bestSellers as Product[]} />
      )}

      <HomeClient
        skipDealsSection={shouldRenderSsrDeals}
        skipBestSellersSection={shouldRenderSsrBestSellers}
      />

      <div className="sr-only">
        <h1>İlen Design — Doğal ve Özgün Tasarımlı Ahşap Saksılar</h1>
        <p>{seoDescription}</p>
        <h2>Ürünlerimiz</h2>
        {products.length > 0 && (
          <ul>
            {products.map((product) => {
              const slug = product.seoSlug || product.id;
              return (
                <li key={product.id}>
                  <Link href={`/urun/${slug}/`}>
                    <span>{product.name}</span>
                    {typeof product.price === 'number' && (
                      <span>{product.price.toLocaleString('tr-TR')} ₺</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p>
          <Link href="/urunler">Tüm ürünleri keşfedin</Link>
        </p>
      </div>
    </>
  );
}
