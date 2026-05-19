import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv, type PluginOption} from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import type { HeroBanner } from './src/components/admin/AdminHeroBanners';
import type {
  HomepageSnapshot,
  PromoPoster,
} from './src/services/homepageSnapshot';
import type { Product } from './src/types';
import type { ResponsiveImageVariant } from './src/utils/imageVariants';

const escapeHtmlAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const IMAGE_UPLOADER_PRECONNECT_MARKER = '<!-- image-uploader-preconnect -->';

const getPreconnectTag = (originLike: string | undefined) => {
  if (!originLike) return '';

  try {
    const origin = new URL(originLike).origin;
    return `<link rel="preconnect" href="${escapeHtmlAttribute(origin)}" crossorigin>`;
  } catch {
    return '';
  }
};

const getImageUploaderPreconnectTag = (uploaderUrl: string | undefined) =>
  getPreconnectTag(uploaderUrl);

const getFirebaseStoragePreconnectTag = (storageBucket: string | undefined) => {
  if (!storageBucket) return '';
  const bucket = storageBucket.trim();
  if (!bucket) return '';
  return `<link rel="preconnect" href="https://firebasestorage.googleapis.com" crossorigin>`;
};

const escapeInlineScriptString = (value: string) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const timestampToMillis = (value: unknown): number => {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'number') {
    return value > 1_000_000_000_000 ? value : value * 1000;
  }
  if (!value || typeof value !== 'object') return 0;
  const record = value as Record<string, unknown>;
  const seconds = typeof record.seconds === 'number'
    ? record.seconds
    : typeof record._seconds === 'number'
      ? record._seconds
      : 0;
  const nanoseconds = typeof record.nanoseconds === 'number'
    ? record.nanoseconds
    : typeof record._nanoseconds === 'number'
      ? record._nanoseconds
      : 0;
  return seconds > 0 ? seconds * 1000 + Math.floor(nanoseconds / 1_000_000) : 0;
};

const getSnapshotFreshness = (snapshot: unknown) => {
  if (!snapshot || typeof snapshot !== 'object') return 0;
  const record = snapshot as Record<string, unknown>;
  return timestampToMillis(record.layoutVerifiedAt) || timestampToMillis(record.updatedAt) || timestampToMillis(record.generatedAt);
};

const getHomepageSnapshotFreshness = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return 0;
    return getSnapshotFreshness(JSON.parse(snapshotJson));
  } catch {
    return 0;
  }
};

const writeHomepageOnlyMarkup = (markup: string) => {
  if (!markup) return '';
  const snapshotFreshness = getHomepageSnapshotFreshness();
  return `<script>(function(){var path=window.location.pathname.replace(/\\/+$/, '') || '/';if(path!=='/')return;try{var cached=JSON.parse(localStorage.getItem('homepageSnapshot')||'null');var rawFresh=(cached&&(cached.layoutVerifiedAt||cached.updatedAt||cached.generatedAt))||0;var localFresh=typeof rawFresh==='string'?Date.parse(rawFresh):(typeof rawFresh==='number'?(rawFresh>1000000000000?rawFresh:rawFresh*1000):0);if(localFresh>${snapshotFreshness})return;}catch(e){}var script=document.currentScript;if(!script)return;script.insertAdjacentHTML('beforebegin',${escapeInlineScriptString(markup)});script.remove();})();</script>`;
};

const getHomepageSnapshotJson = () => {
  const snapshotPath = path.resolve(__dirname, 'public/homepage-snapshot.json');
  if (!fs.existsSync(snapshotPath)) return '';
  return fs.readFileSync(snapshotPath, 'utf8');
};

type HomepageSnapshotJson = Partial<HomepageSnapshot>;

const parseHomepageSnapshotJson = (snapshotJson: string): HomepageSnapshotJson =>
  JSON.parse(snapshotJson) as HomepageSnapshotJson;

const getHeroBanners = (snapshot: HomepageSnapshotJson): HeroBanner[] =>
  Array.isArray(snapshot.heroBanners) ? snapshot.heroBanners : [];

const sortImageVariants = (variants: ResponsiveImageVariant[] | undefined) =>
  Array.isArray(variants) ? [...variants].sort((a, b) => a.width - b.width) : [];

