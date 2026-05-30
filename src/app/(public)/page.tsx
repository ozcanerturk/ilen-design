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
import HomeClient from './HomeClient';

const seoTitle = 'Doğal ve Özgün Tasarımlı Ahşap Saksılar';
const seoDescription = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
const seoCanonicalUrl = canonicalUrl('/');
const ogImage = absoluteUrl('/favicon/favicon-512x512.png');

export const metadata: Metadata = seoToMetadata({
  title: seoTitle,
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: `${seoTitle} | İlen Design`,
  ogDescription: seoDescription,
  ogImage,
  ogImageAlt: 'İlen Design — el işçiliği ahşap saksılar',
  ogUrl: seoCanonicalUrl,
});

export default function HomePage() {
  const products = getAllProducts();

  // SEO: anasayfanin ham HTML'inde gorunur baslik + marka aciklamasi + urun
  // ic linkleri bulunmali (Googlebot JS calistirmadan da indeksleyebilsin).
  // Gercek gorunur tasarim HomeClient'ta (hero/slider/carousel) client'ta render.
  return (
    <>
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
          <Link href="/urunler/">Tüm ürünleri keşfedin</Link>
        </p>
      </div>
    </>
  );
}
