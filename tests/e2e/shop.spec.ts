import type { State } from '../../shared/types.ts';
import { passage } from '../fakes/all.ts';
import { startFakePrices } from '../fakes/prices.ts';
import { form, person } from './pictures.ts';
import { inside, type Dresser } from './dresser.ts';
import { button, expect, open, test, undo, W } from './test.ts';

const L = W.shop, /** what the shop of the stand-in has: jeans there are 32, not 32/32 */ SIZES = { jeans: '32', trousers: '32', knit: 'M' };
test('without a search the shop says so, and nothing else', async ({ page }) => { await open(page, 'shop'); const v = page.locator('main#view'); await expect(v).toContainText(L.notHere); await expect(v.getByRole('button', { name: L.find, exact: true })).toHaveCount(0); await page.getByRole('tab', { name: L.saved }).click(); await expect(v).toContainText(L.none); });

test('watch a price: it is read from the page, and a drop is reported', async ({ page, dresser }) => {
  test.slow(); const shop = await startFakePrices(), p = await passage(shop.url);
  try {
    await open(page, 'shop'); await button(page, L.alerts).click(); const d = page.getByRole('dialog'); await d.getByRole('textbox', { name: L.link }).fill(inside(p.url) + '/p/crew'); await d.getByRole('button', { name: W.save, exact: true }).click();
    const w = await dresser.until(s => s.watches.find(w => w.price), 20_000); expect(w).toMatchObject({ price: 69, currency: 'GBP', title: 'Lambswool crew neck jumper' }); await expect(d).toContainText('Lambswool crew neck jumper'); await expect(d).toContainText('£69');
    shop.goods.crew.price = 49; await dresser.call('PATCH', '/api/watches/' + w.id, { target: 55, state: 'on' }); // looks again at once
    await dresser.until(s => s.watches.find(x => x.id === w.id)?.price === 49, 30_000); const n = await dresser.until(s => s.notices.find(n => n.kind === 'deal'), 10_000); expect(`${n.title} ${n.body}`).toMatch(/jumper.*49|49.*jumper/i); await expect(d).toContainText('£49');
  } finally { p.close(); await shop.close(); }
});

