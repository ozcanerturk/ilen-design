import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getCategorySlugs,
  getProductsByCategory,
} from '../../../_lib/productSnapshot';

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
  const title = `${categoryDisplayName} | İlen Design`;
  const description = `${categoryDisplayName} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`;
  const url = canonicalUrl(`/urunler/${kategori}`);
  return seoToMetadata({
    title,
    description,
    canonical: url,
    ogTitle: title,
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
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+1rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="mb-4 text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-700">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler/" className="hover:text-stone-700">Ürünler</Link>
          {' / '}
          <span className="text-stone-700">{categoryDisplayName}</span>
        </nav>

        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-normal text-stone-950 md:text-4xl">{categoryDisplayName}</h1>
          <p className="mt-2 text-xs text-stone-500">{products.length} ürün</p>
        </div>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => {
            const slug = product.seoSlug || product.id;
            const href = `/urun/${slug}/`;
            return (
              <li key={product.id}>
                <Link
                  href={href}
                  className="group block overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm transition-shadow hover:shadow-lg"
                >
                  {product.imageUrl && (
                    <div className="aspect-square overflow-hidden bg-stone-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.imageUrl}
                        alt={product.seoImageAlt || `${product.name} - İlen Design`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <h2 className="line-clamp-2 text-sm font-medium text-stone-950 md:text-base">
                      {product.name}
                    </h2>
                    {typeof product.price === 'number' && (
                      <p className="mt-2 font-semibold text-stone-950">
                        {product.price.toLocaleString('tr-TR')} ₺
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
