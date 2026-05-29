import type { Metadata } from 'next';
import Link from 'next/link';
import { canonicalUrl } from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import { getAllProducts } from '../../_lib/productSnapshot';

const seoDescription = 'Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin.';
const seoCanonicalUrl = canonicalUrl('/urunler');

export const metadata: Metadata = seoToMetadata({
  title: 'Tüm Ürünler | İlen Design',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Tüm Ürünler | İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
});

// SSG: tum aktif urunler HTML'de server-render edilir. Bu sayfa Google'in
// urunleri indeksleyebilmesi icin KRITIK - eski Vite versiyonunda /urunler
// HTML'inde tek bir urun linki yoktu, hepsi JS ile gelirdi.
export default function ProductsPage() {
  const products = getAllProducts();

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+1rem)] pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-normal text-stone-950 md:text-4xl">Tüm Ürünler</h1>
          <p className="mt-3 text-sm text-stone-600 md:text-base">{seoDescription}</p>
          <p className="mt-2 text-xs text-stone-500">{products.length} ürün</p>
        </div>

        {products.length === 0 ? (
          <p className="text-center text-stone-500">Şu anda gösterilecek ürün bulunmuyor.</p>
        ) : (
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
                    {product.imageUrl ? (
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
                    ) : (
                      <div className="aspect-square bg-stone-200" />
                    )}
                    <div className="p-4">
                      <p className="text-xs uppercase tracking-widest text-[#937200]">
                        {product.categoryName || product.category || 'Ürün'}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-sm font-medium text-stone-950 md:text-base">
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
        )}
      </div>
    </div>
  );
}
