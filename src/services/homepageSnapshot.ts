import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { NavbarTheme, TopBannerMessage, BannerAnimationMode } from '../components/layout/appHeaderTypes';
import type { Product } from '../types';
import { buildImageSrcSet, getBannerImageSizes, type ImageVariantFormat, type ResponsiveImageVariant } from '../utils/imageVariants';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { subscribeToLocalStorageKey } from '../utils/storageEvents';

export interface HomepageSnapshot {
  version: number;
  updatedAt?: unknown;
  generatedAt?: unknown;
  layoutVerifiedAt?: unknown;
  navbarTheme?: NavbarTheme;
  announcementKnown?: boolean;
  announcementMessages?: TopBannerMessage[];
  heroLayout?: HomepageHeroLayout;
  heroSliderSettings?: HomepageHeroSliderSettings;
  storySettings?: HomepageStorySettings;
  heroBannersKnown?: boolean;
  promoPostersKnown?: boolean;
  storiesKnown?: boolean;
  faqsKnown?: boolean;
  testimonialsKnown?: boolean;
  productCategories?: string[];
  heroBanners?: HeroBanner[];
  promoPosters?: PromoPoster[];
  stories?: HomepageStory[];
  faqs?: HomepageFaq[];
  testimonials?: HomepageTestimonial[];
  allProducts?: Product[];
  homeProducts?: {
    deals?: Product[];
    bestSellers?: Product[];
    newArrivals?: Product[];
  };
}

export type HomepageHeroLayout = 'flex' | 'slider';

export interface HomepageHeroSliderSettings {
  autoplayMs: number;
  showArrows: boolean;
  showDots: boolean;
  autoplayEnabled?: boolean;
}

export const DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS: HomepageHeroSliderSettings = {
  autoplayMs: 7000,
  showArrows: true,
  showDots: true,
  autoplayEnabled: true,
};

export interface HomepageStorySettings {
  showTitles: boolean;
}

export const DEFAULT_HOMEPAGE_STORY_SETTINGS: HomepageStorySettings = {
  showTitles: true,
};

export interface PromoPoster {
  id: string;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  dateLabel?: string;
  link?: string;
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
  secondImageUrl?: string;
  secondImageVariants?: ResponsiveImageVariant[];
  logoText?: string;
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  layout?: 'image-left' | 'image-right' | 'product-cutout' | 'catalog-center' | 'two-images-left' | 'logo-top' | 'background-cover' | 'text-banner' | 'typography';
  width?: '1/4' | '1/3' | '1/2' | '2/3' | 'full' | 'auto';
  titleSize?: string;
  subtitleSize?: string;
  eyebrowSize?: string;
  dateSize?: string;
  logoSize?: string;
  posterHeight?: string;
  borderRadius?: string;
  overlayOpacity?: string;
  imageObjectPosition?: string;
  imageObjectPositionMobile?: string;
  textAlign?: 'left' | 'center' | 'right';
  badgePosition?: 'top-edge' | 'top-right' | 'text-top' | 'hidden';
  isActive?: boolean;
  order?: number;
}

export interface HomepageStory {
  id: string;
  title?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  thumbnailVariants?: ResponsiveImageVariant[];
  thumbnailObjectPosition?: string;
  thumbnailObjectPositionMobile?: string;
  items?: Array<{
    type?: string;
    url?: string;
  }>;
  order?: number;
}

export interface HomepageFaq {
  id: string;
  question: string;
  answer: string;
  order?: number;
}

export interface HomepageTestimonial {
  id: string;
  name: string;
  role?: string;
  comment: string;
  rating?: number;
  order?: number;
  date?: string;
}

const SNAPSHOT_CACHE_KEY = 'homepageSnapshot';
const INLINE_SNAPSHOT_ID = 'homepage-snapshot-inline';
const PUBLIC_SNAPSHOT_URL = '/homepage-snapshot.json';
const SNAPSHOT_READ_MEMO_TTL_MS = 100;
const HERO_MOBILE_MEDIA = '(max-width: 767px)';
const HERO_DESKTOP_MEDIA = '(min-width: 768px)';
const HOMEPAGE_LAYOUT_KNOWN_MAX_AGE_MS = 60 * 1000;
const VALID_NAVBAR_THEMES = ['light', 'dark', 'footer'] as const;
export const DEFAULT_NAVBAR_THEME: NavbarTheme = 'dark';

let publicSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;
let firestoreSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;
let lastHomepageHeroPreloadSignature = '';
let hasLoggedHomepageSnapshotCacheWriteError = false;
let cachedHomepageSnapshotReadResult: {
  readAt: number;
  snapshot: HomepageSnapshot | null;
} | null = null;
const homepageSnapshotCacheListeners = new Set<(snapshot: HomepageSnapshot) => void>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const normalizeProductSeoImageAlt = (product: Product) => {
  const alt = typeof product.seoImageAlt === 'string' ? product.seoImageAlt.trim() : '';
  if (alt && alt !== '- ilen Design' && alt !== 'ilen Design') return alt;

  const name = typeof product.name === 'string' ? product.name.trim() : '';
  return name ? `${name} - ilen Design` : undefined;
};

