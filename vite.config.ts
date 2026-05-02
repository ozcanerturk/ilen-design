import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const escapeHtmlAttribute = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const escapeInlineScriptString = (value: string) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const writeHomepageOnlyMarkup = (markup: string) => {
  if (!markup) return '';
  return `<script>(function(){var path=window.location.pathname.replace(/\\/+$/, '') || '/';if(path==='/')document.write(${escapeInlineScriptString(markup)});})();</script>`;
};

const getHomepageSnapshotJson = () => {
  const snapshotPath = path.resolve(__dirname, 'public/homepage-snapshot.json');
  if (!fs.existsSync(snapshotPath)) return '';
  return fs.readFileSync(snapshotPath, 'utf8');
};

const getHomepageHeroPreloadTag = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = JSON.parse(snapshotJson);
    const heroBanners = Array.isArray(snapshot.heroBanners) ? snapshot.heroBanners : [];
    const buildPreload = (hero: any, attrs = '') => {
      if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

      const srcSet = Array.isArray(hero.imageVariants)
        ? hero.imageVariants
            .filter((variant: { url?: unknown; width?: unknown }) => typeof variant.url === 'string' && typeof variant.width === 'number')
            .map((variant: { url?: unknown; width?: unknown }) => `${escapeHtmlAttribute(String(variant.url))} ${variant.width}w`)
            .join(', ')
        : '';

      const srcSetAttr = srcSet ? ` imagesrcset="${srcSet}" imagesizes="(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px"` : '';
      return `<link rel="preload" as="image" href="${escapeHtmlAttribute(hero.imageUrl)}"${srcSetAttr}${attrs} data-hero-preload="true">`;
    };

      return [
      buildPreload(heroBanners[0], ' fetchpriority="high"'),
      buildPreload(heroBanners[1], ' media="(min-width: 768px)" fetchpriority="high"'),
    ].filter(Boolean).join('\n    ');
  } catch {
    return '';
  }
};

const getHomepageHeroImageMarkup = (className: string, preferSmallestVariant = false) => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = JSON.parse(snapshotJson);
    const hero = Array.isArray(snapshot.heroBanners) ? snapshot.heroBanners[0] : null;
    if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

    const variants = Array.isArray(hero.imageVariants)
      ? hero.imageVariants
          .filter((variant: { url?: unknown; width?: unknown }) => typeof variant.url === 'string' && typeof variant.width === 'number')
          .sort((a: { width: number }, b: { width: number }) => a.width - b.width)
      : [];
    const srcSet = !preferSmallestVariant && variants.length > 0
      ? variants
          .map((variant: { url?: unknown; width?: unknown }) => `${escapeHtmlAttribute(String(variant.url))} ${variant.width}w`)
          .join(', ')
      : '';
    const src = preferSmallestVariant && variants[0]?.url
      ? String(variants[0].url)
      : hero.imageUrl;

    const srcSetAttr = srcSet ? ` srcset="${srcSet}" sizes="(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px"` : '';
    const alt = typeof hero.title === 'string' ? hero.title : 'ilen Design';

    return `<img class="${className}" src="${escapeHtmlAttribute(src)}"${srcSetAttr} alt="${escapeHtmlAttribute(alt)}" width="1200" height="675" loading="eager" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer">`;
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

    const snapshot = JSON.parse(snapshotJson);
    const hero = Array.isArray(snapshot.heroBanners) ? snapshot.heroBanners[1] : null;
    if (!hero?.imageUrl || hero.type === 'video' || hero.type === 'text') return '';

    const srcSet = Array.isArray(hero.imageVariants)
      ? hero.imageVariants
          .filter((variant: { url?: unknown; width?: unknown }) => typeof variant.url === 'string' && typeof variant.width === 'number')
          .sort((a: { width: number }, b: { width: number }) => a.width - b.width)
          .map((variant: { url?: unknown; width?: unknown }) => `${escapeHtmlAttribute(String(variant.url))} ${variant.width}w`)
          .join(', ')
      : '';
    const alt = typeof hero.title === 'string' ? hero.title : 'ilen Design';
    const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    const sourceAttr = srcSet
      ? `srcset="${srcSet}" sizes="(max-width: 1280px) 50vw, 624px"`
      : `srcset="${escapeHtmlAttribute(hero.imageUrl)}"`;

    return `<picture class="initial-shell__side-picture"><source media="(min-width: 768px)" ${sourceAttr}><img class="initial-shell__hero-img" src="${transparentPixel}" alt="${escapeHtmlAttribute(alt)}" width="1200" height="675" loading="eager" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer"></picture>`;
  } catch {
    return '';
  }
};

