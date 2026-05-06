import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildProductSchemaData } from '../src/utils/productSchema.js';
import { slugifySeo } from '../src/utils/seoPath.js';

const rootDir = process.cwd();
const distDir = join(rootDir, 'dist');
const indexPath = join(distDir, 'index.html');
const snapshotPath = join(distDir, 'homepage-snapshot.json');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const defaultImage = `${siteUrl}/favicon-512.png`;
const aboutImage = 'https://image-uploader.ilendesignn.workers.dev/bbb42237-d6c2-47b1-ba8b-d04ca7b4a174-whatsapp-image-2026-04-30-at-19-18-12-800w.webp';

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
    path: '/musteri-yorumlari',
    title: 'Müşteri Yorumları | ilen Design',
    description: 'ilen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.',
    type: 'website',
    schemaType: 'CollectionPage',
  },
  {
    path: '/sikca-sorulan-sorular',
    title: 'Sıkça Sorulan Sorular | ilen Design',
    description: 'ilen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.',
    type: 'website',
    schemaType: 'FAQPage',
  },
  {
    path: '/hakkimizda',
    title: 'Hakkımızda | ilen Design',
    description: 'ilen Design ekibini, doğal ahşap tasarım yaklaşımını ve üretim sürecini yakından tanıyın.',
    type: 'website',
    image: aboutImage,
  },
  {
    path: '/iletisim',
    title: 'İletişim | ilen Design',
    description: 'Özel ölçü ahşap saksı, bahçe çiti ve dekoratif dış mekan ürünleri için ilen Design ile iletişime geçin.',
    type: 'website',
  },
  {
    path: '/kullanim-sartlari',
    title: 'Kullanım Şartları | ilen Design',
    description: 'ilen Design kullanım şartları, ürün bilgileri, sipariş süreci ve iletişim kanalları hakkında bilgilendirme metni.',
    type: 'website',
  },
  {
    path: '/cerez-politikasi',
    title: 'Çerez Politikası | ilen Design',
    description: 'ilen Design çerez kullanımı ve gizlilik tercihleri hakkında bilgi alın.',
    type: 'website',
  },
  {
    path: '/favoriler',
    title: 'Favorilerim | ilen Design',
    description: 'ilen Design favori urun listenizi goruntuleyin.',
    type: 'website',
    robots: 'noindex,nofollow,noarchive',
  },
  {
    path: '/admin',
    title: 'Admin Paneli | ilen Design',
    description: 'ilen Design yonetim paneli.',
    type: 'website',
    robots: 'noindex,nofollow,noarchive',
  },
];

const notFoundRoute = {
  path: '/404',
  title: 'Sayfa Bulunamadi | ilen Design',
  description: 'Aradiginiz sayfa bulunamadi. ilen Design urunlerini ve tasarimlarini kesfetmek icin ana sayfaya donebilirsiniz.',
  type: 'website',
  robots: 'noindex,nofollow,noarchive',
};

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const escapeJsonScript = (value) =>
  JSON.stringify(value).replace(/</g, '\\u003c');


const truncateDescription = (value = '', maxLength = 155) => {
  const normalized = String(value).replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}...`;
};

const normalizeSchemaText = (value) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

const clampReviewRating = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(1, Math.min(5, value));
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

const buildFaqPageSchema = (route, faqs = []) => {
  const mainEntity = [];

  faqs.forEach((faq, index) => {
    const question = normalizeSchemaText(faq?.question);
    const answer = normalizeSchemaText(faq?.answer);
    if (!question || !answer) return;

    const questionId = normalizeSchemaText(faq.id) || String(index + 1);
    mainEntity.push({
      '@type': 'Question',
      '@id': `${siteUrl}${route.path}#question-${encodeURIComponent(questionId)}`,
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    });
  });

  return {
    ...buildWebPageSchema({
      ...route,
      schemaType: mainEntity.length > 0 ? 'FAQPage' : 'WebPage',
    }),
    ...(mainEntity.length > 0 ? { mainEntity } : {}),
  };
};

