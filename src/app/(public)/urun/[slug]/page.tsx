import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  absoluteUrl,
  buildProductStructuredData,
  canonicalUrl,
  inferImageMimeType,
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
// urun bilgileri (ad, fiyat, aciklama, gorsel) bulunmali. Asil gorunur tasarim
// ProductDetailClient ile build-time PRERENDER edilip statik HTML'e gomulur.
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
  // OG gorsel MIME tipi (uzantidan). WhatsApp/Facebook/iMessage gibi kazima
  // yapan platformlar og:image:type varken gorseli daha guvenilir onizler.
  const imageType = image ? inferImageMimeType(image) : undefined;
  const meta = seoToMetadata({
    title,
    description,
    canonical: url,
    ogTitle: `${title} - İlen Design`,
    ogDescription: description,
    ogImage: image,
    ogImageAlt: imageAlt,
    ogImageType: imageType,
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

  // aggregateRating: SADECE gercek, onaylanmis yorumlardan turetilen
  // reviewAggregate snapshot'ta varsa bagla. Veri productReviews koleksiyonundan
  // (isPublished=true) exporter ile snapshot'a yazilir -> sahte/uydurma rating
  // YOK (Google uydurma rating'e manuel ceza verir). Yoksa undefined birakilir,
  // sema aggregateRating dugumunu hic uretmez (bkz productSchema.js
  // buildAggregateRatingNode null -> atlanir).
  const aggregateRating =
    product.reviewAggregate &&
    product.reviewAggregate.ratingCount > 0 &&
    product.reviewAggregate.ratingAverage > 0
      ? product.reviewAggregate
      : null;

  const productSchema = buildProductStructuredData(
    {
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
    },
    // dateModified = en son yayinlanan yorumun tarihi (varsa). Yorumlarin
    // guncel/gercek oldugunu Google'a bildirir; rating yoksa schema'ya yazilmaz.
    { aggregateRating, dateModified: aggregateRating?.latestReviewAt ?? null }
  );

  return (
    <article>
      <StructuredData data={productSchema} />

      {/* Gercek gorunur urun detay tasarimi (legacy Vite ProductDetail) artik
          build-time PRERENDER ediliyor (ssr:false kaldirildi). Galeri, baslik,
          fiyat, aciklama, rozetler, breadcrumb, yorumlar ve benzer urunler statik
          HTML'e gomulur -> Googlebot tasarimi JS calistirmadan gorur; ayri sr-only
          SEO blogu artik gereksiz (cift <h1>/icerik yaratmamak icin kaldirildi). */}
      <ProductDetailClient />
    </article>
  );
}
