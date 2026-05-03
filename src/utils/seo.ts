export const SITE_NAME = 'ilen Design';
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) || 'https://www.ilendesign.com')
  .replace(/\/+$/, '');
export const DEFAULT_OG_IMAGE = `${SITE_URL}/favicon-512.png`;
const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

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

export const slugifySeo = (value: string, fallback = 'sayfa') => {
  const slug = value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[çğıöşü]/g, (char) => TURKISH_CHAR_MAP[char] || char)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  return slug || fallback;
};

export const truncateSeoDescription = (value = '', maxLength = 155) => {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
};

export const getProductSlug = (product: Pick<ProductSeoFields, 'name' | 'seoSlug'>) =>
  slugifySeo(product.seoSlug || product.name || 'urun', 'urun');

export const getProductPath = (product: Pick<ProductSeoFields, 'id' | 'name' | 'seoSlug'>) => {
  const id = encodeURIComponent(product.id);
  const slug = encodeURIComponent(getProductSlug(product));
  return `/urun/${id}/${slug}`;
};

export const getCategorySlug = (category: string) => slugifySeo(category, 'kategori');

export const getCategoryPath = (category: string) => `/urunler/${encodeURIComponent(getCategorySlug(category))}`;

export const buildOrganizationSchema = () => ({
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
});

export const buildLocalBusinessSchema = () => ({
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
    addressCountry: 'TR',
  },
  sameAs: ['https://www.instagram.com/ilen.designn/'],
});

export const buildWebSiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: 'tr-TR',
  publisher: {
    '@id': `${SITE_URL}/#organization`,
  },
});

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
  const dimensionProperties = [
    product.dimensions?.height && { '@type': 'PropertyValue', name: 'Yükseklik', value: `${product.dimensions.height} cm` },
    product.dimensions?.width && { '@type': 'PropertyValue', name: 'En', value: `${product.dimensions.width} cm` },
    product.dimensions?.depth && { '@type': 'PropertyValue', name: 'Uzunluk', value: `${product.dimensions.depth} cm` },
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${productUrl}#product`,
    name: product.name,
    description: productDescription,
    image: productImages.length > 0 ? productImages : [DEFAULT_OG_IMAGE],
    category: product.category,
    sku: product.sku || product.id,
    productID: product.id,
    brand: {
      '@type': 'Brand',
      name: product.brand || SITE_NAME,
    },
    ...(dimensionProperties.length > 0 ? { additionalProperty: dimensionProperties } : {}),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'TRY',
      price: Number(product.price || 0),
      availability: product.isAvailable === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
};
