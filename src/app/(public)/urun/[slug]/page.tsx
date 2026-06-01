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
    return { title: 'Ürün Bulunamadı', robots: { index: false } };
  }
  // Root layout template'i (%s - İlen Design) zaten son eki ekliyor. seoTitle
  // veya fallback bu eki icerirse cift olusur; onu temizliyoruz (eski "|" ve
  // yeni "-" ayiricilarinin ikisini de yakalar).
  const rawTitle = product.seoTitle || product.name;
  const title = rawTitle.replace(/\s*[|-]\s*İlen Design\s*$/i, '').trim();
  const description = truncateSeoDescription(
    product.seoDescription || product.description || product.name
  );
  const url = canonicalUrl(`/urun/${slug}`);
  const meta = seoToMetadata({
    title,
    description,
    canonical: url,
    ogTitle: `${title} - İlen Design`,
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
          breadcrumb'i HTML body'sinde gorsun diye (sr-only, gorsel olarak gizli).
          PERF: GORSEL KOYMUYORUZ. sr-only <img> gizli olsa bile tarayici indirir;
          ozellikle fetchPriority=high LCP'yi caliyordu. Gorsel SEO'su zaten
          og:image meta + JSON-LD image ile sagleniyor; legacy ProductDetail
          gercek gorseli (galeri/zoom) client'ta render ediyor. */}
      <div className="sr-only">
        <nav>
          <Link href="/">Ana Sayfa</Link>
          {' / '}
          <Link href="/urunler">Ürünler</Link>
          {categoryDisplayName && (
            <>
              {' / '}
              <span>{categoryDisplayName}</span>
            </>
          )}
        </nav>
        {categoryDisplayName && <p>{categoryDisplayName}</p>}
        <h1>{product.name}</h1>
        {typeof product.price === 'number' && (
          <p>{product.price.toLocaleString('tr-TR')} ₺</p>
        )}
        {description && <p>{description}</p>}
      </div>
    </article>
  );
}
