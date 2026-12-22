import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const sizes = [
    { width: 320, height: 700 },
    { width: 390, height: 844 },
    { width: 768, height: 900 },
    { width: 1440, height: 900 },
];

for (const viewport of sizes) {
    test(`home has no horizontal overflow at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto('/index.html?mode=explore');
        await expect(page.locator('#explore-content')).toBeVisible();
        const dimensions = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            scroll: document.documentElement.scrollWidth,
        }));
        expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.viewport + 1);
    });

    test(`read pages have no horizontal overflow at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        for (const pathname of ['index.html?mode=read', 'research.html', 'work.html', 'cv.html']) {
            await page.goto('/' + pathname);
            const { viewport: w, scroll } = await page.evaluate(() => ({
                viewport: document.documentElement.clientWidth,
                scroll: document.documentElement.scrollWidth,
            }));
            expect(scroll, pathname).toBeLessThanOrEqual(w + 1);
        }
    });
}

test('the no-JavaScript version is readable', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/index.html');
    await expect(page.locator('#read-content')).toBeVisible();
    await expect(page.locator('#explore-content')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Research & Software' }).first()).toBeVisible();
    await context.close();
});

test('mode changes preserve active content and keyboard focus', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    await page.getByRole('button', { name: 'Or skip to the detailed version' }).click();
    await expect(page.locator('#read-content')).toBeVisible();
    await expect(page.locator('#explore-content')).toBeHidden();
    await expect(page.locator('#read-content')).toBeFocused();
    await expect(page).toHaveURL(/mode=read/);
    await page.locator('.mode-switch button[data-mode-choice="explore"]').click();
    await expect(page.locator('#explore-content')).toBeVisible();
    await expect(page).toHaveURL(/mode=explore/);
});

test('read preference works on a fresh visit', async ({ page }) => {
    await page.goto('/index.html?mode=read');
    await page.goto('/index.html');
    await expect(page.locator('#read-content')).toBeVisible();
});

test('mobile navigation opens and closes with Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/index.html?mode=explore');
    const menu = page.locator('.nav-toggle');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('link', { name: 'Research', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('field notes keep links to the original research', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    await page.locator('[data-explore-key="thermobench"]').click();
    await expect(page.locator('#explore-note-dialog')).toBeVisible();
    await expect(page.locator('#explore-note-learn')).toHaveAttribute('href', 'research.html?mode=read#tb-title');
    await page.keyboard.press('Escape');
    await expect(page.locator('#explore-note-dialog')).toBeHidden();
});

test('interactive sketches respond and stay labelled as sketches', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    await expect(page.locator('.demo-disclaimer')).toHaveCount(2);
    await page.locator('#trajectory-param').evaluate(el => { el.value = '90'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await expect(page.locator('#trajectory-status')).toHaveText('high (illustration only)');
    await page.locator('#cost-increase').evaluate(el => { el.value = '13'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await expect(page.locator('#build-verdict')).toContainText('FAIL');
    await page.locator('#wave-fire').click();
    await expect(page.locator('#wave-status')).toContainText('Schematic pulse');
});

test('puzzle is usable with a keyboard and reports state', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    await page.locator('#off-trail > summary').click();
    const open = page.locator('#open-puzzle');
    await open.focus();
    await page.keyboard.press('Enter');
    await expect(open).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.puzzle-light')).toHaveCount(9);
    await page.locator('.puzzle-light').first().focus();
    await page.keyboard.press('Space');
    await expect(page.locator('#puzzle-status')).toBeVisible();
});

test('reduced-motion preference keeps navigation usable', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html?mode=explore');
    await page.getByRole('button', { name: 'Or skip to the detailed version' }).click();
    await expect(page.locator('#read-content')).toBeVisible();
});

for (const theme of ['light', 'dark']) {
    test('critical and serious accessibility findings are absent in ' + theme, async ({ page }) => {
        test.setTimeout(90_000);
        if (theme === 'dark') {
            await page.goto('/index.html?mode=read');
            await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
        }
        for (const path of ['/index.html?mode=explore', '/index.html?mode=read', '/research.html', '/work.html', '/cv.html']) {
            await page.goto(path);
            const results = await new AxeBuilder({ page }).analyze();
            const important = results.violations.filter(v => ['critical', 'serious'].includes(v.impact));
            expect(important.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target) })), theme + ' ' + path).toEqual([]);
        }
    });
}

