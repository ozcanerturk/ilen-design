import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  absoluteUrl,
  buildBreadcrumbSchema,
  buildProductStructuredData,
  canonicalUrl,
  getCategoryPath,
  inferImageMimeType,
  truncateSeoDescription,
} from '@/src/utils/seo';
import StructuredData from '../../../_lib/StructuredData';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import {
  getAllProducts,
  getProductBySlug,
  getSimilarProducts,
  getSnapshotGeneratedAt,
} from '../../../_lib/productSnapshot';
import type { Product } from '@/src/types';
import { SIMILAR_PRODUCTS_DISPLAY_LIMIT } from '@/src/hooks/useProductDetailData';
import { getProductHeroPreload } from '../../../_lib/productHeroPreload';
import { fetchPriorityAttr, imagePreloadAttrs } from '@/src/utils/fetchPriorityAttr';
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

  // Bireysel yorum node'lari: SADECE gercek aggregateRating varken anlamli.
  // Google urun yildizi (rich snippet) icin aggregateRating YANINDA en az bir
  // gercek `review` node ister. Yorumlar snapshot'a exporter ile yazilir
  // (isPublished=true onayli yorumlardan); yoksa undefined -> review node uretilmez.
  const reviews =
    aggregateRating && Array.isArray(product.reviews) && product.reviews.length > 0
      ? product.reviews
      : null;

  const productSchema = buildProductStructuredData(
    {
      id: product.id,
      name: product.name,
      category: product.category,
      colorName: product.colorName,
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
      // VideoObject schema icin urunun YouTube tanitim videosu (varsa).
      youtubeUrl: product.youtubeUrl,
    },
    {
      aggregateRating,
      reviews,
      // dateModified = en son yayinlanan yorumun tarihi (varsa). Yorumlarin
      // guncel/gercek oldugunu Google'a bildirir; rating yoksa schema'ya yazilmaz.
      dateModified: aggregateRating?.latestReviewAt ?? null,
      // VideoObject.uploadDate vekili: gercek YouTube tarihi bilinmiyor, snapshot
      // generatedAt ("icerik yayin tarihi") gecilir (uploadDate Google'da zorunlu).
      videoUploadDate: getSnapshotGeneratedAt()?.toISOString() ?? null,
    }
  );

  // BreadcrumbList schema: Google arama sonucunda URL yerine gezinme yolu
  // ("Ana Sayfa > Ürünler > [kategori] > [ürün]") gosterir -> CTR artar, site
  // yapisini netlestirir. Onceden YALNIZCA legacy <Seo> (client) ureteciyordu;
  // o data-next ile no-op'a gectigi icin SSG HTML'ine YAZILMIYORDU. Burada
  // SSG'de uretip Googlebot'un JS'siz gormesini sagliyoruz. Kategori adi gorunur
  // breadcrumb (ProductDetail.tsx) ile AYNI: product.categoryName.
  const categoryName = product.categoryName || product.category;
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Ana Sayfa', path: '/' },
    { name: 'Ürünler', path: '/urunler' },
    ...(categoryName ? [{ name: categoryName, path: getCategoryPath(categoryName) }] : []),
    { name: product.name, path: `/urun/${slug}` },
  ]);

  // PERF: Urun LCP gorseli (ana gorsel) icin <head> preload. Next App Router
  // bu <link>'i otomatik <head>'e hoist eder -> tarayici HTML'i alir almaz
  // gorseli indirmeye baslar (preload-scanner'in body'de bulmasini beklemez).
  const heroPreload = getProductHeroPreload(product);

  return (
    <article>
      {heroPreload && (
        <link
          rel="preload"
          as="image"
          href={heroPreload.href}
          {...imagePreloadAttrs(heroPreload)}
          {...(heroPreload.type ? { type: heroPreload.type } : {})}
          {...fetchPriorityAttr('high')}
        />
      )}
      <StructuredData data={[productSchema, breadcrumbSchema]} />

      {/* Gercek gorunur urun detay tasarimi build-time PRERENDER ediliyor
          (ssr:false yok). Galeri, baslik, fiyat, aciklama, rozetler, breadcrumb,
          yorumlar ve benzer urunler statik HTML'e gomulur -> Googlebot tasarimi
          JS calistirmadan gorur. Urun verisi SERVER'da snapshot'tan turetilip
          prop gecirilir; katalog JSON'u client bundle'ina GIRMEZ. */}
      <ProductDetailClient
        productId={product.id ?? slug}
        initialProduct={product as unknown as Product}
        initialSimilarProducts={
          // 3x havuz: ProductDetailSimilarProducts renk cesitliligi icin
          // round-robin secim yapar; yalnizca DISPLAY_LIMIT kadar aday
          // verilirse (eski hali) 2 renge sikisabiliyordu.
          getSimilarProducts(slug, SIMILAR_PRODUCTS_DISPLAY_LIMIT * 3) as unknown as Product[]
        }
      />
    </article>
  );
}
