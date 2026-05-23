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
import { getBannerImageSizes, type ResponsiveImageVariant } from './src/utils/imageVariants';

const escapeHtmlAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const IMAGE_UPLOADER_PRECONNECT_MARKER = '<!-- image-uploader-preconnect -->';
const NON_CRITICAL_HTML_MODULE_PRELOAD_PATTERNS = [
  /(?:^|\/)firebase-auth-[^/]+\.js$/,
  /(?:^|\/)firebase-firestore-[^/]+\.js$/,
  /(?:^|\/)firebase-firestore-lite-[^/]+\.js$/,
  /(?:^|\/)firebase-app-check-[^/]+\.js$/,
  /(?:^|\/)emailjs-[^/]+\.js$/,
  /(?:^|\/)Admin[^/]*-[^/]+\.js$/,
  /(?:^|\/)Contact-[^/]+\.js$/,
];

const LITE_YOUTUBE_CHUNK_PATTERN = /(?:^|\/)lite-youtube-[^/]+\.js$/;

const isNonCriticalHtmlModulePreload = (dependencyPath: string) => {
  const normalizedPath = dependencyPath.replace(/\\/g, '/');
  return NON_CRITICAL_HTML_MODULE_PRELOAD_PATTERNS.some((pattern) => pattern.test(normalizedPath));
};

const isLiteYoutubeHtmlModulePreload = (dependencyPath: string) =>
  LITE_YOUTUBE_CHUNK_PATTERN.test(dependencyPath.replace(/\\/g, '/'));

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

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

// writeHomepageOnlyMarkup: ESKIDE markup'i IIFE icinde JS ile enjekte ediyordu
// (subpage'lerde calismasin diye), ama bu yaklasim browser'in <img>'i erken
// preload etmesini engelliyordu. Yeni yaklasim: HTML response'da markup DOGRUDAN
// gomulu, prerender-seo.mjs subpage'lerde initial-shell __hero icerigini siliyor,
// localStorage'da daha yeni snapshot varsa kucuk bir IIFE clean-up script
// hero markup'ini DOM'dan kaldiriyor (React kendi cached snapshot'undan render etsin).
const writeHomepageOnlyMarkup = (markup: string) => {
  if (!markup) return '';
  return markup;
};

const buildStaleHeroCleanupScript = () => {
  const snapshotFreshness = getHomepageSnapshotFreshness();
  if (!snapshotFreshness) return '';
  // Bu script HTML'deki initial-shell hero'sunu, kullanicinin localStorage'inda
  // daha yeni snapshot varsa, DOM ready oncesinde temizler. Boylece React kendi
  // cached snapshot'undan dogru banner'i render eder. Stale gorsel flash YOK.
  return `<script>(function(){try{var cached=JSON.parse(localStorage.getItem('homepageSnapshot')||'null');var rawFresh=(cached&&(cached.layoutVerifiedAt||cached.updatedAt||cached.generatedAt))||0;var localFresh=typeof rawFresh==='string'?Date.parse(rawFresh):(typeof rawFresh==='number'?(rawFresh>1000000000000?rawFresh:rawFresh*1000):0);if(localFresh>${snapshotFreshness}){document.documentElement.classList.add('initial-hero-stale');}}catch(e){}})();</script>`;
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
  return getBannerImageSizes(hero?.width);
};

const isMobileOnlyHero = (hero: HeroBanner | null | undefined) =>
  hero?.showOnlyOnMobile === true || hero?.showOnlyOnMobile === 'true';

const hasYouTubeUrl = (value: unknown) => (
  typeof value === 'string' &&
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]{6,}/.test(value)
);

const shouldPreloadLiteYoutubeForInitialHero = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return false;

    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot);
    const firstMobileHero = heroBanners.find((hero) => isMobileOnlyHero(hero)) || heroBanners.find((hero) => !isMobileOnlyHero(hero));
    const firstDesktopHero = heroBanners.find((hero) => !isMobileOnlyHero(hero));
    const firstHeroes = [firstMobileHero, firstDesktopHero].filter(Boolean);

    return firstHeroes.some((hero) => hero?.type === 'video' || hasYouTubeUrl(hero?.youtubeUrl));
  } catch {
    return false;
  }
};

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
        return `<link rel="preload" as="image" type="image/avif" href="${escapeHtmlAttribute(avifHref)}" imagesrcset="${avifSrcSet}" imagesizes="${sizes}"${attrs} data-hero-preload="${escapeHtmlAttribute(preloadKey)}">`;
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

