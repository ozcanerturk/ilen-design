const fs = require('node:fs');
const path = require('node:path');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_STORY_LIMIT = 12;
const outputPath = path.resolve(__dirname, '../public/homepage-snapshot.json');
const sitemapOutputPath = path.resolve(__dirname, '../public/sitemap.xml');
const robotsOutputPath = path.resolve(__dirname, '../public/robots.txt');
const localEnvPath = path.resolve(__dirname, '../.env.local');

if (fs.existsSync(localEnvPath)) {
  const envFile = fs.readFileSync(localEnvPath, 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

const SITE_URL = (process.env.VITE_SITE_URL || process.env.SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.VITE_FIREBASE_PROJECT_ID ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'ilendesign';
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;

if (getApps().length === 0) {
  initializeApp({ projectId: PROJECT_ID });
}

const db = getFirestore();

const sortByOrder = (items) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

const isDiscountedProduct = (product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(String(product.discount).replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const stripUndefined = (value) => JSON.parse(JSON.stringify(value));

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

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

const staticSitemapRoutes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/urunler', priority: '0.9', changefreq: 'weekly' },
  { path: '/calismalarimiz', priority: '0.8', changefreq: 'monthly' },
  { path: '/hakkimizda', priority: '0.7', changefreq: 'monthly' },
  { path: '/iletisim', priority: '0.7', changefreq: 'monthly' },
  { path: '/cerez-politikasi', priority: '0.3', changefreq: 'yearly' },
];

const writeSeoFiles = (products, generatedAt) => {
  const lastmod = new Date(generatedAt || Date.now()).toISOString().slice(0, 10);
  const activeIndexableProducts = (products || [])
    .filter((product) => product && product.isActive !== false && product.seoNoIndex !== true && typeof product.id === 'string' && product.id.trim());
  const seenCategories = new Set();
  const categoryRoutes = activeIndexableProducts
    .filter((product) => typeof product.category === 'string' && product.category.trim())
    .filter((product) => {
      const slug = slugifySeo(product.category, 'kategori');
      if (seenCategories.has(slug)) return false;
      seenCategories.add(slug);
      return true;
    })
    .map((product) => ({
      path: getCategoryPath(product.category),
      priority: '0.8',
      changefreq: 'weekly',
    }));
  const seenProductIds = new Set();
  const productRoutes = activeIndexableProducts
    .filter((product) => {
      if (seenProductIds.has(product.id)) return false;
      seenProductIds.add(product.id);
      return true;
    })
    .map((product) => ({
      path: getProductPath(product),
      priority: '0.8',
      changefreq: 'weekly',
    }));

  const urls = [...staticSitemapRoutes, ...categoryRoutes, ...productRoutes];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${url.path}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

  fs.writeFileSync(sitemapOutputPath, sitemap, 'utf8');
  fs.writeFileSync(robotsOutputPath, robots, 'utf8');
};

const readExistingSnapshot = () => {
  if (!fs.existsSync(outputPath)) return null;

  try {
    return JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  } catch {
    return null;
  }
};

const isLocalHomepageAssetUrl = (url) =>
  typeof url === 'string' && url.startsWith('/homepage-assets/');

const fileExistsForPublicUrl = (url) => {
  if (!isLocalHomepageAssetUrl(url)) return false;
  return fs.existsSync(path.resolve(__dirname, '../public', url.replace(/^\//, '')));
};

const preserveLocalHeroAssets = (heroBanners, existingSnapshot) => {
  const existingHeroes = Array.isArray(existingSnapshot?.heroBanners)
    ? existingSnapshot.heroBanners
    : [];
  const existingById = new Map(existingHeroes.map((hero) => [hero.id, hero]));

  return heroBanners.map((hero) => {
    const existingHero = existingById.get(hero.id);
    if (!hero?.id || !existingHero) return hero;

    const nextHero = { ...hero };
    if (fileExistsForPublicUrl(existingHero.imageUrl)) {
      nextHero.imageUrl = existingHero.imageUrl;
    }

    if (Array.isArray(existingHero.imageVariants)) {
      const localVariants = existingHero.imageVariants.filter((variant) =>
        typeof variant?.width === 'number' && fileExistsForPublicUrl(variant.url)
      );

      if (localVariants.length > 0) {
        const localByWidth = new Map(localVariants.map((variant) => [variant.width, variant]));
        const remoteVariants = Array.isArray(nextHero.imageVariants) ? nextHero.imageVariants : [];
        const mergedVariants = remoteVariants.map((variant) =>
          localByWidth.get(variant.width) || variant
        );

        for (const localVariant of localVariants) {
          if (!mergedVariants.some((variant) => variant.width === localVariant.width)) {
            mergedVariants.push(localVariant);
          }
        }

        nextHero.imageVariants = sortByOrder(mergedVariants).sort((a, b) => a.width - b.width);
      }
    }

    return nextHero;
  });
};

const preserveLocalFirstStoryThumbnail = (stories, existingSnapshot) => {
  const firstStory = stories[0];
  const existingFirstStory = Array.isArray(existingSnapshot?.stories)
    ? existingSnapshot.stories[0]
    : null;

  if (!firstStory?.id || firstStory.id !== existingFirstStory?.id) return stories;
  if (!fileExistsForPublicUrl(existingFirstStory.thumbnailUrl)) return stories;

  return [
    {
      ...firstStory,
      thumbnailUrl: existingFirstStory.thumbnailUrl,
    },
    ...stories.slice(1),
  ];
};

const preserveLocalProductAssets = (homeProducts, existingSnapshot) => {
  const existingProducts = Object.values(existingSnapshot?.homeProducts || {})
    .flatMap((products) => Array.isArray(products) ? products : []);
  const existingById = new Map(existingProducts.map((product) => [product.id, product]));

  const preserveProduct = (product) => {
    const existingProduct = existingById.get(product.id);
    if (!product?.id || !existingProduct) return product;

    const nextProduct = { ...product };
    if (fileExistsForPublicUrl(existingProduct.imageUrl)) {
      nextProduct.imageUrl = existingProduct.imageUrl;
    }

    if (Array.isArray(existingProduct.imageVariants)) {
      const localVariants = existingProduct.imageVariants.filter((variant) =>
        typeof variant?.width === 'number' && fileExistsForPublicUrl(variant.url)
      );

      if (localVariants.length > 0) {
        const localByWidth = new Map(localVariants.map((variant) => [variant.width, variant]));
        const remoteVariants = Array.isArray(nextProduct.imageVariants) ? nextProduct.imageVariants : [];
        const mergedVariants = remoteVariants.map((variant) =>
          localByWidth.get(variant.width) || variant
        );

        for (const localVariant of localVariants) {
          if (!mergedVariants.some((variant) => variant.width === localVariant.width)) {
            mergedVariants.push(localVariant);
          }
        }

        nextProduct.imageVariants = mergedVariants.sort((a, b) => a.width - b.width);
      }
    }

    return nextProduct;
  };

  return {
    deals: (homeProducts.deals || []).map(preserveProduct),
    bestSellers: (homeProducts.bestSellers || []).map(preserveProduct),
    newArrivals: (homeProducts.newArrivals || []).map(preserveProduct),
  };
};

const compactProduct = (product) => stripUndefined({
  id: product.id,
  name: product.name,
  description: product.description || '',
  price: Number(product.price || 0),
  oldPrice: product.oldPrice,
  discount: product.discount,
  imageUrl: product.imageUrl,
  imageVariants: product.imageVariants || [],
  gallery: product.gallery || [],
  category: product.category || '',
  isBestSeller: product.isBestSeller || false,
  isNewArrival: product.isNewArrival || false,
  isLowStock: product.isLowStock || false,
  isActive: product.isActive !== false,
  isPriceDropped: product.isPriceDropped || false,
  cardBadgeVisibility: product.cardBadgeVisibility,
  seoTitle: product.seoTitle,
  seoDescription: product.seoDescription,
  seoSlug: product.seoSlug,
  seoImageAlt: product.seoImageAlt,
  seoKeywords: product.seoKeywords,
  seoNoIndex: product.seoNoIndex || false,
  sku: product.sku,
  brand: product.brand,
  isAvailable: product.isAvailable !== false,
  order: typeof product.order === 'number' ? product.order : 9999,
});

const compactHeroBanner = (banner) => {
  const compact = { ...banner };
  delete compact.createdAt;
  return stripUndefined(compact);
};

const compactStory = (story) => stripUndefined({
  id: story.id,
  title: story.title || '',
  imageUrl: story.imageUrl || '',
  thumbnailUrl: story.thumbnailUrl || '',
  items: Array.isArray(story.items)
    ? story.items
        .map((item) => ({
          type: item.type || 'image',
          url: item.url || '',
        }))
        .filter((item) => item.url)
    : [],
  order: typeof story.order === 'number' ? story.order : 9999,
});

const buildProductSnapshot = (products) => {
  const activeProducts = products.filter((product) => product.isActive !== false);
  const orderedProducts = sortByOrder(activeProducts);

  return {
    deals: orderedProducts
      .filter(isDiscountedProduct)
      .slice(0, SNAPSHOT_PRODUCT_LIMIT)
      .map(compactProduct),
    bestSellers: orderedProducts
      .filter((product) => product.isBestSeller)
      .slice(0, SNAPSHOT_PRODUCT_LIMIT)
      .map(compactProduct),
    newArrivals: [...activeProducts]
      .filter((product) => product.isNewArrival)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .slice(0, SNAPSHOT_PRODUCT_LIMIT)
      .map(compactProduct),
  };
};

const decodeFirestoreValue = (value) => {
  if (!value || typeof value !== 'object') return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) {
    const milliseconds = Date.parse(value.timestampValue);
    return {
      seconds: Number.isNaN(milliseconds) ? 0 : Math.floor(milliseconds / 1000),
      nanoseconds: 0,
    };
  }
  if ('arrayValue' in value) {
    return (value.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ('mapValue' in value) {
    return decodeFirestoreFields(value.mapValue.fields || {});
  }
  return undefined;
};

const decodeFirestoreFields = (fields) => {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)])
  );
};

const decodeFirestoreDocument = (document) => ({
  id: document.name.split('/').pop(),
  ...decodeFirestoreFields(document.fields || {}),
});

const fetchJson = async (url, options) => {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`REST ${response.status}: ${body.slice(0, 300)}`);
  }
  return response.json();
};

const readCollectionWithRest = async (collectionId) => {
  if (!FIREBASE_API_KEY) {
    throw new Error('VITE_FIREBASE_API_KEY bulunamadı; REST fallback çalışamaz.');
  }

  const documents = [];
  let pageToken = '';

  do {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collectionId}`);
    url.searchParams.set('key', FIREBASE_API_KEY);
    url.searchParams.set('pageSize', '300');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const data = await fetchJson(url.toString());
    documents.push(...(data.documents || []).map(decodeFirestoreDocument));
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return documents;
};

const readActiveProductsWithRest = async () => {
  if (!FIREBASE_API_KEY) {
    throw new Error('VITE_FIREBASE_API_KEY bulunamadı; REST fallback çalışamaz.');
  }

  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery?key=${FIREBASE_API_KEY}`;
  const data = await fetchJson(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'products' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'isActive' },
            op: 'EQUAL',
            value: { booleanValue: true },
          },
        },
      },
    }),
  });

  return data
    .map((row) => row.document)
    .filter(Boolean)
    .map(decodeFirestoreDocument);
};