const getImageVariantFormat = (variant: ResponsiveImageVariant) => {
  if (variant.format === 'avif' || variant.format === 'webp') return variant.format;
  const url = String(variant.url || '').split(/[?#]/, 1)[0]?.toLowerCase() || '';
  if (url.endsWith('.avif')) return 'avif';
  if (url.endsWith('.webp')) return 'webp';
  return undefined;
};

const sortFallbackImageVariants = (variants: ResponsiveImageVariant[] | undefined) =>
  sortImageVariants(variants).filter((variant) => getImageVariantFormat(variant) !== 'avif');

const sortAvifImageVariants = (variants: ResponsiveImageVariant[] | undefined) =>
  sortImageVariants(variants).filter((variant) => getImageVariantFormat(variant) === 'avif');

const buildSrcSetAttribute = (variants: ResponsiveImageVariant[]) =>
  variants.map((variant) => `${escapeHtmlAttribute(variant.url)} ${variant.width}w`).join(', ');

const getHeroImageSizes = (hero: HeroBanner | null | undefined) => {
  if (hero?.width === '1/2') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 624px';
  }
  if (hero?.width === '1/3') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 416px';
  }
  if (hero?.width === '2/3') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 840px';
  }
  if (hero?.width === 'full') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 100vw, 1280px';
  }
  return '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px';
};

const isMobileOnlyHero = (hero: HeroBanner | null | undefined) =>
  hero?.showOnlyOnMobile === true || hero?.showOnlyOnMobile === 'true';

const getHomepageHeroPreloadTag = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot);
    const buildPreload = (hero: HeroBanner | null | undefined, preloadKey: string, attrs = '') => {
      if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

      const avifVariants = sortAvifImageVariants(hero.imageVariants);
      const fallbackVariants = sortFallbackImageVariants(hero.imageVariants);
      const sizes = getHeroImageSizes(hero);

      const tags: string[] = [];

      if (avifVariants.length > 0) {
        const avifSrcSet = buildSrcSetAttribute(avifVariants);
        const avifHref = String(avifVariants[0].url);
        tags.push(
          `<link rel="preload" as="image" type="image/avif" href="${escapeHtmlAttribute(avifHref)}" imagesrcset="${avifSrcSet}" imagesizes="${sizes}"${attrs} data-hero-preload="${escapeHtmlAttribute(preloadKey)}-avif">`
        );
      }

      const srcSet = buildSrcSetAttribute(fallbackVariants);
      const href = fallbackVariants[0]?.url ? String(fallbackVariants[0].url) : hero.imageUrl;
      const srcSetAttr = srcSet ? ` imagesrcset="${srcSet}" imagesizes="${sizes}"` : '';
      tags.push(
        `<link rel="preload" as="image" href="${escapeHtmlAttribute(href)}"${srcSetAttr}${attrs} data-hero-preload="${escapeHtmlAttribute(preloadKey)}">`
      );

      return tags.join('\n    ');
    };

    const firstMobileHero = heroBanners.find((hero) => isMobileOnlyHero(hero)) || heroBanners.find((hero) => !isMobileOnlyHero(hero));
    const firstDesktopHero = heroBanners.find((hero) => !isMobileOnlyHero(hero));

    if (!firstMobileHero || firstMobileHero === firstDesktopHero) {
      return buildPreload(firstDesktopHero || firstMobileHero, 'hero', ' fetchpriority="high"');
    }

    return [
      buildPreload(firstMobileHero, 'hero-mobile', ' fetchpriority="high" media="(max-width: 767px)"'),
      buildPreload(firstDesktopHero, 'hero-desktop', ' fetchpriority="high" media="(min-width: 768px)"'),
    ].filter(Boolean).join('\n    ');
  } catch {
    return '';
  }
};

