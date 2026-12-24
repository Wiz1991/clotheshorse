import type { Page } from '@playwright/test';
import { after as goes, slot } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { another, button, card, dress, expect, goHome, menu, open, outs, soil, sorted, stage, test, toast, undo, W } from './test.ts';

const wear = (p: Page) => button(p, W.wearThis), back = (p: Page) => button(p, W.backHome);
const swaps = (p: Page) => stage(p).getByRole('button', { name: new RegExp(`^${W.change} `) }), names = (p: Page) => swaps(p).evaluateAll(l => l.map(b => b.getAttribute('aria-label')!.replace(/^\S+ /, '')));
const STYLES = Object.keys(W.style) as (keyof typeof W.style)[];
/** What is on at home, in the state and on the screen. */
const inside = (s: State) => s.day.findLast(o => o.home && !o.end), shows = async (p: Page, l: string[]) => { await expect(card(p, 'home')).toHaveAttribute('aria-pressed', 'true'); await expect.poll(async () => (await names(p)).sort()).toEqual([...l].sort()); };
const SWEATS = 'Loopback sweatpants', TEE = 'Old washed tee';
/** Something worn at home goes in the laundry from where it is changed. */
const wash = async (p: Page, name: string) => { await button(p, `${W.change} ${name}`).click(); const d = p.getByRole('dialog'); await soil(d, name).click(); await expect(d).toBeHidden(); };

test('home comes first, and a tap on a style shows a whole outfit in the same place', async ({ page, dresser }) => {
  const s = await dresser.state(), of = (name: string) => s.items.filter(i => i.name === name); await open(page, 'today'); await shows(page, [SWEATS, TEE]); await expect(card(page, 'home')).toHaveAccessibleName(/on now/); await expect(wear(page), 'no outfit before a tap').toHaveCount(0);
  for (const k of STYLES) {
    await card(page, k).click(); await expect(card(page, k)).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('group', { name: W.styles, exact: true }).getByRole('button', { pressed: true }), 'one at a time').toHaveCount(1); await expect(wear(page)).toBeVisible(); await expect(button(page, W.another)).toBeVisible();
    const worn = new Set((await names(page)).flatMap(n => of(n).map(slot))); for (const x of ['bottom', 'shoes'] as const) expect(worn, k).toContain(x); expect(worn.has('top') || worn.has('mid'), k).toBe(true); expect(await names(page), 'home clothes stay at home').not.toContain(SWEATS);
  }
  // back to home, and nothing was put on by looking
  await card(page, 'home').click(); await shows(page, [SWEATS, TEE]); await expect(wear(page)).toHaveCount(0); expect((await dresser.state()).wearing).toBeNull();
});

test('get dressed, come home, the right things go in the basket, and undo', async ({ page, dresser }) => {
  await open(page, 'today'); const before = await dresser.state(), of = (id: string) => before.items.find(i => i.id === id)!; await dress(page); await expect(toast(page)).toContainText(W.wearing);
  const out = await dresser.until(s => s.wearing); expect(out.occ).toBe('casual'); expect(out.ids.length).toBeGreaterThanOrEqual(3); await expect(card(page, 'casual')).toHaveAccessibleName(/on now/); await page.reload(); await expect(page.locator('main#view')).toBeVisible();
  await goHome(page); const after = await dresser.until(s => !s.wearing ? s : null);
  for (const id of out.ids) { const was = of(id), is = after.items.find(i => i.id === id)!; expect(is.total, was.name).toBe(was.total + 1); expect(is.status, was.name).toBe(goes(was) === 'laundry' ? 'basket' : 'ready'); }
  await undo(page); const again = await dresser.until(s => s.wearing ? s : null); expect(again.wearing!.ids).toEqual(out.ids); for (const id of out.ids) expect(again.items.find(i => i.id === id)!.total, of(id).name).toBe(of(id).total);
});

