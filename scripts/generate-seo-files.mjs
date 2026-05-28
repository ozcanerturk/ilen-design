import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { getSeoProductPath, slugifySeo } from '../src/utils/seoPath.js';
import seoRoutes from './seoRoutes.cjs';

const rootDir = process.cwd();
const publicDir = join(rootDir, 'public');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const snapshotPath = join(publicDir, 'homepage-snapshot.json');
const blogPostsPath = join(publicDir, 'blog-posts.json');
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


const getProductPath = (product) => getSeoProductPath(product);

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

const readBlogPosts = () => {
  if (!existsSync(blogPostsPath)) return [];
  try {
    const data = JSON.parse(readFileSync(blogPostsPath, 'utf8'));
    return Array.isArray(data?.posts) ? data.posts : [];
  } catch (err) {
    console.warn(`Blog yazilari okunamadi, sitemap'e eklenmedi: ${err.message}`);
    return [];
  }
};

const collectIndexableBlogPosts = (posts) =>
  posts.filter((post) =>
    post &&
    post.status === 'published' &&
    post.seoNoIndex !== true &&
    typeof post.slug === 'string' &&
    post.slug.trim()
  );

const collectProductImageUrls = (product) => {
  const urls = [];
  if (typeof product?.imageUrl === 'string' && product.imageUrl.trim()) {
    urls.push(product.imageUrl.trim());
  }
  if (Array.isArray(product?.gallery)) {
    product.gallery.forEach((url) => {
      if (typeof url === 'string' && url.trim() && !urls.includes(url.trim())) {
        urls.push(url.trim());
      }
    });
  }
  return urls;
};

const snapshot = readSnapshot();
const snapshotProducts = collectSnapshotProducts(snapshot);
const blogPosts = collectIndexableBlogPosts(readBlogPosts());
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
    images: [],
  }));
const productRoutes = snapshotProducts.map((product) => ({
  path: getProductPath(product),
  images: collectProductImageUrls(product),
}));
const blogRoutes = blogPosts.map((post) => ({
  path: `/blog/${encodeURIComponent(post.slug)}`,
  images: typeof post.coverImageUrl === 'string' && post.coverImageUrl.trim() ? [post.coverImageUrl] : [],
}));

const urls = [
  ...staticRoutes.map((route) => ({ path: route.path, images: [] })),
  ...categoryRoutes,
  ...productRoutes,
  ...blogRoutes,
];
const hasImageNamespace = urls.some((url) => Array.isArray(url.images) && url.images.length > 0);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${hasImageNamespace ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"' : ''}>
${urls.map((url) => {
  const imageNodes = Array.isArray(url.images)
    ? url.images.map((imageUrl) => `    <image:image>\n      <image:loc>${escapeXml(imageUrl)}</image:loc>\n    </image:image>`).join('\n')
    : '';
  return `  <url>
    <loc>${escapeXml(normalizeUrl(url.path))}</loc>${imageNodes ? `\n${imageNodes}` : ''}
  </url>`;
}).join('\n')}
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
console.log(`Routes in sitemap: ${urls.length} (blog: ${blogRoutes.length}, products: ${productRoutes.length})`);
