import type { MetadataRoute } from 'next';
import { absoluteUrl, canonicalUrl, getBlogPostPath } from '@/src/utils/seo';
import {
  getAllProducts,
  getCategorySlugs,
  getSnapshotGeneratedAt,
} from './_lib/productSnapshot';
import { getAllBlogPosts } from './_lib/blogSnapshot';

// Sitemap build-time'da uretilir; Next /sitemap.xml endpoint'i olarak servis eder.
// Eski public/sitemap.xml elle bakimliydi - Faz 9'da silindi.

// trailingSlash KAPALI: rotalar slash'siz tutulur ki canonicalUrl ile uretilen
// sitemap URL'leri gercek (redirect'siz) URL'lerle birebir eslessin.
const STATIC_ROUTES = [
  '/',
  '/urunler',
  // Indirimli: kalici vitrin sayfasi. Indekslenebilir (robots meta yok, kendi
  // canonical'i var) ve 47 ic link aliyordu ama sitemap'ta degildi (tutarsizlik;
  // canli denetim bulgusu). "indirimli ahşap saksı" aramasini hedefler.
  '/urunler/indirimli',
  // "özel ölçü ahşap saksı" landing sayfasi: SERP'te adanmis rakip sayfa yok.
  '/ozel-olcu-ahsap-saksi',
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

const resolveLastModified = (value: string | undefined, fallback: Date) => {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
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

  for (const post of getAllBlogPosts().filter((p) => p.seoNoIndex !== true)) {
    const images = post.coverImageUrl ? [absoluteUrl(post.coverImageUrl)] : undefined;
    entries.push({
      url: canonicalUrl(getBlogPostPath(post.slug)),
      lastModified: resolveLastModified(post.updatedAt || post.publishedAt, lastModified),
      changeFrequency: 'monthly',
      priority: 0.75,
      images,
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
