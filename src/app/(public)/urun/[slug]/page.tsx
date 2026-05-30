import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  absoluteUrl,
  buildProductStructuredData,
  canonicalUrl,
  truncateSeoDescription,
} from '@/src/utils/seo';
import StructuredData from '../../../_lib/StructuredData';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getAllProducts,
  getProductBySlug,
} from '../../../_lib/productSnapshot';
import ProductDetailClient from './ProductDetailClient';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

// SSG: Tum bilinen urunler build-time'da uretilir.
// KRITIK: Google'in urun sayfalarini indeksleyebilmesi icin HTML body'sinde
// urun bilgileri (ad, fiyat, aciklama, gorsel) bulunmali. Bu sayfa server-render.
export function generateStaticParams() {
  return getAllProducts().map((p) => ({ slug: p.seoSlug || p.id }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    return { title: 'Ürün Bulunamadı | İlen Design', robots: { index: false } };
  }
  // Root layout template'i (%s | İlen Design) zaten son eki ekliyor. seoTitle
  // veya fallback bu eki icerirse cift olusur; onu temizliyoruz.
  const rawTitle = product.seoTitle || product.name;
  const title = rawTitle.replace(/\s*\|\s*İlen Design\s*$/i, '').trim();
  const description = truncateSeoDescription(
    product.seoDescription || product.description || product.name
  );
  const url = canonicalUrl(`/urun/${slug}`);
  const meta = seoToMetadata({
    title,
    description,
    canonical: url,
    ogTitle: `${title} | İlen Design`,
    ogDescription: description,
    ogImage: product.imageUrl ? absoluteUrl(product.imageUrl) : undefined,
    ogImageAlt: product.seoImageAlt || `${product.name} - İlen Design`,
    ogType: 'website',
    ogUrl: url,
    robots: product.seoNoIndex ? 'noindex,nofollow' : undefined,
  });
  return meta;
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const description = truncateSeoDescription(
    product.seoDescription || product.description || product.name
  );
  const productSchema = buildProductStructuredData({
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description,
    imageUrl: product.imageUrl,
    gallery: product.gallery,
    price: product.price,
    seoSlug: product.seoSlug,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    seoImageAlt: product.seoImageAlt,
    sku: product.sku,
    brand: product.brand,
    isAvailable: product.isAvailable,
    dimensions: product.dimensions,
  });

  const categoryDisplayName = product.categoryName || product.category;

  return (
    <article>
      <StructuredData data={productSchema} />

      {/* Gercek gorunur tasarim: legacy (Vite) urun detay, client'ta mount.
          Galeri, rozetler, yorumlar, benzer urunler buradan gelir. */}
      <ProductDetailClient />

      {/* SEO blogu: Googlebot JS calistirmadan da urun ad/fiyat/aciklama/
          breadcrumb'i HTML body'sinde gorsun diye. Gorsel olarak gizli;
          icerik DOM'da kalir (sr-only). JSON-LD yukarida StructuredData'da. */}
      <div className="sr-only">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <nav className="mb-4 text-xs text-stone-500">
          <Link href="/" className="hover:text-stone-700">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler/" className="hover:text-stone-700">Ürünler</Link>
          {categoryDisplayName && (
            <>
              {' / '}
              <span className="text-stone-700">{categoryDisplayName}</span>
            </>
          )}
        </nav>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl bg-stone-100">
            {product.imageUrl ? (
              <picture>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={product.imageUrl}
                  alt={product.seoImageAlt || `${product.name} - İlen Design`}
                  width={800}
                  height={800}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                  decoding="async"
                />
              </picture>
            ) : (
              <div className="aspect-square bg-stone-200" />
            )}
          </div>

          <div>
            {categoryDisplayName && (
              <p className="mb-2 text-xs uppercase tracking-widest text-[#937200]">{categoryDisplayName}</p>
            )}
            <h1 className="mb-4 font-serif text-3xl font-normal text-stone-950 md:text-4xl">{product.name}</h1>

            {typeof product.price === 'number' && (
              <p className="mb-6 text-2xl font-semibold text-stone-950 md:text-3xl">
                {product.price.toLocaleString('tr-TR')} ₺
              </p>
            )}

            {description && (
              <div className="prose prose-stone mb-6 whitespace-pre-line text-sm leading-relaxed text-stone-700 md:text-base">
                {description}
              </div>
            )}

            {product.gallery && product.gallery.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-stone-600">
                  Galeri
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {product.gallery.slice(0, 6).map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={url}
                      alt={`${product.name} galeri ${i + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </article>
  );
}
