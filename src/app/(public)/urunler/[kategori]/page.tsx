import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getAllProducts,
  getCategorySlugs,
  getProductsByCategory,
  type SnapshotProduct,
} from '../../../_lib/productSnapshot';
import CategoryClient from './CategoryClient';

interface CategoryPageProps {
  params: Promise<{ kategori: string }>;
}

// Ozel filtreler: gercek urun kategorisi degil, legacy Products'in client'ta
// uyguladigi filtreler. URL slug'lari legacy navigasyonla esit olmali
// (bkz. src/legacy-pages/Products.tsx handleCategoryChange).
//   - İndirimli Ürünler -> /urunler/indirimli
//   - Çok Satanlar       -> /urunler/cok-satanlar
const SPECIAL_FILTERS: Record<string, { title: string; match: (p: SnapshotProduct) => boolean }> = {
  indirimli: {
    title: 'İndirimli Ürünler',
    match: (p) =>
      Boolean(
        (p as { isPriceDropped?: boolean }).isPriceDropped ||
          (typeof p.oldPrice === 'number' && typeof p.price === 'number' && p.oldPrice > p.price)
      ),
  },
  'cok-satanlar': {
    title: 'Çok Satanlar',
    match: (p) => Boolean((p as { isBestSeller?: boolean }).isBestSeller),
  },
};

// SSG: tum bilinen kategoriler + ozel filtreler build-time'da uretilir.
export function generateStaticParams() {
  const categorySlugs = getCategorySlugs().map((kategori) => ({ kategori }));
  const specialSlugs = Object.keys(SPECIAL_FILTERS).map((kategori) => ({ kategori }));
  return [...categorySlugs, ...specialSlugs];
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { kategori } = await params;
  const special = SPECIAL_FILTERS[kategori];
  const products = special
    ? getAllProducts().filter(special.match)
    : getProductsByCategory(kategori);
  const categoryDisplayName =
    special?.title || products[0]?.categoryName || products[0]?.category || kategori;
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
  const special = SPECIAL_FILTERS[kategori];
  const products = special
    ? getAllProducts().filter(special.match)
    : getProductsByCategory(kategori);

  // Ozel filtreler (indirimli/cok-satanlar) snapshot'ta bos olsa bile 404
  // DONMEZ: legacy Products client'ta Firestore'dan canli veriyle doldurur.
  // Sadece gercek bir kategori slug'i hic urun icermiyorsa 404.
  if (!special && products.length === 0) {
    notFound();
  }
  const categoryDisplayName =
    special?.title || products[0]?.categoryName || products[0]?.category || kategori;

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
