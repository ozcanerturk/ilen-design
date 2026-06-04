import { buildProductSchemaData } from './productSchema.js';
import { getSeoProductPath, getSeoProductSlug, slugifySeo, truncateSeoDescription } from './seoPath.js';
import { CONTACT_EMAIL, CONTACT_INSTAGRAM_URL, CONTACT_PHONE_E164 } from '../constants/contact';

export const SITE_NAME = 'İlen Design';
const META_ENV = import.meta.env ?? {};
export const SITE_URL = ((META_ENV.VITE_SITE_URL as string | undefined) || 'https://www.ilendesign.com')
  .replace(/\/+$/, '');
export const DEFAULT_OG_IMAGE = `${SITE_URL}/favicon/favicon-512x512.png`;
const BUSINESS_STREET_ADDRESS = (META_ENV.VITE_BUSINESS_STREET_ADDRESS as string | undefined)?.trim();
const BUSINESS_ADDRESS_LOCALITY = (META_ENV.VITE_BUSINESS_ADDRESS_LOCALITY as string | undefined)?.trim();
const BUSINESS_ADDRESS_REGION = (META_ENV.VITE_BUSINESS_ADDRESS_REGION as string | undefined)?.trim();
const BUSINESS_POSTAL_CODE = (META_ENV.VITE_BUSINESS_POSTAL_CODE as string | undefined)?.trim();

export { slugifySeo, truncateSeoDescription };

type ProductSeoFields = {
  id: string;
  name?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  gallery?: string[];
  price?: number;
  seoSlug?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoImageAlt?: string;
  seoNoIndex?: boolean;
  sku?: string;
  brand?: string;
  isAvailable?: boolean;
  dimensions?: {
    width?: string | number;
    depth?: string | number;
    height?: string | number;
  };
};

type BreadcrumbItem = {
  name: string;
  path: string;
};

type WebPageSchemaExtras = Record<string, unknown>;

type FaqSchemaInput = {
  id?: string;
  question?: string;
  answer?: string;
};

type TestimonialSchemaInput = {
  id?: string;
  name?: string;
  role?: string;
  comment?: string;
  rating?: number;
};

const normalizeSchemaText = (value: unknown) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

const clampReviewRating = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.max(1, Math.min(5, value));
};

export const absoluteUrl = (value: string) => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

// trailingSlash KAPALI (next.config.mjs). Bu yuzden canonical/sitemap URL'leri de
// SLASH'SIZ olmali; aksi halde /urunler/ -> /urunler 308 redirect olur ve canonical
// gercek URL'den farkli kalir (gereksiz redirect + canonical karmasasi -> SEO sorunu).
export const canonicalPath = (path = '/') => {
  const normalizedPath = `/${String(path || '/').replace(/^\/+/, '')}`.replace(/\/+$/, '') || '/';
  return normalizedPath;
};

export const canonicalUrl = (path = '/') =>
  /^https?:\/\//i.test(path) ? absoluteUrl(path) : absoluteUrl(canonicalPath(path));


export const getProductSlug = (product: Pick<ProductSeoFields, 'name' | 'seoSlug'>) =>
  getSeoProductSlug(product);

export const getProductPath = (product: Pick<ProductSeoFields, 'id' | 'name' | 'seoSlug'>) =>
  getSeoProductPath(product);

export const getCategorySlug = (category: string) => slugifySeo(category, 'kategori');

export const getCategoryPath = (category: string) => `/urunler/${encodeURIComponent(getCategorySlug(category))}`;

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  // Google'in arama sonucunda gosterdigi site adi icin ek sinyal. Domain
  // ("ilendesign.com") yerine marka adini ("İlen Design") tercih etmesi icin
  // yaygin yazim varyantlarini da baglariz.
  alternateName: ['İlen Design', 'İLEN DESIGN', 'ilendesign', 'ilendesign.com'],
  url: SITE_URL,
  logo: DEFAULT_OG_IMAGE,
  image: DEFAULT_OG_IMAGE,
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE_E164,
  sameAs: [CONTACT_INSTAGRAM_URL],
};