for (const width of [320, 390, 768, 1440]) {
    test(`deep links clear the sticky header at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const destinations = {
            'work.html': ['pathstrider', 'technip', 'birds-lab', 'eecs314', 'mitee'],
            'research.html': ['traj-title', 'wavesleuth-title', 'tb-title', 'costgate-title', 'processor-project'],
        };
        for (const [file, ids] of Object.entries(destinations)) {
            for (const id of ids) {
                await page.goto(`/${file}?mode=read#${id}`);
                await expect(page.locator(`#${id}`)).toBeVisible();
                await expect.poll(async () => page.evaluate(id => {
                    const header = document.querySelector('.site-header').getBoundingClientRect();
                    const target = document.getElementById(id).getBoundingClientRect();
                    return target.top >= header.bottom - 1 && target.top < window.innerHeight;
                }, id), { message: `${file}#${id} must be visible below the header` }).toBe(true);
            }
        }
    });
}

test('Explore field notes link to the precise experience or project', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    const destinations = {
        circuits: 'work.html?mode=read#eecs314',
        quadcopters: 'work.html?mode=read#birds-lab',
        nanosatellites: 'work.html?mode=read#mitee',
        architecture: 'research.html?mode=read#processor-project',
        houston: 'work.html?mode=read#technip',
        hypernetwork: 'research.html?mode=read#hypernetwork-title',
    };
    for (const [key, href] of Object.entries(destinations)) {
        if (key === 'hypernetwork') await page.locator('#unpublished-trail > summary').click();
        const link = page.locator(`[data-explore-key="${key}"]`);
        await expect(link).toHaveAttribute('href', href);
        await link.click();
        await expect(page.locator('#explore-note-learn')).toHaveAttribute('href', href);
        await page.keyboard.press('Escape');
        await expect(page.locator('#explore-note-dialog')).toBeHidden();
    }
});


test('public portfolio reflects the December 2026 CV and evidence status', async ({ page }) => {
    await page.goto('/research.html?mode=read');
    await expect(page.locator('#wavesleuth-title')).toHaveText('WaveSleuth 2.0.0');
    await page.locator('#wavesleuth-title').locator('xpath=ancestor::article').locator('.catalog-detail > summary').click();
    await expect(page.getByRole('link', { name: 'v2.0.0 release ↗' })).toBeVisible();
    await expect(page.locator('#anemos-title')).toBeVisible();
    await expect(page.locator('#herath-title')).toBeVisible();
    await expect(page.locator('#stellar-stream-title')).toBeVisible();
    await expect(page.locator('#rotating-equipment-title')).toBeVisible();
    await expect(page.locator('#mixture-moments-title')).toBeVisible();
    await expect(page.locator('a[href*="gnn-vle-limits"], a[href*="2509.10565"]')).toHaveCount(0);
    await page.goto('/work.html?mode=read');
    await expect(page.getByText('SOLIDWORKS Design Professional (CSWP)')).toBeVisible();
    await expect(page.getByText('SOLIDWORKS Simulation Associate')).toBeVisible();
    await expect(page.locator('#pathstrider')).toContainText('Jun 2026 to present');
});


test('fresh homepage prioritises Read and preserves Explore deep links', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#read-content')).toBeVisible();
    await expect(page.locator('#explore-content')).toBeHidden();
    await expect(page.locator('.portfolio-feature')).toHaveCount(3);
    await page.goto('/index.html#trail');
    await expect(page.locator('#explore-content')).toBeVisible();
    await expect(page).toHaveURL(/mode=explore#trail/);
});

