import { buildProductSchemaData } from './productSchema.js';
import { getSeoProductPath, getSeoProductSlug, slugifySeo, truncateSeoDescription } from './seoPath.js';
import {
  CONTACT_EMAIL,
  CONTACT_INSTAGRAM_URL,
  CONTACT_MAPS_URL,
  CONTACT_PHONE_E164,
  CONTACT_YOUTUBE_URL,
  RETURN_POLICY_DAYS,
  SHIPPING_COUNTRY,
} from '../constants/contact';

export const SITE_NAME = 'İlen Design';
// NOT: process.env.NEXT_PUBLIC_* erisimleri literal olmali (Next build-time
// inline eder); obje uzerinden dinamik okuma client bundle'da bos kalir.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ilendesign.com')
  .replace(/\/+$/, '');
// 1200x630 markali paylasim gorseli (public/og-default.jpg): kapak gorseli
// olmayan sayfalarin WhatsApp/Facebook/X onizlemesi. Onceden 512px kare favicon
// kullaniliyordu — kucuk kare gorsel paylasim kartlarinda zayif gorunuyordu
// (canli denetim bulgusu).
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-default.jpg`;
// Kare marka logosu: Organization/LocalBusiness `logo` alani icin. Google logo
// alaninda kare(ye yakin) gorsel bekler; 1200x630 OG banner'i logo olarak uygun
// degil, bu yuzden iki sabit AYRI tutulur.
export const SITE_LOGO_IMAGE = `${SITE_URL}/favicon/favicon-512x512.png`;
const BUSINESS_STREET_ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_STREET_ADDRESS?.trim();
const BUSINESS_ADDRESS_LOCALITY = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS_LOCALITY?.trim();
const BUSINESS_ADDRESS_REGION = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS_REGION?.trim();
const BUSINESS_POSTAL_CODE = process.env.NEXT_PUBLIC_BUSINESS_POSTAL_CODE?.trim();

export { slugifySeo, truncateSeoDescription };

type ProductSeoFields = {
  id: string;
  name?: string;
  category?: string;
  colorName?: string;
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
  // VideoObject schema icin: urunun YouTube tanitim videosu (varsa).
  youtubeUrl?: string;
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

const normalizeSchemaText = (value: unknown) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

export const absoluteUrl = (value: string) => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

// Gorsel URL'sinin uzantisindan MIME tipi cikarir (og:image:type icin).
// Sorgu/parametre eklerini ele alir; bilinmeyen uzantida undefined doner.
export const inferImageMimeType = (url: string): string | undefined => {
  const match = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(url);
  const ext = match?.[1]?.toLowerCase();
  switch (ext) {
    case 'webp':
      return 'image/webp';
    case 'avif':
      return 'image/avif';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'gif':
      return 'image/gif';
    case 'svg':
      return 'image/svg+xml';
    default:
      return undefined;
  }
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

// Tum sosyal/dis profiller. Google bilgi paneli (knowledge panel) eslestirmesi
// ve marka dogrulamasi icin Organization + LocalBusiness'ta AYNI liste kullanilir.
// Yeni profil acildikca (Google Business, pazaryeri magazalari vb.) buraya eklenmeli.
const ORGANIZATION_SAME_AS = [CONTACT_INSTAGRAM_URL, CONTACT_YOUTUBE_URL];

// Site adi alternatifleri (WebSite + Organization). DIKKAT: 'ilendesign' ve
// 'ilendesign.com' BILEREK listede YOK — alternateName Google'a "bu adlar da
// gecerli" der; domain bicimleri listedeyken Google arama sonucunda site adi
// olarak markayi ("İlen Design") degil domaini ("ilendesign.com") secebiliyordu
// (SERP'te gozlemlendi). Yalnizca marka yazimi varyantlari sunulur; ASCII
// "Ilen Design", Turkce 'İ' karakterini isleyemeyen eslesmeler icin guvence.
const SITE_ALTERNATE_NAMES = ['Ilen Design', 'İLEN DESIGN'];

// Ortak posta adresi (env'den; bos alanlar atlanir). LocalBusiness ile ayni
// kaynak — Organization'a da eklenir ki marka/yerel sinyaller tutarli olsun.
const BUSINESS_POSTAL_ADDRESS = {
  '@type': 'PostalAddress',
  ...(BUSINESS_STREET_ADDRESS ? { streetAddress: BUSINESS_STREET_ADDRESS } : {}),
  ...(BUSINESS_ADDRESS_LOCALITY ? { addressLocality: BUSINESS_ADDRESS_LOCALITY } : {}),
  ...(BUSINESS_ADDRESS_REGION ? { addressRegion: BUSINESS_ADDRESS_REGION } : {}),
  ...(BUSINESS_POSTAL_CODE ? { postalCode: BUSINESS_POSTAL_CODE } : {}),
  addressCountry: 'TR',
};

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  // Google'in arama sonucunda gosterdigi site adi icin ek sinyal (domain degil
  // marka adi gorunsun). Domain bicimleri bilerek listede degil — bkz.
  // SITE_ALTERNATE_NAMES notu.
  alternateName: SITE_ALTERNATE_NAMES,
  url: SITE_URL,
  logo: SITE_LOGO_IMAGE,
  image: DEFAULT_OG_IMAGE,
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE_E164,
  // contactPoint + address: marka bilgi paneli ve yerel aramalar icin Organization
  // duzeyinde de sinyal (onceden yalnizca LocalBusiness'ta vardi; canli denetimde
  // ana sayfa Organization'inda address/contactPoint YOKTU).
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    telephone: CONTACT_PHONE_E164,
    email: CONTACT_EMAIL,
    areaServed: 'TR',
    availableLanguage: 'Turkish',
  },
  address: BUSINESS_POSTAL_ADDRESS,
  sameAs: ORGANIZATION_SAME_AS,
};

const LOCAL_BUSINESS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITE_URL}/#localbusiness`,
  name: SITE_NAME,
  url: SITE_URL,
  image: DEFAULT_OG_IMAGE,
  logo: SITE_LOGO_IMAGE,
  email: CONTACT_EMAIL,
  telephone: CONTACT_PHONE_E164,
  hasMap: CONTACT_MAPS_URL,
  priceRange: '$$',
  areaServed: {
    '@type': 'Country',
    name: 'Türkiye',
  },
  address: BUSINESS_POSTAL_ADDRESS,
  sameAs: ORGANIZATION_SAME_AS,
};

