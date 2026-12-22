import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

// Screenshots are produced from the same browser interactions that visitors use.
// Retain a review set for narrow phones, tablet portrait/landscape, and wide monitors.
const formats = [
  { name: 'phone-small', width: 320, height: 640, touch: true },
  { name: 'phone-standard', width: 390, height: 844, touch: true },
  { name: 'phone-landscape', width: 740, height: 360, touch: true },
  { name: 'tablet-portrait', width: 820, height: 1180, touch: true },
  { name: 'tablet-landscape', width: 1024, height: 768, touch: true },
  { name: 'wide-desktop', width: 1920, height: 1080, touch: false },
];

for (const format of formats) {
  for (const theme of ['light', 'dark']) {
    test('responsive visual review: ' + format.name + ' / ' + theme, async ({ browser, baseURL }) => {
      test.setTimeout(90_000);
      const { name, width, height, touch } = format;
      const context = await browser.newContext({
        baseURL, viewport: { width, height }, deviceScaleFactor: 1,
        hasTouch: touch, isMobile: touch, reducedMotion: 'reduce',
      });
      try {
        const page = await context.newPage();
        const dir = path.join('visual-review', name, theme);
        await mkdir(dir, { recursive: true });
        const shot = async (name, locator) => {
          await page.evaluate(() => document.fonts.ready);
          const file = path.join(dir, name + '.png');
          if (locator) await locator.screenshot({ path: file, animations: 'disabled' });
          else await page.screenshot({ path: file, animations: 'disabled' });
        };
        const open = async url => {
          await page.goto(url);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        };
        const assertFit = async () => {
          const dims = await page.evaluate(() => ({
            client: document.documentElement.clientWidth,
            scroll: document.documentElement.scrollWidth,
          }));
          expect(dims.scroll).toBeLessThanOrEqual(dims.client + 2);
        };
        await page.goto('/index.html?mode=read');
        if (theme === 'dark') await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await assertFit();
        await shot('01-read-landing');
        await shot('02-read-hero', page.locator('#read-content .portfolio-hero'));
        await page.locator('.home-more > summary').first().click();
        await shot('03-read-selected', page.locator('.portfolio-selected'));
        if (width <= 860) {
          await page.locator('.nav-toggle').click();
          await expect(page.locator('.nav-toggle')).toHaveAttribute('aria-expanded', 'true');
          await shot('04-menu');
          await page.keyboard.press('Escape');
          await expect(page.locator('.nav-toggle')).toHaveAttribute('aria-expanded', 'false');
        }
        await open('/research.html');
        await shot('05-research');
        await page.getByRole('searchbox', {name: 'Find projects'}).fill('WaveSleuth');
        await page.getByRole('button', {name: 'Expand all'}).click();
        await expect(page.locator('.catalog-card:visible')).toHaveCount(1);
        await shot('06-project-detail', page.locator('.catalog-card:visible').first());
        await assertFit();
        await page.getByRole('button', {name: 'Collapse all'}).click();
        await page.getByRole('searchbox', {name: 'Find projects'}).fill('');
        await open('/work.html');
        await page.locator('.catalog-detail > summary').first().click();
        await shot('07-experience', page.locator('.catalog-card:visible').first());
        await assertFit();
        await open('/cv.html');
        await shot('08-cv', page.locator('.cv-panel'));
        await assertFit();
        await open('/index.html?mode=explore');
        await shot('09-explore-landing');
        await shot('10-explore-hero', page.locator('.field-hero'));
        await page.locator('.explore-jump a[href="#station-thermo"]').click();
        await page.locator('#station-thermo input[type=range]').press('ArrowRight');
        await shot('11-thermo', page.locator('#station-thermo'));
        await page.locator('#wave-fire').click();
        await expect(page.locator('#wave-status')).toContainText('Schematic pulse');
        await shot('12-wave', page.locator('#station-waves'));
        await page.locator('.explore-jump a[href="#unpublished-trail"]').click();
        const trigger = page.locator('[data-explore-key="hypernetwork"]');
        await expect(trigger).toBeVisible();
        await trigger.click();
        const dialog = page.getByRole('dialog', {name:'Hypernetwork+'});
        await expect(dialog).toBeVisible();
        await shot('13-dialog');
        expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        await page.getByRole('button', {name:'Keep exploring'}).click();
        await expect(dialog).toBeHidden();
        await shot('14-field-notes', page.locator('#unpublished-trail'));
        await page.locator('#off-trail > summary').click();
        await page.locator('#open-puzzle').click();
        await page.locator('.puzzle-light').first().click();
        await shot('15-puzzle', page.locator('.puzzle-nook'));
        await assertFit();
        await page.getByRole('button', {name:'Read', exact:true}).click();
        await expect(page.locator('#read-content')).toBeVisible();
      } finally {
        await context.close();
      }
    });
  }
}