test('all selected-work evidence remains accessible without crowding the overview', async ({ page }) => {
    await page.goto('/research.html');
    const evidence = page.locator('.project-dossier .project-evidence').first();
    await expect(evidence).not.toHaveAttribute('open', '');
    await page.locator('.project-dossier > .catalog-detail > summary').first().click();
    await evidence.locator('summary').click();
    await expect(evidence).toHaveAttribute('open', '');
    await expect(page.locator('#unpublished-research .archive-row')).toHaveCount(4);
    await expect(page.locator('#archived-research .archive-row')).toHaveCount(2);
    await expect(page.locator('#engineering-projects #herath-title')).toBeVisible();
    await expect(page.locator('#archived-research #ocean-identifiability-title')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Archived research' })).toBeVisible();
    const measurement = page.locator('#measurement-compiler-title').locator('xpath=ancestor::article');
    await expect(measurement).toContainText('Archived research prototype');
    await expect(measurement).toContainText('General-purpose and physical-device validation not established.');
});

test('catalogue supports searching full records, expansion and direct evidence links', async ({ page }) => {
    await page.goto('/research.html');
    await expect(page.locator('.catalog-card')).toHaveCount(20);
    await expect(page.locator('.catalog-detail[open]')).toHaveCount(0);
    const search = page.getByRole('searchbox');
    await search.fill('FitzHugh');
    await expect(page.locator('.catalog-result')).toHaveText('1 of 20 projects');
    await expect(page.locator('#traj-title')).toBeVisible();
    await page.getByRole('button', { name: 'Expand all' }).click();
    await expect(page.locator('.catalog-detail[open]')).toHaveCount(1);
    await expect(page.locator('.project-facts').first()).toBeVisible();
    await page.getByRole('button', { name: 'Collapse all' }).click();
    await expect(page.locator('.catalog-detail[open]')).toHaveCount(0);
    await search.fill('impossible search term xyz');
    await expect(page.locator('.catalog-empty')).toBeVisible();
    await search.fill('');
    await expect(page.locator('.catalog-result')).toHaveText('20 projects');
    await page.goto('/research.html#measurement-compiler-title');
    await expect(page.locator('#measurement-compiler-title').locator('xpath=ancestor::article').locator('.catalog-detail')).toHaveAttribute('open', '');
});

test('experience cards are keyboard-accessible and searchable', async ({ page }) => {
    await page.goto('/work.html');
    await expect(page.locator('.catalog-detail')).toHaveCount(11);
    await expect(page.locator('.catalog-detail[open]')).toHaveCount(0);
    const summary = page.locator('#pathstrider .catalog-detail > summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#pathstrider .catalog-detail')).toHaveAttribute('open', '');
    await page.getByRole('searchbox').fill('thermowell');
    await expect(page.locator('.catalog-result')).toHaveText('1 of 18 records');
    await expect(page.getByRole('heading', { name: 'Specialist Engineer I · Instrumentation & Controls' })).toBeVisible();
});

test('native project disclosures work without JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/research.html');
    await expect(page.locator('.catalog-tools')).toBeHidden();
    await page.locator('.catalog-detail > summary').first().click();
    await expect(page.locator('.project-facts').first()).toBeVisible();
    await context.close();
});

test('Explore shortcuts open field notes on demand', async ({ page }) => {
    await page.goto('/index.html?mode=explore');
    await expect(page.locator('#unpublished-trail')).not.toHaveAttribute('open', '');
    await page.locator('.explore-jump a[href="#unpublished-trail"]').click();
    await expect(page.locator('#unpublished-trail')).toHaveAttribute('open', '');
    await expect(page.locator('[data-explore-key="hypernetwork"]')).toBeVisible();
});

test('text actions are rounded and icon controls are circular in both modes', async ({ page }) => {
    await page.goto('/index.html?mode=read');
    const radius = async locator => locator.evaluate(el => getComputedStyle(el).borderTopLeftRadius);
    for (const action of await page.locator('#read-content .action-button').all()) {
        expect(await radius(action)).toBe('999px');
    }
    expect(await radius(page.locator('.theme-toggle'))).toBe('50%');
    await page.goto('/research.html');
    for (const action of await page.locator('.catalog-actions button').all()) {
        expect(await radius(action)).toBe('999px');
    }
    await page.goto('/cv.html');
    for (const action of await page.locator('.action-button').all()) {
        expect(await radius(action)).toBe('999px');
    }
    await page.goto('/index.html?mode=explore');
    for (const selector of ['.trail-link', '.plain-mode-link', '.explore-jump a', '#wave-fire', '.footer-read-button', '.branch-tag']) {
        expect(await radius(page.locator(selector).first())).toBe('999px');
    }
    for (const selector of ['.instrument', '.side-path', '.trail-interlude', '.field-note-sheet']) {
        expect(await radius(page.locator(selector).first())).toBe('20px');
    }
});