const normalizeProductSnapshot = (product: Product): Product => {
  const seoImageAlt = normalizeProductSeoImageAlt(product);
  return seoImageAlt === product.seoImageAlt ? product : { ...product, seoImageAlt };
};

const normalizeImageVariantFormat = (value: unknown): ImageVariantFormat | undefined =>
  value === 'avif' || value === 'webp' ? value : undefined;

const sanitizeLocalImageVariants = (value: unknown): ResponsiveImageVariant[] | undefined => {
  if (!Array.isArray(value)) return undefined;

  const variants = value
    .filter((variant) =>
      isRecord(variant) &&
      typeof variant.width === 'number' &&
      typeof variant.url === 'string' &&
      variant.url.startsWith('/') &&
      !variant.url.startsWith('//')
    )
    .map((variant) => ({
      width: (variant as Record<string, unknown>).width as number,
      url: (variant as Record<string, unknown>).url as string,
      format: normalizeImageVariantFormat((variant as Record<string, unknown>).format),
    }))
    .sort((a, b) => a.width - b.width);

  return variants.length > 0 ? variants : undefined;
};

const sanitizeImageVariants = (value: unknown): ResponsiveImageVariant[] | undefined => {
  if (!Array.isArray(value)) return undefined;

  const variants = value
    .filter((variant) =>
      isRecord(variant) &&
      typeof variant.width === 'number' &&
      typeof variant.url === 'string' &&
      variant.url.length > 0
    )
    .map((variant) => ({
      width: (variant as Record<string, unknown>).width as number,
      url: (variant as Record<string, unknown>).url as string,
      format: normalizeImageVariantFormat((variant as Record<string, unknown>).format),
    }))
    .sort((a, b) => a.width - b.width);

  return variants.length > 0 ? variants : undefined;
};

const sanitizeHeroBanners = (value: unknown): HeroBanner[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((banner): banner is HeroBanner =>
    isRecord(banner) &&
    typeof banner.id === 'string' &&
    (typeof banner.imageUrl === 'string' || banner.type === 'text')
  );
};

const sanitizeProducts = (value: unknown): Product[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((product): product is Product =>
    isRecord(product) &&
    typeof product.id === 'string' &&
    typeof product.name === 'string' &&
    typeof product.price === 'number' &&
    typeof product.imageUrl === 'string'
  ).map(normalizeProductSnapshot);
};

const sanitizeStories = (value: unknown): HomepageStory[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((story): story is HomepageStory =>
    isRecord(story) &&
    typeof story.id === 'string' &&
    (
      typeof story.imageUrl === 'string' ||
      typeof story.thumbnailUrl === 'string' ||
      Array.isArray(story.items)
    )
  ).map((story) => ({
    ...story,
    thumbnailVariants: sanitizeImageVariants(story.thumbnailVariants),
  }));
};

const sanitizeFaqs = (value: unknown): HomepageFaq[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((faq): faq is HomepageFaq =>
    isRecord(faq) &&
    typeof faq.id === 'string' &&
    typeof faq.question === 'string' &&
    typeof faq.answer === 'string'
  );
};

const sanitizeTestimonials = (value: unknown): HomepageTestimonial[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((testimonial): testimonial is HomepageTestimonial =>
    isRecord(testimonial) &&
    typeof testimonial.id === 'string' &&
    typeof testimonial.name === 'string' &&
    typeof testimonial.comment === 'string'
  );
};

const sanitizePromoPosters = (value: unknown): PromoPoster[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((poster): poster is PromoPoster =>
    isRecord(poster) &&
    typeof poster.id === 'string' &&
    (!hasOwn(poster, 'title') || typeof poster.title === 'string') &&
    poster.isActive !== false
  ).map((poster) => ({
    ...poster,
    imageVariants: sanitizeLocalImageVariants(poster.imageVariants),
    secondImageVariants: sanitizeLocalImageVariants(poster.secondImageVariants),
  }));
};

const sanitizeCategoryNames = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const categoryNames: string[] = [];
  value.forEach((category) => {
    if (typeof category !== 'string') return;
    const name = category.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    categoryNames.push(name);
  });

  return categoryNames;
};

const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

export const isHomepageNavbarTheme = (value: unknown): value is NavbarTheme =>
  typeof value === 'string' && (VALID_NAVBAR_THEMES as readonly string[]).includes(value);