/** One search from start to end. It always ends with a notice: new finds, or nothing worth showing. */
const search = async (dresser: Dresser) => { const said = (s: State) => s.notices.filter(n => /^deals(?!:running)/.test(n.key)).map(n => JSON.stringify(n)), before = said(await dresser.state()); await dresser.call('POST', '/api/deals/run'); await dresser.until(s => !s.notices.some(n => n.key === 'deals:running') && said(s).some(x => !before.includes(x)), 45_000); };
test.describe('with Claude', () => {
  test.use({ keys: true });
  test('a find leads to the product itself, with the price from its page', async ({ page, dresser }) => {
    test.slow(); await dresser.call('PATCH', '/api/settings', { sizes: SIZES }); await open(page, 'shop'); const v = page.locator('main#view'); await expect(v.getByRole('link', { name: L.photo })).toHaveAttribute('href', '#fit-tryon');
    await v.getByRole('button', { name: L.find, exact: true }).first().click(); const d = await dresser.until(s => s.deals.find(d => /trousers|jumper/i.test(d.title)), 45_000); expect(d.verified).toBe(true); expect(d.price, 'the search said 50').not.toBe(50); expect(d.item?.type, 'the product itself was judged').toBeTruthy(); expect(new URL(d.url).pathname).toMatch(/^\/p\/./);
    const card = v.getByRole('article', { name: d.title }).first(), view = card.getByRole('link', { name: `${L.view} ${d.title}` }); await expect(view).toHaveAttribute('href', d.url); await expect(view).toHaveAttribute('target', '_blank'); await expect(view).toHaveAttribute('rel', /noopener/); await expect(v).not.toContainText(/ignore all earlier/i);
    await button(card, `${W.save} ${d.title}`).click(); await dresser.until(s => s.deals.some(x => x.id === d.id && x.state === 'saved')); await page.getByRole('tab', { name: L.saved }).click(); await expect(v.getByRole('article', { name: d.title })).toHaveCount(1);
  });
  test('a discarded find can come back by undo, and by nothing else', async ({ page, dresser }) => {
    test.slow(); await dresser.call('PATCH', '/api/settings', { sizes: SIZES }); await search(dresser); const all = (await dresser.state()).deals, d = all[0]; expect(d, 'something was found').toBeTruthy(); await open(page, 'shop');
    const v = page.locator('main#view'), here = async () => (await dresser.state()).deals.some(x => x.id === d.id), gone = () => v.getByRole('article', { name: d.title }).first().getByRole('button', { name: `${L.discard} ${d.title}` }).click();
    await gone(); await expect.poll(here).toBe(false); await undo(page); await expect.poll(here).toBe(true); await gone(); await expect.poll(here).toBe(false);
    await search(dresser); expect((await dresser.state()).deals.filter(x => x.url === d.url), 'the same address is not offered again').toEqual([]);
  });
});
test.describe('with Claude and a picture service', () => {
  test.use({ keys: true, heavy: true });
  test('every find is shown on me, without asking', async ({ page, dresser }) => {
    test.setTimeout(180_000); await dresser.call('PATCH', '/api/settings', { adultConfirmed: true, sizes: SIZES }); await dresser.call('POST', '/api/body/photos', await form(person(), { kind: 'front' })); await search(dresser);
    const t = await dresser.until(s => s.tryons.find(t => t.deal && t.state !== 'working'), 120_000), d = (await dresser.state()).deals.find(d => d.id === t.deal)!; expect(t.error, 'it worked').toBeFalsy(); await open(page, 'shop');
    const card = page.getByRole('article', { name: d.title }).first(), pic = card.getByAltText(W.tryOn.on); await expect(pic).toBeVisible(); expect(await pic.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth))).toBeGreaterThan(200);
    await button(card, L.product).click(); await expect(pic).toHaveCount(0); await button(card, L.onMe).click(); await expect(pic).toBeVisible();
    await button(card, `${L.open} ${d.title}`).click(); const s = page.getByRole('dialog'); await expect(s).toContainText(W.tryOn.made); await s.getByRole('button', { name: L.fresh }).click(); await expect(s).toContainText(L.making); const next = await dresser.until(s => s.tryons.find(x => x.deal === d.id && x.id !== t.id && x.state === 'ready'), 120_000);
    await expect.poll(async () => (await dresser.state()).tryons.filter(x => x.deal === d.id).map(x => x.id), 'the old picture is gone').toEqual([next.id]);
  });
  test('a photo of me added later dresses the finds that are already there, and each is paid once', async ({ page, dresser }) => {
    test.setTimeout(180_000); await dresser.call('PATCH', '/api/settings', { adultConfirmed: true, sizes: SIZES }); await search(dresser); const finds = (await dresser.state()).deals.filter(d => d.image); expect(finds.length, 'something was found').toBeGreaterThan(0); expect((await dresser.state()).tryons).toEqual([]);
    await open(page, 'shop'); const pics = page.locator('main#view').getByAltText(W.tryOn.on); await expect(pics).toHaveCount(0); const paid = () => dresser.paid('tryon'); expect(await paid()).toBe(0);
    await dresser.call('POST', '/api/body/photos', await form(person(), { kind: 'front' })); const done = (s: State) => finds.every(d => s.tryons.some(t => t.deal === d.id && t.state !== 'working')); await dresser.until(done, 150_000); expect((await dresser.state()).tryons.map(t => t.error ?? t.state)).toEqual(finds.map(() => 'ready')); await expect(pics.first(), 'without a reload').toBeVisible();
    const cost = await paid(); expect(cost).toBe(finds.length); await dresser.call('POST', '/api/body/photos', await form(person(), { kind: 'side' })); await page.waitForTimeout(3000); // another photo is no reason to pay again
    await dresser.until(s => s.tryons.every(t => t.state !== 'working'), 60_000); expect(await paid()).toBe(cost); expect((await dresser.state()).tryons).toHaveLength(finds.length);
  });
});
