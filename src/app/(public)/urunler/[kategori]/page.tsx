import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getCategorySlugs,
  getProductsByCategory,
} from '../../../_lib/productSnapshot';
import CategoryClient from './CategoryClient';

interface CategoryPageProps {
  params: Promise<{ kategori: string }>;
}

// SSG: tum bilinen kategoriler build-time'da uretilir.
export function generateStaticParams() {
  return getCategorySlugs().map((kategori) => ({ kategori }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { kategori } = await params;
  const products = getProductsByCategory(kategori);
  const categoryDisplayName =
    products[0]?.categoryName || products[0]?.category || kategori;
  // title'a ` | İlen Design` eklemiyoruz; root layout template'i ekliyor.
  const description = `${categoryDisplayName} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`;
  const url = canonicalUrl(`/urunler/${kategori}`);
  return seoToMetadata({
    title: categoryDisplayName,
    description,
    canonical: url,
    ogTitle: `${categoryDisplayName} | İlen Design`,
    ogDescription: description,
    ogUrl: url,
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { kategori } = await params;
  const products = getProductsByCategory(kategori);
  if (products.length === 0) {
    notFound();
  }
  const categoryDisplayName =
    products[0]?.categoryName || products[0]?.category || kategori;

  return (
    <>
      {/* Gercek gorunur tasarim: legacy (Vite) urunler listesi kategori filtreli,
          client'ta mount. */}
      <CategoryClient />

      {/* SEO blogu: Googlebot bu kategorinin urunlerini ve ic linkleri HTML
          body'sinde gorsun diye. Gorsel olarak gizli (sr-only). */}
      <div className="sr-only">
        <nav>
          <Link href="/">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler/">Ürünler</Link>
          {' / '}
          <span>{categoryDisplayName}</span>
        </nav>
        <h1>{categoryDisplayName}</h1>
        <p>{products.length} ürün</p>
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
      </div>
    </>
  );
}
