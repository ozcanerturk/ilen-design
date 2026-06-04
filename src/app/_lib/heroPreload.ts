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
  type ResponsiveImageVariant,
} from '@/src/utils/imageVariants';
import homepageSnapshot from '../../../public/homepage-snapshot.json';

const HERO_MOBILE_MEDIA = '(max-width: 767px)';
const HERO_DESKTOP_MEDIA = '(min-width: 768px)';

interface HeroBannerLike {
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
  width?: string;
  type?: string;
  showOnlyOnMobile?: boolean | string;
}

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
  media: string | undefined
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
    imageSizes: srcSet ? getBannerImageSizes(b.width) : undefined,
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

  if (mobileBanner && mobileBanner === desktopBanner) {
    const link = buildPreload(mobileBanner, undefined);
    return link ? [link] : [];
  }

  const links: HeroPreloadLink[] = [];
  const m = buildPreload(mobileBanner, HERO_MOBILE_MEDIA);
  const d = buildPreload(desktopBanner, HERO_DESKTOP_MEDIA);
  if (m) links.push(m);
  if (d) links.push(d);
  return links;
}
