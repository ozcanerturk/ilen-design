import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Server-side product fetcher.
// public/homepage-snapshot.json build sirasinda Firebase Functions ile
// uretiliyor (firebase-functions/exportHomepageSnapshot.js). Bu dosya
// admin'in en son onayladigi tum aktif urunleri iceriyor.
//
// Next build sirasinda fs.readFileSync ile okuyup SSG sayfalar uretiyoruz.
// Cloudflare Workers runtime'inda bu dosya bundle'a embedded olur (build-time read).

export interface SnapshotProduct {
  id: string;
  name: string;
  description?: string;
  price?: number;
  oldPrice?: number;
  imageUrl?: string;
  imageVariants?: Array<{ url: string; width: number }>;
  gallery?: string[];
  category?: string;
  categoryName?: string;
  categoryNames?: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoSlug?: string;
  seoImageAlt?: string;
  seoKeywords?: string;
  seoNoIndex?: boolean;
  sku?: string;
  brand?: string;
  isActive?: boolean;
  isAvailable?: boolean;
  dimensions?: { width?: string | number; depth?: string | number; height?: string | number };
}

let cachedSnapshot: { allProducts?: SnapshotProduct[] } | null = null;

function loadSnapshot() {
  if (cachedSnapshot) return cachedSnapshot;
  try {
    const path = join(process.cwd(), 'public', 'homepage-snapshot.json');
    const content = readFileSync(path, 'utf8');
    cachedSnapshot = JSON.parse(content);
    return cachedSnapshot;
  } catch (err) {
    console.warn('[productSnapshot] homepage-snapshot.json okunamadi:', err);
    cachedSnapshot = { allProducts: [] };
    return cachedSnapshot;
  }
}

export function getAllProducts(): SnapshotProduct[] {
  const snap = loadSnapshot();
  return (snap?.allProducts ?? []).filter((p) => p?.isActive !== false);
}

export function getProductBySlug(slug: string): SnapshotProduct | null {
  const products = getAllProducts();
  return (
    products.find((p) => (p.seoSlug || p.id) === slug) ?? null
  );
}

export function getProductsByCategory(categorySlug: string): SnapshotProduct[] {
  const products = getAllProducts();
  return products.filter((p) => {
    const cats = [p.category, p.categoryName, ...(p.categoryNames ?? [])];
    return cats.some((c) => slugify(c) === categorySlug);
  });
}

export function getCategorySlugs(): string[] {
  const products = getAllProducts();
  const slugs = new Set<string>();
  for (const p of products) {
    const cats = [p.category, p.categoryName, ...(p.categoryNames ?? [])];
    for (const c of cats) {
      const s = slugify(c);
      if (s) slugs.add(s);
    }
  }
  return Array.from(slugs);
}

function slugify(input: string | undefined): string {
  if (!input) return '';
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