test('not wearing it after all: nothing is counted, and home is on again', async ({ page, dresser }) => {
  const total = (s: State) => s.items.map(i => [i.id, i.home ? 0 : i.total]), was = await dresser.state(); await open(page, 'today'); await dress(page, 'smart'); await dresser.until(s => s.wearing); await menu(page, W.more, W.notThis);
  const s = await dresser.until(s => !s.wearing && inside(s) ? s : null); expect(outs(s)).toEqual([]); expect(total(s)).toEqual(total(was)); await shows(page, [SWEATS, TEE]);
});

test('coming home asks once: what is changed there counts, the rest is sorted by its kind, and closing changes nothing', async ({ page, dresser }) => {
  await open(page, 'today'); await dress(page); const out = await dresser.until(s => s.wearing), s0 = await dresser.state(), own = out.ids.map(x => s0.items.find(i => i.id === x)!), by = (k: ReturnType<typeof goes>) => own.filter(i => goes(i) === k), hung = by('wardrobe'), rows = own.filter(i => !hung.includes(i));
  expect(rows.length).toBeGreaterThanOrEqual(2); expect(hung.length).toBeGreaterThan(0); await expect(stage(page).getByRole('button', { name: W.toBasket, exact: true }), 'no buttons under the pieces outside').toHaveCount(0);
  await back(page).click(); const d = page.getByRole('dialog', { name: W.backHome }); for (const i of rows) await expect(sorted(d, i.name, goes(i) === 'laundry' ? 'toBasket' : 'keep')).toHaveAttribute('aria-pressed', 'true'); for (const i of hung) { await expect(d.getByRole('listitem').filter({ hasText: i.name })).toContainText(W.keep); await expect(sorted(d, i.name, 'toBasket'), 'a coat or a shoe is never asked about').toHaveCount(0); }
  await sorted(d, rows[0].name, goes(rows[0]) === 'laundry' ? 'keep' : 'toBasket').click(); await d.getByRole('button', { name: W.close }).click(); await expect(d).toBeHidden(); expect((await dresser.state()).wearing!.ids).toEqual(out.ids); expect(outs(await dresser.state())[0].did).toEqual({});
  const other = goes(rows[0]) === 'laundry' ? 'keep' : 'toBasket' as const; await goHome(page, async d => { await sorted(d, rows[0].name, other).click(); await d.getByRole('button', { name: W.cold }).click(); });
  const s = await dresser.until(s => !s.wearing ? s : null), did = outs(s)[0].did; expect(did[rows[0].id]).toBe(other === 'keep' ? 'worn' : 'basket'); for (const i of [...rows.slice(1), ...hung]) expect(did[i.id], i.name).toBe(goes(i) === 'laundry' ? 'basket' : 'worn');
  expect(s.settings.warm, 'warmer next time').toBeCloseTo(s0.settings.warm + .08); expect(s.log.find(l => l.id === 'w' + outs(s)[0].id)!.feel).toBe('cold');
});

test('one load and one plan below the clothes, and the rest where it belongs', async ({ page, dresser }) => {
  const at = new Date(Date.now() + 3 * 864e5).setHours(19, 0, 0, 0); await dresser.call('POST', '/api/plans', { title: 'Concert', occ: 'smartcasual', at, ids: ['s4', 's17', 's19'] }); await dresser.call('PATCH', '/api/settings', { place: { name: 'Lisbon', lat: 38.72, lon: -9.14 } }); await dresser.until(s => s.forecast, 20_000); await open(page, 'today'); const next = page.getByRole('list', { name: 'Next' });
  await expect(next.getByRole('button', { name: new RegExp(`^${W.startWash}, `) })).toHaveCount(1); await expect(next.getByRole('link')).toHaveCount(2); const first = (await dresser.state()).plans.filter(p => p.at > Date.now()).sort((a, b) => a.at - b.at)[0]; await dresser.call('POST', '/api/plans', { title: 'Drinks', occ: 'casual', at: first.at + 36e5 }); await expect(next.getByRole('link').last(), 'a second one on that day is named').toContainText(', then Drinks '); for (const h of ['Laundry', 'Worn', 'Plans', 'Earlier']) await expect(page.locator('main#view').getByRole('heading', { name: h, exact: true })).toHaveCount(0);
  await button(page, /^Weather in/).click(); await expect(page.getByRole('dialog').getByRole('list', { name: 'Next hours' })).toBeVisible(); await button(page.getByRole('dialog'), W.close).click();
  const n = (await dresser.state()).items.filter(i => i.status === 'washing').length; await next.getByRole('button', { name: new RegExp(`^${W.startWash}, `) }).click(); await dresser.until(s => s.items.filter(i => i.status === 'washing').length > n);
});

