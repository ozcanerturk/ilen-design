import { test } from '@playwright/test';
import {
  assertHeroLayoutStable,
  prepareHeroPage,
  screenshotHeroSection,
} from './heroTestUtils.mjs';

test.describe('current homepage hero baseline', () => {
  test('keeps the deployed homepage hero stable from first paint to settled React render', async ({ page }, testInfo) => {
    await prepareHeroPage(page);

    await assertHeroLayoutStable(page, testInfo.project.name);
    await screenshotHeroSection(page, 'current-homepage-hero.png');
  });
});
