import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = process.cwd();

test.describe('homepage hero HTML invariants', () => {
  test('keeps early hero discovery without Firebase preconnects in the critical head', async () => {
    const html = readFileSync(join(rootDir, 'dist', 'index.html'), 'utf8');

    expect(html).toContain('rel="preconnect" href="https://image-uploader.ilendesignn.workers.dev"');
    expect(html).toContain('data-hero-preload="hero-mobile"');
    expect(html).toContain('data-hero-preload="hero-desktop"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('initial-hero-stale');
    expect(html).toContain('initial-shell__hero');

    expect(html).not.toContain('rel="preconnect" href="https://firestore.googleapis.com"');
    expect(html).not.toContain('rel="preconnect" href="https://firebaseinstallations.googleapis.com"');
    expect(html).not.toContain('rel="preconnect" href="https://www.gstatic.com"');
    expect(html).not.toContain('rel="preconnect" href="https://firebasestorage.googleapis.com"');
  });
});
