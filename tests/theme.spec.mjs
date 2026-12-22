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
  expect(await root.evaluate(el => getComputedStyle(el).getPropertyValue('--bg').trim())).toBe('#eef3e9');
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

test('Explore has a blue day sky, a genuinely dark starfield and forest margins', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html?mode=explore');
  const terrain = page.locator('#terrain-canvas');
  const inspect = canvas => {
    const w = canvas.width, h = canvas.height;
    const { data } = canvas.getContext('2d').getImageData(0, 0, w, Math.floor(h * .25));
    let r = 0, g = 0, b = 0, bright = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i]; g += data[i + 1]; b += data[i + 2];
      if (data[i] > 155 && data[i + 1] > 165 && data[i + 2] > 180) bright++;
    }
    const n = data.length / 4;
    return { r: r / n, g: g / n, b: b / n, bright };
  };
  const day = await terrain.evaluate(inspect);
  expect(day.b).toBeGreaterThan(day.r + 10);
  expect(day.b).toBeGreaterThan(180);
  const edge = () => page.locator('.trail-world').evaluate(el => getComputedStyle(el).backgroundImage);
  const dayEdge = await edge();
  expect(dayEdge).toContain('data:image/png');
  const repeat = () => page.locator('.trail-world').evaluate(el => getComputedStyle(el).backgroundRepeat);
  expect(await repeat()).toBe('repeat-y, repeat-y, no-repeat, no-repeat');
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  const night = await terrain.evaluate(inspect);
  expect(night.r).toBeLessThan(35);
  expect(night.b).toBeLessThan(80);
  expect(night.bright).toBeGreaterThan(100);
  expect(await edge()).not.toBe(dayEdge);
  expect(await repeat()).toBe('repeat-y, repeat-y, no-repeat, no-repeat');
  await page.goto('/index.html?mode=read');
  expect(await page.locator('body').evaluate(el => getComputedStyle(el).getPropertyValue('--bg').trim())).toBe('#101e29');
});

for (const theme of ['light', 'dark']) {
  test('journal palette and modal geometry in ' + theme, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 920 });
    await page.goto('/index.html?mode=read');
    if (theme === 'dark') await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
    const bg = () => page.locator('body').evaluate(e => getComputedStyle(e).getPropertyValue('--bg').trim());
    const read = theme === 'dark' ? '#101e29' : '#eef3e9';
    const explore = theme === 'dark' ? '#0a1724' : '#e8efdf';
    expect(await bg()).toBe(read);
    expect(await page.locator('.portfolio-hero').evaluate(e => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    expect(await bg()).toBe(explore);
    const summary = page.locator('#unpublished-trail > summary');
    expect(await summary.evaluate(e => getComputedStyle(e).borderTopLeftRadius)).toBe('20px');
    await page.locator('.explore-jump a[href="#unpublished-trail"]').click();
    const trigger = page.locator('[data-explore-key="hypernetwork"]');
    await expect(trigger).toBeVisible();
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Hypernetwork+' });
    await expect(dialog).toBeVisible();
    const geometry = await dialog.evaluate(e => ({
      horizontal: e.scrollWidth - e.clientWidth,
      vertical: e.scrollHeight - e.clientHeight,
      radius: getComputedStyle(e).borderTopLeftRadius,
      transform: getComputedStyle(e.querySelector('.field-note-sheet')).transform
    }));
    expect(geometry.horizontal).toBeLessThanOrEqual(1);
    expect(geometry.vertical).toBeLessThanOrEqual(1);
    expect(geometry.radius).toBe('20px');
    expect(geometry.transform).toBe('none');
    await page.getByRole('button', { name: 'Keep exploring' }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await page.getByRole('button', {name: 'Read', exact: true}).click();
    expect(await bg()).toBe(read);
    for (const path of ['/research.html', '/work.html', '/cv.html']) {
      await page.goto(path);
      expect(await bg()).toBe(read);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    }
  });
}

test('short field note fits narrow mobile without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/index.html?mode=explore');
  await page.locator('.explore-jump a[href="#unpublished-trail"]').click();
  await page.locator('[data-explore-key="hypernetwork"]').click();
  const dialog = page.getByRole('dialog', { name: 'Hypernetwork+' });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