const LOCAL_BUSINESS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITE_URL}/#localbusiness`,
  name: SITE_NAME,
  url: SITE_URL,
  image: DEFAULT_OG_IMAGE,
  logo: DEFAULT_OG_IMAGE,
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE_E164,
  priceRange: '$$',
  areaServed: {
    '@type': 'Country',
    name: 'Türkiye',
  },
  address: {
    '@type': 'PostalAddress',
    ...(BUSINESS_STREET_ADDRESS ? { streetAddress: BUSINESS_STREET_ADDRESS } : {}),
    ...(BUSINESS_ADDRESS_LOCALITY ? { addressLocality: BUSINESS_ADDRESS_LOCALITY } : {}),
    ...(BUSINESS_ADDRESS_REGION ? { addressRegion: BUSINESS_ADDRESS_REGION } : {}),
    ...(BUSINESS_POSTAL_CODE ? { postalCode: BUSINESS_POSTAL_CODE } : {}),
    addressCountry: 'TR',
  },
  sameAs: [CONTACT_INSTAGRAM_URL],
};

const WEB_SITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  // Sonuc basligindaki site adi (domain degil) icin Google'a en guclu sinyal.
  alternateName: ['İlen Design', 'İLEN DESIGN', 'ilendesign', 'ilendesign.com'],
  url: SITE_URL,
  inLanguage: 'tr-TR',
  publisher: {
    '@id': `${SITE_URL}/#organization`,
  },
};

export const buildOrganizationSchema = () => ORGANIZATION_SCHEMA;

export const buildLocalBusinessSchema = () => LOCAL_BUSINESS_SCHEMA;

export const buildWebSiteSchema = () => WEB_SITE_SCHEMA;

export const buildWebPageSchema = (
  name: string,
  description: string,
  path: string,
  type = 'WebPage',
  extras: WebPageSchemaExtras = {}
) => {
  const url = canonicalUrl(path);

  return {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': `${url}#webpage`,
    name,
    description,
    url,
    inLanguage: 'tr-TR',
    isPartOf: {
      '@id': `${SITE_URL}/#website`,
    },
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    ...extras,
  };
};

export const buildFaqPageSchema = (
  name: string,
  description: string,
  path: string,
  faqs: FaqSchemaInput[]
) => {
  const url = canonicalUrl(path);
  const mainEntity = faqs
    .map((faq, index) => {
      const question = normalizeSchemaText(faq.question);
      const answer = normalizeSchemaText(faq.answer);
      if (!question || !answer) return null;

      const questionId = normalizeSchemaText(faq.id) || String(index + 1);
      return {
        '@type': 'Question',
        '@id': `${url}#question-${encodeURIComponent(questionId)}`,
        name: question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
      };
    })
    .filter((item) => item !== null);

  return buildWebPageSchema(
    name,
    description,
    path,
    mainEntity.length > 0 ? 'FAQPage' : 'WebPage',
    mainEntity.length > 0 ? { mainEntity } : {}
  );
};

export const buildTestimonialsCollectionSchema = (
  name: string,
  description: string,
  path: string,
  testimonials: TestimonialSchemaInput[]
) => {
  const url = canonicalUrl(path);
  const itemListElement: Record<string, unknown>[] = [];

  testimonials.forEach((testimonial, index) => {
    const authorName = normalizeSchemaText(testimonial.name);
    const reviewBody = normalizeSchemaText(testimonial.comment);
    if (!authorName || !reviewBody) return;

    const reviewId = normalizeSchemaText(testimonial.id) || String(index + 1);
    const author: Record<string, unknown> = {
      '@type': 'Person',
      name: authorName,
    };
    const role = normalizeSchemaText(testimonial.role);
    if (role) {
      author.description = role;
    }

    const review: Record<string, unknown> = {
      '@type': 'Review',
      '@id': `${url}#review-${encodeURIComponent(reviewId)}`,
      itemReviewed: {
        '@id': `${SITE_URL}/#organization`,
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

  return buildWebPageSchema(
    name,
    description,
    path,
    'CollectionPage',
    itemListElement.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            itemListElement,
          },
        }
      : {}
  );
};

export const buildAboutPageSchema = (
  name: string,
  description: string,
  path: string,
  imageUrl = DEFAULT_OG_IMAGE
) => buildWebPageSchema(name, description, path, 'AboutPage', {
  about: {
    '@id': `${SITE_URL}/#organization`,
  },
  mainEntity: {
    '@id': `${SITE_URL}/#organization`,
  },
  primaryImageOfPage: {
    '@type': 'ImageObject',
    url: absoluteUrl(imageUrl),
  },
});

export const buildBreadcrumbSchema = (items: BreadcrumbItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: canonicalUrl(item.path),
  })),
});

