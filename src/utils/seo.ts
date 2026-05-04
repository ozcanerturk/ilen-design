import { buildProductSchemaData } from './productSchema.js';
import { slugifySeo, truncateSeoDescription } from './seoPath.js';

export const SITE_NAME = 'ilen Design';
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) || 'https://www.ilendesign.com')
  .replace(/\/+$/, '');
export const DEFAULT_OG_IMAGE = `${SITE_URL}/favicon-512.png`;
const BUSINESS_STREET_ADDRESS = (import.meta.env.VITE_BUSINESS_STREET_ADDRESS as string | undefined)?.trim();
const BUSINESS_ADDRESS_LOCALITY = (import.meta.env.VITE_BUSINESS_ADDRESS_LOCALITY as string | undefined)?.trim();
const BUSINESS_ADDRESS_REGION = (import.meta.env.VITE_BUSINESS_ADDRESS_REGION as string | undefined)?.trim();
const BUSINESS_POSTAL_CODE = (import.meta.env.VITE_BUSINESS_POSTAL_CODE as string | undefined)?.trim();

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
    width?: string;
    depth?: string;
    height?: string;
  };
};

type BreadcrumbItem = {
  name: string;
  path: string;
};

export const absoluteUrl = (value: string) => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

export const canonicalUrl = (path = '/') => absoluteUrl(path);


export const getProductSlug = (product: Pick<ProductSeoFields, 'name' | 'seoSlug'>) =>
  slugifySeo(product.seoSlug || product.name || 'urun', 'urun');

export const getProductPath = (product: Pick<ProductSeoFields, 'id' | 'name' | 'seoSlug'>) => {
  const id = encodeURIComponent(product.id);
  const slug = encodeURIComponent(getProductSlug(product));
  return `/urun/${id}/${slug}`;
};

export const getCategorySlug = (category: string) => slugifySeo(category, 'kategori');

export const getCategoryPath = (category: string) => `/urunler/${encodeURIComponent(getCategorySlug(category))}`;

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: DEFAULT_OG_IMAGE,
  image: DEFAULT_OG_IMAGE,
  email: 'ilendesignn@gmail.com',
  telephone: '+905373418190',
  sameAs: ['https://www.instagram.com/ilen.designn/'],
};

const LOCAL_BUSINESS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITE_URL}/#localbusiness`,
  name: SITE_NAME,
  url: SITE_URL,
  image: DEFAULT_OG_IMAGE,
  logo: DEFAULT_OG_IMAGE,
  email: 'ilendesignn@gmail.com',
  telephone: '+905373418190',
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
  sameAs: ['https://www.instagram.com/ilen.designn/'],
};

const WEB_SITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: 'tr-TR',
  publisher: {
    '@id': `${SITE_URL}/#organization`,
  },
};

export const buildOrganizationSchema = () => ORGANIZATION_SCHEMA;

export const buildLocalBusinessSchema = () => LOCAL_BUSINESS_SCHEMA;

export const buildWebSiteSchema = () => WEB_SITE_SCHEMA;

export const buildWebPageSchema = (name: string, description: string, path: string, type = 'WebPage') => {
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
  };
};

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

export const buildProductStructuredData = (product: ProductSeoFields) => {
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
  });
};