// Full-bleed template'ler: gorseli arka planda tam-ekran cover olarak gosterirler.
// Bu template'ler icin initial-shell'e snapshot'taki ilk banner'in gorselini
// enjekte etmek dogru — React mount edildiginde aynı görselin üstüne metin overlay
// gelir, kullanici hicbir kayma gormeyiz.
// Diger template'ler (craftsmanship-grid, editorial-magazine, vs.) split/grid
// layout kullaniyor — initial-shell'e tam-ekran img basmak yaniltici olur.
const FULL_BLEED_HERO_TEMPLATES = new Set([
  'elegant-craftsmanship',
  'nature-card',
  'mobile-fullscreen',
  'mobile-polaroid',
  'standard',
]);

const isFullBleedTemplate = (banner: HeroBanner | null | undefined) => {
  const t = banner?.designTemplate;
  if (typeof t !== 'string') return true; // fallback: standard
  return FULL_BLEED_HERO_TEMPLATES.has(t);
};

// Snapshot'taki ilk non-mobile banner'in template'i full-bleed ise <img> dondurur.
// Aksi halde bos string — initial-shell brand-color olarak kalir.
const getHomepageInitialHeroMarkup = (preferMobile: boolean) => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot);
    const hero = preferMobile
      ? (heroBanners.find((item) => isMobileOnlyHero(item)) || heroBanners.find((item) => !isMobileOnlyHero(item)))
      : (heroBanners.find((item) => !isMobileOnlyHero(item)) || heroBanners[0]);
    if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';
    if (!isFullBleedTemplate(hero)) return '';

    const fallbackVariants = sortFallbackImageVariants(hero.imageVariants);
    const avifVariants = sortAvifImageVariants(hero.imageVariants);
    const sizes = getHeroImageSizes(hero);

    const srcSet = fallbackVariants.length > 0 ? buildSrcSetAttribute(fallbackVariants) : '';
    const src = fallbackVariants[0]?.url ? String(fallbackVariants[0].url) : hero.imageUrl;

    const srcSetAttr = srcSet ? ` srcset="${srcSet}" sizes="${sizes}"` : '';
    const alt = typeof hero.title === 'string' ? hero.title : 'ilen Design';
    const imgTag = `<img class="initial-shell__hero-img" src="${escapeHtmlAttribute(src)}"${srcSetAttr} alt="${escapeHtmlAttribute(alt)}" width="1200" height="675" loading="eager" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer">`;

    if (avifVariants.length === 0) return imgTag;
    const avifSrcSet = buildSrcSetAttribute(avifVariants);
    return `<picture><source type="image/avif" srcset="${avifSrcSet}" sizes="${sizes}">${imgTag}</picture>`;
  } catch {
    return '';
  }
};

// Initial-shell hero markup'inda mobile ve desktop banner'lari farkli ise iki
// ayri <picture> tagi gerek (media query ile). Su an snapshot'ta TEK desktop +
// optional mobile-only banner var; sadece mobile ya da sadece desktop varsa
// tek markup, ikisi farkli ise media-query ile iki ayri picture.
const getHomepageInitialHeroResponsiveMarkup = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';
    const snapshot = parseHomepageSnapshotJson(snapshotJson);
    const heroBanners = getHeroBanners(snapshot);
    const firstMobile = heroBanners.find((item) => isMobileOnlyHero(item));
    const firstDesktop = heroBanners.find((item) => !isMobileOnlyHero(item));

    if (!firstMobile || firstMobile === firstDesktop) {
      return getHomepageInitialHeroMarkup(false);
    }

    // Iki ayri banner var. Her ikisi de full-bleed ise iki picture ile media-query.
    // Sadece biri full-bleed ise sadece onu enjekte et.
    const desktopMarkup = isFullBleedTemplate(firstDesktop) ? getHomepageInitialHeroMarkup(false) : '';
    const mobileMarkup = isFullBleedTemplate(firstMobile) ? getHomepageInitialHeroMarkup(true) : '';
    if (!desktopMarkup && !mobileMarkup) return '';
    if (desktopMarkup && !mobileMarkup) {
      return `<div class="initial-shell__hero-slot initial-shell__hero-slot--desktop">${desktopMarkup}</div>`;
    }
    if (!desktopMarkup && mobileMarkup) {
      return `<div class="initial-shell__hero-slot initial-shell__hero-slot--mobile">${mobileMarkup}</div>`;
    }
    return `<div class="initial-shell__hero-slot initial-shell__hero-slot--mobile">${mobileMarkup}</div><div class="initial-shell__hero-slot initial-shell__hero-slot--desktop">${desktopMarkup}</div>`;
  } catch {
    return '';
  }
};

// Eski getHomepageHeroPrimerMarkup / getHomepageSecondaryHeroMarkup kaldirildi.
// Initial-shell hero artik <link rel="preload">
// ile arka planda yuklenir, React mount edildiginde cache'ten anlik gelir.
// Bu yaklasim "ilk render'da yanlis layout flash" sorununu cozer (cunku initial-shell
// her zaman snapshot'taki ilk non-mobile banner'in TAM-EKRAN gorselini render ediyordu;
// gercek template designTemplate'i farkliysa kullanici 1 frame yanlis layout goruyor).