const normalizeAnnouncementMode = (mode?: unknown): BannerAnimationMode => {
  if (mode === 'marqueeFast' || mode === 'marqueeSlow') return 'marquee';
  if (
    mode === 'marquee' ||
    mode === 'marqueeReverse' ||
    mode === 'marqueeSingle' ||
    mode === 'slider' ||
    mode === 'countdown'
  ) {
    return mode;
  }

  return 'marquee';
};

const normalizeAnnouncementSpeed = (speed?: unknown) =>
  typeof speed === 'number' && Number.isFinite(speed)
    ? Math.min(10, Math.max(1, Math.round(speed)))
    : 5;

const normalizeAnnouncementColor = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/iu.test(value.trim())
    ? value.trim()
    : fallback;

const normalizeAnnouncementFontSize = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(18, Math.max(9, Math.round(value)))
    : 12;

export const sanitizeAnnouncementMessages = (value: unknown): TopBannerMessage[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> =>
      isRecord(item) &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0
    )
    .map((item) => {
      const position: TopBannerMessage['position'] =
        item.position === 'left' || item.position === 'right' ? item.position : 'center';
      const message: TopBannerMessage = {
        text: String(item.text).trim(),
        position,
        animationMode: normalizeAnnouncementMode(item.animationMode),
        animationSpeed: normalizeAnnouncementSpeed(item.animationSpeed),
        backgroundColor: normalizeAnnouncementColor(item.backgroundColor, '#0a261d'),
        textColor: normalizeAnnouncementColor(item.textColor, '#D4AF37'),
        fontSize: normalizeAnnouncementFontSize(item.fontSize),
        borderBottomEnabled: item.borderBottomEnabled === true,
        isSticky: item.isSticky === true,
        order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : 0,
      };

      if (typeof item.countdownEndsAt === 'string' && item.countdownEndsAt.trim()) {
        message.countdownEndsAt = item.countdownEndsAt;
      }

      return message;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));
};

const isMobileOnlyHeroBanner = (banner: HeroBanner | null | undefined) => {
  const value = (banner as { showOnlyOnMobile?: unknown } | null | undefined)?.showOnlyOnMobile;
  return value === true || value === 'true';
};

const sanitizeHeroLayout = (value: unknown): HomepageHeroLayout =>
  value === 'slider' ? 'slider' : 'flex';

export const sanitizeHeroSliderSettings = (value: unknown): HomepageHeroSliderSettings => {
  if (!isRecord(value)) return DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS;
  const autoplayMs = typeof value.autoplayMs === 'number'
    ? Math.max(3000, Math.min(15000, value.autoplayMs))
    : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.autoplayMs;

  return {
    autoplayMs,
    showArrows: typeof value.showArrows === 'boolean' ? value.showArrows : true,
    showDots: typeof value.showDots === 'boolean' ? value.showDots : true,
    autoplayEnabled: typeof value.autoplayEnabled === 'boolean' ? value.autoplayEnabled : true,
  };
};

export const sanitizeStorySettings = (value: unknown): HomepageStorySettings => {
  if (!isRecord(value)) return DEFAULT_HOMEPAGE_STORY_SETTINGS;

  return {
    showTitles: typeof value.showTitles === 'boolean' ? value.showTitles : true,
  };
};

export const normalizeHomepageSnapshot = (value: unknown): HomepageSnapshot | null => {
  if (!isRecord(value)) return null;

  const heroBannersKnown = typeof value.heroBannersKnown === 'boolean'
    ? value.heroBannersKnown
    : hasOwn(value, 'heroBanners') && Array.isArray(value.heroBanners);
  const navbarTheme = isHomepageNavbarTheme(value.navbarTheme) ? value.navbarTheme : undefined;
  const announcementKnown = typeof value.announcementKnown === 'boolean'
    ? value.announcementKnown
    : hasOwn(value, 'announcementMessages') && Array.isArray(value.announcementMessages);
  const announcementMessages = sanitizeAnnouncementMessages(value.announcementMessages);
  const heroBanners = sanitizeHeroBanners(value.heroBanners);
  const promoPostersKnown = typeof value.promoPostersKnown === 'boolean'
    ? value.promoPostersKnown
    : hasOwn(value, 'promoPosters') && Array.isArray(value.promoPosters);
  const promoPosters = sanitizePromoPosters(value.promoPosters);
  const storiesKnown = hasOwn(value, 'stories') && Array.isArray(value.stories);
  const stories = sanitizeStories(value.stories);
  const faqsKnown = hasOwn(value, 'faqs') && Array.isArray(value.faqs);
  const faqs = sanitizeFaqs(value.faqs);
  const testimonialsKnown = hasOwn(value, 'testimonials') && Array.isArray(value.testimonials);
  const testimonials = sanitizeTestimonials(value.testimonials);
  const allProducts = sanitizeProducts(value.allProducts);
  const productCategories = sanitizeCategoryNames(value.productCategories);
  const rawHomeProducts = isRecord(value.homeProducts) ? value.homeProducts : {};
  const homeProducts = {
    deals: sanitizeProducts(rawHomeProducts.deals),
    bestSellers: sanitizeProducts(rawHomeProducts.bestSellers),
    newArrivals: sanitizeProducts(rawHomeProducts.newArrivals),
  };

  if (
    heroBanners.length === 0 &&
    !heroBannersKnown &&
    !navbarTheme &&
    !announcementKnown &&
    announcementMessages.length === 0 &&
    promoPosters.length === 0 &&
    !promoPostersKnown &&
    stories.length === 0 &&
    !storiesKnown &&
    faqs.length === 0 &&
    !faqsKnown &&
    testimonials.length === 0 &&
    !testimonialsKnown &&
    productCategories.length === 0 &&
    allProducts.length === 0 &&
    homeProducts.deals.length === 0 &&
    homeProducts.bestSellers.length === 0 &&
    homeProducts.newArrivals.length === 0
  ) {
    return null;
  }

  return {
    version: typeof value.version === 'number' ? value.version : 1,
    updatedAt: value.updatedAt,
    generatedAt: value.generatedAt,
    layoutVerifiedAt: value.layoutVerifiedAt,
    navbarTheme,
    announcementKnown,
    announcementMessages,
    heroLayout: sanitizeHeroLayout(value.heroLayout),
    heroSliderSettings: sanitizeHeroSliderSettings(value.heroSliderSettings),
    storySettings: sanitizeStorySettings(value.storySettings),
    heroBannersKnown,
    promoPostersKnown,
    storiesKnown,
    faqsKnown,
    testimonialsKnown,
    productCategories,
    heroBanners,
    promoPosters,
    stories,
    faqs,
    testimonials,
    allProducts,
    homeProducts,
  };
};

