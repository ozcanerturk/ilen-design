import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import {
  collectLocalAssetUrls,
  validateHomepageSnapshotAssets,
} from '../scripts/validate-homepage-snapshot.mjs';

const makeFixture = () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'ilen-snapshot-test-'));
  mkdirSync(join(rootDir, 'public', 'homepage-assets'), { recursive: true });
  return rootDir;
};

const cleanupFixture = (rootDir) => {
  rmSync(rootDir, { recursive: true, force: true });
};

const test = (name, fn) => {
  fn();
  console.log(`[pass] ${name}`);
};

test('collectLocalAssetUrls only collects local image-like paths', () => {
  const urls = collectLocalAssetUrls({
    imageUrl: '/homepage-assets/hero.webp',
    remoteUrl: 'https://cdn.example.com/hero.webp',
    nested: [{ url: '/icons/favicon.svg?cache=1' }, { url: '/api/products' }],
  });

  assert.deepEqual(Array.from(urls).sort(), [
    '/homepage-assets/hero.webp',
    '/icons/favicon.svg',
  ]);
});

test('validateHomepageSnapshotAssets reports missing local assets', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        heroBanners: [{ imageUrl: '/homepage-assets/missing.webp' }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.missingAssets, ['/homepage-assets/missing.webp']);
    assert.deepEqual(result.placeholderTextIssues, []);
    assert.deepEqual(result.weakSeoImageAltIssues, []);
    assert.deepEqual(result.remotePromoPosterVariantIssues, []);
    assert.deepEqual(result.reviewAggregateWithoutReviewsIssues, []);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets passes when local assets exist', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(join(rootDir, 'public', 'homepage-assets', 'hero.webp'), 'fake-webp');
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        heroBanners: [{ imageUrl: '/homepage-assets/hero.webp' }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.missingAssets, []);
    assert.deepEqual(result.placeholderTextIssues, []);
    assert.deepEqual(result.weakSeoImageAltIssues, []);
    assert.deepEqual(result.remotePromoPosterVariantIssues, []);
    assert.deepEqual(result.reviewAggregateWithoutReviewsIssues, []);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets reports placeholder homepage copy', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        heroBanners: [{ id: 'hero-1', title: 'Başlık', imageUrl: 'https://example.com/hero.webp' }],
        promoPosters: [{ id: 'poster-1', subtitle: 'Alt metin' }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.placeholderTextIssues, [
      'heroBanners[0].title: Başlık',
      'promoPosters[0].subtitle: Alt metin',
    ]);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets reports weak product alt text', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        allProducts: [{ id: 'product-1', name: 'Tahta Saksı', seoImageAlt: ' - İlen Design' }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.weakSeoImageAltIssues, [
      'allProducts[0].seoImageAlt:  - İlen Design',
    ]);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets reports remote promo poster variants', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        promoPosters: [{
          id: 'poster-1',
          title: 'Mayıs seçkisi',
          imageVariants: [{ width: 400, url: 'https://cdn.example.com/poster-400w.webp' }],
        }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.remotePromoPosterVariantIssues, [
      'promoPosters[0].imageVariants[0].url: https://cdn.example.com/poster-400w.webp',
    ]);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets reports products with aggregate but no embedded reviews', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        allProducts: [{
          id: 'reviewed-product',
          reviewAggregate: { ratingCount: 2, ratingAverage: 4.5 },
        }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.reviewAggregateWithoutReviewsIssues, [
      'allProducts[0](reviewed-product): reviewAggregate var ama reviews bos',
    ]);
  } finally {
    cleanupFixture(rootDir);
  }
});

test('validateHomepageSnapshotAssets accepts products with aggregate and embedded reviews', () => {
  const rootDir = makeFixture();

  try {
    writeFileSync(
      join(rootDir, 'public', 'homepage-snapshot.json'),
      JSON.stringify({
        allProducts: [{
          id: 'reviewed-product',
          reviewAggregate: { ratingCount: 1, ratingAverage: 5 },
          reviews: [{ authorName: 'Ayşe Y.', rating: 5, comment: 'iyi bence' }],
        }],
      }),
    );

    const result = validateHomepageSnapshotAssets({ rootDir });
    assert.equal(result.skipped, false);
    assert.deepEqual(result.reviewAggregateWithoutReviewsIssues, []);
  } finally {
    cleanupFixture(rootDir);
  }
});
