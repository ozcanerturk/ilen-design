import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildProductSchemaData } from '../src/utils/productSchema.js';
import { getSeoProductPath, slugifySeo } from '../src/utils/seoPath.js';
import seoRoutes from './seoRoutes.cjs';

const rootDir = process.cwd();
const distDir = join(rootDir, 'dist');
const indexPath = join(distDir, 'index.html');
const snapshotPath = join(distDir, 'homepage-snapshot.json');
const blogPostsPath = join(distDir, 'blog-posts.json');
const siteUrl = (process.env.VITE_SITE_URL || 'https://www.ilendesign.com').replace(/\/+$/, '');
const defaultImage = `${siteUrl}/favicon/favicon-512x512.png`;
const { aboutImage, staticSeoRoutes: staticRoutes } = seoRoutes;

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

const normalizeRoutePath = (path = '/') => {
  const normalizedPath = `${path}`.startsWith('/') ? `${path}` : `/${path}`;
  const withoutTrailingSlash = normalizedPath.replace(/\/+$/, '') || '/';
  return withoutTrailingSlash === '/' ? '/' : `${withoutTrailingSlash}/`;
};

const routeUrl = (path) => `${siteUrl}${normalizeRoutePath(path)}`;

const getProductPath = (product) => getSeoProductPath(product);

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

const readBlogPosts = () => {
  if (!existsSync(blogPostsPath)) return [];
  try {
    const data = JSON.parse(readFileSync(blogPostsPath, 'utf8'));
    return Array.isArray(data?.posts) ? data.posts : [];
  } catch (err) {
    console.warn(`Blog yazilari prerender icin okunamadi: ${err.message}`);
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

const buildBlogPostingSchema = (post) => {
  const url = `${siteUrl}${normalizeRoutePath(`/blog/${post.slug}`)}`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#blogposting`,
    headline: post.title,
    description: truncateDescription(post.seoDescription || post.excerpt || post.title, 300),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    url,
    inLanguage: 'tr-TR',
    publisher: { '@id': `${siteUrl}/#organization` },
    isPartOf: { '@id': `${siteUrl}/#website` },
  };
  if (post.publishedAt) schema.datePublished = post.publishedAt;
  if (post.updatedAt) schema.dateModified = post.updatedAt;
  if (post.author) schema.author = { '@type': 'Person', name: post.author };
  if (post.coverImageUrl) {
    schema.image = { '@type': 'ImageObject', url: absoluteUrl(post.coverImageUrl) };
  }
  if (post.seoKeywords) schema.keywords = post.seoKeywords;
  if (post.category) schema.articleSection = post.category;
  return schema;
};

const buildBlogIndexSchema = (posts) => {
  const url = routeUrl('/blog');
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#webpage`,
    name: 'Blog | ilen Design',
    description: 'Ahşap saksı, bahçe çiti ve dış mekan ahşap tasarımları hakkında rehber yazılar.',
    url,
    inLanguage: 'tr-TR',
    isPartOf: { '@id': `${siteUrl}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: posts.map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${url}${encodeURIComponent(post.slug)}/`,
        name: post.title,
      })),
    },
  };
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
  '@id': `${routeUrl(route.path)}#webpage`,
  name: route.title,
  description: route.description,
  url: routeUrl(route.path),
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
      '@id': `${routeUrl(route.path)}#question-${encodeURIComponent(questionId)}`,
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
      '@id': `${routeUrl(route.path)}#review-${encodeURIComponent(reviewId)}`,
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

const toAsciiLowerCase = (value) =>
  String(value).replace(/[A-Z]/g, (char) => char.toLowerCase());

const findClosingHeadIndex = (html) => toAsciiLowerCase(html).lastIndexOf('</head>');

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
  const lowerHtml = toAsciiLowerCase(html);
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
  const lowerHtml = toAsciiLowerCase(html);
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
    const closeStart = toAsciiLowerCase(nextHtml).indexOf('</script>', match.end);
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
  const canonical = routeUrl(route.path);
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

  const closeStart = toAsciiLowerCase(html).indexOf('</script>', match.end);
  const removeEnd = closeStart === -1 ? match.end : closeStart + '</script>'.length;
  return `${html.slice(0, match.start)}${html.slice(removeEnd)}`;
};

