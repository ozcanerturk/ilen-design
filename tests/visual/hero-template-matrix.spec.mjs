import { test } from '@playwright/test';
import {
  HERO_TEMPLATES,
  assertHeroLayoutStable,
  createHeroSnapshot,
  prepareHeroPage,
  screenshotHeroSection,
} from './heroTestUtils.mjs';

test.describe('hero template matrix', () => {
  for (const template of HERO_TEMPLATES) {
    test(`${template} keeps its reserved frame stable`, async ({ page }, testInfo) => {
      const snapshot = createHeroSnapshot({ template, responsivePair: true });

      await prepareHeroPage(page, { snapshot });

      await assertHeroLayoutStable(page, testInfo.project.name);
      await screenshotHeroSection(page, `template-${template}.png`);
    });
  }
});
