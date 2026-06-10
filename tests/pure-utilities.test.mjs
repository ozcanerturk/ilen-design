import assert from 'node:assert/strict';
import {
  normalizeProductSearchQuery,
  getProductSearchToken,
  productMatchesSearch,
  buildProductSearchTerms,
} from '../src/utils/productSearch.ts';
import { canonicalUrl, getCategoryPath, getProductPath } from '../src/utils/seo.ts';
import { getCustomProductBadgeStyle } from '../src/utils/productCustomBadges.ts';
import { normalizeHomepageSnapshot } from '../src/services/homepageSnapshot.ts';
import { __cartTestUtils } from '../src/hooks/useCart.ts';
import { __favoritesTestUtils } from '../src/hooks/useFavorites.ts';
import { __announcementBannerTestUtils } from '../src/hooks/useAnnouncementBanners.ts';
import { getFilteredPageWindow } from '../src/utils/paginationWindow.ts';
import { getAdminAccessState } from '../src/utils/adminAccessState.ts';
import { formatProductDimension, hasProductDimensionValue } from '../src/utils/productDimensions.ts';
import { HERO_BANNER_VARIANTS, getBannerImageSizes } from '../src/utils/imageVariants.ts';
import { getProductColorDisplay, normalizeProductColorHex } from '../src/utils/productColor.ts';

const tests = [];

const test = (name, fn) => {
  tests.push({ name, fn });
};