const timestampToMillis = (value: unknown): number => {
  if (!value) return 0;

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === 'number') {
    return value > 1_000_000_000_000 ? value : value * 1000;
  }

  if (!isRecord(value)) return 0;

  const toMillis = value.toMillis;
  if (typeof toMillis === 'function') {
    try {
      const millis = toMillis.call(value);
      return typeof millis === 'number' && Number.isFinite(millis) ? millis : 0;
    } catch {
      return 0;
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

  return seconds > 0 ? seconds * 1000 + Math.floor(nanoseconds / 1_000_000) : 0;
};

const snapshotFreshness = (snapshot: HomepageSnapshot | null | undefined) =>
  timestampToMillis(snapshot?.layoutVerifiedAt) ||
  timestampToMillis(snapshot?.updatedAt) ||
  timestampToMillis(snapshot?.generatedAt);

export const getHomepageSnapshotFreshness = snapshotFreshness;

export const isHomepageSnapshotLayoutFresh = (snapshot: HomepageSnapshot | null | undefined) => {
  const freshness = snapshotFreshness(snapshot);
  if (freshness <= 0) return false;

  const age = Date.now() - freshness;
  return age >= 0 && age <= HOMEPAGE_LAYOUT_KNOWN_MAX_AGE_MS;
};

const parseSnapshotJson = (text: string | null | undefined) => {
  if (!text) return null;
  try {
    return normalizeHomepageSnapshot(JSON.parse(text));
  } catch {
    return null;
  }
};

const isFirestorePermissionDeniedError = (error: unknown) => {
  const value = error as { code?: unknown; name?: unknown; message?: unknown } | null | undefined;
  return (
    value?.code === 'permission-denied' ||
    value?.name === 'FirebaseError' &&
      typeof value.message === 'string' &&
      value.message.includes('insufficient permissions')
  );
};

const readInlineHomepageSnapshot = () => {
  if (typeof document === 'undefined') return null;
  return parseSnapshotJson(document.getElementById(INLINE_SNAPSHOT_ID)?.textContent);
};

const readLocalHomepageSnapshot = () => {
  if (typeof localStorage === 'undefined') return null;
  try {
    return parseSnapshotJson(localStorage.getItem(SNAPSHOT_CACHE_KEY));
  } catch {
    return null;
  }
};

const memoizeReadCachedHomepageSnapshot = (snapshot: HomepageSnapshot | null) => {
  cachedHomepageSnapshotReadResult = {
    readAt: Date.now(),
    snapshot,
  };
  return snapshot;
};

const invalidateCachedHomepageSnapshotRead = () => {
  cachedHomepageSnapshotReadResult = null;
};

export const readCachedHomepageSnapshot = (): HomepageSnapshot | null => {
  const now = Date.now();
  if (
    cachedHomepageSnapshotReadResult &&
    now - cachedHomepageSnapshotReadResult.readAt >= 0 &&
    now - cachedHomepageSnapshotReadResult.readAt <= SNAPSHOT_READ_MEMO_TTL_MS
  ) {
    return cachedHomepageSnapshotReadResult.snapshot;
  }

  const inlineSnapshot = readInlineHomepageSnapshot();
  const localSnapshot = readLocalHomepageSnapshot();

  if (inlineSnapshot && localSnapshot) {
    const localFreshness = snapshotFreshness(localSnapshot);
    const inlineFreshness = snapshotFreshness(inlineSnapshot);
    return memoizeReadCachedHomepageSnapshot(
      localFreshness > 0 && localFreshness > inlineFreshness ? localSnapshot : inlineSnapshot
    );
  }

  return memoizeReadCachedHomepageSnapshot(inlineSnapshot || localSnapshot);
};

const chooseHomepageSnapshot = (
  candidate: HomepageSnapshot | null | undefined,
  cachedSnapshot: HomepageSnapshot | null | undefined,
) => {
  if (candidate && cachedSnapshot) {
    const candidateFreshness = snapshotFreshness(candidate);
    const cachedFreshness = snapshotFreshness(cachedSnapshot);
    if (candidateFreshness > 0 && candidateFreshness >= cachedFreshness) return candidate;
    return cachedSnapshot;
  }

  return candidate || cachedSnapshot || null;
};

let isHomepageSnapshotStorageListenerRegistered = false;

const notifyHomepageSnapshotCached = (snapshot: HomepageSnapshot) => {
  homepageSnapshotCacheListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Cache listeners must not break snapshot hydration.
    }
  });
};

