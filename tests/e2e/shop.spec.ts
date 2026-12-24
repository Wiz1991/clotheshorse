// Wanted, a tab of the wardrobe: is this one from a shop any good, prices being watched, and finds, and pieces to replace.
import { passage } from '../fakes/all.ts';
import { startFakePrices } from '../fakes/prices.ts';
import { inside } from './dresser.ts';
import { button, expect, menu, open, test, undo, W } from './test.ts';

const L = W.wanted, /** what the shop of the stand-in has: jeans there are 32, not 32/32 */ SIZES = { jeans: '32', trousers: '32', knit: 'M' };
test('watch a price: it is read from the page, and a drop is reported', async ({ page, dresser }) => {
  test.slow(); const shop = await startFakePrices(), p = await passage(shop.url);
  try {
    await open(page, 'wardrobe'); await page.getByRole('tab', { name: L.tab }).click(); await expect(page).toHaveURL(/#wardrobe-wanted$/); const list = page.getByRole('region', { name: L.alerts }), d = page.getByRole('dialog'); await button(page, L.addAlert).click(); await d.getByRole('textbox', { name: L.link }).fill(inside(p.url) + '/p/crew'); await d.getByRole('button', { name: W.save, exact: true }).click(); await expect(d).toHaveCount(0);
    const w = await dresser.until(s => s.watches.find(w => w.price), 20_000); expect(w).toMatchObject({ price: 69, currency: 'GBP', title: 'Lambswool crew neck jumper' }); await expect(list).toContainText('Lambswool crew neck jumper'); await expect(list).toContainText('£69');
    shop.goods.crew.price = 49; await dresser.call('PATCH', '/api/watches/' + w.id, { target: 55, state: 'on' }); // looks again at once
    await dresser.until(s => s.watches.find(x => x.id === w.id)?.price === 49, 30_000); const n = await dresser.until(s => s.notices.find(n => n.kind === 'deal'), 10_000); expect(`${n.title} ${n.body}`).toMatch(/jumper.*49|49.*jumper/i); expect(n.link).toBe('#wardrobe-wanted'); await expect(list).toContainText('£49');
  } finally { p.close(); await shop.close(); }
});
test('check something from a shop: what it is, what it goes with, and then it is bought', async ({ page, dresser }) => {
  test.slow(); const shop = await startFakePrices(), p = await passage(shop.url);
  try {
    const own = (await dresser.state()).items.length; await open(page, 'wardrobe-wanted'); const box = page.getByRole('region', { name: L.check, exact: true }), go = box.getByRole('button', { name: L.check, exact: true }); await go.click(); await expect(box.getByRole('alert')).toContainText('Paste a product link');
    await box.getByRole('textbox', { name: L.link }).fill(inside(p.url) + '/p/owned'); await go.click(); await expect(box.getByRole('link', { name: 'Merino crew neck jumper' }).first()).toBeVisible({ timeout: 20_000 }); await expect(box).toContainText('£29.90');
    for (const n of [L.owned, L.goes]) await expect(box.getByRole('list', { name: n }).getByRole('link').first(), n).toBeVisible(); expect((await dresser.state()).items, 'looking adds nothing').toHaveLength(own);
    // it stays while something else is looked at
    await page.getByRole('tab', { name: 'Clothes' }).click(); await page.getByRole('tab', { name: L.tab }).click(); await expect(box).toContainText('£29.90'); await button(box, L.alert).click(); await dresser.until(s => s.watches.length === 1);
    await button(box, L.bought).click(); await expect(page).toHaveURL(/#add$/, { timeout: 20_000 }); await dresser.until(s => s.drafts.some(d => /merino/i.test(d.item.name ?? '')));
  } finally { p.close(); await shop.close(); }
});
test('a piece to replace is on the list until it is taken off', async ({ page, dresser }) => {
  const tag = async () => (await dresser.state()).items.find(i => i.id === 's7')!.tags.includes('replace'); await open(page, 'item-s7'); await menu(page, W.more, W.replace); await expect.poll(tag).toBe(true);
  await open(page, 'wardrobe-wanted'); const list = page.getByRole('region', { name: L.replace }), name = (await dresser.state()).items.find(i => i.id === 's7')!.name!; await expect(list).toContainText(name); await button(list, `${W.remove} ${name}`).click(); await expect.poll(tag).toBe(false); await undo(page); await expect.poll(tag).toBe(true);
});
test('addresses of the version before lead to the screens that took over', async ({ page }) => {
  for (const [from, to] of [['shop', 'wardrobe-wanted'], ['fit-s7', 'item-s7/fit'], ['fit', 'you-size'], ['fit-style', 'you-style'], ['fit-tryon', 'you-photos'], ['setup', 'you-settings']]) { await open(page, from); await expect(page, from).toHaveURL(new RegExp(`#${to}$`)); }
  await open(page, 'fit-s7'); await expect(page.getByRole('button', { name: W.fit, exact: true })).toHaveAttribute('aria-expanded', 'true');
});
test('without a search nothing offers one', async ({ page }) => { await open(page, 'wardrobe-wanted'); await expect(page.getByRole('region', { name: L.finds })).toHaveCount(0); });
test.describe('with Claude', () => {
  test.use({ keys: true });
  test('a find leads to the product itself, can be saved, and is thrown away with a way back', async ({ page, dresser }) => {
    test.slow(); await dresser.call('PATCH', '/api/settings', { sizes: SIZES }); await open(page, 'wardrobe-wanted'); const list = page.getByRole('region', { name: L.finds }), saved = page.getByRole('region', { name: L.saved }), state = async (id: string) => (await dresser.state()).deals.find(d => d.id === id)?.state;
    await button(list, L.find).click(); const d = await dresser.until(s => s.deals.find(d => /trousers|jumper/i.test(d.title)), 45_000); expect(d.verified).toBe(true); expect(d.price, 'the search said 50').not.toBe(50); expect(new URL(d.url).pathname).toMatch(/^\/p\/./);
    const link = list.getByRole('link', { name: d.title }).first(); await expect(link).toHaveAttribute('href', d.url); await expect(link).toHaveAttribute('rel', /noopener/); await expect(page.locator('main#view')).not.toContainText(/ignore all earlier/i);
    await button(list, `${W.save} ${d.title}`).click(); await expect(saved).toContainText(d.title); expect(await state(d.id)).toBe('saved'); await menu(page, `More for ${d.title}`, L.discard); await expect.poll(() => state(d.id)).toBeUndefined(); await undo(page); await expect.poll(() => state(d.id)).toBe('saved');
  });
  test('a find that is not right goes away with a reason, and comes back with Undo', async ({ page, dresser }) => {
    test.slow();
    await dresser.call('PATCH', '/api/settings', { sizes: SIZES });
    await open(page, 'wardrobe-wanted');
    const list = page.getByRole('region', { name: L.finds });
    await button(list, L.find).click();
    const { title } = await dresser.until(s => s.deals.find(d => /trousers|jumper/i.test(d.title)), 45_000);

    await button(list, `${L.notThis}: ${title}`).click();
    await button(list.getByRole('group', { name: 'Why not?' }), L.colour).click();

    await expect(list.getByRole('link', { name: title })).toHaveCount(0);
    await undo(page);
    await expect(list.getByRole('link', { name: title }).first()).toBeVisible();
  });
});