const readSnapshotWithAdmin = async () => {
  const [heroSnapshot, productsSnapshot, storiesSnapshot] = await Promise.all([
    db.collection('heroBanners').get(),
    db.collection('products').get(),
    db.collection('stories').get(),
  ]);

  return {
    heroBanners: heroSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    products: productsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    stories: storiesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    canWriteFirestoreSnapshot: true,
  };
};

const readSnapshotWithRest = async () => ({
  heroBanners: await readCollectionWithRest('heroBanners'),
  products: await readActiveProductsWithRest(),
  stories: await readCollectionWithRest('stories'),
  canWriteFirestoreSnapshot: false,
});

async function main() {
  const existingSnapshot = readExistingSnapshot();
  let source;
  try {
    source = await readSnapshotWithAdmin();
  } catch (err) {
    console.warn(`Admin SDK okunamadı, public REST fallback deneniyor: ${err.message}`);
    source = await readSnapshotWithRest();
  }

  const heroBanners = preserveLocalHeroAssets(sortByOrder(
    source.heroBanners
  )
    .slice(0, SNAPSHOT_HERO_LIMIT)
    .map(compactHeroBanner), existingSnapshot);
  const stories = preserveLocalFirstStoryThumbnail(sortByOrder(source.stories || [])
    .slice(0, SNAPSHOT_STORY_LIMIT)
    .map(compactStory), existingSnapshot);

  const homeProducts = preserveLocalProductAssets(buildProductSnapshot(source.products), existingSnapshot);
  const snapshot = {
    version: 1,
    generatedAt: new Date().toISOString(),
    heroBanners,
    stories,
    homeProducts,
  };

  fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  writeSeoFiles(source.products, snapshot.generatedAt);

  if (source.canWriteFirestoreSnapshot) {
    await db.collection('settings').doc('homepageSnapshot').set({
      version: 1,
      heroBanners: snapshot.heroBanners,
      stories: snapshot.stories,
      homeProducts: snapshot.homeProducts,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  } else {
    console.warn('Firestore settings/homepageSnapshot yazımı atlandı; admin panelde Snapshot Yenile ile yazılabilir.');
  }

  console.log(`Homepage snapshot exported to ${outputPath}`);
  console.log(`SEO files exported to ${sitemapOutputPath} and ${robotsOutputPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