const registerHomepageSnapshotStorageListener = () => {
  if (isHomepageSnapshotStorageListenerRegistered || typeof window === 'undefined') return;

  isHomepageSnapshotStorageListenerRegistered = true;
  subscribeToLocalStorageKey(SNAPSHOT_CACHE_KEY, (event) => {
    if (event.storageArea !== localStorage || event.key !== SNAPSHOT_CACHE_KEY) return;

    const snapshot = parseSnapshotJson(event.newValue);
    if (!snapshot) return;

    memoizeReadCachedHomepageSnapshot(snapshot);
    publicSnapshotPromise = null;
    firestoreSnapshotPromise = null;
    preloadHomepageHeroImages(snapshot);
    notifyHomepageSnapshotCached(snapshot);
  });
};

export const cacheHomepageSnapshot = (snapshot: HomepageSnapshot | null) => {
  if (!snapshot) return;
  try {
    const cachedSnapshot = readCachedHomepageSnapshot();
    const cachedFreshness = snapshotFreshness(cachedSnapshot);
    const nextFreshness = snapshotFreshness(snapshot);

    if (cachedSnapshot && cachedFreshness > 0 && nextFreshness > 0 && cachedFreshness > nextFreshness) {
      return;
    }

    writeJsonLocalStorageIfChanged(SNAPSHOT_CACHE_KEY, snapshot);
    memoizeReadCachedHomepageSnapshot(snapshot);
    publicSnapshotPromise = null;
    firestoreSnapshotPromise = null;
    notifyHomepageSnapshotCached(snapshot);
  } catch (err) {
    invalidateCachedHomepageSnapshotRead();
    if (!hasLoggedHomepageSnapshotCacheWriteError) {
      hasLoggedHomepageSnapshotCacheWriteError = true;
      console.warn('Homepage snapshot cache yazilamadi:', err);
    }
  }
};

export const onHomepageSnapshotCached = (listener: (snapshot: HomepageSnapshot) => void) => {
  registerHomepageSnapshotStorageListener();
  homepageSnapshotCacheListeners.add(listener);
  return () => {
    homepageSnapshotCacheListeners.delete(listener);
  };
};

// Layout "known" flag'leri artık freshness TTL'ine bağlı değil. Cache verisi varsa
// banner yüksekliği/poster yerleşimi gibi LAYOUT bilgileri her zaman güvenilir kabul
// edilir; aksi halde cache 60sn'den eskidiğinde fallback default yükseklikler kullanılıp
// Firestore gerçek değeri ile birlikte sayfa zıplamasi (CLS) yaşanıyor. Snapshot
// içeriği (banner sayısı/url) zaten fetchFirestoreHomepageSnapshot() ile arka planda
// tazeleniyor — bayat cache'in layout boyutlarını da yıktırması gereksiz.
export const snapshotStoriesKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.storiesKnown === true;

export const snapshotHasStories = (snapshot: HomepageSnapshot | null | undefined, fallback = true) =>
  snapshotStoriesKnown(snapshot) ? (snapshot?.stories?.length || 0) > 0 : fallback;

export const snapshotHeroBannersKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.heroBannersKnown === true;

export const snapshotPromoPostersKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.promoPostersKnown === true;