test('swap one piece of the outfit', async ({ page, dresser }) => {
  await open(page, 'today'); await card(page, 'casual').click(); await expect(wear(page)).toBeVisible(); const was = (await names(page))[1]; await button(page, `${W.change} ${was}`).click();
  const sheet = page.getByRole('dialog'); await expect(sheet).toBeVisible(); const other = sheet.locator('button:has(img)').filter({ visible: true }).and(sheet.locator('button:not([aria-pressed=true]):not([disabled])'));
  expect(await other.count()).toBeGreaterThan(0); await other.first().click(); await expect(sheet).toBeHidden(); await expect(button(page, `${W.change} ${was}`)).toHaveCount(0);
  await wear(page).click(); const s = await dresser.until(s => s.wearing ? s : null); expect(s.wearing!.ids).not.toContain(s.items.find(i => i.name === was)!.id);
});

test('a different outfit of the same style, then a different style', async ({ page, dresser }) => {
  await open(page, 'today'); await card(page, 'casual').click(); await expect(wear(page)).toBeVisible(); const all = async () => (await names(page)).join(), first = await all(); expect(first).toBeTruthy();
  await button(page, W.another).click(); await expect.poll(all).not.toBe(first); await expect(card(page, 'casual'), 'still the same style').toHaveAttribute('aria-pressed', 'true');
  await card(page, 'smart').click(); await expect(card(page, 'smart')).toHaveAttribute('aria-pressed', 'true'); await expect(card(page, 'casual')).toHaveAttribute('aria-pressed', 'false'); await wear(page).click(); expect((await dresser.until(s => s.wearing)).occ).toBe('smart');
});

test('a plan of today has a tab of its own', async ({ page, dresser }) => {
  const at = new Date().setHours(19, 0, 0, 0), { data: p } = await dresser.change('POST', '/api/plans', { title: 'Concert', occ: 'smart', at }); await open(page, 'today'); const tab = page.getByRole('group', { name: W.styles, exact: true }).getByRole('button', { name: /^Concert, 19:00/ });
  await tab.click(); await expect(tab).toHaveAttribute('aria-pressed', 'true'); await wear(page).click(); expect(await dresser.until(s => outs(s)[0])).toMatchObject({ planId: p.id, occ: 'smart' }); await expect(tab).toHaveAccessibleName(/on now/); await expect(back(page)).toBeVisible();
});

