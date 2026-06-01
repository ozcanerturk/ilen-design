import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  absoluteUrl,
  buildProductStructuredData,
  canonicalUrl,
  truncateSeoDescription,
} from '@/src/utils/seo';
import { getSmallestImageVariantUrl } from '@/src/utils/imageVariants';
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
  const image = product.imageUrl ? absoluteUrl(product.imageUrl) : undefined;
  const imageAlt = product.seoImageAlt || `${product.name} - İlen Design`;
  const meta = seoToMetadata({
    title,
    description,
    canonical: url,
    ogTitle: `${title} - İlen Design`,
    ogDescription: description,
    ogImage: image,
    ogImageAlt: imageAlt,
    ogType: 'website',
    ogUrl: url,
    twitterImage: image,
    twitterImageAlt: imageAlt,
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
  const productImageAlt = product.seoImageAlt || `${product.name} - İlen Design`;
  const seoImageSrc = product.imageUrl
    ? absoluteUrl(getSmallestImageVariantUrl(product.imageVariants) || product.imageUrl)
    : '';

  return (
    <article>
      <StructuredData data={productSchema} />

      {/* Gercek gorunur tasarim: legacy (Vite) urun detay, client'ta mount.
          Galeri, rozetler, yorumlar, benzer urunler buradan gelir. */}
      <ProductDetailClient />

      {/* SEO blogu: Googlebot JS calistirmadan da urun ad/fiyat/aciklama/
          breadcrumb ve bir crawl edilebilir urun gorselini HTML body'sinde
          gorsun diye (sr-only, gorsel olarak gizli). Kucuk varyant + lazy/low
          priority ile LCP'yi calmayacak sekilde tutulur; asil galeri client'ta
          legacy ProductDetail tarafindan render edilir. */}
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
        {seoImageSrc && (
          <figure>
            <img
              src={seoImageSrc}
              alt={productImageAlt}
              width={300}
              height={300}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              referrerPolicy="no-referrer"
            />
            <figcaption>{productImageAlt}</figcaption>
          </figure>
        )}
        {typeof product.price === 'number' && (
          <p>{product.price.toLocaleString('tr-TR')} ₺</p>
        )}
        {description && <p>{description}</p>}
      </div>
    </article>
  );
}