// "Confirmed empty" = sadece Firestore'dan dogrulanan (layoutVerifiedAt yazilmis)
// snapshot'larda guvenilir. Inline/public JSON'dan gelen "heroBannersKnown=true,
// heroBanners=[]" gibi durumlarda layoutVerifiedAt henuz YOK; bunu "boş, kesin" diye
// kabul edip yer ayırmamak sayfa zıplamasi yaratiyor (Firestore'dan banner gelince
// hero birden eklenip altindaki bolumler kayiyor). Bu helper'lar "yer ayirayim mi"
// karari icin kullanilir; "known" helper'lari mevcut content fetch akisini bozmasin
// diye dokunulmadi.
export const snapshotHeroBannersConfirmedEmpty = (snapshot: HomepageSnapshot | null | undefined) => (
  snapshotHeroBannersKnown(snapshot) &&
  timestampToMillis(snapshot?.layoutVerifiedAt) > 0 &&
  (snapshot?.heroBanners?.length || 0) === 0
);

export const snapshotPromoPostersConfirmedEmpty = (snapshot: HomepageSnapshot | null | undefined) => (
  snapshotPromoPostersKnown(snapshot) &&
  timestampToMillis(snapshot?.layoutVerifiedAt) > 0 &&
  (snapshot?.promoPosters?.length || 0) === 0
);

export const snapshotStoriesConfirmedEmpty = (snapshot: HomepageSnapshot | null | undefined) => (
  snapshotStoriesKnown(snapshot) &&
  timestampToMillis(snapshot?.layoutVerifiedAt) > 0 &&
  (snapshot?.stories?.length || 0) === 0
);

export const snapshotNavbarTheme = (snapshot: HomepageSnapshot | null | undefined): NavbarTheme =>
  isHomepageNavbarTheme(snapshot?.navbarTheme) ? snapshot.navbarTheme : DEFAULT_NAVBAR_THEME;

export const snapshotAnnouncementKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.announcementKnown === true;

export const snapshotAnnouncementMessages = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshotAnnouncementKnown(snapshot) ? (snapshot?.announcementMessages || []) : null;

export const snapshotHasPublicShell = (snapshot: HomepageSnapshot | null | undefined) =>
  isHomepageNavbarTheme(snapshot?.navbarTheme) || snapshotAnnouncementKnown(snapshot);

const HERO_BANNER_HEIGHT_DEFAULT_DESKTOP = 560;
const HERO_BANNER_HEIGHT_DEFAULT_TABLET = 520;
const HERO_BANNER_HEIGHT_DEFAULT_MOBILE = 260;
const HERO_BANNER_HEIGHT_MIN = 220;
const HERO_BANNER_HEIGHT_MAX = 560;
const HERO_BANNER_HEIGHT_MAX_MOBILE = 320;

const clampHeroHeight = (value: number, fallback: number, max = HERO_BANNER_HEIGHT_MAX) => {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.max(HERO_BANNER_HEIGHT_MIN, Math.min(max, Math.round(value)));
};

const isMobileOnlyBanner = (banner: HeroBanner | null | undefined) => {
  const value = (banner as { showOnlyOnMobile?: unknown } | null | undefined)?.showOnlyOnMobile;
  return value === true || value === 'true';
};

export const computeHeroReservedHeight = (
  banners: HeroBanner[] | undefined,
  isMobile: boolean,
  isTablet = false,
): number => {
  if (!banners || banners.length === 0) return 0;
  const visible = banners.filter((banner) => isMobile ? isMobileOnlyBanner(banner) : !isMobileOnlyBanner(banner));
  if (visible.length === 0) return 0;
  if (!isMobile && isTablet) return HERO_BANNER_HEIGHT_DEFAULT_TABLET;

  const heights = visible.map((banner) => {
    const raw = isMobile ? (banner as { mobileHeight?: unknown }).mobileHeight : (banner as { bannerHeight?: unknown }).bannerHeight;
    const numeric = Number(raw);
    return clampHeroHeight(
      numeric,
      isMobile ? HERO_BANNER_HEIGHT_DEFAULT_MOBILE : HERO_BANNER_HEIGHT_DEFAULT_DESKTOP,
      isMobile ? HERO_BANNER_HEIGHT_MAX_MOBILE : HERO_BANNER_HEIGHT_MAX
    );
  });

  return Math.max(...heights);
};

const POSTER_HEIGHT_DEFAULT = 168;
const POSTER_HEIGHT_DEFAULT_COMPACT = 152;
const POSTER_HEIGHT_MIN = 96;
const POSTER_HEIGHT_MAX = 360;

export const computePromoPostersReservedHeight = (
  posters: PromoPoster[] | undefined,
): number => {
  if (!posters || posters.length === 0) return 0;
  const active = posters.filter((poster) => poster.isActive !== false);
  if (active.length === 0) return 0;

  const heights = active.map((poster) => {
    const raw = Number(poster.posterHeight);
    if (Number.isFinite(raw) && raw > 0) {
      return Math.max(POSTER_HEIGHT_MIN, Math.min(POSTER_HEIGHT_MAX, Math.round(raw)));
    }
    const isCompact = poster.width === '1/4' || poster.width === '1/3' || !poster.width;
    return isCompact ? POSTER_HEIGHT_DEFAULT_COMPACT : POSTER_HEIGHT_DEFAULT;
  });

  return Math.max(...heights);
};