test('two outfits in one day', async ({ page, dresser }) => {
  const s0 = await dresser.state(), of = (s: typeof s0, id: string) => s.items.find(i => i.id === id)!; await open(page, 'today'); await dress(page); const one = await dresser.until(s => s.wearing);
  await dress(page, 'smartcasual'); const s = await dresser.until(s => outs(s).length === 2 ? s : null), [a, b] = outs(s); expect(a.ids).toEqual(one.ids); expect(b.occ).toBe('smartcasual'); expect(s.wearing!.ids).toEqual(b.ids);
  // the first one is still there to put away, piece by piece; what was put on again belongs to the second
  const rest = a.ids.filter(x => !b.ids.includes(x)), left = rest.filter(x => goes(of(s, x)) !== 'wardrobe'); expect(left.length, 'the second outfit is another one').toBeGreaterThan(0);
  const more = button(page, W.putAway), d = page.getByRole('dialog'); await more.click(); const to = goes(of(s, left[0])) === 'laundry' ? 'keep' : 'toBasket'; await sorted(d, of(s, left[0]).name, to).click(); await d.getByRole('button', { name: W.done, exact: true }).click(); await expect(d).toBeHidden(); await expect(more).toHaveCount(0);
  const p = await dresser.until(s => { const o = outs(s)[0]; return o.ids.every(x => o.did[x]) ? s : null; }); expect(outs(p)[0].did[left[0]]).toBe(to === 'keep' ? 'worn' : 'basket'); expect(p.wearing!.ids, 'the second one stays on').toEqual(b.ids);
  await goHome(page); const e = await dresser.until(s => !s.wearing ? s : null); expect(outs(e)).toHaveLength(2);
  // worn twice on one day is still one wear
  for (const id of [...b.ids, left[0]]) expect(of(e, id).total, of(e, id).name).toBe(of(s0, id).total + 1);
  await expect(page.locator('main#view')).not.toContainText(/NaN|undefined|Invalid/);
});

test.describe('on a slow connection', () => {
  test.use({ serviceWorkers: 'block' }); // what goes through it cannot be slowed down
  for (const at of ['today', 'wall']) test(`${at}: a tap right after getting dressed or coming home is not taken back`, async ({ page }) => {
    let late = 0; await open(page, at); await expect(card(page, 'home')).toHaveAttribute('aria-pressed', 'true'); await page.route('**/api/state', async r => { late++; await new Promise(f => setTimeout(f, 700)); await r.continue(); }); await dress(page); await expect(back(page)).toBeVisible();
    await card(page, 'smart').click(); await page.waitForTimeout(3000); expect(late, 'it was slow').toBeGreaterThan(0); await expect.soft(card(page, 'smart'), 'after getting dressed').toHaveAttribute('aria-pressed', 'true');
    await card(page, 'casual').click(); await goHome(page); await expect(card(page, 'home')).toHaveAccessibleName(/on now/); await card(page, 'sporty').click(); await page.waitForTimeout(3000); await expect.soft(card(page, 'sporty'), 'after coming home').toHaveAttribute('aria-pressed', 'true');
  });
});

test('a change on one device shows on the other by itself', async ({ page, dresser, browser }) => {
  await open(page, 'laundry'); const p2 = await another(browser, dresser); await open(p2, 'wardrobe');
  await dresser.call('PATCH', '/api/items/s1', { name: 'Tee from the other phone' }); await expect(p2.getByText('Tee from the other phone').first()).toBeVisible();
  await open(p2, 'today'); await open(page, 'today'); await dress(page); await expect(back(p2)).toBeVisible();
});

test('the clothes for at home are chosen once, and are on again after going out and back', async ({ page, dresser }) => {
  await open(page, 'today'); await shows(page, [SWEATS, TEE]); const d = page.getByRole('dialog'), pick = (n: string) => d.getByRole('button', { name: new RegExp('^' + n) });
  // another one in its place, one more, and one less
  await button(page, `${W.change} ${SWEATS}`).click(); await pick('Washed chinos').click(); await expect(d).toBeHidden(); await shows(page, ['Washed chinos', TEE]);
  await stage(page).getByRole('button', { name: W.add, exact: true }).click(); await expect(page.getByRole('dialog', { name: W.add })).toBeVisible(); await pick('Cable jumper').click(); await expect(d).toBeHidden(); await shows(page, ['Washed chinos', TEE, 'Cable jumper']);
  await button(page, `${W.change} ${TEE}`).click(); await d.getByRole('button', { name: W.takeOff }).click(); await expect(d).toBeHidden(); await shows(page, ['Washed chinos', 'Cable jumper']);
  const set = ['s16', 's8'], on = (s: State) => inside(s)?.ids.toSorted().join() === set.join(); await dresser.until(on); const s = await dresser.state(); expect(s.settings.homeSet.toSorted(), 'from now on, not only today').toEqual(set); expect(s.wearing, 'being at home is not going out').toBeNull();
  // outside one can look what waits at home
  await dress(page, 'sporty'); await dresser.until(s => s.wearing); await expect(back(page)).toBeVisible(); await card(page, 'home').click(); await shows(page, ['Washed chinos', 'Cable jumper']);
  await goHome(page); await expect(toast(page)).toContainText(W.atHome); await dresser.until(s => !s.wearing && on(s)); await shows(page, ['Washed chinos', 'Cable jumper']); await expect(card(page, 'home'), 'they are on, not only named').toHaveAccessibleName(/on now/); await page.reload(); await shows(page, ['Washed chinos', 'Cable jumper']);
});