const getHomepageSnapshotInlineJson = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';
    const parsed = parseHomepageSnapshotJson(snapshotJson);
    // Inline snapshot sadece above-the-fold icin: hero, posters, announcement, navbar theme.
    // homeProducts (~52kB / 60% HTML payload) below-the-fold oldugu icin inline'dan cikarildi;
    // /homepage-snapshot.json prefetch ile paralel inip cards gec olsa da LCP'yi etkilemez.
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
      // homeProducts intentionally omitted from inline — fetched from /homepage-snapshot.json
    };

    return JSON.stringify(compactSnapshot).replace(/</g, '\\u003c');
  } catch {
    return '';
  }
};

const inlineHeroDispatcherCssPlugin = (): PluginOption => ({
  name: 'inline-hero-dispatcher-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const cssEntry = Object.entries(bundle).find(([fileName, asset]) =>
      asset.type === 'asset' &&
      fileName.startsWith('assets/hero-dispatcher-') &&
      fileName.endsWith('.css')
    );
    const htmlAsset = bundle['index.html'];

    if (!cssEntry || !htmlAsset || htmlAsset.type !== 'asset') return;

    const [cssFileName, cssAsset] = cssEntry;
    if (cssAsset.type !== 'asset') return;

    const cssSource = String(cssAsset.source).replace(/<\/style/gi, '<\\/style');
    const htmlSource = String(htmlAsset.source);
    const cssHref = `/${cssFileName}`;
    const cssHrefPattern = escapeRegExp(cssHref);
    const stylesheetPattern = new RegExp(
      `<link\\s+rel="stylesheet"\\s+crossorigin\\s+href="${cssHrefPattern}"\\s*>\\s*`
    );
    const inlinedStyles = [
      `<style data-inline="hero-dispatcher">${cssSource}</style>`,
      `<link rel="stylesheet" crossorigin href="${cssHref}" disabled data-inlined-stylesheet="hero-dispatcher">`,
    ].join('\n    ');

    htmlAsset.source = htmlSource.replace(stylesheetPattern, `${inlinedStyles}\n    `);
  },
});

