import { test, expect } from '@playwright/test';

test('conflicting mode links reveal their destination and both ongoing notes use dialogs', async ({page})=>{
    await page.goto('/index.html?mode=read#unpublished-trail');
    await expect(page.locator('#explore-content')).toBeVisible();
    await expect(page).toHaveURL(/mode=explore#unpublished-trail/);
    for (const key of ['stellar-stream','rotating-equipment']) {
        const trigger=page.locator(`[data-explore-key="${key}"]`);
        await trigger.click();
        await expect(page.locator('#explore-note-dialog')).toBeVisible();
        await expect(page.locator('#explore-note-learn')).toHaveAttribute('href',`research.html?mode=read#${key}-title`);
        await page.keyboard.press('Escape');
        await expect(trigger).toBeFocused();
    }
    await page.goto('/index.html?mode=explore#read-content');
    await expect(page.locator('#read-content')).toBeVisible();
});

test('mobile Escape restores menu focus; outside taps dismiss it', async ({page})=>{
    await page.setViewportSize({width:390,height:844});
    await page.goto('/index.html?mode=explore');
    const menu=page.locator('.nav-toggle');
    await menu.click();
    await page.locator('.explore-nav a').first().focus();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute('aria-expanded','false');
    await menu.click();
    await page.locator('.field-photo-card img').click();
    await expect(menu).toHaveAttribute('aria-expanded','false');
});

test('share links open the correct details, including newly anchored entries', async ({page,context})=>{
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    for(const file of ['research.html','work.html']) {
        await page.goto('/'+file);
        const card=page.locator('.catalog-card').filter({has:page.locator('.catalog-copy')}).last();
        await card.locator('.catalog-detail > summary').click();
        await card.locator('.catalog-copy').click();
        await expect(card.locator('.catalog-share [role=status]')).toHaveText('Link copied');
        const link=await page.evaluate(()=>navigator.clipboard.readText());
        expect(link).toContain(`/${file}?mode=read#`);
        await page.goto(link);
        const id=new URL(link).hash.slice(1);
        await expect(page.locator(`#${id}`).locator('xpath=ancestor-or-self::article').locator('.catalog-detail')).toHaveAttribute('open','');
    }
});

test('keyboard shortcuts and live reduced-motion setting work', async ({page})=>{
    await page.goto('/index.html?mode=read');
    await page.keyboard.press('Alt+Shift+E');
    await expect(page.locator('#explore-content')).toBeVisible();
    await page.keyboard.press('Alt+Shift+T');
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('.terrain-dissolve')).toHaveCount(0);
    await page.keyboard.press('Alt+Shift+R');
    await expect(page.locator('#read-content')).toBeVisible();
    await page.keyboard.press('Alt+Shift+F');
    await expect(page.locator('#catalog-query')).toBeFocused();
    await page.locator('#catalog-query').fill('WaveSleuth');
    await expect(page.locator('.catalog-card:visible')).toHaveCount(1);
});

for(const width of [320,390,820,1440])test(`sky controls and campfire fit and respond at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:850});
    await page.goto('/index.html?mode=explore');
    const sky=page.locator('#sky-constellations');
    await expect(sky).toBeHidden();
    await page.locator('.theme-toggle').click();
    await expect(sky).toBeVisible();
    await sky.click();
    await expect(sky).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#constellation-legend')).toBeVisible();
    await expect(page.locator('.field-hero')).toHaveClass(/sky-open/);
    if(width<=1000) expect(await page.locator('.field-hero-grid').evaluate(el=>parseFloat(getComputedStyle(el).paddingTop))).toBeGreaterThanOrEqual(80);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2);
    await sky.click();
    await expect(page.locator('#constellation-legend')).toBeHidden();
    const fire=page.locator('#campfire-button');
    await fire.click();
    await expect(fire).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#campfire-message')).toContainText('Stay a while');
    await fire.click();
    await expect(fire).toHaveAttribute('aria-pressed','false');
    await page.locator('.theme-toggle').click();
    await expect(sky).toBeHidden();
});

function solution(board) {
    for (let mask=0;mask<512;mask++) {
        const copy=[...board];
        for(let i=0;i<9;i++) if(mask&(1<<i)) {
            for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
                const x=i%3+dx,y=Math.floor(i/3)+dy;
                if(x>=0&&x<3&&y>=0&&y<3)copy[y*3+x]=!copy[y*3+x];
            }
        }
        if(!copy.some(Boolean))return mask;
    }
    return -1;
}
test('new puzzles differ, reset correctly, and are solvable', async ({page})=>{
    await page.goto('/index.html?mode=explore');
    await page.locator('#off-trail > summary').click();
    await page.locator('#open-puzzle').click();
    const buttons=page.locator('.puzzle-light');
    const board=()=>buttons.evaluateAll(els=>els.map(e=>e.getAttribute('aria-pressed')==='true'));
    let previous=await board();
    expect(previous.some(Boolean)).toBe(true);
    await buttons.first().click();
    await expect(page.locator('#puzzle-status')).toContainText('1 move');
    await page.locator('#reset-puzzle').click();
    expect(await board()).toEqual(previous);
    for(let i=0;i<8;i++) {
        await page.locator('#new-puzzle').click();
        const next=await board();
        expect(next).not.toEqual(previous);
        expect(next.some(Boolean)).toBe(true);
        expect(solution(next)).toBeGreaterThan(0);
        previous=next;
    }
    const mask=solution(previous);
    for(let i=0;i<9;i++)if(mask&(1<<i))await buttons.nth(i).click();
    await expect(page.locator('#puzzle-status')).toContainText('All lights out!');
});

// Accelerate only the rare meteor-delay timer for a deterministic smoke test.
test('shooting stars appear only on the visible night trail and stop on disengagement',async({page})=>{
    await page.addInitScript(()=>{
        const delay=window.setTimeout.bind(window);
        window.setTimeout=(fn,ms,...args)=>delay(fn,ms>=25000&&ms<=80000?350:ms,...args);
    });
    await page.goto('/index.html?mode=explore');
    await expect(page.locator('.shooting-star')).toHaveCount(0);
    await page.locator('.theme-toggle').click();
    await expect(page.locator('.shooting-star')).toHaveCount(1);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('.shooting-star')).toHaveCount(0);
    await page.getByRole('button',{name:'Read',exact:true}).click();
    await expect(page.locator('.shooting-star')).toHaveCount(0);
});