test('what goes in the laundry at home makes room for a clean one of the same kind, and one Undo takes both back', async ({ page, dresser }) => {
  await open(page, 'today'); const total = (s: State, id: string) => s.items.find(i => i.id === id)!.total, was = await dresser.state(); await wash(page, TEE);
  const s = await dresser.until(s => s.items.find(i => i.id === 's24')!.status === 'basket' ? s : null), next = inside(s)!.ids.find(x => x !== 's23')!, tee = s.items.find(i => i.id === next)!; expect(inside(s)!.ids, 'the trousers stay on').toContain('s23'); expect(inside(s)!.ids).toHaveLength(2); expect(next).not.toBe('s24'); expect([tee.type, tee.status]).toEqual(['tee', 'ready']); expect(s.settings.homeSet.toSorted()).toEqual(['s23', next].sort()); await shows(page, [SWEATS, tee.name]);
  await undo(page); const u = await dresser.until(s => inside(s)?.ids.includes('s24') ? s : null); expect(u.items.find(i => i.id === 's24')!.status).toBe('ready'); expect(inside(u)!.ids.toSorted()).toEqual(['s23', 's24']); expect(u.settings.homeSet).toEqual(was.settings.homeSet); expect(total(u, next)).toBe(total(was, next)); await shows(page, [SWEATS, TEE]);
});

test('without a clean one it says where the piece is', async ({ page, dresser }) => {
  const tees = (await dresser.state()).items.filter(i => i.type === 'tee' && i.id !== 's24').map(i => i.id); await dresser.call('POST', '/api/laundry/basket', { ids: tees, on: true }); await open(page, 'today'); await wash(page, TEE); await dresser.until(s => s.items.find(i => i.id === 's24')!.status === 'basket');
  await shows(page, [SWEATS, TEE]); const tee = button(page, `${W.change} ${TEE}`), d = page.getByRole('dialog'); await expect(tee).toContainText(W.toBasket); await tee.click(); await expect(d).toBeVisible(); await expect(soil(d, TEE)).toHaveCount(0); await d.getByRole('button', { name: W.close }).click(); await button(page, `${W.change} ${SWEATS}`).click(); await expect(soil(d, SWEATS)).toBeVisible();
});

test.describe('nothing chosen for at home', () => {
  test.use({ begin: 'empty' });
  test('it asks once, and keeps the answer', async ({ page, dresser }) => {
    await dresser.call('PATCH', '/api/settings', { onboarded: true }); for (const [type, name] of [['tee', 'Soft tee'], ['sweats', 'Soft trousers']]) await dresser.call('POST', '/api/items', { type, name, hex: '#445566' });
    await open(page, 'today'); await expect(stage(page)).toContainText(W.askHome); await button(page, W.choose).click(); const d = page.getByRole('dialog', { name: W.atHome }); await expect(d.getByRole('button', { name: W.wear, exact: true }), 'nothing chosen yet').toBeDisabled(); for (const n of ['Soft tee', 'Soft trousers']) await d.getByRole('button', { name: new RegExp('^' + n) }).click();
    await d.getByRole('button', { name: W.wear, exact: true }).click(); await expect(d).toBeHidden(); await shows(page, ['Soft tee', 'Soft trousers']); expect((await dresser.state()).settings.homeSet).toHaveLength(2);
  });
});
