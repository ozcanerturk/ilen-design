/* global window, document */
import { expect } from '@playwright/test';

export const HERO_TEMPLATES = [
  'video-split',
  'brand-story-card',
  'nature-card',
  'nature-split',
  'elegant-craftsmanship',
  'craftsmanship-grid',
  'editorial-magazine',
  'mosaic-showcase',
  'mobile-fullscreen',
  'mobile-polaroid',
  'mobile-diagonal',
  'mobile-stacked-card',
  'mobile-spotlight-arch',
];

const HERO_HEIGHT_BY_PROJECT = {
  mobile: 320,
  tablet: 520,
  desktop: 560,
};

const svgDataUrl = (label, background, foreground, width = 1200, height = 675) => {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="100%" height="100%" fill="${background}"/>`,
    `<circle cx="${Math.round(width * 0.78)}" cy="${Math.round(height * 0.28)}" r="${Math.round(Math.min(width, height) * 0.2)}" fill="${foreground}" opacity="0.28"/>`,
    `<rect x="${Math.round(width * 0.08)}" y="${Math.round(height * 0.62)}" width="${Math.round(width * 0.48)}" height="${Math.round(height * 0.12)}" rx="24" fill="${foreground}" opacity="0.34"/>`,
    `<text x="8%" y="54%" fill="${foreground}" font-family="Arial, sans-serif" font-size="${Math.round(height * 0.08)}" font-weight="700">${label}</text>`,
    '</svg>',
  ].join('');
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const heroImages = {
  main: svgDataUrl('Hero main', '#0a261d', '#d4af37'),
  detailA: svgDataUrl('Detail A', '#10271b', '#f2e7c8', 900, 700),
  detailB: svgDataUrl('Detail B', '#1f3329', '#d4af37', 700, 900),
  detailC: svgDataUrl('Detail C', '#f5efe1', '#0a261d', 1200, 500),
};

export const createHeroSnapshot = ({
  template = 'elegant-craftsmanship',
  layout = 'flex',
  showOnlyOnMobile = false,
  responsivePair = false,
  id = `visual-${template}`,
} = {}) => {
  const freshness = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const baseBanner = {
    id,
    type: template === 'video-split' ? 'video' : 'image',
    designTemplate: template,
    order: 0,
    width: 'full',
    bannerHeight: '560',
    mobileHeight: '320',
    showOnlyOnMobile,
    title: 'Visual Guard\nHero Template',
    subtitle: 'Layout stability fixture for visual regression checks.',
    badge: 'BASELINE',
    buttonText: 'Explore',
    secondButtonText: 'Contact',
    showSecondButton: true,
    link: '/urunler',
    secondButtonLink: '/iletisim',
    imageUrl: heroImages.main,
    imageVariants: [],
    gallery: [heroImages.detailA, heroImages.detailB, heroImages.detailC],
    youtubeUrl: template === 'video-split' ? '' : '',
    videoTitle: 'Workshop film',
    textAlign: 'center',
    titleAlign: 'center',
    subtitleAlign: 'center',
    textPosition: 'center',
    imageObjectPosition: 'center',
    imageObjectPositionMobile: 'center',
    splitMediaSide: 'right',
    splitStackOnMobile: true,
    titleHighlightMode: 'template',
    fontFamily: 'Georgia, "Times New Roman", serif',
    subtitleFontFamily: '"Inter", sans-serif',
    bgColor: '#061016',
    textColor: '#ffffff',
    subtitleColor: '#f3f4f6',
    overlayColor: '#000000',
    overlayOpacity: 52,
    buttonBgColor: '#ffffff',
    buttonTextColor: '#111111',
    buttonBorderColor: '#ffffff',
    secondButtonBgColor: '#ffffff',
    secondButtonTextColor: '#0a261d',
    secondButtonBorderColor: '#ffffff',
  };
  const heroBanners = responsivePair
    ? [
        {
          ...baseBanner,
          id: `${id}-desktop`,
          order: 0,
          showOnlyOnMobile: false,
        },
        {
          ...baseBanner,
          id: `${id}-mobile`,
          order: 1,
          showOnlyOnMobile: true,
          title: 'Visual Guard\nMobile Template',
        },
      ]
    : [baseBanner];

  return {
    version: 1,
    generatedAt: freshness,
    updatedAt: freshness,
    layoutVerifiedAt: freshness,
    navbarTheme: 'light',
    announcementKnown: true,
    announcementMessages: [],
    heroLayout: layout,
    heroSliderSettings: {
      autoplayMs: 15000,
      autoplayEnabled: false,
      showArrows: false,
      showDots: false,
    },
    heroBannersKnown: true,
    heroBanners,
    promoPostersKnown: true,
    promoPosters: [],
    homeProducts: {
      deals: [],
      bestSellers: [],
      newArrivals: [],
    },
  };
};

export const installHeroStabilitySampler = async (page) => {
  await page.addInitScript(() => {
    window.__heroStabilitySamples = [];
    const startedAt = performance.now();

    const readFrame = () => {
      const reactTemplate = document.querySelector('.home-hero-section .hero-template');
      const initialHero = document.querySelector('.initial-shell__hero');
      const target = reactTemplate || initialHero;
      if (!target) return null;

      const rect = target.getBoundingClientRect();
      return {
        phase: reactTemplate ? 'react' : 'initial',
        top: Math.round(rect.top * 100) / 100,
        left: Math.round(rect.left * 100) / 100,
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
      };
    };

    const sample = () => {
      const frame = readFrame();
      window.__heroStabilitySamples.push({
        t: Math.round(performance.now() - startedAt),
        frame,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      });
    };

    const tick = () => {
      sample();
      if (performance.now() - startedAt < 3600) {
        window.requestAnimationFrame(tick);
      }
    };

    window.requestAnimationFrame(tick);
  });
};

export const seedHomepageSnapshot = async (page, snapshot) => {
  await page.addInitScript((seededSnapshot) => {
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
      if (seededSnapshot) {
        window.localStorage.setItem('homepageSnapshot', JSON.stringify(seededSnapshot));
        window.localStorage.setItem('navbarTheme', seededSnapshot.navbarTheme || 'light');
      }
    } catch {
      // Storage may be unavailable in hardened browser contexts.
    }
  }, snapshot);
};

export const routeHomepageSnapshot = async (page, snapshot) => {
  await page.route('**/homepage-snapshot.json', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json; charset=utf-8',
      body: JSON.stringify(snapshot),
    });
  });
};

export const prepareHeroPage = async (page, { snapshot = null } = {}) => {
  if (snapshot) {
    await routeHomepageSnapshot(page, snapshot);
  }
  await seedHomepageSnapshot(page, snapshot);
  await installHeroStabilitySampler(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.home-hero-section .hero-template').waitFor({ state: 'visible', timeout: 15_000 });
  await page.evaluate(async () => {
    const timeout = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
    if (document.fonts?.ready) {
      await Promise.race([document.fonts.ready.catch(() => undefined), timeout(1200)]);
    }
    const heroImages = Array.from(document.querySelectorAll('.home-hero-section img')).slice(0, 6);
    await Promise.race([Promise.all(heroImages.map((image) => {
      if (image.complete) return undefined;
      return new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
      });
    })), timeout(1800)]);
  });
  await page.waitForTimeout(3600);
};

export const assertHeroLayoutStable = async (page, projectName) => {
  const expectedHeight = HERO_HEIGHT_BY_PROJECT[projectName];
  expect(expectedHeight, `Unknown visual project: ${projectName}`).toBeTruthy();

  const samples = await page.evaluate(() => window.__heroStabilitySamples || []);
  const visibleSamples = samples.filter((sample) =>
    sample.frame &&
    sample.frame.width > 100 &&
    sample.frame.height > 100
  );

  expect(visibleSamples.length, 'hero frame should be sampled across initial and React paint').toBeGreaterThan(8);

  const heights = visibleSamples.map((sample) => sample.frame.height);
  const minHeight = Math.min(...heights);
  const maxHeight = Math.max(...heights);
  const finalHeight = visibleSamples.at(-1).frame.height;
  const maxOverflow = Math.max(...visibleSamples.map((sample) => sample.scrollWidth - sample.viewportWidth));

  expect(maxHeight - minHeight, `hero height changed from ${minHeight}px to ${maxHeight}px`).toBeLessThanOrEqual(6);
  expect(Math.abs(finalHeight - expectedHeight), `final hero height ${finalHeight}px should stay near ${expectedHeight}px`).toBeLessThanOrEqual(6);
  expect(maxHeight, 'hero must not briefly render oversized before settling into the frame').toBeLessThanOrEqual(expectedHeight + 12);
  expect(maxOverflow, 'hero must not create horizontal page overflow').toBeLessThanOrEqual(2);
};

export const screenshotHeroSection = async (page, name) => {
  await expect(page.locator('.home-hero-section')).toHaveScreenshot(name);
};
