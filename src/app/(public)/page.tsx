import type { Metadata } from 'next';
import Link from 'next/link';
import {
  absoluteUrl,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  canonicalUrl,
} from '@/src/utils/seo';
import { seoToMetadata } from '../_lib/seoToMetadata';
import StructuredData from '../_lib/StructuredData';
import { getAllProducts } from '../_lib/productSnapshot';
import { getHeroPreloadLinks } from '../_lib/heroPreload';
import HomeClient from './HomeClient';

// Anasayfa basligi marka-once formatinda ve TEK parca olmali:
// "İlen Design - Doğal ve Özgün Ahşap Saksılar". Root layout template'i
// (%s - İlen Design) cocuk sayfalara son ek ekler; burada cift olmamasi icin
// title'i `absolute` veriyoruz (template uygulanmaz).
const seoTitle = 'İlen Design - Doğal ve Özgün Ahşap Saksılar';
const seoDescription = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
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
  const heroPreloads = getHeroPreloadLinks();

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

      <HomeClient />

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