export const hasSnapshotHomeProducts = (snapshot: HomepageSnapshot | null | undefined) => {
  const products = snapshot?.homeProducts;
  return !!products && (
    (products.deals?.length || 0) > 0 ||
    (products.bestSellers?.length || 0) > 0 ||
    (products.newArrivals?.length || 0) > 0
  );
};

export const snapshotHomeProductsKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  !!snapshot?.homeProducts;

const isHomepagePath = () => {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  return pathname === '/';
};

const clearHomepageHeroPreloads = () => {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLLinkElement>('link[data-hero-preload]').forEach((link) => link.remove());
  lastHomepageHeroPreloadSignature = '';
};

export const preloadHomepageHeroImages = (snapshot: HomepageSnapshot | null | undefined) => {
  if (!isHomepagePath()) {
    clearHomepageHeroPreloads();
    return;
  }

  const heroBanners = snapshot?.heroBanners || [];
  const mobileBanner = heroBanners.find(isMobileOnlyHeroBanner) || heroBanners.find((banner) => !isMobileOnlyHeroBanner(banner));
  const desktopBanner = heroBanners.find((banner) => !isMobileOnlyHeroBanner(banner));

  const preloads = mobileBanner && mobileBanner === desktopBanner
    ? [{ banner: mobileBanner, preloadKey: 'hero', media: undefined }]
    : [
        { banner: mobileBanner, preloadKey: 'hero-mobile', media: HERO_MOBILE_MEDIA },
        { banner: desktopBanner, preloadKey: 'hero-desktop', media: HERO_DESKTOP_MEDIA },
      ];
  const signature = preloads
    .map(({ banner, preloadKey, media }) => getHomepageHeroPreloadSignature(banner, preloadKey, media))
    .join('|');

  if (signature === lastHomepageHeroPreloadSignature) return;
  lastHomepageHeroPreloadSignature = signature;

  const expectedKeys = new Set(preloads.map(({ preloadKey }) => preloadKey));
  document.querySelectorAll<HTMLLinkElement>('link[data-hero-preload]').forEach((link) => {
    const key = link.getAttribute('data-hero-preload');
    if (!key || !expectedKeys.has(key)) {
      link.remove();
    }
  });

  preloads.forEach(({ banner, preloadKey, media }) => {
    preloadHomepageHeroBannerImage(banner, preloadKey, media);
  });
};

export const preloadHomepageHeroImage = preloadHomepageHeroImages;

export const preloadHomepageHeroBannerImage = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined,
  preloadKey = 'hero',
  media?: string
) => {
  if (!isHomepagePath()) {
    clearHomepageHeroPreloads();
    return;
  }

  if (!banner?.imageUrl || banner.type === 'video' || banner.type === 'text') {
    document.querySelector<HTMLLinkElement>(`link[data-hero-preload="${preloadKey}"]`)?.remove();
    return;
  }
  const sortedVariants = [...(banner.imageVariants || [])]
    .filter((variant) => variant.url && variant.width > 0)
    .sort((a, b) => a.width - b.width);
  const preloadHref = sortedVariants[0]?.url || banner.imageUrl;
  const srcSet = buildImageSrcSet(banner.imageVariants);
  const imageSizes = srcSet ? getBannerImageSizes(banner.width) : '';

  const absolutePreloadHref = new URL(preloadHref, window.location.href).href;
  const existing = document.querySelector<HTMLLinkElement>(`link[data-hero-preload="${preloadKey}"]`);
  if (
    existing?.href === absolutePreloadHref &&
    (existing.media || undefined) === media &&
    (existing.getAttribute('imagesrcset') || '') === (srcSet || '') &&
    (existing.getAttribute('imagesizes') || '') === (imageSizes || '')
  ) {
    return;
  }
  existing?.remove();

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = preloadHref;
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute('data-hero-preload', preloadKey);
  if (media) {
    link.media = media;
  }

  if (srcSet) {
    link.setAttribute('imagesrcset', srcSet);
    link.setAttribute('imagesizes', imageSizes);
  }

  document.head.appendChild(link);
};

const getHomepageHeroPreloadSignature = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined,
  preloadKey: string,
  media?: string
) => {
  if (!banner?.imageUrl || banner.type === 'video' || banner.type === 'text') {
    return `${preloadKey}:empty:${media || ''}`;
  }

  const sortedVariants = [...(banner.imageVariants || [])]
    .filter((variant) => variant.url && variant.width > 0)
    .sort((a, b) => a.width - b.width);
  const preloadHref = sortedVariants[0]?.url || banner.imageUrl;
  const srcSet = buildImageSrcSet(banner.imageVariants);
  const imageSizes = srcSet ? getBannerImageSizes(banner.width) : '';

  return [
    preloadKey,
    media || '',
    preloadHref,
    srcSet,
    imageSizes,
  ].join('\u0001');
};