const getHomepageInitialStoryMarkup = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';

    const snapshot = JSON.parse(snapshotJson);
    const story = Array.isArray(snapshot.stories) ? snapshot.stories[0] : null;
    const src = story?.thumbnailUrl || story?.imageUrl || story?.items?.find((item: { type?: string; url?: string }) => item?.type === 'image' && item.url)?.url;
    if (typeof src !== 'string' || !src) return '';

    const alt = typeof story.title === 'string' && story.title ? story.title : 'Hikaye';
    return `<img class="initial-shell__story-img" src="${escapeHtmlAttribute(src)}" alt="${escapeHtmlAttribute(alt)}" width="72" height="72" loading="eager" decoding="sync" fetchpriority="high" referrerpolicy="no-referrer">`;
  } catch {
    return '';
  }
};

const getHomepageSnapshotInlineJson = () => {
  try {
    const snapshotJson = getHomepageSnapshotJson();
    if (!snapshotJson) return '';
    const parsed = JSON.parse(snapshotJson);
    return JSON.stringify(parsed).replace(/</g, '\\u003c');
  } catch {
    return '';
  }
};

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'homepage-hero-preload',
        enforce: 'pre',
        transformIndexHtml(html) {
          const preloadTag = getHomepageHeroPreloadTag();
          const initialHeroMarkup = writeHomepageOnlyMarkup(getHomepageInitialHeroMarkup());
          const heroPrimerMarkup = writeHomepageOnlyMarkup(getHomepageHeroPrimerMarkup());
          const secondaryHeroMarkup = writeHomepageOnlyMarkup(getHomepageSecondaryHeroMarkup());
          const initialStoryMarkup = writeHomepageOnlyMarkup(getHomepageInitialStoryMarkup());
          const inlineSnapshot = getHomepageSnapshotInlineJson();
          const withPreload = preloadTag
            ? html.replace('<link rel="preconnect" href="https://image-uploader.ilendesignn.workers.dev" crossorigin>', `<link rel="preconnect" href="https://image-uploader.ilendesignn.workers.dev" crossorigin>\n    ${writeHomepageOnlyMarkup(preloadTag)}`)
            : html;
          const withInitialHero = initialHeroMarkup
            ? withPreload.replace('<div class="initial-shell__hero"></div>', `<div class="initial-shell__hero">${initialHeroMarkup}</div>`)
            : withPreload;
          const withHeroPrimer = heroPrimerMarkup
            ? withInitialHero.replace('<div id="lcp-hero-primer" class="lcp-hero-primer" aria-hidden="true"></div>', `<div id="lcp-hero-primer" class="lcp-hero-primer" aria-hidden="true">${heroPrimerMarkup}</div>`)
            : withInitialHero;
          const withSecondaryHero = secondaryHeroMarkup
            ? withHeroPrimer.replace('<div class="initial-shell__hero-side"></div>', `<div class="initial-shell__hero-side">${secondaryHeroMarkup}</div>`)
            : withHeroPrimer;
          const withInitialStory = initialStoryMarkup
            ? withSecondaryHero.replace('<span class="initial-shell__story-dot"></span>', initialStoryMarkup)
            : withSecondaryHero;
          return inlineSnapshot
            ? {
                html: withInitialStory,
                tags: [
                  {
                    tag: 'script',
                    attrs: {
                      type: 'application/json',
                      id: 'homepage-snapshot-inline',
                    },
                    children: inlineSnapshot,
                    injectTo: 'body',
                  },
                ],
              }
            : withHeroPrimer;
        },
      },
      react(),
      tailwindcss(),
    ],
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
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('firebase/firestore/lite') ||
                id.includes('firebase-firestore-lite') ||
                id.includes('@firebase/firestore/dist/lite') ||
                id.includes('@firebase/firestore/dist/firestore/lite') ||
                id.includes('\\firestore\\lite\\')
              ) return 'firebase-firestore-lite';
              if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) return 'firebase-firestore';
              if (id.includes('@firebase/auth') || id.includes('firebase/auth')) return 'firebase-auth';
              if (id.includes('@firebase/app-check') || id.includes('firebase/app-check')) return 'firebase-app-check';
              if (id.includes('@firebase') || id.includes('firebase/app')) return 'firebase-core';
              if (id.includes('lucide')) return 'lucide';
              if (id.includes('react/') || id.includes('react-dom') || id.includes('react-router')) return 'vendor';
            }
          }
        }
      }
    }
  };
});