type ProductStructuredDataOptions = {
  aggregateRating?: {
    ratingCount: number;
    ratingAverage: number;
  } | null;
  reviews?: Array<{
    authorName: string;
    rating: number;
    comment: string;
    title?: string;
    datePublished?: string;
  }> | null;
  // En son yayinlanan yorum tarihi (ISO). Product schema'sina dateModified olarak
  // yazilir; yorumlarin guncel/gercek oldugunu Google'a bildirir.
  dateModified?: string | null;
};

export const buildProductStructuredData = (product: ProductSeoFields, options: ProductStructuredDataOptions = {}) => {
  const productPath = getProductPath(product);
  const productUrl = canonicalUrl(productPath);
  const productDescription = truncateSeoDescription(product.seoDescription || product.description || product.name || '');
  const productImages = [
    product.imageUrl,
    ...(product.gallery || []),
  ].filter((image): image is string => Boolean(image)).map(absoluteUrl);
  return buildProductSchemaData({
    product,
    productUrl,
    description: productDescription,
    imageUrls: productImages,
    siteName: SITE_NAME,
    defaultImage: DEFAULT_OG_IMAGE,
    aggregateRating: options.aggregateRating,
    reviews: options.reviews,
    dateModified: options.dateModified,
  });
};

type BlogPostingSchemaInput = {
  title: string;
  description: string;
  slug: string;
  publishedAt?: string;
  updatedAt?: string;
  author?: string;
  imageUrl?: string;
  keywords?: string;
  category?: string;
};

export const getBlogPostPath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;

export const buildBlogPostingSchema = (input: BlogPostingSchemaInput) => {
  const url = canonicalUrl(getBlogPostPath(input.slug));
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#blogposting`,
    headline: input.title,
    description: truncateSeoDescription(input.description || input.title, 300),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    url,
    inLanguage: 'tr-TR',
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    isPartOf: {
      '@id': `${SITE_URL}/#website`,
    },
  };

  if (input.publishedAt) schema.datePublished = input.publishedAt;
  if (input.updatedAt) schema.dateModified = input.updatedAt;
  if (input.author) {
    schema.author = { '@type': 'Person', name: input.author };
  }
  if (input.imageUrl) {
    schema.image = {
      '@type': 'ImageObject',
      url: absoluteUrl(input.imageUrl),
    };
  }
  if (input.keywords) schema.keywords = input.keywords;
  if (input.category) schema.articleSection = input.category;

  return schema;
};

type BlogListingItem = {
  title: string;
  slug: string;
  publishedAt?: string;
  excerpt?: string;
  imageUrl?: string;
};

export const buildBlogCollectionSchema = (items: BlogListingItem[]) => {
  return buildWebPageSchema(
    'Blog - İlen Design',
    'Ahşap saksı, bahçe çiti ve dış mekan tasarımı hakkında rehber yazılar.',
    '/blog',
    'CollectionPage',
    {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => {
          const itemUrl = canonicalUrl(getBlogPostPath(item.slug));
          const article: Record<string, unknown> = {
            '@type': 'BlogPosting',
            '@id': `${itemUrl}#blogposting`,
            headline: item.title,
            url: itemUrl,
            mainEntityOfPage: { '@type': 'WebPage', '@id': itemUrl },
            inLanguage: 'tr-TR',
            publisher: { '@id': `${SITE_URL}/#organization` },
          };
          if (item.excerpt) article.description = truncateSeoDescription(item.excerpt, 300);
          if (item.publishedAt) article.datePublished = item.publishedAt;
          if (item.imageUrl) {
            article.image = {
              '@type': 'ImageObject',
              url: absoluteUrl(item.imageUrl),
            };
          }
          return {
            '@type': 'ListItem',
            position: index + 1,
            url: itemUrl,
            name: item.title,
            item: article,
          };
        }),
      },
    }
  );
};
