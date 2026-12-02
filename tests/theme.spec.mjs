import { test, expect } from '@playwright/test';

test('day is the default; night changes both canvases and survives navigation', async ({ page }) => {
  await page.goto('/index.html?mode=explore');
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Dark mode', exact: true });
  const terrain = page.locator('#terrain-canvas');
  const wave = page.locator('#wave-toy');
  const snapshot = el => el.toDataURL();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const dayTerrain = await terrain.evaluate(snapshot);
  const dayWave = await wave.evaluate(snapshot);
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveAttribute('data-site-mode', 'explore');
  expect(await terrain.evaluate(snapshot)).not.toBe(dayTerrain);
  expect(await wave.evaluate(snapshot)).not.toBe(dayWave);
  await page.goto('/research.html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark mode', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/index.html?mode=read');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveAttribute('data-site-mode', 'read');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  expect(await root.evaluate(el => getComputedStyle(el).getPropertyValue('--bg').trim())).toBe('#f3f1ec');
});

for (const width of [320, 390, 820, 1440]) {
  test('night theme fits header and document at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/index.html?mode=explore');
    const toggle = page.getByRole('button', { name: 'Dark mode', exact: true });
    await toggle.click();
    await expect(toggle).toBeVisible();
    const bounds = await toggle.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
    await page.goto('/research.html');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
  });
}
