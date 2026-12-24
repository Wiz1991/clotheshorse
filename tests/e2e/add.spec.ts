import { type Page } from '@playwright/test';
import { file, garment, label, receipt, texture } from './pictures.ts';
import { fakes, inside } from './dresser.ts';
import { button, choose, expect, open, secret, test, W } from './test.ts';

const L = W.take, view = (p: Page) => p.locator('main#view'), NAMES = { front: garment, texture, label };
/** One picture for the garment on screen: the next angle on a phone, its own tile elsewhere. A drawn picture may be doubted, and then it is used anyway. */
async function shoot(page: Page, k: keyof typeof NAMES) {
  const f = await file(k, NAMES[k]()), tile = page.getByLabel(new RegExp(`^add ${L[k]} photo`, 'i'));
  if (await tile.count()) await tile.first().setInputFiles(f); else { await page.getByRole('group', { name: L.angles }).getByRole('button', { name: new RegExp('^' + L[k], 'i') }).click(); await view(page).locator('input[type=file]').first().setInputFiles(f); }
  await expect(page.getByText(L.checking)).toHaveCount(0, { timeout: 30_000 }); const anyway = page.getByRole('button', { name: L.anyway, exact: true }); if (await anyway.isVisible()) await anyway.click();
}
/** Check what was found and take it into the wardrobe. */
async function accept(page: Page, type?: string) {
  const save = page.getByRole('button', { name: W.save, exact: true }); await expect(save).toBeEnabled({ timeout: 90_000 }); if (type) await choose(page, L.type, type); const here = page.url(); await save.click(); await expect(page, 'it goes on by itself').not.toHaveURL(here);
}

test.describe('starting from nothing', () => {
  test.use({ begin: 'empty', heavy: true });
  test('photograph a garment and find it in the wardrobe, without any key', async ({ page, dresser }) => {
    test.setTimeout(150_000); await open(page, 'add-photos'); for (const k of ['front', 'texture', 'label'] as const) await shoot(page, k);
    await page.getByRole('button', { name: L.done, exact: true }).click(); const d = await dresser.until(s => s.drafts.find(d => d.state === 'ready'), 90_000); expect(d.item.photos!.cut, 'the background is gone').toBeTruthy();
    await open(page, 'add'); await expect(page.getByRole('heading', { name: new RegExp(L.review) })).toBeVisible(); await view(page).locator('a[href^="#add-review-"]').first().click(); await accept(page, 'Shirt');
    const i = await dresser.until(s => s.items[0], 20_000); expect(i.type).toBe('shirt'); expect(i.photos.front).toBeTruthy(); expect(i.photos.label).toBeTruthy(); expect(i.comp).toEqual([{ fibre: expect.stringMatching(/cotton/i), pct: 80 }, { fibre: expect.stringMatching(/polyamide/i), pct: 20 }]); expect(i.src.comp).toBe('label'); expect(i.size).toBe('M');
    await open(page, 'wardrobe'); const pic = page.locator(`main#view img[src*="${i.photos.shown === 'front' ? i.photos.front : i.photos.cut}"]`).first(); // a doubtful cut-out is kept, but the photo is shown
    await expect(pic).toBeVisible(); expect(await pic.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth))).toBeGreaterThan(50); await page.goto('/#item-' + i.id); await expect(page.getByRole('heading', { name: i.name, exact: true }).first()).toBeVisible(); // on a phone it stands in the bar at the top
  });
  test('photos added right after opening are sent once, also when the look for unfinished ones is slow', async ({ page, dresser }) => {
    test.setTimeout(120_000); // the second look, four seconds after opening, gets its answer from the disk six seconds late; meanwhile everything is sent
    await page.addInitScript(() => { let n = 0; const real = IDBObjectStore.prototype.getAllKeys; IDBObjectStore.prototype.getAllKeys = function (...a) { const q = real.apply(this, a), t = this.transaction; if (++n === 2) Object.defineProperty(t, 'oncomplete', { set(f) { t.addEventListener('complete', e => { (window as any).looked = true; setTimeout(() => { f.call(t, e); (window as any).answered = true; }, 6000); }); } }); return q; }; });
    await page.route('**/api/drafts', async r => { await page.waitForFunction(() => (window as any).looked); await r.continue(); });
    await open(page, 'add-photos'); await view(page).locator('input[type=file][multiple]').first().setInputFiles([await file('a', garment('#2f5a86')), await file('b', garment('#7a2f3a'))]); await button(page, L.each).click();
    await dresser.until(s => s.drafts.length === 2, 30_000); expect(await page.evaluate(() => (window as any).answered), 'all sent before the late answer').toBeFalsy(); await page.waitForFunction(() => (window as any).answered); await page.waitForTimeout(4000); expect((await dresser.state()).drafts).toHaveLength(2);
  });
  test('three garments at once from one pile of pictures', async ({ page, dresser }) => {
    test.setTimeout(180_000); await open(page, 'add-photos'); const three = await Promise.all(['#2f5a86', '#7a2f3a', '#c9b28a'].map((c, n) => file('g' + n, garment(c))));
    await view(page).locator('input[type=file][multiple]').first().setInputFiles(three); await button(page, L.each).click(); await dresser.until(s => s.drafts.filter(d => d.state === 'ready').length === 3, 150_000);
    await open(page, 'add'); await expect(page.getByRole('region', { name: L.review }).getByRole('listitem')).toHaveCount(3); await view(page).locator('a[href^="#add-review-"]').first().click(); await accept(page, 'T-shirt'); await dresser.until(s => s.items.length === 1 && s.drafts.length === 2); await expect(page, 'goes on with the next one').toHaveURL(/#add-review-/); await button(page, L.discard).click(); await dresser.until(s => s.drafts.length === 1);
  });
});

