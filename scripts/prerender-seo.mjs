import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const rootDir = process.cwd();
const distDir = join(rootDir, 'dist');
const indexPath = join(distDir, 'index.html');
const snapshotPath = join(distDir, 'homepage-snapshot.json');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const defaultImage = `${siteUrl}/favicon-512.png`;

const staticRoutes = [
  {
    path: '/',
    title: 'ilen Design | Ahşap Saksı ve Bahçe Çiti Tasarımları',
    description: 'ilen Design; el işçiliği ahşap saksı, bahçe çiti ve doğal dış mekan tasarımlarını özel ölçü seçenekleriyle sunar.',
    type: 'website',
  },
  {
    path: '/urunler',
    title: 'Tüm Ürünler | ilen Design',
    description: 'Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin.',
    type: 'website',
  },
  {
    path: '/calismalarimiz',
    title: 'Çalışmalarımız | ilen Design',
    description: 'ilen Design tarafından tamamlanan ahşap saksı, bahçe çiti ve dış mekan tasarım çalışmalarını inceleyin.',
    type: 'website',
  },
  {
    path: '/hakkimizda',
    title: 'Hakkımızda | ilen Design',
    description: 'ilen Design ekibini, doğal ahşap tasarım yaklaşımını ve üretim sürecini yakından tanıyın.',
    type: 'website',
  },
  {
    path: '/iletisim',
    title: 'İletişim | ilen Design',
    description: 'Özel ölçü ahşap saksı, bahçe çiti ve dekoratif dış mekan ürünleri için ilen Design ile iletişime geçin.',
    type: 'website',
  },
  {
    path: '/cerez-politikasi',
    title: 'Çerez Politikası | ilen Design',
    description: 'ilen Design çerez kullanımı ve gizlilik tercihleri hakkında bilgi alın.',
    type: 'website',
  },
];

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeJsonScript = (value) =>
  JSON.stringify(value).replace(/</g, '\\u003c');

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

const truncateDescription = (value = '', maxLength = 155) => {
  const normalized = String(value).replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}...`;
};

const absoluteUrl = (value) => {
  if (!value) return defaultImage;
  if (/^https?:\/\//i.test(value)) return value;
  return `${siteUrl}${value.startsWith('/') ? value : `/${value}`}`;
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
    console.warn(`SEO prerender snapshot okunamadi: ${err.message}`);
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

const buildWebPageSchema = (route) => ({
  '@context': 'https://schema.org',
  '@type': route.schemaType || 'WebPage',
  '@id': `${siteUrl}${route.path}#webpage`,
  name: route.title,
  description: route.description,
  url: `${siteUrl}${route.path}`,
  inLanguage: 'tr-TR',
  isPartOf: {
    '@id': `${siteUrl}/#website`,
  },
});

const buildProductSchema = (product, path, description) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  '@id': `${siteUrl}${path}#product`,
  name: product.name,
  description,
  image: [product.imageUrl, ...(Array.isArray(product.gallery) ? product.gallery : [])]
    .filter(Boolean)
    .map(absoluteUrl),
  category: product.category,
  sku: product.sku || product.id,
  productID: product.id,
  brand: {
    '@type': 'Brand',
    name: product.brand || 'ilen Design',
  },
  offers: {
    '@type': 'Offer',
    url: `${siteUrl}${path}`,
    priceCurrency: 'TRY',
    price: Number(product.price || 0),
    availability: product.isAvailable === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
  },
});

const replaceOrInsert = (html, pattern, replacement) => {
  if (pattern.test(html)) return html.replace(pattern, replacement);
  return html.replace('</head>', `    ${replacement}\n  </head>`);
};

const applyRouteMeta = (baseHtml, route) => {
  const canonical = `${siteUrl}${route.path}`;
  const image = route.image || defaultImage;
  const imageAlt = route.imageAlt || route.title;
  const robots = route.robots || 'index,follow';
  const jsonLd = (route.structuredData || [buildWebPageSchema(route)])
    .map((item) => `<script type="application/ld+json" data-prerender-seo="true">${escapeJsonScript(item)}</script>`)
    .join('\n    ');

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`)
    .replace(/\s*<script type="application\/ld\+json" data-prerender-seo="true">[\s\S]*?<\/script>/g, '');

  html = replaceOrInsert(html, /<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(route.description)}" />`);
  html = replaceOrInsert(html, /<meta name="robots" content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${escapeHtml(robots)}" />`);
  html = replaceOrInsert(html, /<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonical)}" />`);
  html = replaceOrInsert(html, /<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(route.title)}" />`);
  html = replaceOrInsert(html, /<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(route.description)}" />`);
  html = replaceOrInsert(html, /<meta property="og:type" content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${escapeHtml(route.type || 'website')}" />`);
  html = replaceOrInsert(html, /<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(image)}" />`);
  html = replaceOrInsert(html, /<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonical)}" />`);
  html = replaceOrInsert(html, /<meta property="og:image:alt" content="[^"]*"\s*\/?>/i, `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:card" content="[^"]*"\s*\/?>/i, '<meta name="twitter:card" content="summary_large_image" />');
  html = replaceOrInsert(html, /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />`);

  return html.replace('</head>', `    ${jsonLd}\n  </head>`);
};

const writeRouteHtml = (route, html) => {
  const outputPath = route.path === '/'
    ? indexPath
    : join(distDir, route.path.replace(/^\/+/, ''), 'index.html');

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, applyRouteMeta(html, route), 'utf8');
};

if (!existsSync(indexPath)) {
  console.warn('SEO prerender atlandi: dist/index.html bulunamadi.');
  process.exit(0);
}

const baseHtml = readFileSync(indexPath, 'utf8');
const snapshot = readSnapshot();
const products = collectSnapshotProducts(snapshot);
const seenCategorySlugs = new Set();
const categoryRoutes = products
  .filter((product) => typeof product.category === 'string' && product.category.trim())
  .filter((product) => {
    const slug = slugifySeo(product.category, 'kategori');
    if (seenCategorySlugs.has(slug)) return false;
    seenCategorySlugs.add(slug);
    return true;
  })
  .map((product) => ({
    path: getCategoryPath(product.category),
    title: `${product.category} | ilen Design`,
    description: `${product.category} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`,
    type: 'website',
    schemaType: 'CollectionPage',
  }));
const productRoutes = products.map((product) => {
  const path = getProductPath(product);
  const description = product.seoDescription || truncateDescription(product.description || product.name || '');

  return {
    path,
    title: product.seoTitle || `${product.name} | ilen Design`,
    description,
    type: 'product',
    image: absoluteUrl(product.imageUrl),
    imageAlt: product.seoImageAlt || `${product.name} - ilen Design`,
    structuredData: [
      buildProductSchema(product, path, description),
      buildWebPageSchema({
        path,
        title: product.seoTitle || `${product.name} | ilen Design`,
        description,
        schemaType: 'ItemPage',
      }),
    ],
  };
});

[...staticRoutes, ...categoryRoutes, ...productRoutes].forEach((route) => {
  writeRouteHtml(route, baseHtml);
});

console.log(`SEO prerender routes generated: ${staticRoutes.length + categoryRoutes.length + productRoutes.length}`);