// Ana CSS (assets/index-*.css) ~192KB raw / ~28KB gzip ve tum proje CSS'ini
// (Tailwind + tum component'ler) iceriyor. Lighthouse'a gore render-blocking
// olarak ~1.2s LCP geciktiriyor. Initial paint icin gereken stiller zaten:
//   1) index.html icindeki inline <style> (initial-shell, navbar reserve, hero box)
//   2) inline edilmis hero-dispatcher CSS (hero template styles)
// ile geliyor. Bu yuzden ana CSS'i render-blocking olmaktan cikarip async
// yukluyoruz: <link rel="preload" as="style"> + bootstrap inline <script>
// stylesheet'e cevirir. JS kapali kullanicilar icin <noscript> fallback eklenir.
//
// CSP uyumluluk: harden-csp.mjs script-src-attr 'none' ekliyor. Bu yuzden
// inline `onload` attribute KULLANILAMAZ. Bunun yerine inline <script> ile
// rel'i degistiriyoruz; harden-csp inline script'i otomatik hash'leyip
// script-src whitelist'ine ekler.
//
// DIKKAT: Bu plugin SADECE main index-*.css'i hedef alir. Hero-dispatcher
// stylesheet'i zaten inlineHeroDispatcherCssPlugin tarafindan inline edildigi
// icin dokunulmaz. Plugin sirasi: inlineHeroDispatcher once cagrilmali, sonra
// bu plugin geriye kalan tek render-blocking link'i yakalar.
const deferMainCssPlugin = (): PluginOption => ({
  name: 'defer-main-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const htmlAsset = bundle['index.html'];
    if (!htmlAsset || htmlAsset.type !== 'asset') return;

    const mainCssEntry = Object.entries(bundle).find(([fileName, asset]) =>
      asset.type === 'asset' &&
      /^assets\/index-[^/]+\.css$/.test(fileName)
    );
    if (!mainCssEntry) return;

    const [cssFileName] = mainCssEntry;
    const cssHref = `/${cssFileName}`;
    const cssHrefPattern = escapeRegExp(cssHref);
    // Henuz baska bir plugin tarafindan ellenmemis render-blocking link'i bul.
    const stylesheetPattern = new RegExp(
      `<link\\s+rel="stylesheet"\\s+crossorigin\\s+href="${cssHrefPattern}"\\s*>`
    );

    const htmlSource = String(htmlAsset.source);
    if (!stylesheetPattern.test(htmlSource)) return;

    // Filament Group loadCSS pattern: media="print" ile browser CSS'i indirir
    // ama render'i bloke etmez (cunku ekrana basili print yok). Inline <script>
    // ile media="all" yapilinca CSS aktif olur. CSS zaten indirilmis oldugu
    // icin flicker yok. CSP-safe: inline script harden-csp tarafindan hash'lenir.
    const deferredLink = `<link rel="stylesheet" crossorigin href="${cssHref}" media="print" data-deferred-stylesheet="main">`;
    // Script <link>'ten sonra parse edilir, querySelector link'i bulur ve
    // media='all' yapar. Document ready beklemeye gerek yok.
    const swapScript = `<script>(function(){var l=document.querySelector('link[data-deferred-stylesheet="main"]');if(l){l.media='all';}})();</script>`;
    const noscriptFallback = `<noscript><link rel="stylesheet" crossorigin href="${cssHref}"></noscript>`;
    const replacement = `${deferredLink}\n    ${swapScript}\n    ${noscriptFallback}`;

    htmlAsset.source = htmlSource.replace(stylesheetPattern, replacement);
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const imageUploaderPreconnectTag = getImageUploaderPreconnectTag(env.VITE_IMAGE_UPLOADER_URL);
  const shouldPreloadLiteYoutube = shouldPreloadLiteYoutubeForInitialHero();

  return {
    plugins: [
      {
        name: 'homepage-hero-preload',
        enforce: 'pre',
        transformIndexHtml(html: string) {
          // Hero gorsel preload tag'leri her zaman enjekte edilir (browser arka planda
          // gorseli hazirlar). Initial-shell hero'su SADECE snapshot'taki ilk banner'in
          // designTemplate'i full-bleed (tam-ekran cover) tipindeyse gorsel enjekte
          // edilir. Aksi halde initial-shell brand-color (koyu yesil) olarak kalir —
          // boylelikle split/grid template'lerinde "yanlis tam-ekran img" flash'i
          // olusmaz; full-bleed template'lerde ise gorsel zaten arka planda goruyor,
          // React mount edildiginde gorselin uzerine metin overlay gelir, kayma yok.
          const preloadTag = getHomepageHeroPreloadTag();
          const initialHeroMarkup = getHomepageInitialHeroResponsiveMarkup();
          const staleHeroCleanup = initialHeroMarkup ? buildStaleHeroCleanupScript() : '';
          const inlineSnapshot = getHomepageSnapshotInlineJson();
          const headResourceHints = [
            imageUploaderPreconnectTag,
            preloadTag || '',
            staleHeroCleanup,
          ].filter(Boolean).join('\n    ');
          const withPreload = html.replace(IMAGE_UPLOADER_PRECONNECT_MARKER, headResourceHints);
          const withInitialHero = initialHeroMarkup
            ? withPreload.replace('<div class="initial-shell__hero"></div>', `<div class="initial-shell__hero">${initialHeroMarkup}</div>`)
            : withPreload;
          // Inline snapshot artik homeProducts icermiyor — /homepage-snapshot.json prefetch
          // edilmeli ki Home.tsx cards icin warm cache bulsun. Prefetch link'i strip etmiyoruz.
          return inlineSnapshot
            ? {
                html: withInitialHero,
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
            : withInitialHero;
        },
      },
      react(),
      tailwindcss(),
      inlineHeroDispatcherCssPlugin(),
      deferMainCssPlugin(),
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
    worker: {
      format: 'es',
    },
    esbuild: {
      // console.warn ve console.error production'da kalsin (hata izleme icin), debug/log/info drop edilsin
      pure: mode === 'production' ? ['console.log', 'console.debug', 'console.info', 'console.trace'] : [],
      legalComments: 'none',
    },
    build: {
      cssCodeSplit: true,
      cssMinify: 'lightningcss',
      modulePreload: {
        resolveDependencies(_filename, deps, context) {
          if (context.hostType !== 'html') return deps;
          return deps.filter((dep) => (
            !isNonCriticalHtmlModulePreload(dep) &&
            (shouldPreloadLiteYoutube || !isLiteYoutubeHtmlModulePreload(dep))
          ));
        },
      },
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replace(/\\/g, '/');

            if (normalizedId.endsWith('/src/services/homepageSnapshot.ts')) return 'homepage-snapshot';
            // Dispatcher + paylasilan utility'ler + tema sabitleri tek chunk
            // (template'ler kendi auto chunk'larini alir).
            if (normalizedId.includes('/src/components/home/heroTemplateRuntime')) return 'hero-dispatcher';
            if (normalizedId.includes('/src/components/home/heroTemplateShared')) return 'hero-dispatcher';
            if (normalizedId.includes('/src/components/home/heroBannerThemes')) return 'hero-dispatcher';
            if (normalizedId.includes('/src/components/home/HeroBannerItem')) return 'hero-dispatcher';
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
