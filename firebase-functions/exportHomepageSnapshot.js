const fs = require('node:fs');
const path = require('node:path');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { staticSitemapRoutes } = require('../scripts/seoRoutes.cjs');

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_POSTER_LIMIT = 6;
const SNAPSHOT_STORY_LIMIT = 12;
const SNAPSHOT_PUBLIC_CONTENT_LIMIT = 20;
const SNAPSHOT_ANNOUNCEMENT_LIMIT = 8;
const DEFAULT_NAVBAR_THEME = 'dark';
const DEFAULT_ANNOUNCEMENT_BACKGROUND = '#0a261d';
const DEFAULT_ANNOUNCEMENT_TEXT = '#D4AF37';
const outputPath = path.resolve(__dirname, '../public/homepage-snapshot.json');
const blogPostsOutputPath = path.resolve(__dirname, '../public/blog-posts.json');
const localEnvPath = path.resolve(__dirname, '../.env.local');

if (fs.existsSync(localEnvPath)) {
  const envFile = fs.readFileSync(localEnvPath, 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (!match || process.env[match[1]]) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const PROJECT_ID =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  'ilendesign';
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT =
  process.env.ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT === 'true';

if (getApps().length === 0) {
  initializeApp({ projectId: PROJECT_ID });
}

const db = getFirestore();
let slugifySeo;
let getSeoProductPath;

const sortByOrder = (items) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

// Anasayfa vitrin bolumu siralamasi: BOLUM-BAZLI order alani (dealsOrder /
// bestSellersOrder / newArrivalsOrder) varsa onu, yoksa genel `order`a duser.
// src/services/homepageSnapshotAdmin.ts:sortBySectionOrder ile AYNI mantik.
const sectionOrderValue = (product, key) => {
  const sectionOrder = product[key];
  if (typeof sectionOrder === 'number' && Number.isFinite(sectionOrder)) return sectionOrder;
  return typeof product.order === 'number' ? product.order : 9999;
};

const sortBySectionOrder = (products, key) =>
  [...products].sort((a, b) => sectionOrderValue(a, key) - sectionOrderValue(b, key));

const RESERVED_PRODUCT_FILTER_CATEGORIES = new Set([
  'T\u00fcm \u00dcr\u00fcnler',
  '\u00c7ok Satanlar',
  '\u0130ndirimli \u00dcr\u00fcnler',
]);

const isDiscountedProduct = (product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(String(product.discount).replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const stripUndefined = (value) => JSON.parse(JSON.stringify(value));

const PRODUCT_CARD_MESSAGE_ICON_IDS = new Set([
  'flame',
  'zap',
  'clock',
  'hourglass',
  'alarm',
  'timer',
  'bell',
  'sparkles',
  'star',
  'trending',
  'gift',
  'crown',
  'gem',
  'award',
  'badge-check',
  'shield-check',
  'leaf',
  'heart',
  'users',
]);
// src/utils/productCardMessages.ts MAX_PRODUCT_CARD_MESSAGES ile AYNI tutulmali.
const MAX_PRODUCT_CARD_MESSAGES = 30;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const optionalString = (value) =>
  typeof value === 'string' ? value : undefined;

const optionalBoolean = (value) =>
  typeof value === 'boolean' ? value : undefined;

const sanitizeProductCardMessageIcon = (value) => {
  const icon = optionalString(value)?.trim();
  return icon && PRODUCT_CARD_MESSAGE_ICON_IDS.has(icon) ? icon : undefined;
};

const normalizeProductCardMessages = (messages) => {
  const seen = new Set();
  return (Array.isArray(messages) ? messages : [])
    .filter(isPlainObject)
    .map((message) => ({
      id: optionalString(message.id) || `card-message-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: optionalString(message.text)?.trim() || '',
      enabled: optionalBoolean(message.enabled),
      bgColor: optionalString(message.bgColor),
      textColor: optionalString(message.textColor) || '#DC2626',
      borderColor: optionalString(message.borderColor),
      icon: sanitizeProductCardMessageIcon(message.icon) || 'clock',
    }))
    .filter((message) => {
      if (!message.text || seen.has(message.id)) return false;
      seen.add(message.id);
      return true;
    })
    .slice(0, MAX_PRODUCT_CARD_MESSAGES);
};

const compactProductCardMessages = (messages) => {
  const normalizedMessages = normalizeProductCardMessages(messages);
  return normalizedMessages.length > 0 ? normalizedMessages : undefined;
};

const isNavbarTheme = (value) =>
  value === 'light' || value === 'dark' || value === 'footer';

// Mirror of src/services/homepageSnapshot.ts:DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.
// Public JSON her zaman bu iki alani icermeli; eksikse istemci 'flex'e dusup
// admin'in 'slider' tercihini gormezden geliyor (CLS + yanlis ilk banner).
const DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS = {
  autoplayMs: 7000,
  showArrows: true,
  showDots: true,
  autoplayEnabled: true,
};

const sanitizeHeroLayout = (value) => (value === 'slider' ? 'slider' : 'flex');

const sanitizeHeroSliderSettings = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS };
  }

  const autoplayMs = typeof value.autoplayMs === 'number' && Number.isFinite(value.autoplayMs)
    ? Math.max(3000, Math.min(15000, value.autoplayMs))
    : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.autoplayMs;

  return {
    autoplayMs,
    showArrows: typeof value.showArrows === 'boolean' ? value.showArrows : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.showArrows,
    showDots: typeof value.showDots === 'boolean' ? value.showDots : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.showDots,
    autoplayEnabled: typeof value.autoplayEnabled === 'boolean' ? value.autoplayEnabled : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.autoplayEnabled,
  };
};

const normalizeAnnouncementMode = (mode) => {
  if (mode === 'marqueeFast' || mode === 'marqueeSlow') return 'marquee';
  if (
    mode === 'marquee' ||
    mode === 'marqueeReverse' ||
    mode === 'marqueeSingle' ||
    mode === 'marqueeSingleFast' ||
    mode === 'slider' ||
    mode === 'countdown'
  ) {
    return mode;
  }

  return 'marquee';
};

const normalizeAnnouncementSpeed = (speed) =>
  typeof speed === 'number' && Number.isFinite(speed)
    ? Math.min(10, Math.max(1, Math.round(speed)))
    : 5;

const normalizeAnnouncementColor = (value, fallback) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/iu.test(value.trim())
    ? value.trim()
    : fallback;

const normalizeAnnouncementFontSize = (value) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(18, Math.max(9, Math.round(value)))
    : 12;

const buildAnnouncementMessages = (banners, settings = {}) =>
  sortByOrder(banners || [])
    .filter((banner) => typeof banner?.text === 'string' && banner.text.trim())
    .slice(0, SNAPSHOT_ANNOUNCEMENT_LIMIT)
    .map((banner) => stripUndefined({
      text: banner.text.trim(),
      position: banner.position === 'left' || banner.position === 'right' ? banner.position : 'center',
      animationMode: normalizeAnnouncementMode(settings.animationMode ?? banner.animationMode),
      animationSpeed: normalizeAnnouncementSpeed(settings.animationSpeed ?? banner.animationSpeed),
      backgroundColor: normalizeAnnouncementColor(settings.backgroundColor ?? banner.backgroundColor, DEFAULT_ANNOUNCEMENT_BACKGROUND),
      textColor: normalizeAnnouncementColor(settings.textColor ?? banner.textColor, DEFAULT_ANNOUNCEMENT_TEXT),
      fontSize: normalizeAnnouncementFontSize(settings.fontSize ?? banner.fontSize),
      countdownEndsAt: typeof banner.countdownEndsAt === 'string' ? banner.countdownEndsAt : undefined,
      borderBottomEnabled: typeof settings.borderBottomEnabled === 'boolean'
        ? settings.borderBottomEnabled
        : banner.borderBottomEnabled === true,
      isSticky: banner.isSticky === true,
      order: typeof banner.order === 'number' ? banner.order : 0,
    }));

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');


const getProductPath = (product) => getSeoProductPath(product);

const getCategoryPath = (category) =>
  `/urunler/${encodeURIComponent(slugifySeo(category, 'kategori'))}`;

const normalizeRoutePath = (routePath = '/') => {
  const normalizedPath = `${routePath}`.startsWith('/') ? `${routePath}` : `/${routePath}`;
  const withoutTrailingSlash = normalizedPath.replace(/\/+$/, '') || '/';
  return withoutTrailingSlash === '/' ? '/' : `${withoutTrailingSlash}/`;
};

const buildAggregateMap = (aggregates) => {
  const map = new Map();
  (aggregates || []).forEach((entry) => {
    if (!entry || typeof entry.productId !== 'string') return;
    const ratingCount = typeof entry.ratingCount === 'number' ? Math.max(0, Math.floor(entry.ratingCount)) : 0;
    const ratingAverage = typeof entry.ratingAverage === 'number' ? Math.max(0, Math.min(5, entry.ratingAverage)) : 0;
    if (ratingCount <= 0 || ratingAverage <= 0) return;
    const latestReviewAt = typeof entry.latestReviewAt === 'string' && entry.latestReviewAt.trim()
      ? entry.latestReviewAt.trim()
      : undefined;
    map.set(entry.productId, {
      ratingCount,
      ratingAverage: Math.round(ratingAverage * 10) / 10,
      ...(latestReviewAt ? { latestReviewAt } : {}),
    });
  });
  return map;
};

const attachAggregateToProduct = (product, aggregateMap) => {
  if (!product) return product;
  const aggregate = aggregateMap.get(product.id);
  if (!aggregate) return product;
  return { ...product, reviewAggregate: aggregate };
};

const timestampLikeToIso = (value) => {
  if (!value) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const millis = Date.parse(trimmed);
    return Number.isFinite(millis) ? new Date(millis).toISOString() : trimmed;
  }

  if (typeof value === 'number') {
    const millis = value > 1_000_000_000_000 ? value : value * 1000;
    return Number.isFinite(millis) ? new Date(millis).toISOString() : undefined;
  }

  if (value instanceof Date) {
    const millis = value.getTime();
    return Number.isFinite(millis) ? value.toISOString() : undefined;
  }

  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;

  if (typeof value.toDate === 'function') {
    try {
      const date = value.toDate();
      if (date instanceof Date && Number.isFinite(date.getTime())) return date.toISOString();
    } catch {
      // Fall through to other timestamp shapes.
    }
  }

  if (typeof value.toMillis === 'function') {
    try {
      const millis = value.toMillis();
      return typeof millis === 'number' && Number.isFinite(millis)
        ? new Date(millis).toISOString()
        : undefined;
    } catch {
      // Fall through to seconds/nanoseconds.
    }
  }

  const seconds = typeof value.seconds === 'number'
    ? value.seconds
    : typeof value._seconds === 'number'
      ? value._seconds
      : 0;
  const nanoseconds = typeof value.nanoseconds === 'number'
    ? value.nanoseconds
    : typeof value._nanoseconds === 'number'
      ? value._nanoseconds
      : 0;

  if (seconds <= 0) return undefined;
  return new Date(seconds * 1000 + Math.floor(nanoseconds / 1_000_000)).toISOString();
};

const getReviewDatePublished = (review) =>
  timestampLikeToIso(review?.createdAt) ||
  timestampLikeToIso(review?.receivedAt) ||
  timestampLikeToIso(review?.submissionMetadata?.submittedAt);

// Her urune snapshot'a yazilacak bireysel yorum sayisi. Schema'da `review` node
// olarak cikar -> Google urun yildizi (rich snippet) icin aggregateRating YANINDA
// en az bir gercek review ister. Snapshot'i sismetmemek icin urun basina en yeni
// SNAPSHOT_REVIEWS_PER_PRODUCT yorumla sinirli tutariz.
const SNAPSHOT_REVIEWS_PER_PRODUCT = 5;
const REVIEW_COMMENT_MAX_LENGTH = 600;

// productReviews koleksiyonundan SADECE yayinlanmis (isPublished === true)
// yorumlari alip productId -> [yorum] map'i kurar. Her yorum sade bir sekle
// indirgenir (author, rating, comment, title, datePublished). En yeni N yorum
// (createdAt'e gore) tutulur. Sahte/onaysiz yorum ASLA snapshot'a girmez.
const buildReviewsMap = (reviews) => {
  const byProduct = new Map();
  (reviews || []).forEach((review) => {
    if (!review || review.isPublished !== true) return;
    const productId = typeof review.productId === 'string' ? review.productId.trim() : '';
    const authorName = typeof review.authorName === 'string' ? review.authorName.trim() : '';
    const comment = typeof review.comment === 'string' ? review.comment.trim() : '';
    const rating = typeof review.rating === 'number' ? Math.round(review.rating) : 0;
    if (!productId || !authorName || !comment || rating < 1 || rating > 5) return;

    const title = typeof review.title === 'string' ? review.title.trim() : '';
    // datePublished: gorunur yayin tarihi. createdAt tercih; yoksa receivedAt
    // veya site formu submittedAt. Admin SDK Timestamp ve REST timestamp string
    // sekillerinin ikisini de destekle.
    const datePublished = getReviewDatePublished(review);

    const entry = {
      authorName,
      rating: Math.max(1, Math.min(5, rating)),
      comment: comment.length > REVIEW_COMMENT_MAX_LENGTH ? `${comment.slice(0, REVIEW_COMMENT_MAX_LENGTH)}…` : comment,
      ...(title ? { title } : {}),
      ...(datePublished ? { datePublished } : {}),
    };
    if (!byProduct.has(productId)) byProduct.set(productId, []);
    byProduct.get(productId).push({ ...entry, _sortKey: datePublished || '' });
  });

  // Her urun icin en yeni N yorumu tut (datePublished azalan); _sortKey'i temizle.
  for (const [productId, list] of byProduct.entries()) {
    list.sort((a, b) => String(b._sortKey).localeCompare(String(a._sortKey)));
    byProduct.set(
      productId,
      list.slice(0, SNAPSHOT_REVIEWS_PER_PRODUCT).map(({ _sortKey, ...rest }) => rest)
    );
  }
  return byProduct;
};

const attachReviewsToProduct = (product, reviewsMap) => {
  if (!product) return product;
  const reviews = reviewsMap.get(product.id);
  if (!reviews || reviews.length === 0) return product;
  return { ...product, reviews };
};

const compactBlogPost = (post) => {
  const out = {
    id: post.id,
    slug: typeof post.slug === 'string' ? post.slug.trim() : '',
    title: typeof post.title === 'string' ? post.title : '',
    excerpt: typeof post.excerpt === 'string' ? post.excerpt : '',
    coverImageUrl: typeof post.coverImageUrl === 'string' ? post.coverImageUrl : '',
    coverImageVariants: keepImageVariants(post.coverImageVariants),
    coverImageAlt: typeof post.coverImageAlt === 'string' ? post.coverImageAlt : '',
    category: typeof post.category === 'string' ? post.category : '',
    tags: Array.isArray(post.tags) ? post.tags.filter((tag) => typeof tag === 'string') : [],
    author: typeof post.author === 'string' ? post.author : 'İlen Design',
    publishedAt: typeof post.publishedAt === 'string' ? post.publishedAt : '',
    updatedAt: typeof post.updatedAt === 'string' ? post.updatedAt : '',
    status: post.status === 'published' ? 'published' : 'draft',
    seoTitle: typeof post.seoTitle === 'string' ? post.seoTitle : '',
    seoDescription: typeof post.seoDescription === 'string' ? post.seoDescription : '',
    seoKeywords: typeof post.seoKeywords === 'string' ? post.seoKeywords : '',
    seoNoIndex: post.seoNoIndex === true,
    readingTimeMinutes: typeof post.readingTimeMinutes === 'number' ? post.readingTimeMinutes : 0,
  };
  return stripUndefined(out);
};

const writeBlogPostsForPrerender = (blogPosts) => {
  const compactPosts = (blogPosts || [])
    .map(compactBlogPost)
    .filter((post) => post.slug && post.title);
  fs.writeFileSync(blogPostsOutputPath, `${JSON.stringify({ posts: compactPosts }, null, 2)}\n`, 'utf8');
};

const collectProductImageUrls = (product) => {
  const urls = new Set();
  if (typeof product?.imageUrl === 'string' && product.imageUrl.trim()) {
    urls.add(product.imageUrl.trim());
  }
  if (Array.isArray(product?.gallery)) {
    product.gallery.forEach((url) => {
      if (typeof url === 'string' && url.trim()) urls.add(url.trim());
    });
  }
  return [...urls];
};

// (writeSeoFiles kaldirildi — sitemap.xml/robots.txt artik Next dinamik route'lari
// tarafindan uretiliyor; bu script'in urettigi statik public/ dosyalari onlari
// golgeliyordu. Bkz. yukaridaki not ve src/app/sitemap.ts.)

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

const placeholderTextValues = new Set([
  'baslik',
  'başlık',
  'alt metin',
  'alt yazı',
  'alt yazi',
  'buton yazısı',
  'buton yazisi',
  'kucuk etiket',
  'küçük etiket',
  'logo/metin',
  'rozet',
  'tarih rozeti',
]);

const normalizeSnapshotText = (value) =>
  String(value).trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');

const isPlaceholderText = (value) => {
  if (typeof value !== 'string') return false;
  const normalized = normalizeSnapshotText(value);
  if (!normalized) return false;
  if (placeholderTextValues.has(normalized)) return true;

  const parts = normalized.split(' ');
  return parts.length >= 4 && parts.every((part, index) => (
    index % 2 === 0
      ? part === 'alt'
      : part === 'yazı' || part === 'yazi'
  ));
};

const hasPlaceholderText = (item, fields) =>
  fields.some((field) => isPlaceholderText(item?.[field]));

const isPlaceholderHeroBanner = (banner) =>
  hasPlaceholderText(banner, ['title', 'subtitle', 'buttonText', 'badge']);

const isPlaceholderPromoPoster = (poster) =>
  hasPlaceholderText(poster, ['title', 'subtitle', 'eyebrow', 'dateLabel', 'logoText']);

const normalizeProductSeoImageAlt = (product) => {
  const alt = typeof product?.seoImageAlt === 'string' ? product.seoImageAlt.trim() : '';
  if (alt && alt !== '- İlen Design' && alt !== 'İlen Design' && alt !== '- ilen Design' && alt !== 'ilen Design') return alt;

  const name = typeof product?.name === 'string' ? product.name.trim() : '';
  return name ? `${name} - İlen Design` : undefined;
};

const keepLocalImageVariants = (variants) => {
  const localVariants = (Array.isArray(variants) ? variants : [])
    .filter((variant) => typeof variant?.width === 'number' && fileExistsForPublicUrl(variant.url))
    .sort((a, b) => a.width - b.width);

  return localVariants.length > 0 ? localVariants : undefined;
};

const keepImageVariants = (variants) => {
  const nextVariants = (Array.isArray(variants) ? variants : [])
    .filter((variant) => typeof variant?.width === 'number' && typeof variant?.url === 'string' && variant.url)
    .sort((a, b) => a.width - b.width);

  return nextVariants.length > 0 ? nextVariants : undefined;
};

const keepImageVariantMap = (variantMap, allowedUrls) => {
  if (!variantMap || typeof variantMap !== 'object' || Array.isArray(variantMap)) return undefined;
  const allowedUrlSet = new Set((allowedUrls || []).filter(Boolean));
  const entries = Object.entries(variantMap)
    .map(([url, variants]) => [url, keepImageVariants(variants)])
    .filter(([url, variants]) => allowedUrlSet.has(url) && Array.isArray(variants) && variants.length > 0);

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const LOCAL_HERO_ASSET_OVERRIDES = [
  {
    sourceUrls: new Set([
      'https://image-uploader.ilendesignn.workers.dev/91bb43ff-38da-4346-8a42-1639ae8772c6-whatsapp-image-2026-04-30-at-19-18-13-1.webp',
      'https://image-uploader.ilendesignn.workers.dev/bf276f26-e1ba-46a4-95ae-74ce7585a603-whatsapp-image-2026-04-30-at-19-18-13-1-400w.webp',
      'https://image-uploader.ilendesignn.workers.dev/380ab478-1675-449b-9d7c-16a7fa1d81fe-whatsapp-image-2026-04-30-at-19-18-13-1-800w.webp',
      'https://image-uploader.ilendesignn.workers.dev/6f1b7b50-956d-4238-95d9-e124d7748ea5-whatsapp-image-2026-04-30-at-19-18-13-1.webp',
    ]),
    sourceUrlIncludes: [
      'whatsapp-image-2026-04-30-at-19-18-13-1',
    ],
    imageUrl: '/homepage-assets/home-hero-lcp.webp',
    imageVariants: [
      { width: 400, url: '/homepage-assets/home-hero-lcp-400w.webp' },
      { width: 768, url: '/homepage-assets/home-hero-lcp-768w.webp' },
      { width: 800, url: '/homepage-assets/home-hero-lcp-800w.webp' },
      { width: 900, url: '/homepage-assets/home-hero-lcp.webp' },
    ],
  },
];

const heroUrlMatchesOverride = (url, override) => {
  const normalizedUrl = url.toLowerCase();
  return override.sourceUrls.has(url) ||
    (override.sourceUrlIncludes || []).some((pattern) =>
      normalizedUrl.includes(pattern.toLowerCase())
    );
};

const getLocalHeroAssetOverride = (hero) => {
  const heroUrls = [
    hero?.imageUrl,
    ...(Array.isArray(hero?.imageVariants) ? hero.imageVariants.map((variant) => variant?.url) : []),
  ].filter((url) => typeof url === 'string');

  const override = LOCAL_HERO_ASSET_OVERRIDES.find((item) =>
    heroUrls.some((url) => heroUrlMatchesOverride(url, item))
  );
  if (!override) return null;
  if (!fileExistsForPublicUrl(override.imageUrl)) return null;
  if (!override.imageVariants.every((variant) => fileExistsForPublicUrl(variant.url))) return null;

  return override;
};

const getHeroAssetSourceUrls = (hero) => [
  hero?.imageUrl,
  ...(Array.isArray(hero?.imageVariants) ? hero.imageVariants.map((variant) => variant?.url) : []),
].filter((url) => typeof url === 'string' && !isLocalHomepageAssetUrl(url));

const mergeLocalHeroAssetSourceUrls = (...sourceLists) => {
  const merged = new Set();
  sourceLists.flat().forEach((url) => {
    if (typeof url === 'string' && url.trim()) merged.add(url);
  });
  return [...merged];
};

const timestampToMillis = (value) => {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'number') return value > 1_000_000_000_000 ? value : value * 1000;
  if (typeof value !== 'object') return 0;

  const seconds = typeof value.seconds === 'number'
    ? value.seconds
    : typeof value._seconds === 'number'
      ? value._seconds
      : 0;
  const nanoseconds = typeof value.nanoseconds === 'number'
    ? value.nanoseconds
    : typeof value._nanoseconds === 'number'
      ? value._nanoseconds
      : 0;

  return seconds > 0 ? seconds * 1000 + Math.floor(nanoseconds / 1_000_000) : 0;
};

const preserveLocalHeroAssets = (heroBanners, existingSnapshot) => {
  const existingHeroes = Array.isArray(existingSnapshot?.heroBanners)
    ? existingSnapshot.heroBanners
    : [];
  const existingById = new Map(existingHeroes.map((hero) => [hero.id, hero]));
  const existingBySourceUrl = new Map();

  existingHeroes.forEach((hero) => {
    if (!Array.isArray(hero?.localAssetSourceUrls)) return;
    hero.localAssetSourceUrls.forEach((url) => {
      if (typeof url === 'string' && url.trim() && !existingBySourceUrl.has(url)) {
        existingBySourceUrl.set(url, hero);
      }
    });
  });

  return heroBanners.map((hero) => {
    const currentSourceUrls = getHeroAssetSourceUrls(hero);
    const localOverride = getLocalHeroAssetOverride(hero);
    if (localOverride) {
      return {
        ...hero,
        imageUrl: localOverride.imageUrl,
        imageVariants: localOverride.imageVariants,
        localAssetSourceUrls: currentSourceUrls,
      };
    }

    const existingHeroById = existingById.get(hero.id);
    const existingHero =
      existingHeroById ||
      currentSourceUrls.map((url) => existingBySourceUrl.get(url)).find(Boolean);
    if (!hero?.id || !existingHero) return hero;

    if (isLocalHomepageAssetUrl(existingHero.imageUrl) && !isLocalHomepageAssetUrl(hero.imageUrl)) {
      return hero;
    }

    const heroUpdatedAt = timestampToMillis(hero.updatedAt);
    const existingHeroUpdatedAt = timestampToMillis(existingHero.updatedAt);
    if (existingHeroById && heroUpdatedAt > 0 && existingHeroUpdatedAt > 0 && heroUpdatedAt !== existingHeroUpdatedAt) {
      return hero;
    }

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

    nextHero.localAssetSourceUrls = mergeLocalHeroAssetSourceUrls(
      existingHero.localAssetSourceUrls,
      currentSourceUrls
    );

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

const createLocalProductAssetPreserver = (existingSnapshot) => {
  const existingHomeProducts = Object.values(existingSnapshot?.homeProducts || {})
    .flatMap((products) => Array.isArray(products) ? products : []);
  const existingProducts = [
    ...(Array.isArray(existingSnapshot?.allProducts) ? existingSnapshot.allProducts : []),
    ...existingHomeProducts,
  ];
  const existingById = new Map(existingProducts.map((product) => [product.id, product]));

  return (product) => {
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
};

const preserveLocalProductAssets = (homeProducts, existingSnapshot) => {
  const preserveProduct = createLocalProductAssetPreserver(existingSnapshot);
  return {
    deals: (homeProducts.deals || []).map(preserveProduct),
    bestSellers: (homeProducts.bestSellers || []).map(preserveProduct),
    newArrivals: (homeProducts.newArrivals || []).map(preserveProduct),
  };
};

// Urun olculeri (En/Uzunluk/Yukseklik). Sadece dolu (string ya da pozitif sayi)
// degerler tasinir; hicbir alan yoksa undefined doner ve stripUndefined alani
// snapshot'tan tamamen cikarir. Bu alan eksik oldugunda urun detay sayfasinda
// olcu kartlari hic gorunmuyordu (bkz src/legacy-pages/ProductDetail.tsx).
const compactProductDimensions = (dimensions) => {
  if (!isPlainObject(dimensions)) return undefined;

  const normalizeValue = (value) => {
    if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : undefined;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed.length > 0 ? trimmed : undefined;
    }
    return undefined;
  };

  const next = stripUndefined({
    width: normalizeValue(dimensions.width),
    depth: normalizeValue(dimensions.depth),
    height: normalizeValue(dimensions.height),
  });

  return Object.keys(next).length > 0 ? next : undefined;
};

const normalizeProductColorName = (value) =>
  typeof value === 'string' ? value.trim() : '';

const normalizeProductColorHex = (value) => {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';

  const withHash = raw.startsWith('#') ? raw : `#${raw}`;
  const match = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(withHash);
  if (!match) return '';

  if (withHash.length === 4) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return withHash.toUpperCase();
};

const getProductColorDisplay = (product) => {
  const name = normalizeProductColorName(product.colorName);
  const hex = normalizeProductColorHex(product.colorHex);

  return name && hex ? { name, hex } : null;
};

const compactProduct = (product) => {
  const productColor = getProductColorDisplay(product);
  return stripUndefined({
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
    categoryId: product.categoryId,
    categoryName: product.categoryName || product.category || '',
    categoryNames: Array.isArray(product.categoryNames) ? product.categoryNames : undefined,
    colorId: product.colorId,
    colorName: productColor?.name,
    colorHex: productColor?.hex,
    isBestSeller: product.isBestSeller || false,
    isNewArrival: product.isNewArrival || false,
    isLowStock: product.isLowStock || false,
    isActive: product.isActive !== false,
    isPriceDropped: product.isPriceDropped || false,
    cardBadgeVisibility: product.cardBadgeVisibility,
    systemBadgeSettings: product.systemBadgeSettings,
    customBadges: product.customBadges,
    cardMessages: compactProductCardMessages(product.cardMessages),
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    seoSlug: product.seoSlug,
    seoImageAlt: normalizeProductSeoImageAlt(product),
    seoKeywords: product.seoKeywords,
    seoNoIndex: product.seoNoIndex || false,
    sku: product.sku,
    brand: product.brand,
    dimensions: compactProductDimensions(product.dimensions),
    isAvailable: product.isAvailable !== false,
    order: typeof product.order === 'number' ? product.order : 9999,
    dealsOrder: typeof product.dealsOrder === 'number' ? product.dealsOrder : undefined,
    bestSellersOrder: typeof product.bestSellersOrder === 'number' ? product.bestSellersOrder : undefined,
    newArrivalsOrder: typeof product.newArrivalsOrder === 'number' ? product.newArrivalsOrder : undefined,
    reviewAggregate: product.reviewAggregate,
    // Bireysel yorumlar (schema review node). attachReviewsToProduct ile eklendi;
    // yoksa undefined (alan yazilmaz). En fazla SNAPSHOT_REVIEWS_PER_PRODUCT adet.
    reviews: Array.isArray(product.reviews) && product.reviews.length > 0 ? product.reviews : undefined,
  });
};

// NOT: compactSeoProduct (slim, SEO-only) KALDIRILDI. allProducts artik compactProduct
// (tam veri) kullaniyor cunku public sayfalar snapshot-oncelikli okuyor ve eski
// fiyat/indirim/mesaj/imageVariants gibi alanlara ihtiyac var (bkz buildProductSnapshot).

const compactHeroBanner = (banner) => {
  const compact = { ...banner };
  delete compact.createdAt;
  return stripUndefined(compact);
};

const compactPromoPoster = (poster) => {
  const compact = { ...poster };
  delete compact.createdAt;
  delete compact.updatedAt;
  compact.imageVariants = keepLocalImageVariants(compact.imageVariants);
  compact.secondImageVariants = keepLocalImageVariants(compact.secondImageVariants);
  return stripUndefined(compact);
};

const compactStory = (story) => stripUndefined({
  id: story.id,
  title: story.title || '',
  imageUrl: story.imageUrl || '',
  thumbnailUrl: story.thumbnailUrl || '',
  thumbnailVariants: keepImageVariants(story.thumbnailVariants),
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

const compactFaq = (faq) => stripUndefined({
  id: faq.id,
  question: faq.question || '',
  answer: faq.answer || '',
  order: typeof faq.order === 'number' ? faq.order : 9999,
});

const compactTestimonial = (testimonial) => stripUndefined({
  id: testimonial.id,
  name: testimonial.name || '',
  role: testimonial.role || '',
  comment: testimonial.comment || '',
  rating: typeof testimonial.rating === 'number' ? testimonial.rating : 5,
  order: typeof testimonial.order === 'number' ? testimonial.order : 9999,
  date: testimonial.date || '',
});

const compactPortfolioItem = (item) => {
  const gallery = Array.isArray(item.gallery) ? item.gallery.filter(Boolean) : [];
  return stripUndefined({
    id: item.id,
    imageUrl: item.imageUrl || '',
    imageVariants: keepImageVariants(item.imageVariants),
    gallery,
    galleryImageVariants: keepImageVariantMap(item.galleryImageVariants, gallery),
    projectName: item.projectName || '',
    category: item.category || item.caption || '',
    location: item.location || item.clientLocation || '',
    year: item.year || '',
    description: item.description || '',
    caption: item.caption || item.category || '',
    order: typeof item.order === 'number' ? item.order : 9999,
    youtubeUrl: item.youtubeUrl || '',
  });
};

const compactAboutImage = (item) => stripUndefined({
  id: item.id,
  imageUrl: item.imageUrl || '',
  imageVariants: keepImageVariants(item.imageVariants),
  alt: item.alt || 'İlen Design hakkinda gorsel',
  order: typeof item.order === 'number' ? item.order : 9999,
  isActive: item.isActive !== false,
});

const buildProductSnapshot = (products) => {
  const activeProducts = products.filter((product) => product.isActive !== false);
  const orderedProducts = sortByOrder(activeProducts);

  return {
    // allProducts artik TAM urun verisi tasir (compactProduct), compactSeoProduct
    // (slim) DEGIL. Sebep: public sayfalar (urun detay, urun listesi/kategori) artik
    // snapshot-oncelikli okuyor (productQueries.ts) ve compactSeoProduct'ta eksik olan
    // alanlara ihtiyac duyuyor: oldPrice, discount, isPriceDropped, cardMessages,
    // imageVariants (gorsel kalitesi), tam gallery, rozet ayarlari, isBestSeller vb.
    // compactSeoProduct ile bu alanlar dustugu icin urun detayinda eski fiyat/indirim/
    // mesaj gorunmuyordu. compactProduct hem bu alanlari hem de tum SEO alanlarini icerir.
    allProducts: orderedProducts.map(compactProduct),
    // Her vitrin bolumu KENDI siralama alaniyla siralanir (sortBySectionOrder,
    // yoksa genel order'a duser). src/services/homepageSnapshotAdmin.ts:
    // buildHomepageProductSnapshot ile AYNI davranis.
    homeProducts: {
      deals: sortBySectionOrder(activeProducts.filter(isDiscountedProduct), 'dealsOrder')
        .slice(0, SNAPSHOT_PRODUCT_LIMIT)
        .map(compactProduct),
      bestSellers: sortBySectionOrder(activeProducts.filter((product) => product.isBestSeller), 'bestSellersOrder')
        .slice(0, SNAPSHOT_PRODUCT_LIMIT)
        .map(compactProduct),
      // Yeni Gelenler: admin bolum-siralamasi yaptiysa (en az bir urunde
      // newArrivalsOrder tanimli) ona uyulur; yoksa eski varsayilan (createdAt
      // en yeni once) korunur.
      newArrivals: (() => {
        const newArrivalProducts = activeProducts.filter((product) => product.isNewArrival);
        const hasManualNewArrivalsOrder = newArrivalProducts.some(
          (product) => typeof product.newArrivalsOrder === 'number'
        );
        return (hasManualNewArrivalsOrder
          ? sortBySectionOrder(newArrivalProducts, 'newArrivalsOrder')
          : [...newArrivalProducts].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)))
          .slice(0, SNAPSHOT_PRODUCT_LIMIT)
          .map(compactProduct);
      })(),
    },
  };
};

const buildCategorySnapshot = (categories, products) => {
  const seen = new Set(RESERVED_PRODUCT_FILTER_CATEGORIES);
  const categoryNames = [];
  const addCategory = (category) => {
    const name = typeof category === 'string' ? category.trim() : '';
    if (!name || seen.has(name)) return;
    seen.add(name);
    categoryNames.push(name);
  };

  sortByOrder(categories || [])
    .filter((category) => category?.isActive !== false)
    .forEach((category) => addCategory(category.name));

  sortByOrder(products || [])
    .filter((product) => product?.isActive !== false)
    .forEach((product) => addCategory(product.categoryName || product.category));

  return categoryNames;
};

// Kategori slug'i -> { title?, description? } eslemesi. Public /urunler/[kategori]
// sayfasi bu sozlukten SEO basligini (<title>) ve meta description'i okur.
// Anahtarlar slugifySeo ile uretilir (public navigasyon URL'leri ve
// productSnapshot.slugify ile ayni cikti). Baslik VE aciklama bos olan
// kategoriler eklenmez (public taraf otomatik metne duser). productCategories
// (isim listesi) AYRI/geriye-uyumlu kalir.
// Kategori SSS'lerini (gorunur SEO blogu + FAQPage schema kaynagi) temizler:
// soru VE cevabi dolu olanlari, normalize edilmis metinle dondurur. Bos veya
// gecersiz girisler elenir; hic gecerli SSS yoksa undefined doner (entry'ye yazilmaz).
const buildCategoryFaqs = (faqs) => {
  if (!Array.isArray(faqs)) return undefined;
  const cleaned = faqs
    .map((faq) => ({
      question: typeof faq?.question === 'string' ? faq.question.trim() : '',
      answer: typeof faq?.answer === 'string' ? faq.answer.trim() : '',
    }))
    .filter((faq) => faq.question && faq.answer);
  return cleaned.length > 0 ? cleaned : undefined;
};

const buildCategoryMetaSnapshot = (categories) => {
  const meta = {};
  sortByOrder(categories || [])
    .filter((category) => category?.isActive !== false)
    .forEach((category) => {
      const name = typeof category?.name === 'string' ? category.name.trim() : '';
      const title = typeof category?.seoTitle === 'string' ? category.seoTitle.trim() : '';
      const description = typeof category?.description === 'string' ? category.description.trim() : '';
      const faqs = buildCategoryFaqs(category?.seoFaqs);
      // Title, description VEYA SSS'ten en az biri varsa kategoriyi meta'ya yaz.
      if (!name || (!title && !description && !faqs)) return;
      const slug = slugifySeo(name, 'kategori');
      if (!slug || meta[slug]) return;
      const entry = {};
      if (title) entry.title = title;
      if (description) entry.description = description;
      if (faqs) entry.faqs = faqs;
      meta[slug] = entry;
    });
  return meta;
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
  ...decodeFirestoreFields(document.fields || {}),
  id: document.name.split('/').pop(),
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
  if (!ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT) {
    throw new Error(
      'Public Firestore REST fallback kapali. Admin SDK credentials kullanin veya bilincli olarak ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT=true ayarlayin.'
    );
  }

  if (!FIREBASE_API_KEY) {
    throw new Error('FIREBASE_API_KEY bulunamadı; REST fallback çalışamaz.');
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

const readDocumentWithRest = async (documentPath) => {
  if (!ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT) {
    throw new Error(
      'Public Firestore REST fallback kapali. Admin SDK credentials kullanin veya bilincli olarak ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT=true ayarlayin.'
    );
  }

  if (!FIREBASE_API_KEY) {
    throw new Error('FIREBASE_API_KEY bulunamadı; REST fallback çalışamaz.');
  }

  const url = new URL(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${documentPath}`);
  url.searchParams.set('key', FIREBASE_API_KEY);

  try {
    return decodeFirestoreDocument(await fetchJson(url.toString()));
  } catch (error) {
    if (String(error.message || '').includes('REST 404')) return null;
    throw error;
  }
};

const readActiveProductsWithRest = async () => {
  if (!ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT) {
    throw new Error(
      'Public Firestore REST fallback kapali. Admin SDK credentials kullanin veya bilincli olarak ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT=true ayarlayin.'
    );
  }

  if (!FIREBASE_API_KEY) {
    throw new Error('FIREBASE_API_KEY bulunamadı; REST fallback çalışamaz.');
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
  const [
    heroSnapshot,
    productsSnapshot,
    storiesSnapshot,
    categoriesSnapshot,
    promoPostersSnapshot,
    faqsSnapshot,
    testimonialsSnapshot,
    portfolioSnapshot,
    aboutImagesSnapshot,
    bannersSnapshot,
    blogPostsSnapshot,
    aggregatesSnapshot,
    productReviewsSnapshot,
    generalSettingsSnapshot,
    announcementSettingsSnapshot,
    homepageSnapshotDoc,
  ] = await Promise.all([
    db.collection('heroBanners').get(),
    db.collection('products').get(),
    db.collection('stories').get(),
    db.collection('categories').get(),
    db.collection('promoPosters').get(),
    db.collection('faqs').get(),
    db.collection('testimonials').get(),
    db.collection('portfolio').get(),
    db.collection('aboutImages').get(),
    db.collection('banners').get(),
    db.collection('blogPosts').get().catch(() => ({ docs: [] })),
    db.collection('productReviewAggregates').get().catch(() => ({ docs: [] })),
    // Yayinlanmis bireysel yorumlar (schema review node + snapshot reviews).
    // isPublished filtresi buildReviewsMap'te de var (savunmaci); burada koleksiyonu
    // tumuyle cekip orada eleriz (where sorgusu icin ek index gerekmesin).
    db.collection('productReviews').get().catch(() => ({ docs: [] })),
    db.collection('settings').doc('general').get(),
    db.collection('settings').doc('announcement').get(),
    db.collection('settings').doc('homepageSnapshot').get(),
  ]);

  return {
    heroBanners: heroSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    products: productsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    stories: storiesSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    categories: categoriesSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    promoPosters: promoPostersSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    faqs: faqsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    testimonials: testimonialsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    portfolioItems: portfolioSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    aboutImages: aboutImagesSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    banners: bannersSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    blogPosts: blogPostsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    productReviewAggregates: aggregatesSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    productReviews: productReviewsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })),
    generalSettings: generalSettingsSnapshot.exists ? generalSettingsSnapshot.data() : {},
    announcementSettings: announcementSettingsSnapshot.exists ? announcementSettingsSnapshot.data() : {},
    homepageSnapshotSettings: homepageSnapshotDoc.exists ? homepageSnapshotDoc.data() : {},
    canWriteFirestoreSnapshot: true,
  };
};

const readBlogPostsWithRest = async () => {
  if (!ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT) return [];
  if (!FIREBASE_API_KEY) return [];

  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery?key=${FIREBASE_API_KEY}`;
  try {
    const data = await fetchJson(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'blogPosts' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'published' },
            },
          },
        },
      }),
    });
    return data
      .map((row) => row.document)
      .filter(Boolean)
      .map(decodeFirestoreDocument);
  } catch (err) {
    console.warn(`Blog yazilari REST ile okunamadi: ${err.message}`);
    return [];
  }
};

const readPublishedProductReviewsWithRest = async () => {
  if (!ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT) return [];
  if (!FIREBASE_API_KEY) return [];

  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery?key=${FIREBASE_API_KEY}`;
  try {
    const data = await fetchJson(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'productReviews' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'isPublished' },
              op: 'EQUAL',
              value: { booleanValue: true },
            },
          },
          limit: 300,
        },
      }),
    });

    return data
      .map((row) => row.document)
      .filter(Boolean)
      .map(decodeFirestoreDocument);
  } catch (err) {
    console.warn(`Yayinlanmis urun yorumlari REST ile okunamadi: ${err.message}`);
    return [];
  }
};

const readSnapshotWithRest = async () => ({
  heroBanners: await readCollectionWithRest('heroBanners'),
  products: await readActiveProductsWithRest(),
  stories: await readCollectionWithRest('stories'),
  categories: await readCollectionWithRest('categories'),
  promoPosters: await readCollectionWithRest('promoPosters'),
  faqs: await readCollectionWithRest('faqs'),
  testimonials: await readCollectionWithRest('testimonials'),
  portfolioItems: await readCollectionWithRest('portfolio'),
  aboutImages: await readCollectionWithRest('aboutImages'),
  banners: await readCollectionWithRest('banners'),
  blogPosts: await readBlogPostsWithRest(),
  productReviewAggregates: await readCollectionWithRest('productReviewAggregates').catch(() => []),
  // Firestore rules list sorgusunda yalnizca yayinlanmis yorumlarin gelecegini
  // sorgudan kanitlayabilmeli. Filtresiz collection read, bekleyen yorumlar da
  // olabilecegi icin reddedilir ve snapshot'ta aggregate kalip tekil yorumlar
  // bosalirdi. Bu yuzden REST fallback runQuery + isPublished == true kullanir.
  productReviews: await readPublishedProductReviewsWithRest(),
  generalSettings: await readDocumentWithRest('settings/general') || {},
  announcementSettings: await readDocumentWithRest('settings/announcement') || {},
  homepageSnapshotSettings: await readDocumentWithRest('settings/homepageSnapshot') || {},
  canWriteFirestoreSnapshot: false,
});

async function main() {
  ({ getSeoProductPath, slugifySeo } = await import('../src/utils/seoPath.js'));

  const existingSnapshot = readExistingSnapshot();
  let source;
  try {
    source = await readSnapshotWithAdmin();
  } catch (err) {
    console.warn(`Admin SDK okunamadı: ${err.message}`);
    console.warn(
      'Public Firestore REST fallback Firestore Security Rules kurallarina tabidir; yalnizca public okunabilen koleksiyonlari ve isActive == true urunleri export eder.'
    );
    source = await readSnapshotWithRest();
  }

  const heroBanners = preserveLocalHeroAssets(sortByOrder(
    source.heroBanners
  )
    .filter((banner) => !isPlaceholderHeroBanner(banner))
    .slice(0, SNAPSHOT_HERO_LIMIT)
    .map(compactHeroBanner), existingSnapshot);
  const stories = preserveLocalFirstStoryThumbnail(sortByOrder(source.stories || [])
    .slice(0, SNAPSHOT_STORY_LIMIT)
    .map(compactStory), existingSnapshot);

  const aggregateMap = buildAggregateMap(source.productReviewAggregates);
  const reviewsMap = buildReviewsMap(source.productReviews);
  const productsWithAggregates = (source.products || []).map((product) =>
    attachReviewsToProduct(attachAggregateToProduct(product, aggregateMap), reviewsMap)
  );
  const productSnapshot = buildProductSnapshot(productsWithAggregates);
  const productCategories = buildCategorySnapshot(source.categories, source.products);
  const productCategoryMeta = buildCategoryMetaSnapshot(source.categories);
  const homeProducts = preserveLocalProductAssets(productSnapshot.homeProducts, existingSnapshot);
  const promoPosters = sortByOrder(source.promoPosters || [])
    .filter((poster) => poster?.isActive !== false)
    .filter((poster) => !isPlaceholderPromoPoster(poster))
    .slice(0, SNAPSHOT_POSTER_LIMIT)
    .map(compactPromoPoster);
  const faqs = sortByOrder(source.faqs || [])
    .filter((faq) => faq?.question && faq?.answer)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactFaq);
  const testimonials = sortByOrder(source.testimonials || [])
    .filter((testimonial) => testimonial?.name && testimonial?.comment)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactTestimonial);
  const portfolioItems = sortByOrder(source.portfolioItems || [])
    .filter((item) => item?.youtubeUrl || item?.imageUrl)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactPortfolioItem);
  const aboutImages = sortByOrder(source.aboutImages || [])
    .filter((item) => item?.isActive !== false && item?.imageUrl)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactAboutImage);
  const navbarTheme = isNavbarTheme(source.generalSettings?.navbarTheme)
    ? source.generalSettings.navbarTheme
    : DEFAULT_NAVBAR_THEME;
  const announcementMessages = buildAnnouncementMessages(source.banners, source.announcementSettings);
  const heroLayout = sanitizeHeroLayout(source.homepageSnapshotSettings?.heroLayout);
  const heroSliderSettings = sanitizeHeroSliderSettings(source.homepageSnapshotSettings?.heroSliderSettings);
  const snapshot = {
    version: 1,
    generatedAt: new Date().toISOString(),
    navbarTheme,
    announcementKnown: true,
    announcementMessages,
    heroBanners,
    heroBannersKnown: true,
    heroLayout,
    heroSliderSettings,
    promoPosters,
    promoPostersKnown: true,
    stories,
    storiesKnown: true,
    faqs,
    faqsKnown: true,
    testimonials,
    testimonialsKnown: true,
    portfolioItems,
    portfolioItemsKnown: true,
    aboutImages,
    aboutImagesKnown: true,
    productCategories,
    productCategoryMeta,
    allProducts: productSnapshot.allProducts,
    homeProducts,
  };

  const blogPosts = (source.blogPosts || [])
    .filter((post) => post && post.status === 'published' && post.seoNoIndex !== true && typeof post.slug === 'string' && post.slug.trim());

  // Snapshot dosyasina ekleme yapma (settings/homepageSnapshot rules sadece izin verdiklerine yaziyor),
  // sadece sitemap/prerender icin local degisken olarak kullan.
  fs.writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  // NOT: sitemap.xml / robots.txt ARTIK BURADA URETILMIYOR. Next dinamik route'lari
  // (src/app/sitemap.ts, src/app/robots.ts) bunlari uretiyor. Eskiden writeSeoFiles()
  // public/sitemap.xml + public/robots.txt yaziyordu; bu statik dosyalar build'de
  // OpenNext asset'i olarak dinamik route'lari GOLGELIYORDU (canli'da eski slash'li
  // sitemap servis ediliyordu). writeSeoFiles cagrisi kaldirildi.
  writeBlogPostsForPrerender(blogPosts);

  if (source.canWriteFirestoreSnapshot) {
    await db.collection('settings').doc('homepageSnapshot').set({
      version: 1,
      navbarTheme: snapshot.navbarTheme,
      announcementKnown: snapshot.announcementKnown,
      announcementMessages: snapshot.announcementMessages,
      heroBanners: snapshot.heroBanners,
      heroBannersKnown: snapshot.heroBannersKnown,
      heroLayout: snapshot.heroLayout,
      heroSliderSettings: snapshot.heroSliderSettings,
      promoPosters: snapshot.promoPosters,
      promoPostersKnown: snapshot.promoPostersKnown,
      stories: snapshot.stories,
      storiesKnown: snapshot.storiesKnown,
      faqs: snapshot.faqs,
      faqsKnown: snapshot.faqsKnown,
      testimonials: snapshot.testimonials,
      testimonialsKnown: snapshot.testimonialsKnown,
      portfolioItems: snapshot.portfolioItems,
      portfolioItemsKnown: snapshot.portfolioItemsKnown,
      aboutImages: snapshot.aboutImages,
      aboutImagesKnown: snapshot.aboutImagesKnown,
      productCategories: snapshot.productCategories,
      productCategoryMeta: snapshot.productCategoryMeta,
      allProducts: FieldValue.delete(),
      homeProducts: snapshot.homeProducts,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  } else {
    console.warn('Firestore settings/homepageSnapshot yazımı atlandı; admin panelde Snapshot Yenile ile yazılabilir.');
  }

  console.log(`Homepage snapshot exported to ${outputPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