const buildTestimonialsCollectionSchema = (route, testimonials = []) => {
  const itemListElement = [];

  testimonials.forEach((testimonial, index) => {
    const authorName = normalizeSchemaText(testimonial?.name);
    const reviewBody = normalizeSchemaText(testimonial?.comment);
    if (!authorName || !reviewBody) return;

    const author = {
      '@type': 'Person',
      name: authorName,
    };
    const role = normalizeSchemaText(testimonial.role);
    if (role) {
      author.description = role;
    }

    const reviewId = normalizeSchemaText(testimonial.id) || String(index + 1);
    const review = {
      '@type': 'Review',
      '@id': `${siteUrl}${route.path}#review-${encodeURIComponent(reviewId)}`,
      itemReviewed: {
        '@id': `${siteUrl}/#organization`,
      },
      author,
      reviewBody,
    };
    const ratingValue = clampReviewRating(testimonial.rating);
    if (ratingValue !== null) {
      review.reviewRating = {
        '@type': 'Rating',
        ratingValue,
        bestRating: 5,
        worstRating: 1,
      };
    }

    itemListElement.push({
      '@type': 'ListItem',
      position: itemListElement.length + 1,
      item: review,
    });
  });

  return {
    ...buildWebPageSchema({
      ...route,
      schemaType: itemListElement.length > 0 ? 'CollectionPage' : 'WebPage',
    }),
    ...(itemListElement.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement,
          },
        }
      : {}),
  };
};

const buildAboutPageSchema = (route) => ({
  ...buildWebPageSchema({
    ...route,
    schemaType: 'AboutPage',
  }),
  about: {
    '@id': `${siteUrl}/#organization`,
  },
  mainEntity: {
    '@id': `${siteUrl}/#organization`,
  },
  primaryImageOfPage: {
    '@type': 'ImageObject',
    url: absoluteUrl(route.image || aboutImage),
  },
});

const findClosingHeadIndex = (html) => html.toLowerCase().lastIndexOf('</head>');

const isTagBoundary = (char) => !char || /\s|\/|>/u.test(char);

const findTagEnd = (html, start) => {
  let quote = null;

  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '>') return index + 1;
  }

  return -1;
};

const parseTagAttributes = (tag) => {
  const attrs = new Map();
  const body = tag.slice(tag.indexOf(' ') + 1, tag.endsWith('/>') ? -2 : -1);
  let index = 0;

  while (index < body.length) {
    while (/\s|\/|>/u.test(body[index] || '')) index += 1;
    const nameStart = index;
    while (body[index] && !/[\s=/>]/u.test(body[index])) index += 1;
    if (index === nameStart) break;

    const name = body.slice(nameStart, index).toLowerCase();
    while (/\s/u.test(body[index] || '')) index += 1;

    let value = '';
    if (body[index] === '=') {
      index += 1;
      while (/\s/u.test(body[index] || '')) index += 1;
      const quote = body[index];
      if (quote === '"' || quote === "'") {
        index += 1;
        const valueStart = index;
        while (body[index] && body[index] !== quote) index += 1;
        value = body.slice(valueStart, index);
        if (body[index] === quote) index += 1;
      } else {
        const valueStart = index;
        while (body[index] && !/[\s/>]/u.test(body[index])) index += 1;
        value = body.slice(valueStart, index);
      }
    }

    attrs.set(name, value);
  }

  return attrs;
};

const findHeadStartTag = (html, tagName, predicate) => {
  const lowerHtml = html.toLowerCase();
  const headClose = findClosingHeadIndex(html);
  if (headClose === -1) return null;

  let cursor = 0;
  const needle = `<${tagName}`;
  while (cursor < headClose) {
    const start = lowerHtml.indexOf(needle, cursor);
    if (start === -1 || start >= headClose) return null;
    if (!isTagBoundary(lowerHtml[start + needle.length])) {
      cursor = start + needle.length;
      continue;
    }

    const end = findTagEnd(html, start);
    if (end === -1 || end > headClose) return null;
    const tag = html.slice(start, end);
    if (predicate(parseTagAttributes(tag))) return { start, end };
    cursor = end;
  }

  return null;
};