const WEB_SITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  // Sonuc basligindaki site adi (domain degil) icin Google'a en guclu sinyal.
  // Domain bicimleri bilerek listede degil — bkz. SITE_ALTERNATE_NAMES notu.
  alternateName: SITE_ALTERNATE_NAMES,
  url: SITE_URL,
  inLanguage: 'tr-TR',
  publisher: {
    '@id': `${SITE_URL}/#organization`,
  },
  // SITELINKS SEARCHBOX: Google, marka aramasinda ("ilen design") sonucun altinda
  // DOGRUDAN bir site-ici arama kutusu gosterebilir. Hedef, /arama?q={query}
  // sayfasidir (gercek, indekslenebilir arama sonuc sayfasi). query-input adi
  // ('search_term_string'), urlTemplate icindeki {search_term_string} ile eslesir.
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/arama?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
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
  // VideoObject.uploadDate vekili (ISO): gercek YouTube yukleme tarihi bilinmiyor;
  // snapshot generatedAt ("icerik yayin tarihi") gecilir. dateModified varsa o
  // oncelikli; ikisi de yoksa video schema'ya eklenmez.
  videoUploadDate?: string | null;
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
    videoUploadDate: options.videoUploadDate,
    // Iade + kargo politikasi her urun icin ayni (constants/contact.ts).
    // Offer.hasMerchantReturnPolicy + Offer.shippingDetails uretir ->
    // Google Rich Results'taki "eksik alan" uyarilarini giderir.
    returnPolicy: {
      merchantReturnDays: RETURN_POLICY_DAYS,
      country: SHIPPING_COUNTRY,
    },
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

type PortfolioCollectionItem = {
  projectName?: string;
  category?: string;
  location?: string;
  year?: string;
  description?: string;
  imageUrl?: string;
};

// /calismalarimiz icin yapilandirilmis veri. Her portfolyo ogesi GERCEK bir
// proje (proje adi + konum + yil + aciklama) oldugu icin CreativeWork olarak
// modellenir; Google'a bu sayfanin uydurma degil, gercek tamamlanmis isleri
// gosterdigini (E-E-A-T "deneyim" sinyali) bildirir. Konum + yil dataset'i
// yerel sinyalleri de guclendirir.
export const buildPortfolioCollectionSchema = (items: PortfolioCollectionItem[]) => {
  const pageUrl = canonicalUrl('/calismalarimiz');
  const renderable = items.filter((item) => item.projectName || item.imageUrl);

  return buildWebPageSchema(
    'Çalışmalarımız - İlen Design',
    'Müşterilerimizin alanlarına özel ürettiğimiz dış mekan ahşap saksı ve dekorasyon projelerinden örnekler.',
    '/calismalarimiz',
    'CollectionPage',
    {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: renderable.length,
        itemListElement: renderable.map((item, index) => {
          const name = item.projectName || `Proje ${index + 1}`;
          const work: Record<string, unknown> = {
            '@type': 'CreativeWork',
            '@id': `${pageUrl}#proje-${index + 1}`,
            name,
            inLanguage: 'tr-TR',
            creator: { '@id': `${SITE_URL}/#organization` },
            isPartOf: { '@id': `${SITE_URL}/#website` },
          };
          if (item.description) {
            work.description = truncateSeoDescription(item.description, 300);
          }
          // Konum -> contentLocation (yerel sinyal). Yil -> dateCreated.
          if (item.location) {
            work.contentLocation = { '@type': 'Place', name: item.location };
          }
          if (item.year) work.dateCreated = String(item.year);
          if (item.category) work.genre = item.category;
          if (item.imageUrl) {
            work.image = {
              '@type': 'ImageObject',
              url: absoluteUrl(item.imageUrl),
              ...(item.projectName ? { caption: item.projectName } : {}),
            };
          }
          return {
            '@type': 'ListItem',
            position: index + 1,
            name,
            item: work,
          };
        }),
      },
    }
  );
};