// Subpage'lerde initial-shell hero icindeki gorsel markup'ini sil. Subpage'ler
// (`.initial-route-subpage`) zaten content-reserve'i display:none yapar — gorsel
// asla render edilmez ama HTML'de tasinmasi bandwidth israfidir.
// Hero icerigi nested div'ler iceriyor (2 slot x mobile/desktop), bu yuzden
// depth-aware tarama yapiyoruz: <div class="initial-shell__hero"> acilis tagindan
// matching kapamasini bul, arasini sil.
const stripInitialShellHero = (html) => {
  const heroOpen = '<div class="initial-shell__hero">';
  const start = html.indexOf(heroOpen);
  if (start === -1) return html;
  const contentStart = start + heroOpen.length;
  // Eger icerik direkt </div> ile bitiyorsa zaten bos
  if (html.slice(contentStart, contentStart + '</div>'.length) === '</div>') return html;

  // Depth-aware scan: her <div ile depth+1, her </div> ile depth-1, depth 0 olunca dur
  let depth = 1;
  let cursor = contentStart;
  while (cursor < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', cursor);
    const nextClose = html.indexOf('</div>', cursor);
    if (nextClose === -1) return html; // malformed
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      cursor = nextOpen + 4;
    } else {
      depth -= 1;
      cursor = nextClose + '</div>'.length;
      if (depth === 0) {
        // Hero kapanis tagina ulastik, arasini sil
        return `${html.slice(0, contentStart)}${html.slice(nextClose)}`;
      }
    }
  }
  return html;
};

// Subpage'lerde initial-shell hero preload link'lerini ve stale-hero IIFE'i de
// sil — subpage'de hero render edilmediginden gereksiz network/script masrafi.
const stripInitialHeroPreload = (html) => {
  let result = html;
  // Hero preload <link> taglerini bul ve sil (data-hero-preload attribute icin)
  const linkPattern = /<link[^>]*data-hero-preload="[^"]*"[^>]*>\s*\n?/gi;
  result = result.replace(linkPattern, '');
  // initial-hero-stale IIFE script'i sil (localStorage'a bakan kucuk script)
  const staleScript = /<script>\(function\(\)\{try\{var cached=JSON\.parse\(localStorage\.getItem\('homepageSnapshot'\)[\s\S]*?\}\)\(\);<\/script>\s*\n?/g;
  result = result.replace(staleScript, '');
  return result;
};

const stripHomepageOnlyMarkup = (html) =>
  stripInitialHeroPreload(stripInitialShellHero(stripInlineHomepageSnapshot(html)));

const writeRouteHtml = (route, html) => {
  const outputPath = route.path === '/'
    ? indexPath
    : join(distDir, route.path.replace(/^\/+/, ''), 'index.html');

  mkdirSync(dirname(outputPath), { recursive: true });
  const routeBaseHtml = route.path === '/' ? html : stripHomepageOnlyMarkup(html);
  writeFileSync(outputPath, applyRouteMeta(routeBaseHtml, route), 'utf8');
};

const writeStandaloneHtml = (filename, route, html) => {
  const outputPath = join(distDir, filename);
  const routeBaseHtml = stripHomepageOnlyMarkup(html);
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
        productUrl: routeUrl(path),
        description,
        imageUrls: [product.imageUrl, ...(Array.isArray(product.gallery) ? product.gallery : [])]
          .filter(Boolean)
          .map(absoluteUrl),
        siteName: 'ilen Design',
        defaultImage,
        aggregateRating: product.reviewAggregate || null,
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

const blogPosts = collectIndexableBlogPosts(readBlogPosts());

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

  if (route.path === '/blog') {
    return {
      ...route,
      structuredData: [buildBlogIndexSchema(blogPosts)],
    };
  }

  return route;
};

const staticPrerenderRoutes = staticRoutes.map(hydrateStaticRouteStructuredData);

const blogPostRoutes = blogPosts.map((post) => {
  const path = `/blog/${encodeURIComponent(post.slug)}`;
  const description = truncateDescription(post.seoDescription || post.excerpt || post.title, 300);
  return {
    path,
    title: post.seoTitle || `${post.title} | ilen Design`,
    description,
    type: 'article',
    image: post.coverImageUrl ? absoluteUrl(post.coverImageUrl) : defaultImage,
    imageAlt: post.coverImageAlt || post.title,
    structuredData: [buildBlogPostingSchema(post)],
  };
});

[...staticPrerenderRoutes, ...categoryRoutes, ...productRoutes, ...blogPostRoutes].forEach((route) => {
  writeRouteHtml(route, baseHtml);
});

writeRouteHtml(notFoundRoute, baseHtml);
writeStandaloneHtml('404.html', notFoundRoute, baseHtml);

console.log(`SEO prerender routes generated: ${staticPrerenderRoutes.length + categoryRoutes.length + productRoutes.length + blogPostRoutes.length + 1}`);