const upsertHeadStartTag = (html, tagName, predicate, replacement) => {
  const match = findHeadStartTag(html, tagName, predicate);
  if (match) {
    return `${html.slice(0, match.start)}${replacement}${html.slice(match.end)}`;
  }

  const headClose = findClosingHeadIndex(html);
  if (headClose === -1) return html;
  return `${html.slice(0, headClose)}    ${replacement}\n  ${html.slice(headClose)}`;
};

const upsertMetaName = (html, name, content) =>
  upsertHeadStartTag(
    html,
    'meta',
    (attrs) => attrs.get('name')?.toLowerCase() === name.toLowerCase(),
    `<meta name="${escapeHtml(name)}" content="${escapeHtml(content)}" />`
  );

const upsertMetaProperty = (html, property, content) =>
  upsertHeadStartTag(
    html,
    'meta',
    (attrs) => attrs.get('property')?.toLowerCase() === property.toLowerCase(),
    `<meta property="${escapeHtml(property)}" content="${escapeHtml(content)}" />`
  );

const upsertCanonical = (html, href) =>
  upsertHeadStartTag(
    html,
    'link',
    (attrs) => attrs.get('rel')?.toLowerCase() === 'canonical',
    `<link rel="canonical" href="${escapeHtml(href)}" />`
  );

const upsertTitle = (html, title) => {
  const lowerHtml = html.toLowerCase();
  const headClose = findClosingHeadIndex(html);
  if (headClose === -1) return html;

  const titleStart = lowerHtml.indexOf('<title', 0);
  if (titleStart !== -1 && titleStart < headClose && isTagBoundary(lowerHtml[titleStart + '<title'.length])) {
    const titleStartEnd = findTagEnd(html, titleStart);
    const titleClose = lowerHtml.indexOf('</title>', titleStartEnd);
    if (titleStartEnd !== -1 && titleClose !== -1 && titleClose < headClose) {
      return `${html.slice(0, titleStart)}<title>${escapeHtml(title)}</title>${html.slice(titleClose + '</title>'.length)}`;
    }
  }

  return `${html.slice(0, headClose)}    <title>${escapeHtml(title)}</title>\n  ${html.slice(headClose)}`;
};

const removeManagedStructuredData = (html) => {
  let nextHtml = html;
  let match = findHeadStartTag(
    nextHtml,
    'script',
    (attrs) => attrs.get('type')?.toLowerCase() === 'application/ld+json' && attrs.get('data-prerender-seo') === 'true'
  );

  while (match) {
    const closeStart = nextHtml.toLowerCase().indexOf('</script>', match.end);
    const removeEnd = closeStart === -1 ? match.end : closeStart + '</script>'.length;
    nextHtml = `${nextHtml.slice(0, match.start)}${nextHtml.slice(removeEnd)}`;
    match = findHeadStartTag(
      nextHtml,
      'script',
      (attrs) => attrs.get('type')?.toLowerCase() === 'application/ld+json' && attrs.get('data-prerender-seo') === 'true'
    );
  }

  return nextHtml;
};