const runTests = async () => {
    test('normalizeProductSearchQuery normalizes Turkish search text', () => {
      assert.equal(
        normalizeProductSearchQuery('  Çam Saksı - Özel/Ürün!!! '),
        'cam saksi - ozel urun',
      );
      assert.equal(getProductSearchToken('Ahşap büyük saksı'), 'saksi');
    });

    test('product search helpers match normalized tokens and build bounded prefixes', () => {
      const product = {
        name: 'Ahşap Balkon Saksısı',
        category: 'Dış Mekan',
        categoryName: 'Bahçe Ürünleri',
        colorName: 'Ceviz',
        description: 'Çam ağacından el yapımı dekoratif ürün',
        seoKeywords: 'rustik, balkon',
      };

      assert.equal(productMatchesSearch(product, 'bahce saksi'), true);
      assert.equal(productMatchesSearch(product, 'ceviz'), true);
      assert.equal(productMatchesSearch(product, 'metal'), false);
      assert.deepEqual(
        buildProductSearchTerms(product).filter((term) => ['sa', 'sak', 'saks', 'saksisi'].includes(term)),
        ['sa', 'sak', 'saks', 'saksisi'],
      );
      assert.ok(buildProductSearchTerms(product).length <= 48);
    });

    test('product color helpers normalize display values', () => {
      assert.equal(normalizeProductColorHex('8b5'), '#88BB55');
      assert.equal(normalizeProductColorHex('#8b5e34'), '#8B5E34');
      assert.equal(normalizeProductColorHex('not-a-color'), '');
      assert.deepEqual(
        getProductColorDisplay(' Ceviz ', '8b5e34'),
        { name: 'Ceviz', hex: '#8B5E34' },
      );
      assert.equal(getProductColorDisplay('', '#8B5E34'), null);
    });

    test('SEO helpers produce canonical absolute URLs and slugged category paths', () => {
      // trailingSlash KAPALI -> canonical de slash'siz (gercek URL ile eslesir).
      assert.equal(canonicalUrl('/urunler/dis-mekan'), 'https://www.ilendesign.com/urunler/dis-mekan');
      assert.equal(canonicalUrl('urunler'), 'https://www.ilendesign.com/urunler');
      assert.equal(canonicalUrl('/'), 'https://www.ilendesign.com/');
      assert.equal(canonicalUrl('https://example.com/custom'), 'https://example.com/custom');
      assert.equal(
        getProductPath({ id: 'ahsap-dis-mekan-saksi-70x30x100', seoSlug: 'ahsap-dis-mekan-saksi-70x30x100' }),
        '/urun/ahsap-dis-mekan-saksi-70x30x100',
      );
      assert.equal(
        getProductPath({ id: 'sku-123', seoSlug: 'ahsap-dis-mekan-saksi-70x30x100' }),
        '/urun/sku-123/ahsap-dis-mekan-saksi-70x30x100',
      );
      assert.equal(getCategoryPath('Dış Mekan'), '/urunler/dis-mekan');
    });

    test('custom product badge style uses configured px values without hidden offsets', () => {
      const style = getCustomProductBadgeStyle({
        id: 'badge-1',
        label: 'Yeni',
        fontSize: '10',
        paddingX: '10',
        paddingY: '4',
      });

      assert.equal(style.fontSize, 10);
      assert.equal(style.padding, '4px 10px');
    });

    test('banner responsive image settings keep hero candidates bounded', () => {
      // Mobil slot 260px: DPR 2-3 telefonlar 1200w yerine 800w varyantina duser
      // (bkz. FULL_BANNER_IMAGE_SIZES yorumu, imageVariants.ts).
      assert.equal(
        getBannerImageSizes('full'),
        '(max-width: 768px) 260px, (max-width: 1280px) 800px, 1200px',
      );
      assert.deepEqual(HERO_BANNER_VARIANTS.map((variant) => variant.width), [400, 800, 1200, 1600]);
    });

    test('normalizeHomepageSnapshot sanitizes known lists and homepage products', () => {
      const snapshot = normalizeHomepageSnapshot({
        version: 7,
        productCategories: [' Dış Mekan ', 'Dış Mekan', '', 123],
        heroSliderSettings: {
          autoplayMs: 1000,
          showArrows: false,
          showDots: 'yes',
        },
        stories: [],
        promoPosters: [
          { id: 'visible', title: 'Poster' },
          { id: 'hidden', title: 'Hidden', isActive: false },
        ],
        portfolioItems: [
          { id: 'portfolio-1', imageUrl: '/portfolio.webp', projectName: 'Project', order: 2 },
          { id: 'portfolio-video', youtubeUrl: 'https://youtu.be/example', order: 1 },
          { id: 'invalid-portfolio' },
        ],
        aboutImages: [
          { id: 'about-1', imageUrl: '/about.webp', alt: 'About', order: 1 },
          { id: 'hidden-about', imageUrl: '/hidden.webp', isActive: false },
        ],
        homeProducts: {
          deals: [
            { id: 'p1', name: 'Saksı', price: 100, imageUrl: '/p1.webp' },
            { id: 'invalid', name: 'Eksik fiyat', imageUrl: '/bad.webp' },
          ],
        },
      });

      assert.equal(snapshot.version, 7);
      assert.equal(snapshot.storiesKnown, true);
      assert.deepEqual(snapshot.productCategories, ['Dış Mekan']);
      assert.equal(snapshot.heroSliderSettings.autoplayMs, 3000);
      assert.equal(snapshot.heroSliderSettings.showArrows, false);
      assert.equal(snapshot.heroSliderSettings.showDots, true);
      assert.deepEqual(snapshot.promoPosters.map((poster) => poster.id), ['visible']);
      assert.deepEqual(snapshot.portfolioItems.map((item) => item.id), ['portfolio-video', 'portfolio-1']);
      assert.deepEqual(snapshot.aboutImages.map((item) => item.id), ['about-1']);
      assert.deepEqual(snapshot.homeProducts.deals.map((product) => product.id), ['p1']);
    });

    test('normalizeHomepageSnapshot keeps intentionally empty known content snapshots', () => {
      const snapshot = normalizeHomepageSnapshot({
        version: 1,
        stories: [],
        faqs: [],
        testimonials: [],
      });

      assert.notEqual(snapshot, null);
      assert.equal(snapshot.storiesKnown, true);
      assert.equal(snapshot.faqsKnown, true);
      assert.equal(snapshot.testimonialsKnown, true);
    });

    test('cart sanitizer rejects invalid items and clamps persisted quantity', () => {
      assert.equal(__cartTestUtils.sanitizeCartItem(null), null);
      assert.equal(
        __cartTestUtils.sanitizeCartItem({
          id: 'p1',
          name: 'Ürün',
          imageUrl: '/p1.webp',
          price: -1,
          quantity: 1,
        }),
        null,
      );

      const item = __cartTestUtils.sanitizeCartItem({
        id: ' p1 ',
        name: ' Ahşap Saksı ',
        imageUrl: ' /p1.webp ',
        price: 100,
        oldPrice: -5,
        quantity: 150,
        category: ' Dış Mekan ',
      });

      assert.equal(item.id, 'p1');
      assert.equal(item.name, 'Ahşap Saksı');
      assert.equal(item.quantity, 99);
      assert.equal(item.oldPrice, undefined);
      assert.equal(item.category, 'Dış Mekan');
    });

    test('cart parser handles malformed storage and caps persisted item count', () => {
      const items = Array.from({ length: __cartTestUtils.MAX_CART_ITEMS + 5 }, (_, index) => ({
        id: `p${index}`,
        name: `Ürün ${index}`,
        imageUrl: `/p${index}.webp`,
        price: index,
        quantity: 1,
      }));

      assert.deepEqual(__cartTestUtils.parseCartValue('not json'), []);
      assert.equal(
        __cartTestUtils.parseCartValue(JSON.stringify(items)).length,
        __cartTestUtils.MAX_CART_ITEMS,
      );
    });

    test('favorites parser filters malformed localStorage values', () => {
      assert.deepEqual(__favoritesTestUtils.parseFavoritesValue(null), new Set());
      assert.deepEqual(__favoritesTestUtils.parseFavoritesValue('not json'), new Set());
      assert.deepEqual(
        __favoritesTestUtils.parseFavoritesValue(JSON.stringify(['p1', '', '  ', 123, 'p2'])),
        new Set(['p1', 'p2']),
      );
    });

    test('announcement banner normalizers clamp and map supported values', () => {
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementMode('marqueeFast'), 'marquee');
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementMode('marqueeSingle'), 'marqueeSingle');
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementMode('unknown'), 'marquee');

      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementSpeed(undefined), 5);
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementSpeed(0), 1);
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementSpeed(12.9), 10);

      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementColor('#0A261D', '#ffffff'), '#0A261D');
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementColor('invalid', '#ffffff'), '#ffffff');

      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementFontSize(8), 9);
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementFontSize(20), 18);
      assert.equal(__announcementBannerTestUtils.normalizeAnnouncementFontSize(undefined), 12);
    });

    test('product dimension formatter avoids duplicate units and accepts numbers', () => {
      assert.equal(formatProductDimension(120), '120 cm');
      assert.equal(formatProductDimension('120 cm'), '120 cm');
      assert.equal(formatProductDimension(' 120   CM '), '120 CM');
      assert.equal(formatProductDimension(''), '');
      assert.equal(formatProductDimension(-1), '');
      assert.equal(hasProductDimensionValue('35'), true);
      assert.equal(hasProductDimensionValue(undefined), false);
    });

    test('pagination window helper keeps cursor on last returned filtered doc', () => {
      const docs = [
        { id: 'a', data: () => ({ keep: true, value: 1 }) },
        { id: 'b', data: () => ({ keep: false, value: 2 }) },
        { id: 'c', data: () => ({ keep: true, value: 3 }) },
        { id: 'd', data: () => ({ keep: false, value: 4 }) },
      ];

      const result = getFilteredPageWindow(docs, 1, (item) => item.keep);
      assert.deepEqual(result.pageDocs.map((doc) => doc.id), ['a']);
      assert.equal(result.lastDoc?.id, 'a');
      assert.equal(result.hasMoreFiltered, true);
    });

    test('admin access state helper resolves auth gates deterministically', () => {
      assert.equal(getAdminAccessState({ loading: true, user: null, isAdmin: false }), 'loading');
      assert.equal(getAdminAccessState({ loading: false, user: null, isAdmin: false }), 'login');
      assert.equal(getAdminAccessState({ loading: false, user: { email: 'a@b.c' }, isAdmin: false }), 'unauthorized');
      assert.equal(getAdminAccessState({ loading: false, user: { email: 'a@b.c' }, isAdmin: true }), 'authorized');
    });

  for (const { name, fn } of tests) {
    await fn();
    console.log(`[pass] ${name}`);
  }
};

await runTests();
