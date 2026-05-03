import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = process.cwd();
const publicDir = join(rootDir, 'public');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const snapshotPath = join(publicDir, 'homepage-snapshot.json');

const staticRoutes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/urunler', priority: '0.9', changefreq: 'weekly' },
  { path: '/calismalarimiz', priority: '0.8', changefreq: 'monthly' },
  { path: '/hakkimizda', priority: '0.7', changefreq: 'monthly' },
  { path: '/iletisim', priority: '0.7', changefreq: 'monthly' },
  { path: '/cerez-politikasi', priority: '0.3', changefreq: 'yearly' },
];

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const normalizeUrl = (path) => `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;

const slugifySeo = (value, fallback = 'sayfa') => {
  const slug = String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[çğıöşü]/g, (char) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[char] || char))
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  return slug || fallback;
};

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
  const groups = snapshot?.homeProducts || {};

  ['deals', 'bestSellers', 'newArrivals'].forEach((key) => {
    const products = Array.isArray(groups[key]) ? groups[key] : [];
    products.forEach((product) => {
      if (product && product.isActive !== false && product.seoNoIndex !== true && typeof product.id === 'string' && product.id.trim()) {
        productsById.set(product.id.trim(), product);
      }
    });
  });

  return Array.from(productsById.values());
};

const snapshot = readSnapshot();
const lastmod = new Date(snapshot?.generatedAt || Date.now()).toISOString().slice(0, 10);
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
    priority: '0.8',
    changefreq: 'weekly',
  }));
const productRoutes = snapshotProducts.map((product) => ({
  path: getProductPath(product),
  priority: '0.8',
  changefreq: 'weekly',
}));

const urls = [...staticRoutes, ...categoryRoutes, ...productRoutes];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>
    <loc>${escapeXml(normalizeUrl(url.path))}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

writeFileSync(join(publicDir, 'sitemap.xml'), sitemap);
writeFileSync(join(publicDir, 'robots.txt'), robots);

console.log(`SEO files generated for ${siteUrl}`);
console.log(`Routes in sitemap: ${urls.length}`);
