// Server-side product fetcher.
// public/homepage-snapshot.json build sirasinda Firebase Functions ile
// uretiliyor (firebase-functions/exportHomepageSnapshot.js). Bu dosya
// admin'in en son onayladigi tum aktif urunleri iceriyor.
//
// KRITIK: fs.readFileSync KULLANMIYORUZ. Cloudflare Workers runtime'inda
// (unenv) fs yok -> "fs.readFileSync is not implemented" hatasi -> urun
// SSG sayfalari runtime'da crash edip 404 donuyordu.
// Cozum: JSON'u dogrudan import ediyoruz; webpack build sirasinda icerigi
// bundle'a gomer, hem build-time (generateStaticParams) hem runtime calisir.
import type { Product } from '@/src/types';
import type { ResponsiveImageVariant } from '@/src/utils/imageVariants';
import {
  ALL_PRODUCTS_CATEGORY,
  DISCOUNTED_CATEGORY,
} from '@/src/constants/productCategories';
import { getProductCategoryNames } from '@/src/utils/productCategoryFields';
import snapshotJson from '../../../public/homepage-snapshot.json';

export interface SnapshotProduct {
  id: string;
  name: string;
  description?: string;
  price?: number;
  oldPrice?: number;
  imageUrl?: string;
  imageVariants?: Product['imageVariants'];
  imageObjectPosition?: string;
  imageObjectPositionMobile?: string;
  gallery?: string[];
  galleryImageVariants?: Product['galleryImageVariants'];
  galleryObjectPositions?: string[];
  galleryObjectPositionsMobile?: string[];
  category?: string;
  categoryId?: string;
  categoryName?: string;
  categoryIds?: string[];
  categoryNames?: string[];
  colorId?: string;
  colorName?: string;
  colorHex?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeaturedDeal?: boolean;
  isLowStock?: boolean;
  isPriceDropped?: boolean;
  cardBadgeVisibility?: Product['cardBadgeVisibility'];
  systemBadgeSettings?: Product['systemBadgeSettings'];
  customBadges?: Product['customBadges'];
  cardMessages?: Product['cardMessages'];
  seoTitle?: string;
  seoDescription?: string;
  seoSlug?: string;
  seoImageAlt?: string;
  seoKeywords?: string;
  seoNoIndex?: boolean;
  sku?: string;
  brand?: string;
  order?: number;
  isActive?: boolean;
  isAvailable?: boolean;
  dimensions?: { width?: string | number; depth?: string | number; height?: string | number };
  youtubeUrl?: string;
  youtubePosition?: Product['youtubePosition'];
  reviewAggregate?: Product['reviewAggregate'];
  reviews?: Product['reviews'];
}

export interface SnapshotHomeProducts {
  deals: SnapshotProduct[];
  bestSellers: SnapshotProduct[];
  newArrivals: SnapshotProduct[];
}

export interface SnapshotAboutImage {
  id: string;
  imageUrl: string;
  imageVariants?: Array<{ url: string; width: number }>;
  alt: string;
  order: number;
  isActive: boolean;
}

// Portfolyo (calismalarimiz) ogesi. src/services/homepageSnapshot.ts'teki
// HomepagePortfolioItem ile AYNI sekil; burada lokal tutariz (bu dosya
// client servis import etmez, mevcut SnapshotProduct/SnapshotAboutImage gibi).
export interface SnapshotPortfolioItem {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
  projectName?: string;
  category?: string;
  location?: string;
  year?: string;
  description?: string;
  caption?: string;
  order: number;
  youtubeUrl?: string;
}

// Anasayfa SSS / musteri yorumu ogeleri. services/publicContentQueries.ts'teki
// PublicFaq / PublicTestimonial ile AYNI sekil; burada lokal tutariz (bu dosya
// client servis import etmez, mevcut SnapshotPortfolioItem yaklasimiyla ayni).
export interface SnapshotFaq {
  id: string;
  question: string;
  answer: string;
  order: number;
}

export interface SnapshotTestimonial {
  id: string;
  name: string;
  role: string;
  comment: string;
  rating: number;
  order: number;
  date?: string;
}