const applyRouteMeta = (baseHtml, route) => {
  const canonical = `${siteUrl}${route.path}`;
  const image = absoluteUrl(route.image || defaultImage);
  const imageAlt = route.imageAlt || route.title;
  const robots = route.robots || 'index,follow';
  const jsonLd = (route.structuredData || [buildWebPageSchema(route)])
    .map((item) => `<script type="application/ld+json" data-prerender-seo="true">${escapeJsonScript(item)}</script>`)
    .join('\n    ');

  let html = removeManagedStructuredData(upsertTitle(baseHtml, route.title));

  html = upsertMetaName(html, 'description', route.description);
  html = upsertMetaName(html, 'robots', robots);
  html = upsertCanonical(html, canonical);
  html = upsertMetaProperty(html, 'og:title', route.title);
  html = upsertMetaProperty(html, 'og:description', route.description);
  html = upsertMetaProperty(html, 'og:type', route.type || 'website');
  html = upsertMetaProperty(html, 'og:image', image);
  html = upsertMetaProperty(html, 'og:url', canonical);
  html = upsertMetaProperty(html, 'og:image:alt', imageAlt);
  html = upsertMetaName(html, 'twitter:card', 'summary_large_image');
  html = upsertMetaName(html, 'twitter:title', route.title);
  html = upsertMetaName(html, 'twitter:description', route.description);
  html = upsertMetaName(html, 'twitter:image', image);
  html = upsertMetaName(html, 'twitter:image:alt', imageAlt);

  return html.replace('</head>', `    ${jsonLd}\n  </head>`);
};

const stripInlineHomepageSnapshot = (html) => {
  const match = findHeadStartTag(
    html,
    'script',
    (attrs) => attrs.get('id') === 'homepage-snapshot-inline'
  );
  if (!match) return html;

  const closeStart = html.toLowerCase().indexOf('</script>', match.end);
  const removeEnd = closeStart === -1 ? match.end : closeStart + '</script>'.length;
  return `${html.slice(0, match.start)}${html.slice(removeEnd)}`;
};

const writeRouteHtml = (route, html) => {
  const outputPath = route.path === '/'
    ? indexPath
    : join(distDir, route.path.replace(/^\/+/, ''), 'index.html');

  mkdirSync(dirname(outputPath), { recursive: true });
  const routeBaseHtml = route.path === '/' ? html : stripInlineHomepageSnapshot(html);
  writeFileSync(outputPath, applyRouteMeta(routeBaseHtml, route), 'utf8');
};

const writeStandaloneHtml = (filename, route, html) => {
  const outputPath = join(distDir, filename);
  const routeBaseHtml = stripInlineHomepageSnapshot(html);
  writeFileSync(outputPath, applyRouteMeta(routeBaseHtml, route), 'utf8');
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
      buildProductSchemaData({
        product,
        productUrl: `${siteUrl}${path}`,
        description,
        imageUrls: [product.imageUrl, ...(Array.isArray(product.gallery) ? product.gallery : [])]
          .filter(Boolean)
          .map(absoluteUrl),
        siteName: 'ilen Design',
        defaultImage,
      }),
      buildWebPageSchema({
        path,
        title: product.seoTitle || `${product.name} | ilen Design`,
        description,
        schemaType: 'ItemPage',
      }),
    ],
  };
});

const hydrateStaticRouteStructuredData = (route) => {
  if (route.path === '/sikca-sorulan-sorular') {
    return {
      ...route,
      structuredData: [buildFaqPageSchema(route, Array.isArray(snapshot?.faqs) ? snapshot.faqs : [])],
    };
  }

  if (route.path === '/musteri-yorumlari') {
    return {
      ...route,
      structuredData: [
        buildTestimonialsCollectionSchema(
          route,
          Array.isArray(snapshot?.testimonials) ? snapshot.testimonials : []
        ),
      ],
    };
  }

  if (route.path === '/hakkimizda') {
    return {
      ...route,
      structuredData: [buildAboutPageSchema(route)],
    };
  }

  return route;
};

const staticPrerenderRoutes = staticRoutes.map(hydrateStaticRouteStructuredData);

[...staticPrerenderRoutes, ...categoryRoutes, ...productRoutes].forEach((route) => {
  writeRouteHtml(route, baseHtml);
});

writeRouteHtml(notFoundRoute, baseHtml);
writeStandaloneHtml('404.html', notFoundRoute, baseHtml);

console.log(`SEO prerender routes generated: ${staticPrerenderRoutes.length + categoryRoutes.length + productRoutes.length + 1}`);
