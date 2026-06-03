import type { MetadataRoute } from 'next';
import { absoluteUrl, canonicalUrl } from '@/src/utils/seo';
import {
  getAllProducts,
  getCategorySlugs,
  getSnapshotGeneratedAt,
} from './_lib/productSnapshot';

// Sitemap build-time'da uretilir; Next /sitemap.xml endpoint'i olarak servis eder.
// Eski public/sitemap.xml elle bakimliydi - Faz 9'da silindi.

// trailingSlash KAPALI: rotalar slash'siz tutulur ki canonicalUrl ile uretilen
// sitemap URL'leri gercek (redirect'siz) URL'lerle birebir eslessin.
const STATIC_ROUTES = [
  '/',
  '/urunler',
  '/calismalarimiz',
  '/blog',
  '/musteri-yorumlari',
  '/sikca-sorulan-sorular',
  '/hakkimizda',
  '/uretim-surecimiz',
  '/iletisim',
  '/kullanim-sartlari',
  '/cerez-politikasi',
] as const;

const collectProductImageUrls = (product: { imageUrl?: string; gallery?: string[] }) => {
  const urls = new Set<string>();

  [product.imageUrl, ...(product.gallery ?? [])].forEach((url) => {
    const trimmedUrl = typeof url === 'string' ? url.trim() : '';
    if (trimmedUrl) urls.add(absoluteUrl(trimmedUrl));
  });

  return Array.from(urls);
};

export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified = snapshot'in uretildigi an (admin son "Canliya Yayinla").
  // Tum icerik tek snapshot'tan geldigi icin (ürünlerin tekil updatedAt'i yok)
  // tum URL'ler ayni tazelik tarihini paylasir. Her build'de `new Date()` vermek
  // tum sayfalari "bugun degisti" gosterip Googlebot'u gereksiz tam yeniden
  // taramaya itiyordu; snapshot tarihi degismedikce lastModified de degismez.
  const lastModified = getSnapshotGeneratedAt() ?? new Date();
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_ROUTES) {
    entries.push({
      url: canonicalUrl(path),
      lastModified,
      changeFrequency: path === '/' ? 'weekly' : 'monthly',
      priority: path === '/' ? 1 : 0.7,
    });
  }

  for (const kategori of getCategorySlugs()) {
    entries.push({
      url: canonicalUrl(`/urunler/${kategori}`),
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  for (const product of getAllProducts().filter((p) => p.seoNoIndex !== true)) {
    const slug = product.seoSlug || product.id;
    entries.push({
      url: canonicalUrl(`/urun/${slug}`),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
      images: collectProductImageUrls(product),
    });
  }

  return entries;
}