export const fetchPublicHomepageSnapshot = () => {
  if (!publicSnapshotPromise) {
    const cachedSnapshot = readCachedHomepageSnapshot();
    const inlineSnapshot = readInlineHomepageSnapshot();
    if (inlineSnapshot) {
      const snapshot = chooseHomepageSnapshot(inlineSnapshot, cachedSnapshot);
      cacheHomepageSnapshot(snapshot);
      preloadHomepageHeroImages(snapshot);
      publicSnapshotPromise = Promise.resolve(snapshot);
      return publicSnapshotPromise;
    }

    publicSnapshotPromise = fetch(PUBLIC_SNAPSHOT_URL)
      .then((response) => response.ok ? response.json() : null)
      .then(normalizeHomepageSnapshot)
      .then((publicSnapshot) => {
        const publicFreshness = snapshotFreshness(publicSnapshot);
        const cachedFreshness = snapshotFreshness(cachedSnapshot);
        const snapshot = publicFreshness > 0 && publicFreshness >= cachedFreshness
          ? publicSnapshot
          : chooseHomepageSnapshot(publicSnapshot, cachedSnapshot);

        cacheHomepageSnapshot(snapshot);
        preloadHomepageHeroImages(snapshot);
        return snapshot;
      })
      .catch(() => cachedSnapshot);
  }

  return publicSnapshotPromise;
};

export const fetchPublicHomepageSnapshotFile = () => {
  const cachedSnapshot = readCachedHomepageSnapshot();

  return fetch(PUBLIC_SNAPSHOT_URL)
    .then((response) => response.ok ? response.json() : null)
    .then(normalizeHomepageSnapshot)
    .then((publicSnapshot) => {
      const publicFreshness = snapshotFreshness(publicSnapshot);
      const cachedFreshness = snapshotFreshness(cachedSnapshot);
      const snapshot = publicFreshness > 0 && publicFreshness >= cachedFreshness
        ? publicSnapshot
        : chooseHomepageSnapshot(publicSnapshot, cachedSnapshot);

      cacheHomepageSnapshot(snapshot);
      preloadHomepageHeroImages(snapshot);
      return snapshot;
    })
    .catch(() => cachedSnapshot);
};

export const fetchFirestoreHomepageSnapshot = (forceRefresh = false) => {
  if (forceRefresh) {
    firestoreSnapshotPromise = null;
  }

  if (!firestoreSnapshotPromise) {
    firestoreSnapshotPromise = Promise.all([
      import('firebase/firestore/lite'),
      import('./firebaseDbLite'),
      import('./firebaseAppCheck'),
    ])
      .then(([{ doc, getDoc }, { dbLite }, { ensureAppCheck }]) =>
        ensureAppCheck().then(() => getDoc(doc(dbLite, 'settings', 'homepageSnapshot')))
      )
      .then((snapshot) => {
        const normalizedSnapshot = snapshot.exists() ? normalizeHomepageSnapshot(snapshot.data()) : null;
        const verifiedSnapshot = normalizedSnapshot
          ? { ...normalizedSnapshot, layoutVerifiedAt: Date.now() }
          : null;
        cacheHomepageSnapshot(verifiedSnapshot);
        preloadHomepageHeroImages(verifiedSnapshot);
        return verifiedSnapshot;
      })
      .catch((err) => {
        if (!isFirestorePermissionDeniedError(err)) {
          console.warn('Homepage snapshot okunamadi:', err);
        }
        return readCachedHomepageSnapshot();
      });
  }

  return firestoreSnapshotPromise;
};

export const warmHomepageSnapshot = () => {
  const cached = readCachedHomepageSnapshot();
  preloadHomepageHeroImages(cached);
  void fetchPublicHomepageSnapshot();
};

const waitForHomepageSnapshotTimeout = (timeoutMs: number) =>
  new Promise<null>((resolve) => {
    window.setTimeout(() => resolve(null), timeoutMs);
  });

export const bootstrapHomepageSnapshot = async (firestoreTimeoutMs = 1800) => {
  const cached = readCachedHomepageSnapshot();
  preloadHomepageHeroImages(cached);

  const publicSnapshot = await fetchPublicHomepageSnapshot().catch(() => cached);
  const firestoreSnapshot = await Promise.race([
    fetchFirestoreHomepageSnapshot(true),
    waitForHomepageSnapshotTimeout(firestoreTimeoutMs),
  ]).catch(() => null);

  const snapshot = chooseHomepageSnapshot(firestoreSnapshot, publicSnapshot || cached);
  preloadHomepageHeroImages(snapshot);
  return snapshot;
};
