// Server-side hero LCP preload helper.
//
// PERF: Anasayfa hero gorseli legacy Home (ssr:false) ile client'ta mount
// ediliyor; tarayici LCP gorselini ancak JS yuklenince kesfediyordu (~3s LCP).
// Bu helper, snapshot'tan dogru hero banner gorselini server-side secip
// <link rel=preload as=image> uretir, boylece tarayici HTML'i alir almaz
// LCP gorselini indirmeye baslar.
//
// Mantik src/services/homepageSnapshot.ts'teki preloadHomepageHeroImages ile
// AYNI (mobil = showOnlyOnMobile banner veya ilk normal; desktop = ilk normal;
// her biri ayri media). Ama o dosya agir bir client servisi oldugundan, saf
// variant mantigini buraya (imageVariants.ts'in server-safe yardimcilariyla)
// izole ettik.
import {
  buildImageSrcSet,
  getBannerImageSizes,
  getImageVariantFormat,
  SPLIT_BANNER_IMAGE_SIZES,
  type ResponsiveImageVariant,
} from '@/src/utils/imageVariants';
import homepageSnapshot from '../../../public/homepage-snapshot.json';

const HERO_MOBILE_MEDIA = '(max-width: 767px)';
const HERO_DESKTOP_MEDIA = '(min-width: 768px)';

// craftsmanship-grid sablonu banner.imageUrl'i mobilde kucuk kolaj panelinde
// (21vw / 190px), desktop'ta ise yarim-genislik medya panelinde (SPLIT, 624px)
// gosterir — FULL (1200px) DEGIL. Preload imageSizes'i bu gercek <img sizes> ile
// birebir esitlenmeli; aksi halde tarayici preload'da buyuk varyanti cekip
// render'da farkli (kucuk) varyanti secer -> preload BOSA gider + cift indirme
// (Lighthouse "preloaded but not used"). bkz. CraftsmanshipGridBanner.tsx.
const CRAFTSMANSHIP_GRID_MOBILE_IMAGE_SIZES = '(max-width: 768px) 21vw, 190px';

interface HeroBannerLike {
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
  width?: string;
  type?: string;
  showOnlyOnMobile?: boolean | string;
  designTemplate?: string;
}

// banner.imageUrl'in ilgili viewport'ta GERCEKTEN render edildigi sizes degeri.
// Cogu sablon BannerImageSlider uzerinden getBannerImageSizes(width) kullanir;
// craftsmanship-grid main gorseli farkli panel boyutlari kullanir (yukari bkz.).
const resolveImageUrlSizes = (
  b: HeroBannerLike,
  viewport: 'mobile' | 'desktop'
): string => {
  if (b.designTemplate === 'craftsmanship-grid') {
    return viewport === 'mobile'
      ? CRAFTSMANSHIP_GRID_MOBILE_IMAGE_SIZES
      : SPLIT_BANNER_IMAGE_SIZES;
  }
  return getBannerImageSizes(b.width);
};

export interface HeroPreloadLink {
  href: string;
  imageSrcSet?: string;
  imageSizes?: string;
  type?: string;
  media?: string;
}

const isMobileOnly = (b: HeroBannerLike | undefined) =>
  b?.showOnlyOnMobile === true || b?.showOnlyOnMobile === 'true';

const sortedVariants = (b: HeroBannerLike | undefined, format?: 'avif') =>
  [...(b?.imageVariants || [])]
    .filter((v) => {
      if (!v.url || v.width <= 0) return false;
      const f = getImageVariantFormat(v);
      return format ? f === format : f !== 'avif';
    })
    .sort((a, b2) => a.width - b2.width);

const buildPreload = (
  b: HeroBannerLike | undefined,
  media: string | undefined,
  viewport: 'mobile' | 'desktop'
): HeroPreloadLink | null => {
  if (!b?.imageUrl || b.type === 'video' || b.type === 'text') return null;
  const avif = sortedVariants(b, 'avif');
  const format = avif.length > 0 ? ('avif' as const) : undefined;
  const variants = format ? avif : sortedVariants(b);
  const srcSet = buildImageSrcSet(b.imageVariants, format);
  const href = variants[0]?.url || b.imageUrl;
  if (!href) return null;
  return {
    href,
    imageSrcSet: srcSet || undefined,
    // KRITIK: preload imageSizes, banner.imageUrl'in render edildigi GERCEK
    // <img sizes> ile esit olmali (yoksa preload bosa gider). bkz resolveImageUrlSizes.
    imageSizes: srcSet ? resolveImageUrlSizes(b, viewport) : undefined,
    type: format ? `image/${format}` : undefined,
    media,
  };
};

// Anasayfa hero LCP gorselleri icin preload link prop'lari. Mobil ve desktop
// banner farkliysa ikisi de (media query ile) doner; ayniysa tek link.
export function getHeroPreloadLinks(): HeroPreloadLink[] {
  const banners = ((homepageSnapshot as { heroBanners?: HeroBannerLike[] }).heroBanners) || [];
  if (banners.length === 0) return [];

  const mobileBanner = banners.find(isMobileOnly) || banners.find((b) => !isMobileOnly(b));
  const desktopBanner = banners.find((b) => !isMobileOnly(b));

  const links: HeroPreloadLink[] = [];
  // Ayni banner her iki viewport'a hizmet etse bile mobil/desktop sizes farkli
  // olabilir (craftsmanship-grid). Bu yuzden her zaman media-scoped iki ayri
  // preload uretiyoruz; tarayici yalniz eslesen media'nin varyantini ceker.
  const m = buildPreload(mobileBanner, HERO_MOBILE_MEDIA, 'mobile');
  const d = buildPreload(desktopBanner, HERO_DESKTOP_MEDIA, 'desktop');
  if (m) links.push(m);
  if (d) links.push(d);
  return links;
}