const snapshot = snapshotJson as {
  // Snapshot'in uretildigi (admin'in son "Canliya Yayinla" yaptigi) an.
  // ISO 8601. Icerik tazeligi sinyali olarak sitemap lastModified'da kullanilir.
  generatedAt?: string;
  allProducts?: SnapshotProduct[];
  homeProducts?: Partial<SnapshotHomeProducts>;
  aboutImages?: SnapshotAboutImage[];
  portfolioItems?: SnapshotPortfolioItem[];
  productCategories?: string[];
  faqs?: Array<Partial<SnapshotFaq>>;
  faqsKnown?: boolean;
  testimonials?: Array<Partial<SnapshotTestimonial>>;
  testimonialsKnown?: boolean;
  // slug -> { title?, description?, faqs? }. Admin'de girilen kategori SEO
  // basligi (<title>), meta description'i ve gorunur SSS'leri. Title/description/
  // faqs'in HEPSI bos olan kategoriler burada YOKTUR (otomatik metne duser).
  productCategoryMeta?: Record<
    string,
    { title?: string; description?: string; faqs?: Array<{ question: string; answer: string }> }
  >;
};

// Snapshot'in uretildigi an (ISO). Sitemap lastModified bunu kullanir: her
// build'de `new Date()` vermek tum URL'leri "bugun degisti" gosterip Googlebot'u
// gereksiz yere her seyi yeniden taramaya itiyordu. Gercek icerik degisimi ancak
// yeni snapshot uretildiginde olur. Snapshot'ta tarih yoksa cagiran taraf kendi
// fallback'ine (build ani) duser.
export function getSnapshotGeneratedAt(): Date | null {
  const raw = snapshot?.generatedAt;
  if (typeof raw !== 'string') return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Anasayfa SSS bolumu icin build-time veri (SSR seed). Normalizasyon
// publicContentQueries.readSnapshotFaqs ile birebir ayni (order fallback = index,
// order'a gore sirali) -> client mount sonrasi tazeleme geldiginde gorunum degismez.
export function getHomeFaqs(): SnapshotFaq[] {
  if (snapshot?.faqsKnown !== true || !Array.isArray(snapshot?.faqs)) return [];
  return (snapshot.faqs || [])
    .filter((faq) => Boolean(faq?.id && faq.question && faq.answer))
    .map((faq, index) => ({
      id: faq.id as string,
      question: faq.question as string,
      answer: faq.answer as string,
      order: typeof faq.order === 'number' ? faq.order : index,
    }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

// Anasayfa musteri yorumlari icin build-time veri (SSR seed). Normalizasyon
// publicContentQueries.readSnapshotTestimonials ile birebir ayni.
export function getHomeTestimonials(): SnapshotTestimonial[] {
  if (snapshot?.testimonialsKnown !== true || !Array.isArray(snapshot?.testimonials)) return [];
  return (snapshot.testimonials || [])
    .filter((item) => Boolean(item?.id && item.name && item.comment))
    .map((item, index) => ({
      id: item.id as string,
      name: item.name as string,
      role: item.role || '',
      comment: item.comment as string,
      rating: typeof item.rating === 'number' ? item.rating : 5,
      order: typeof item.order === 'number' ? item.order : index,
      date: item.date || '',
    }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

// Hakkimizda gorselleri build sirasinda bundle'a gomulen snapshot'tan SENKRON
// okunur. localStorage cache'i ilk ziyarette/temizlik sonrasi bos oldugu icin
// (ve inline snapshot <script>'i bu sayfada yok) About bileseni ilk paint'te
// yanlis fallback gorseli gosteriyordu; bu fonksiyon her ortamda (server/client,
// soguk/sicak cache) dolu doner -> flash + CLS olmaz.
export function getAboutImages(): SnapshotAboutImage[] {
  return (snapshot?.aboutImages ?? [])
    .filter((img) => img?.isActive !== false && Boolean(img?.imageUrl))
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
}

// Portfolyo ogeleri build sirasinda bundle'a gomulu snapshot'tan SENKRON okunur
// (getAboutImages ile ayni mantik). /calismalarimiz sayfasinin ilk-ekran SSR
// blogu bunu kullanir -> cold cache'te client fetch round-trip'i beklenmez,
// ilk paint'te hazirdir. order artan; imageUrl bos olanlar elenir.
export function getPortfolioItems(): SnapshotPortfolioItem[] {
  return (snapshot?.portfolioItems ?? [])
    .filter((item) => Boolean(item?.imageUrl))
    .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
}

// Kucuk 'order' ONCE (artan). order'i olmayan urunler en sona (9999).
// Exporter (firebase-functions/exportHomepageSnapshot.js) allProducts'i zaten
// sirali yazar; bu re-sort SSR/SEO bloklarinin sirayi garanti etmesi icin.
const byOrderAsc = (a: SnapshotProduct, b: SnapshotProduct) =>
  (typeof a.order === 'number' ? a.order : 9999) -
  (typeof b.order === 'number' ? b.order : 9999);

const getRenderableProductList = (products: SnapshotProduct[] | undefined): SnapshotProduct[] =>
  (products ?? []).filter((p) =>
    p?.isActive !== false &&
    typeof p?.id === 'string' &&
    typeof p?.name === 'string' &&
    typeof p?.price === 'number' &&
    typeof p?.imageUrl === 'string' &&
    p.imageUrl.length > 0
  );

export function getAllProducts(): SnapshotProduct[] {
  return (snapshot?.allProducts ?? [])
    .filter((p) => p?.isActive !== false)
    .sort(byOrderAsc);
}

export function getHomeProducts(): SnapshotHomeProducts {
  return {
    deals: getRenderableProductList(snapshot?.homeProducts?.deals),
    bestSellers: getRenderableProductList(snapshot?.homeProducts?.bestSellers),
    newArrivals: getRenderableProductList(snapshot?.homeProducts?.newArrivals),
  };
}

// SSR kategori paneli: interaktif liste (legacy-pages/Products.tsx) ile AYNI
// kategori dizisini build-time snapshot'tan uretir. Boylece /urunler ilk-ekran
// SSR'inda GRI placeholder yerine GERCEK kategori isimleri gorunur ve interaktif
// liste mount olunca takasta degisim/CLS olmaz. Mantik Products.tsx ile birebir:
//   1) "Tüm Ürünler"
//   2) "İndirimli Ürünler" (indirimli urun varsa)
//   3) snapshot.productCategories + urun kategori adlari (tekrarsiz, kaldirilan
//      varsayilan kategoriler haric).
// KRITIK: Products.tsx'teki REMOVED_DEFAULT_PRODUCT_CATEGORIES / isDiscountedProduct
// ile senkron kalmali.
const SSR_REMOVED_DEFAULT_PRODUCT_CATEGORIES = new Set(['Saksı']);

const isDiscountedSnapshotProduct = (product: SnapshotProduct): boolean => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.price && product.oldPrice > product.price) return true;
  return false;
};

// getProductCategoryNames Product (category: string ZORUNLU) bekler; SnapshotProduct'ta
// category opsiyonel. Helper undefined'i runtime'da zaten tolere ediyor, sadece
// imza dar; bos string'e normalize edip cagiriyoruz.
const snapshotProductCategoryNames = (product: SnapshotProduct): string[] =>
  getProductCategoryNames({
    category: product.category ?? '',
    categoryName: product.categoryName,
    categoryNames: product.categoryNames,
  });

export interface ProductFilterCategory {
  name: string;
  count: number;
}

// Bir kategorinin urun sayisi (interaktif categoryCounts ile ayni):
//   "Tüm Ürünler" -> tum urunler; "İndirimli Ürünler" -> indirimliler;
//   diger -> o kategori adina sahip urunler.
const countProductsInCategory = (products: SnapshotProduct[], category: string): number => {
  if (category === ALL_PRODUCTS_CATEGORY) return products.length;
  if (category === DISCOUNTED_CATEGORY) return products.filter(isDiscountedSnapshotProduct).length;
  return products.filter((p) => snapshotProductCategoryNames(p).includes(category)).length;
};

export function getProductFilterCategories(): ProductFilterCategory[] {
  const products = getAllProducts();

  const names: string[] = [ALL_PRODUCTS_CATEGORY];
  if (products.some(isDiscountedSnapshotProduct)) names.push(DISCOUNTED_CATEGORY);

  const seen = new Set(names);
  const pushUnique = (raw: string | undefined) => {
    const name = (raw || '').trim();
    if (!name || SSR_REMOVED_DEFAULT_PRODUCT_CATEGORIES.has(name) || seen.has(name)) return;
    seen.add(name);
    names.push(name);
  };

  (snapshot?.productCategories ?? []).forEach(pushUnique);
  products.forEach((product) => snapshotProductCategoryNames(product).forEach(pushUnique));

  return names.map((name) => ({ name, count: countProductsInCategory(products, name) }));
}

export function getProductBySlug(slug: string): SnapshotProduct | null {
  const products = getAllProducts();
  return (
    products.find((p) => (p.seoSlug || p.id) === slug) ?? null
  );
}

// Bir urunun kanonik (yeni, tek-segmentli) slug'i. Urun detay sayfasinin
// generateStaticParams'i ile AYNI kural: seoSlug varsa o, yoksa id.
// Degisirse [slug]/page.tsx generateStaticParams da guncellenmeli.
function getCanonicalProductSlug(product: SnapshotProduct): string {
  return product.seoSlug || product.id;
}

// Eski 2-segmentli URL `/urun/{id}/{seoSlug}` (bkz seoPath.js getSeoProductPath)
// -> yeni kanonik slug'a 301 icin kullanilir. Segmentlerden HERHANGI biri
// urunun id'sine veya seoSlug'ina uyarsa kanonik slug'i doner; bulunamazsa null.
export function getCanonicalProductSlugByAnySegment(
  ...segments: Array<string | undefined>
): string | null {
  const products = getAllProducts();
  for (const segment of segments) {
    if (!segment) continue;
    const match = products.find((p) => p.id === segment || p.seoSlug === segment);
    if (match) return getCanonicalProductSlug(match);
  }
  return null;
}

// Benzer urunleri BUNDLE'a gomulu snapshot'tan SENKRON hesapla. Boylece urun
// detay sayfasi "Ilginizi Cekebilecek Urunler"i ilk paint'te ag istegi beklemeden
// gosterir (eski akis: urunu cek -> 120ms -> fetchSimilarProducts ->
// ensureSnapshotProductPool soguk cache'te /homepage-snapshot.json'i fetch et ->
// render; cok gec aciliyordu).
//
// Urune-bagli KARARLI offset: ayni urun her zaman ayni sonucu verir (flash yok),
// ama FARKLI urunler farkli baslangic noktasi alir. Boylece "hep ayni urunler"
// olmaz; her urun farkli komsular gosterir.
function stableOffset(productId: string, count: number): number {
  if (count <= 1) return 0;
  let hash = 0;
  for (let i = 0; i < productId.length; i += 1) {
    hash = (hash * 31 + productId.charCodeAt(i)) >>> 0;
  }
  return hash % count;
}

function rotate<T>(items: T[], offset: number): T[] {
  if (items.length <= 1 || offset <= 0) return items;
  const o = offset % items.length;
  return [...items.slice(o), ...items.slice(0, o)];
}

// Doldurma onceligi: ONCE urunun KENDI kategorisindeki urunler (kendisi haric);
// alan (pageSize) dolmazsa DIGER kategorilerden urunlerle tamamlanir (tekrarsiz).
// Boylece "ilginizi cekebilecek" alani her zaman dolu olur, ayni kategori yetmezse
// vitrin bos kalmaz. Her iki kume de urune-bagli kararli offset ile DONDURULUR;
// kucuk katalogda (cogu urun ayni kategori) hep ayni 6 urunun gozukmesini onler.
export function getSimilarProducts(slug: string, pageSize = 6): SnapshotProduct[] {
  const current = getProductBySlug(slug);
  if (!current) return [];

  const currentCats = [current.category, current.categoryName, ...(current.categoryNames ?? [])]
    .map(slugify)
    .filter(Boolean);

  const all = getAllProducts().filter((p) => p.id !== current.id);

  const productCats = (p: SnapshotProduct) =>
    [p.category, p.categoryName, ...(p.categoryNames ?? [])].map(slugify);

  // 1. asama: ayni kategori (kararli offset ile dondurulur -> cesitlilik).
  const sameCategory = rotate(
    currentCats.length > 0
      ? all.filter((p) => productCats(p).some((c) => currentCats.includes(c)))
      : [],
    stableOffset(current.id, all.length)
  );

  if (sameCategory.length >= pageSize) {
    return sameCategory.slice(0, pageSize);
  }

  // 2. asama: alan dolmadi -> diger kategorilerden tamamla (tekrarsiz, kararli offset).
  const usedIds = new Set(sameCategory.map((p) => p.id));
  const others = rotate(
    all.filter((p) => !usedIds.has(p.id)),
    stableOffset(current.id, all.length)
  );

  return [...sameCategory, ...others].slice(0, pageSize);
}

export function getProductsByCategory(categorySlug: string): SnapshotProduct[] {
  const products = getAllProducts();
  return products.filter((p) => {
    const cats = [p.category, p.categoryName, ...(p.categoryNames ?? [])];
    return cats.some((c) => slugify(c) === categorySlug);
  });
}

// Bir kategori slug'inin GORUNEN adini dondurur (orn. "dis-mekan-ahsap-saksi"
// -> "Dış Mekan Ahşap Saksı"). KRITIK: products[0].categoryName KULLANMA;
// bir urun birden fazla kategoride olabildigi icin (orn. hem "35'lik Saksı"
// hem "Dış Mekan Ahşap Saksı") ilk urunun categoryName'i yanlis kategori
// basligi gosterir. Bunun yerine urunlerin kategori adlari icinde slug'a
// gercekten uyan adi bulur.
export function getCategoryDisplayName(categorySlug: string): string | null {
  const products = getAllProducts();
  for (const p of products) {
    const cats = [p.category, p.categoryName, ...(p.categoryNames ?? [])];
    const match = cats.find((c) => slugify(c) === categorySlug);
    if (match) return match;
  }
  // Urunu olmayan ama snapshot'ta tanimli kategoriler icin (bos kategori sayfasi)
  // gorunen adi productCategories listesinden cozeriz; yoksa slug ham kalir.
  const known = (snapshot?.productCategories ?? []).find((c) => slugify(c) === categorySlug);
  return known ?? null;
}

// Admin'de girilen kategori meta description'i (Google arama aciklamasi). Slug
// dogrudan productCategoryMeta sozlugunden okunur (exporter slugifySeo ile yazar;
// bu modulun slugify'i ile ayni cikti). Aciklama girilmemisse null -> kategori
// sayfasi otomatik sablona duser. bkz [kategori]/page.tsx generateMetadata.
export function getCategoryDescription(categorySlug: string): string | null {
  const description = snapshot?.productCategoryMeta?.[categorySlug]?.description;
  if (typeof description !== 'string') return null;
  const trimmed = description.trim();
  return trimmed.length > 0 ? trimmed : null;
}

// Admin'de girilen kategori SEO basligi (<title>). getCategoryDescription ile
// ayni mantik: slug productCategoryMeta'dan okunur. Girilmemisse null ->
// kategori sayfasi adi/otomatik basliga duser. bkz [kategori]/page.tsx.
export function getCategorySeoTitle(categorySlug: string): string | null {
  const title = snapshot?.productCategoryMeta?.[categorySlug]?.title;
  if (typeof title !== 'string') return null;
  const trimmed = title.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface CategoryFaq {
  question: string;
  answer: string;
}

// Admin'de girilen gorunur SSS'ler. Kategori sayfasi altinda accordion olarak
// gosterilir VE FAQPage JSON-LD kaynagidir. Girilmemisse bos dizi -> SSS blogu
// ve FAQ schema'si uretilmez. bkz [kategori]/page.tsx.
export function getCategoryFaqs(categorySlug: string): CategoryFaq[] {
  const faqs = snapshot?.productCategoryMeta?.[categorySlug]?.faqs;
  if (!Array.isArray(faqs)) return [];
  return faqs
    .map((faq) => ({
      question: typeof faq?.question === 'string' ? faq.question.trim() : '',
      answer: typeof faq?.answer === 'string' ? faq.answer.trim() : '',
    }))
    .filter((faq) => faq.question && faq.answer);
}

export function getCategorySlugs(): string[] {
  const slugs = new Set<string>();
  // Urunlerden turetilen kategoriler.
  for (const p of getAllProducts()) {
    const cats = [p.category, p.categoryName, ...(p.categoryNames ?? [])];
    for (const c of cats) {
      const s = slugify(c);
      if (s) slugs.add(s);
    }
  }
  // Snapshot'ta TANIMLI ama o an hic urunu olmayan kategoriler de gecerli sayilir
  // (admin urunu kaldirmis olabilir). Boylece bos kategori sayfalari 404 yerine
  // bos liste gosterir ve SSG'de uretilir.
  for (const c of snapshot?.productCategories ?? []) {
    const s = slugify(c);
    if (s) slugs.add(s);
  }
  return Array.from(slugs);
}

function slugify(input: string | undefined): string {
  if (!input) return '';
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
