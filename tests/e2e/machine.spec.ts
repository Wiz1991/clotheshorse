import { selectOf, type Wash } from '../../shared/washing.ts';
import { upcoming, where } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { findDeadlines, sortIntoLoads } from '../../web/src/features/laundry/loads.ts';
import { button, expect, toLaundry, open, openLoad as openByName, sound, test, W } from './test.ts';
import type { Page } from '@playwright/test';
const L = W.laundry, loads = (s: State) => sortIntoLoads(s, findDeadlines(s, upcoming(s, 10))).map(l => l.w).filter(x => x.set);
const openLoad = (page: Page, w: Wash) => openByName(page, w.name);
/** What is open: beside the list on a laptop, in it on a phone. */
const panel = (page: Page, w: Wash) => page.getByRole('region', { name: w.name, exact: true }).or(page.getByRole('list', { name: L.loads }).getByRole('listitem').filter({ has: page.locator('[aria-expanded=true]') })).first();

test.describe('with a key', () => {
  test.use({ keys: true });
  test('from the model to what to select, on the phone and beside the machine', async ({ page, dresser }) => {
    test.slow(); await dresser.call('DELETE', '/api/machine'); await open(page, 'laundry'); await page.getByRole('link', { name: L.addMachine }).click(); const d = page.locator('main#view'), form = page.getByRole('dialog');
    await d.getByLabel('Brand').fill('Norda'); await d.getByLabel('Model').fill('WX 840'); await d.getByRole('button', { name: 'Find manual' }).click(); await expect(d.getByRole('list', { name: L.programmes, exact: true })).toContainText('Easy Care', { timeout: 60_000 }); await expect(d.getByRole('list', { name: L.drying })).toContainText('Cupboard Dry');
    const m = (await dresser.state()).machine!; expect(m).toMatchObject({ state: 'ready', kg: 8, dryKg: 5, manual: { file: true, pages: 40 } }); expect(m.programmes.every(p => !p.unsure.length)).toBe(true);
    // a figure is corrected by hand
    await d.getByRole('button', { name: /^Wool/ }).click(); await expect(form.getByRole('link', { name: 'Manual, page 14' })).toHaveAttribute('href', '/api/machine/manual#page=14'); await form.getByLabel('Minutes').fill('55'); await form.getByRole('button', { name: W.save, exact: true }).click(); await dresser.until(s => s.machine!.programmes.find(p => p.name === 'Wool')!.minutes === 55); await expect(d.getByRole('list', { name: L.programmes, exact: true }), 'back in the list').toBeVisible(); await expect(form).toBeHidden(); await open(page, 'laundry'); await page.reload(); /* without the message on top */
    const w = loads(await dresser.state()); expect(w.length).toBeGreaterThan(0); const rows = page.getByRole('list', { name: L.loads });
    for (const x of w) { await openLoad(page, x); const load = panel(page, x); await expect(load).toContainText(x.set!.programme.name); await expect(load).toContainText(`${x.set!.temp}°`); for (const turn of x.tumble) if (turn.programme) await expect(load).toContainText(turn.programme.name); }
    await expect(rows).toContainText(w[0].name); await openLoad(page, w[0]); await expect(panel(page, w[0])).toContainText('drawer II');
    // the same on the wall, and the time of the programme counts
    await open(page, 'wall'); await button(page, /^Laundry \d/).click(); /* with its number: the clothes for at home have a Laundry button each */ for (const x of selectOf(w[0])) await expect(form).toContainText(x); await form.getByRole('button', { name: `${W.startWash}, ${w[0].name}` }).click();
    const run = await dresser.until(s => { const r = s.items.filter(i => i.status === 'washing' && w[0].items.some(x => x.id === i.id)); return r.length === w[0].items.length ? r : null; }); expect(run[0].washMin).toBe(w[0].set!.programme.minutes); expect(where(run[0]).until! - Date.now()).toBeLessThan((run[0].washMin! + 1) * 60_000);
  });
});
test('without a key the programmes are typed in, and the way back leads to the laundry', async ({ page, dresser }) => {
  await dresser.call('DELETE', '/api/machine'); await open(page, 'laundry-settings'); const d = page.locator('main#view'); await d.getByLabel('Brand').fill('Norda'); await d.getByLabel('Model').fill('WX 840'); await d.getByRole('button', { name: W.save, exact: true }).click();
  const main = d, form = page.getByRole('dialog', { name: 'Programme' }); await main.getByRole('button', { name: 'Add programme' }).click();
  await form.getByLabel('Name').fill('Cottons'); await form.getByRole('button', { name: 'Cotton', exact: true }).click(); await form.getByRole('button', { name: 'Darks', exact: true }).click(); for (const t of ['Cold', '30°', '40°']) await form.getByRole('button', { name: t, exact: true }).click(); await form.getByLabel('Load, kg').fill('7'); await form.getByRole('button', { name: W.save, exact: true }).click();
  await dresser.until(s => s.machine?.programmes.length === 1); await expect(main.getByRole('list', { name: L.programmes, exact: true })).toContainText('Up to 40°');
  // and one that dries, for the same machine
  await main.getByRole('button', { name: 'Add programme' }).click(); await form.getByLabel('Name').fill('Low Dry'); await form.getByRole('combobox', { name: 'Does' }).click(); await page.getByRole('option', { name: 'Dry', exact: true }).click(); await form.getByRole('button', { name: 'Cotton', exact: true }).click(); await form.getByRole('button', { name: 'Low', exact: true }).click(); await form.getByLabel('Minutes').fill('70'); await form.getByRole('button', { name: W.save, exact: true }).click();
  await dresser.until(s => s.settings.dryer && s.settings.dries?.length === 1); await expect(main.getByRole('list', { name: L.drying })).toContainText('Low heat');
  await expect(main).toContainText('Norda WX 840'); await expect(page.getByRole('switch', { name: L.dryer })).toBeChecked(); await toLaundry(page); await expect(page).toHaveURL(/#laundry$/);
  const dark = loads(await dresser.state()).find(x => x.set!.programme.name === 'Cottons' && x.tumble.length)!; await openLoad(page, dark); await expect(panel(page, dark)).toContainText('Cottons'); await expect(panel(page, dark)).toContainText('Low Dry, 1 h 10');
});
test('the example machine shows every step, and leaves with the sample wardrobe', async ({ page, dresser }) => {
  const s = await dresser.state(), w = loads(s).find(x => x.items.some(i => i.id === 's4'))! /* the white shirt with the stain */; expect(s.machine!.sample).toBe(true); expect(w.set!.programme.by).toBe('example'); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 'laundry'); await expect(page.getByRole('link', { name: L.addMachine })).toHaveCount(0); await openLoad(page, w);
  const load = panel(page, w); for (const name of ['Programme', 'Temperature', 'Spin', 'Time', 'Detergent', 'Weight']) await expect(load.getByRole('term').filter({ hasText: new RegExp(`^${name}$`) })).toHaveCount(1); await expect(load).toContainText(/treat stain/i); await expect(load.getByRole('button', { name: new RegExp(`^${L.leaveOut} `) })).toHaveCount(w.items.length); expect(await sound(page, 'a load')).toEqual([]);
  await open(page, 'laundry-settings'); await expect(page.locator('main#view')).toContainText('Built in'); await dresser.call('DELETE', '/api/sample'); expect((await dresser.state()).machine).toBeUndefined();
});
