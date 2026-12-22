import { HOUR, dryHours, loadOf, upcoming } from '../../shared/logic.ts';
import { dues, loadsOf } from '../../web/src/ui/suggest.ts';
import type { State } from '../../shared/types.ts';
import { button, expect, open, piece, sound, test, toast, undo, W } from './test.ts';
const L = W.laundry, loads = (s: State) => loadsOf(s, dues(s, upcoming(s, 10))).map(l => l.w), /** The load one piece goes in: s2 is a black tee and washed with other dark things, s4 a white shirt. */
  withPiece = (s: State, id: string) => loads(s).find(w => w.items.some(i => i.id === id))!;

test('start a wash, and it moves on by the clock', async ({ page, dresser }) => {
  const { items: darks, name } = withPiece(await dresser.state(), 's2'), ids = darks.map(d => d.id); expect(darks.length).toBeGreaterThan(1); const main = page.locator('main#view');
  await open(page, 'laundry'); await expect(main.getByRole('list', { name: L.loads })).toContainText(name); await button(page, `${W.startWash}, ${name}`).click(); await expect(toast(page)).toBeVisible();
  await dresser.until(s => darks.every(d => s.items.find(i => i.id === d.id)!.status === 'washing')); await expect(button(main, `${W.clean}, ${name}`)).toBeVisible(); await expect(main).toContainText(/until \d\d:\d\d/i);
  await undo(page); await dresser.until(s => darks.every(d => s.items.find(i => i.id === d.id)!.status === 'basket')); await expect(button(page, `${W.startWash}, ${name}`)).toBeVisible();
  // started three hours ago: washed, now drying
  await dresser.call('POST', '/api/laundry/start', { ids, minutesAgo: 180 }); await expect(main).toContainText(/drying|dry /i); const wet = darks.find(d => d.type === 'jeans')!; // never in the dryer
  await open(page, 'item-' + wet.id); await expect(main).toContainText(/drying|dry /i);
  // and long enough ago that everything is dry: clean without anyone ticking it off
  const tee = darks.find(d => d.type === 'tee')!; await dresser.call('POST', '/api/laundry/basket', { ids, on: true }); await dresser.call('POST', '/api/laundry/start', { ids, minutesAgo: Math.min(1440, (dryHours(tee) + 3) * HOUR / 6e4) });
  await open(page, 'item-' + tee.id); await expect(main).toContainText(/clean/i); await expect(main).not.toContainText(/drying/i);
});

test('a wash that finished early is clean with one tap', async ({ page, dresser }) => {
  const { items, name } = withPiece(await dresser.state(), 's2'), ids = items.map(i => i.id); await dresser.call('POST', '/api/laundry/start', { ids }); await open(page, 'laundry'); await button(page, `${W.clean}, ${name}`).click();
  const s = await dresser.until(s => ids.every(id => s.items.find(i => i.id === id)!.status === 'ready') ? s : null); expect(s.items.filter(i => ids.includes(i.id)).every(i => i.wears === 0)).toBe(true);
});

test('put pieces in the laundry: one from the list of worn ones, two by picking, one out again', async ({ page, dresser }) => {
  const s0 = await dresser.state(), worn = s0.items.find(i => i.name === 'Zip-free hoodie')!; await open(page, 'laundry');
  const all = button(page, 'Show all'); if (await all.isVisible()) await all.click(); await expect(piece(page, 'Old washed tee'), 'what is on at home is not in the pile').toHaveCount(0); await piece(page, worn.name).getByRole('button', { name: W.piece.basket, exact: true }).click(); await dresser.until(s => s.items.find(i => i.id === worn.id)!.status === 'basket');
  await button(page, L.clothes).click(); const d = page.getByRole('dialog', { name: L.add }); await expect(d).toBeVisible(); await d.getByRole('button', { name: /^Merino crew/ }).click(); await d.getByRole('button', { name: /^Oxford shirt/ }).click(); await expect(d).toContainText('2 selected'); await d.getByRole('button', { name: new RegExp(`^${W.add}`) }).last().click(); await expect(d).toBeHidden();
  const two = s0.items.filter(i => ['Merino crew', 'Oxford shirt'].includes(i.name) && i.status === 'ready').map(i => i.id); const s1 = await dresser.until(s => two.filter(id => s.items.find(i => i.id === id)!.status === 'basket').length === 2 ? s : null), kind = withPiece(s1, worn.id).name;
  // a load opens on its pieces. One without a tick stays in the laundry, and can be taken out of it
  await page.getByRole('list', { name: L.loads }).getByRole('button', { name: new RegExp('^' + kind) }).first().click(); const load = page.getByRole('dialog', { name: kind }); await load.getByRole('checkbox', { name: worn.name }).click(); await load.getByRole('button', { name: `${W.remove} ${worn.name}` }).click(); await dresser.until(s => s.items.find(i => i.id === worn.id)!.status === 'ready');
});

test('two wash days tapped one right after the other are both kept, also on a slow connection', async ({ page, dresser }) => {
  await page.route('**/api/settings', async r => { await new Promise(f => setTimeout(f, 700)); await r.continue(); }); await open(page, 'laundry'); await button(page, L.settings).click(); const days = page.getByRole('group', { name: L.days }), pressed = days.getByRole('button', { pressed: true });
  await days.getByRole('button', { name: 'Monday' }).click(); await days.getByRole('button', { name: 'Thursday' }).click(); await page.waitForTimeout(2500); expect((await dresser.state()).settings.washDays).toEqual([1, 4]); await expect(pressed).toHaveCount(2);
});

test('wash days: several, one tap each, and a load says on which one', async ({ page, dresser }) => {
  expect(loadOf((await dresser.state()).items.find(i => i.id === 's4')!)).toBe('light'); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 'laundry'); await button(page, L.settings).click(); const d = page.getByRole('dialog', { name: L.settings }), days = d.getByRole('group', { name: L.days }); await expect(d).toContainText(L.anyDay); await expect(days.getByRole('button')).toHaveText(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  const soon = (n: number) => { const t = new Date(); t.setDate(t.getDate() + n); return t; }, on = [2, 5].map(soon), long = (t: Date) => t.toLocaleDateString('en-GB', { weekday: 'long' });
  for (const t of on) { await days.getByRole('button', { name: long(t) }).click(); await expect(days.getByRole('button', { name: long(t) })).toHaveAttribute('aria-pressed', 'true'); } await dresser.until(s => s.settings.washDays.join() === on.map(t => t.getDay()).sort().join()); await expect(days.getByRole('button', { pressed: true })).toHaveCount(2); await expect(d).not.toContainText(L.anyDay); expect(await sound(page, 'laundry settings')).toEqual([]);
  await d.getByRole('button', { name: W.close }).click(); const at = soon(4).setHours(19, 0, 0, 0); await dresser.call('POST', '/api/plans', { title: 'Concert', occ: 'smartcasual', at, ids: ['s4', 's17', 's19'] }); await expect(page.getByRole('list', { name: L.loads }).getByRole('listitem').filter({ hasText: withPiece(await dresser.state(), 's4').name })).toContainText(new RegExp(`wash ${on[0].toLocaleDateString('en-GB', { weekday: 'short' })} .*for Concert`, 'i'));
  await button(page, L.settings).click(); await days.getByRole('button', { name: long(on[0]) }).click(); await dresser.until(s => s.settings.washDays.length === 1);
});