const getHomepageHeroImageMarkup = (className: string, preferSmallestVariant = false) => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot);
    const hero = heroBanners.find((item) => !isMobileOnlyHero(item)) || heroBanners[0];
    if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

    const fallbackVariants = sortFallbackImageVariants(hero.imageVariants);
    const avifVariants = sortAvifImageVariants(hero.imageVariants);
    const sizes = getHeroImageSizes(hero);

    const srcSet = !preferSmallestVariant && fallbackVariants.length > 0
      ? buildSrcSetAttribute(fallbackVariants)
      : '';
    const src = fallbackVariants[0]?.url
      ? String(fallbackVariants[0].url)
      : hero.imageUrl;

    const srcSetAttr = srcSet ? ` srcset="${srcSet}" sizes="${sizes}"` : '';
    const alt = typeof hero.title === 'string' ? hero.title : 'ilen Design';

    const imgTag = `<img class="${className}" src="${escapeHtmlAttribute(src)}"${srcSetAttr} alt="${escapeHtmlAttribute(alt)}" width="1200" height="675" loading="eager" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer">`;

    if (preferSmallestVariant || avifVariants.length === 0) {
      return imgTag;
    }

    const avifSrcSet = buildSrcSetAttribute(avifVariants);
    return `<picture><source type="image/avif" srcset="${avifSrcSet}" sizes="${sizes}">${imgTag}</picture>`;
  } catch {
    return '';
  }
};

const getHomepageInitialHeroMarkup = () => getHomepageHeroImageMarkup('initial-shell__hero-img');
const getHomepageHeroPrimerMarkup = () => getHomepageHeroImageMarkup('lcp-hero-primer__img');

const getHomepageSecondaryHeroMarkup = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot).filter((item) => !isMobileOnlyHero(item));
    const hero = heroBanners[1] || null;
    if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

    const fallbackVariants = sortFallbackImageVariants(hero.imageVariants);
    const avifVariants = sortAvifImageVariants(hero.imageVariants);
    const srcSet = fallbackVariants.length > 0 ? buildSrcSetAttribute(fallbackVariants) : '';
    const sizes = '(max-width: 767px) 0px, (max-width: 1280px) 33vw, 416px';
    const alt = typeof hero.title === 'string' ? hero.title : 'ilen Design';
    const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    const sourceAttr = srcSet
      ? `srcset="${srcSet}" sizes="${sizes}"`
      : `srcset="${escapeHtmlAttribute(hero.imageUrl)}"`;
    const avifSourceTag = avifVariants.length > 0
      ? `<source type="image/avif" media="(min-width: 768px)" srcset="${buildSrcSetAttribute(avifVariants)}" sizes="${sizes}">`
      : '';

    return `<picture class="initial-shell__side-picture">${avifSourceTag}<source media="(min-width: 768px)" ${sourceAttr}><img class="initial-shell__hero-img" src="${transparentPixel}" alt="${escapeHtmlAttribute(alt)}" width="1200" height="675" loading="lazy" decoding="async" fetchpriority="auto" referrerpolicy="no-referrer"></picture>`;
  } catch {
    return '';
  }
};