test.describe('from a shop', () => {
  test.use({ heavy: true });
  test('a shop link fills in name, price, colour and cloth', async ({ page, dresser }) => {
    test.slow();
    await open(page, 'add-link'); await page.getByRole('textbox', { name: L.link }).fill(inside(fakes().urls.shop) + '/en_gb/productpage.1023456002.html'); await page.getByRole('button', { name: L.find, exact: true }).click(); await dresser.until(s => s.drafts.find(d => d.state === 'ready'), 60_000);
    if (!/add-review/.test(page.url())) { await open(page, 'add'); await view(page).locator('a[href^="#add-review-"]').first().click(); } await expect(page.getByRole('heading', { name: 'Regular Fit Oxford shirt' })).toBeVisible(); await accept(page);
    const i = await dresser.until(s => s.items.find(i => i.name === 'Regular Fit Oxford shirt')); expect(i).toMatchObject({ type: 'shirt', brand: 'H&M', colour: 'Light blue', price: 19.99, currency: 'GBP', comp: [{ fibre: expect.stringMatching(/^cotton$/i), pct: 100 }] }); expect(i.photos.shop).toBeTruthy(); expect(i.src.comp).toBe('shop');
  });
});

test('a link that leads nowhere says so in words', async ({ page, dresser }) => {
  await open(page, 'add-link'); await page.getByRole('textbox', { name: L.link }).fill(inside(fakes().urls.shop) + '/walled'); await page.getByRole('button', { name: L.find, exact: true }).click(); await dresser.until(s => s.drafts.find(d => d.state === 'failed'), 20_000);
  if (!/add-review/.test(page.url())) { await open(page, 'add'); await view(page).locator('a[href^="#add-review-"]').first().click(); } await expect(view(page).getByRole('alert').first()).toBeVisible(); await button(page, L.discard).click(); await dresser.until(s => !s.drafts.length);
});

test.describe('from the mailbox', () => {
  test.use({ heavy: true });
  test('order emails: connect the mailbox, tick, add, and never act on what a letter says', async ({ page, dresser }) => {
    test.slow(); const box = new URL(fakes().urls.imap); await dresser.near(box.port); await dresser.call('PUT', '/api/mail', { host: '127.0.0.1', port: +box.port, user: 'me@example.com', pass: 'app-password', tls: false }); await dresser.until(s => s.integrations.find(i => i.id === 'mail' && i.state === 'on'), 20_000);
    await open(page, 'add-email'); const found = page.getByRole('region', { name: L.review }); if (!(await dresser.state()).drafts.length) await button(page, L.scan).click(); await dresser.until(s => s.drafts.some(d => d.from === 'mail' && d.state === 'ready') && !s.drafts.some(d => d.state === 'working'), 60_000); await expect(found).toContainText(/oxford shirt/i);
    // nothing is in the wardrobe before it is approved, and the letter that gave found has added nothing
    let s = await dresser.state(); expect(s.items.filter(i => !i.sample)).toHaveLength(0); expect(JSON.stringify([s.drafts, s.items])).not.toMatch(/gold watch|scented candle|paper bag/i);
    await found.getByRole('button', { name: new RegExp(`^${W.save}`) }).first().click(); s = await dresser.until(s => s.items.some(i => !i.sample && /merino/i.test(i.name)) ? s : null, 30_000); await expect.poll(async () => (await dresser.state()).items.find(i => !i.sample && /oxford/i.test(i.name))?.price).toBe(29.99); expect((await dresser.state()).items.find(i => !i.sample && /oxford/i.test(i.name))!.size).toBe('M');
    expect(JSON.stringify(await dresser.call('GET', '/api/state'))).not.toContain('app-password');
  });
});

test('a receipt as text and as a photo, read without any key', async ({ page, dresser }) => {
  test.slow(); await open(page, 'add-receipt'); const found = page.getByRole('region', { name: L.review }), read = page.getByRole('button', { name: L.read, exact: true }); await page.getByRole('textbox', { name: L.text }).fill('UNIQLO\n12/12/2026\nMerino crew neck jumper, navy, M   39.90\nCarrier bag   0.20\nTOTAL   40.10'); await read.click();
  await dresser.until(s => s.drafts.some(d => d.from === 'receipt' && d.state === 'ready'), 30_000); await found.getByRole('button', { name: new RegExp(`^${W.save}`) }).first().click(); const i = await dresser.until(s => s.items.find(i => !i.sample)); expect(i.name).toMatch(/merino/i); expect(i.price).toBe(39.9);
  await view(page).locator('input[type=file]').first().setInputFiles(await file('receipt', receipt())); await read.click(); const got = await dresser.until(s => s.drafts.find(d => d.from === 'receipt' && d.state === 'ready' && /oxford/i.test(d.item.name ?? '')), 60_000); expect(got.item.price).toBe(34.9); await expect(found).toContainText(/oxford/i);
});
