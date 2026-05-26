import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { slugifySeo } from '../src/utils/seoPath.js';
import seoRoutes from './seoRoutes.cjs';

const rootDir = process.cwd();
const publicDir = join(rootDir, 'public');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const snapshotPath = join(publicDir, 'homepage-snapshot.json');
const { staticSitemapRoutes: staticRoutes } = seoRoutes;

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const normalizeRoutePath = (path = '/') => {
  const normalizedPath = `${path}`.startsWith('/') ? `${path}` : `/${path}`;
  const withoutTrailingSlash = normalizedPath.replace(/\/+$/, '') || '/';
  return withoutTrailingSlash === '/' ? '/' : `${withoutTrailingSlash}/`;
};

const normalizeUrl = (path) => `${siteUrl}${normalizeRoutePath(path)}`;


const getProductPath = (product) =>
  `/urun/${encodeURIComponent(product.id)}/${encodeURIComponent(slugifySeo(product.seoSlug || product.name || product.id, 'urun'))}`;

const getCategoryPath = (category) =>
  `/urunler/${encodeURIComponent(slugifySeo(category, 'kategori'))}`;

const readSnapshot = () => {
  if (!existsSync(snapshotPath)) return null;

  try {
    return JSON.parse(readFileSync(snapshotPath, 'utf8'));
  } catch (err) {
    console.warn(`Homepage snapshot okunamadi, urun URL'leri sitemap'e eklenmedi: ${err.message}`);
    return null;
  }
};

const collectSnapshotProducts = (snapshot) => {
  const productsById = new Map();
  const allProducts = Array.isArray(snapshot?.allProducts) ? snapshot.allProducts : null;
  const groups = snapshot?.homeProducts || {};

  const addProduct = (product) => {
    if (product && product.isActive !== false && product.seoNoIndex !== true && typeof product.id === 'string' && product.id.trim()) {
      productsById.set(product.id.trim(), product);
    }
  };

  if (allProducts) {
    allProducts.forEach(addProduct);
    return Array.from(productsById.values());
  }

  ['deals', 'bestSellers', 'newArrivals'].forEach((key) => {
    const products = Array.isArray(groups[key]) ? groups[key] : [];
    products.forEach(addProduct);
  });

  return Array.from(productsById.values());
};

const snapshot = readSnapshot();
const snapshotProducts = collectSnapshotProducts(snapshot);
const seenCategorySlugs = new Set();
const categoryRoutes = snapshotProducts
  .filter((product) => typeof product.category === 'string' && product.category.trim())
  .filter((product) => {
    const slug = slugifySeo(product.category, 'kategori');
    if (seenCategorySlugs.has(slug)) return false;
    seenCategorySlugs.add(slug);
    return true;
  })
  .map((product) => ({
    path: getCategoryPath(product.category),
  }));
const productRoutes = snapshotProducts.map((product) => ({
  path: getProductPath(product),
}));

const urls = [...staticRoutes, ...categoryRoutes, ...productRoutes];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>
    <loc>${escapeXml(normalizeUrl(url.path))}</loc>
  </url>`).join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /*?*

Sitemap: ${siteUrl}/sitemap.xml
`;

writeFileSync(join(publicDir, 'sitemap.xml'), sitemap);
writeFileSync(join(publicDir, 'robots.txt'), robots);

console.log(`SEO files generated for ${siteUrl}`);
console.log(`Routes in sitemap: ${urls.length}`);