const getHomepageSnapshotInlineJson = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';
    const parsed = parseHomepageSnapshotJson(snapshotJson);
    // Inline snapshot mobil ilk paint icin. Desktop hero zaten ayri <link rel="preload">
    // ile geliyor; product kartlari 250w+500w variant'lariyla yetiyor — inline JSON'da
    // 500w'dan buyuk variant tasimak HTML'i sisirir, hover/desktop preview icin
    // homeProducts.json'dan tazelenmis snapshot'a guveniyoruz.
    const compactImageVariants = (variants?: Product['imageVariants']) =>
      Array.isArray(variants)
        ? variants.filter((variant) => typeof variant?.width === 'number' && variant.width <= 500)
        : undefined;
    const compactProduct = (product: Product) => ({
      id: product?.id,
      name: product?.name,
      price: product?.price,
      oldPrice: product?.oldPrice,
      discount: product?.discount,
      imageUrl: product?.imageUrl,
      imageVariants: compactImageVariants(product?.imageVariants),
      gallery: Array.isArray(product?.gallery) ? product.gallery.slice(0, 1) : undefined,
      category: product?.category,
      seoSlug: product?.seoSlug,
      seoImageAlt: product?.seoImageAlt,
      isBestSeller: product?.isBestSeller,
      isNewArrival: product?.isNewArrival,
      isLowStock: product?.isLowStock,
      isPriceDropped: product?.isPriceDropped,
      cardBadgeVisibility: product?.cardBadgeVisibility,
      systemBadgeSettings: product?.systemBadgeSettings,
      customBadges: product?.customBadges,
      order: product?.order,
    });
    const compactPoster = (poster: PromoPoster) => ({
      id: poster?.id,
      title: poster?.title,
      subtitle: poster?.subtitle,
      eyebrow: poster?.eyebrow,
      dateLabel: poster?.dateLabel,
      link: poster?.link,
      imageUrl: poster?.imageUrl,
      imageVariants: poster?.imageVariants,
      secondImageUrl: poster?.secondImageUrl,
      secondImageVariants: poster?.secondImageVariants,
      logoText: poster?.logoText,
      bgColor: poster?.bgColor,
      textColor: poster?.textColor,
      accentColor: poster?.accentColor,
      layout: poster?.layout,
      width: poster?.width,
      titleSize: poster?.titleSize,
      subtitleSize: poster?.subtitleSize,
      eyebrowSize: poster?.eyebrowSize,
      dateSize: poster?.dateSize,
      logoSize: poster?.logoSize,
      posterHeight: poster?.posterHeight,
      borderRadius: poster?.borderRadius,
      overlayOpacity: poster?.overlayOpacity,
      imageObjectPosition: poster?.imageObjectPosition,
      textAlign: poster?.textAlign,
      badgePosition: poster?.badgePosition,
      isActive: poster?.isActive !== false,
      order: poster?.order,
    });
    const compactSnapshot = {
      version: parsed.version,
      layoutVerifiedAt: parsed.layoutVerifiedAt,
      updatedAt: parsed.updatedAt,
      generatedAt: parsed.generatedAt,
      navbarTheme: parsed.navbarTheme,
      announcementKnown: parsed.announcementKnown === true,
      announcementMessages: Array.isArray(parsed.announcementMessages) ? parsed.announcementMessages.slice(0, 8) : [],
      heroLayout: parsed.heroLayout,
      heroSliderSettings: parsed.heroSliderSettings,
      heroBanners: Array.isArray(parsed.heroBanners) ? parsed.heroBanners.slice(0, 4) : [],
      heroBannersKnown: parsed.heroBannersKnown === true || Array.isArray(parsed.heroBanners),
      promoPosters: Array.isArray(parsed.promoPosters) ? parsed.promoPosters.slice(0, 6).map(compactPoster) : [],
      promoPostersKnown: parsed.promoPostersKnown === true || Array.isArray(parsed.promoPosters),
      homeProducts: {
        deals: Array.isArray(parsed.homeProducts?.deals) ? parsed.homeProducts.deals.slice(0, 6).map(compactProduct) : [],
        bestSellers: Array.isArray(parsed.homeProducts?.bestSellers) ? parsed.homeProducts.bestSellers.slice(0, 6).map(compactProduct) : [],
        newArrivals: Array.isArray(parsed.homeProducts?.newArrivals) ? parsed.homeProducts.newArrivals.slice(0, 6).map(compactProduct) : [],
      },
    };

    return JSON.stringify(compactSnapshot).replace(/</g, '\\u003c');
  } catch {
    return '';
  }
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const imageUploaderPreconnectTag = getImageUploaderPreconnectTag(env.VITE_IMAGE_UPLOADER_URL);
  const firebaseStoragePreconnectTag = getFirebaseStoragePreconnectTag(env.VITE_FIREBASE_STORAGE_BUCKET);

  return {
    plugins: [
      {
        name: 'homepage-hero-preload',
        enforce: 'pre',
        transformIndexHtml(html: string) {
          const preloadTag = getHomepageHeroPreloadTag();
          const initialHeroMarkup = writeHomepageOnlyMarkup(getHomepageInitialHeroMarkup());
          const heroPrimerMarkup = writeHomepageOnlyMarkup(getHomepageHeroPrimerMarkup());
          const secondaryHeroMarkup = writeHomepageOnlyMarkup(getHomepageSecondaryHeroMarkup());
          const inlineSnapshot = getHomepageSnapshotInlineJson();
          const headResourceHints = [
            imageUploaderPreconnectTag,
            firebaseStoragePreconnectTag,
            preloadTag ? writeHomepageOnlyMarkup(preloadTag) : '',
          ].filter(Boolean).join('\n    ');
          const withPreload = html.replace(IMAGE_UPLOADER_PRECONNECT_MARKER, headResourceHints);
          const withInitialHero = initialHeroMarkup
            ? withPreload.replace('<div class="initial-shell__hero"></div>', `<div class="initial-shell__hero">${initialHeroMarkup}</div>`)
            : withPreload;
          const withHeroPrimer = heroPrimerMarkup
            ? withInitialHero.replace('<div id="lcp-hero-primer" class="lcp-hero-primer" aria-hidden="true"></div>', `<div id="lcp-hero-primer" class="lcp-hero-primer" aria-hidden="true">${heroPrimerMarkup}</div>`)
            : withInitialHero;
          const withSecondaryHero = secondaryHeroMarkup
            ? withHeroPrimer.replace('<div class="initial-shell__hero-side"></div>', `<div class="initial-shell__hero-side">${secondaryHeroMarkup}</div>`)
            : withHeroPrimer;
          // Inline snapshot HTML'e gömüldüğünde aynı veriyi prefetch etmek gereksiz network isteği.
          const withoutDuplicatePrefetch = inlineSnapshot
            ? withSecondaryHero.replace(
                /\s*<link rel="prefetch" as="fetch" href="\/homepage-snapshot\.json"[^>]*>/,
                ''
              )
            : withSecondaryHero;
          return inlineSnapshot
            ? {
                html: withoutDuplicatePrefetch,
                tags: [
                  {
                    tag: 'script',
                    attrs: {
                      type: 'application/json',
                      id: 'homepage-snapshot-inline',
                    },
                    children: inlineSnapshot,
                    injectTo: 'head-prepend',
                  },
                ],
              }
            : withoutDuplicatePrefetch;
        },
      },
      react(),
      tailwindcss(),
      process.env.ANALYZE === 'true' && visualizer({
        filename: 'dist/stats.html',
        template: 'treemap',
        gzipSize: true,
        brotliSize: true,
        open: false,
      }),
    ].filter(Boolean) as PluginOption[],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify - file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    esbuild: {
      // console.warn ve console.error production'da kalsin (hata izleme icin), debug/log/info drop edilsin
      pure: mode === 'production' ? ['console.log', 'console.debug', 'console.info', 'console.trace'] : [],
      legalComments: 'none',
    },
    build: {
      cssCodeSplit: true,
      cssMinify: 'lightningcss',
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replace(/\\/g, '/');

            if (normalizedId.includes('/src/services/homepageSnapshot')) return 'homepage-snapshot';
            if (normalizedId.includes('/src/components/home/HeroBannerItem')) return 'hero-banner-item';
            if (normalizedId.includes('/src/components/home/heroBannerThemes')) return 'hero-banner-item';
            if (normalizedId.includes('/src/components/LiteYouTube')) return 'lite-youtube';

            // Header arama + sepet + favoriler hook'lari uygulamaya ozel ama
            // ayri chunk'a alinca parser cost'u kritik renderdan ayrilir, paralel indirilir.
            if (
              normalizedId.includes('/src/hooks/useHeaderSearch') ||
              normalizedId.includes('/src/hooks/useCart') ||
              normalizedId.includes('/src/hooks/useFavorites') ||
              normalizedId.includes('/src/hooks/useHeaderCategories') ||
              normalizedId.includes('/src/hooks/useSnapshotSync') ||
              normalizedId.includes('/src/utils/whatsapp') ||
              normalizedId.includes('/src/utils/productSearch')
            ) return 'app-shell-hooks';

            if (!id.includes('node_modules')) return;

            if (
              normalizedId.includes('firebase/firestore/lite') ||
              normalizedId.includes('firebase-firestore-lite') ||
              normalizedId.includes('@firebase/firestore/dist/lite') ||
              normalizedId.includes('@firebase/firestore/dist/firestore/lite') ||
              normalizedId.includes('/firestore/lite/')
            ) return 'firebase-firestore-lite';
            if (normalizedId.includes('@firebase/firestore') || normalizedId.includes('firebase/firestore')) return 'firebase-firestore';
            if (normalizedId.includes('@firebase/auth') || normalizedId.includes('firebase/auth')) return 'firebase-auth';
            if (normalizedId.includes('@firebase/app-check') || normalizedId.includes('firebase/app-check')) return 'firebase-app-check';
            if (normalizedId.includes('@firebase') || normalizedId.includes('firebase/app')) return 'firebase-core';
            if (normalizedId.includes('/@emailjs/')) return 'emailjs';
            if (normalizedId.includes('/node_modules/react-router')) return 'router-vendor';
            if (
              normalizedId.includes('/node_modules/react/') ||
              normalizedId.includes('/node_modules/react-dom/')
            ) return 'react-vendor';
          }
        }
      }
    }
  };
});
