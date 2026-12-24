import { dryOf, selectOf, settingText } from '../../shared/washing.ts';
import { upcoming, where } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import { dues, loadsOf } from '../../web/src/ui/suggest.ts';
import { button, expect, open, sound, test, W } from './test.ts';
const L = W.laundry, loads = (s: State) => loadsOf(s, dues(s, upcoming(s, 10))).map(l => l.w).filter(x => x.set);

test.describe('with a key', () => {
  test.use({ keys: true });
  test('from the model to what to select, on the phone and beside the machine', async ({ page, dresser }) => {
    test.slow(); await dresser.call('DELETE', '/api/machine'); await open(page, 'laundry'); await button(page, L.addMachine).click(); const d = page.getByRole('dialog');
    await d.getByLabel('Brand').fill('Norda'); await d.getByLabel('Model').fill('WX 840'); await d.getByRole('button', { name: 'Find manual' }).click(); await expect(d.getByRole('list', { name: L.programmes, exact: true })).toContainText('Easy Care', { timeout: 60_000 }); await expect(d.getByRole('list', { name: L.drying })).toContainText('Cupboard Dry');
    const m = (await dresser.state()).machine!; expect(m).toMatchObject({ state: 'ready', kg: 8, dryKg: 5, manual: { file: true, pages: 40 } }); expect(m.programmes.every(p => !p.unsure.length)).toBe(true);
    // a figure is corrected by hand
    await d.getByRole('button', { name: /^Wool/ }).click(); await expect(d.getByRole('link', { name: 'Manual, page 14' })).toHaveAttribute('href', '/api/machine/manual#page=14'); await d.getByLabel('Minutes').fill('55'); await d.getByRole('button', { name: W.save, exact: true }).click(); await dresser.until(s => s.machine!.programmes.find(p => p.name === 'Wool')!.minutes === 55); await expect(d.getByRole('list', { name: L.programmes, exact: true }), 'back in the list').toBeVisible(); await d.getByRole('button', { name: 'Close' }).click(); await expect(d).toBeHidden();
    const w = loads(await dresser.state()); expect(w.length).toBeGreaterThan(0); const rows = page.getByRole('list', { name: L.loads });
    for (const x of w) { const row = rows.getByRole('listitem').filter({ hasText: settingText(x) }).first(); await expect(row).toContainText(x.name); for (const t of dryOf(x)) await expect(row).toContainText(t); }
    await rows.getByRole('button', { name: new RegExp('^' + w[0].name) }).first().click(); const load = page.getByRole('dialog', { name: w[0].name }); await expect(load).toContainText(w[0].set!.programme.name); await expect(load).toContainText(`${w[0].set!.temp}°`); await expect(load).toContainText('Drawer II'); await load.getByRole('button', { name: 'Close' }).click();
    // the same on the wall, and the time of the programme counts
    await open(page, 'wall'); await button(page, /^Laundry \d/).click(); /* with its number: the clothes for at home have a Laundry button each */ for (const x of selectOf(w[0])) await expect(d).toContainText(x); await d.getByRole('button', { name: `${W.startWash}, ${w[0].name}` }).click();
    const run = await dresser.until(s => { const r = s.items.filter(i => i.status === 'washing' && w[0].items.some(x => x.id === i.id)); return r.length === w[0].items.length ? r : null; }); expect(run[0].washMin).toBe(w[0].set!.programme.minutes); expect(where(run[0]).until! - Date.now()).toBeLessThan((run[0].washMin! + 1) * 60_000);
  });
});
test('without a key the programmes are typed in, and closing leads back to the settings of the laundry', async ({ page, dresser }) => {
  await dresser.call('DELETE', '/api/machine'); await open(page, 'laundry'); await button(page, L.settings).click(); await button(page.getByRole('dialog', { name: L.settings }), L.addMachine).click(); const d = page.getByRole('dialog', { name: 'Washing machine' }); await d.getByLabel('Brand').fill('Norda'); await d.getByLabel('Model').fill('WX 840'); await d.getByRole('button', { name: W.save, exact: true }).click();
  const main = page.getByRole('dialog', { name: 'Norda WX 840' }), form = page.getByRole('dialog', { name: 'Programme' }); await main.getByRole('button', { name: 'Add programme' }).click();
  await form.getByLabel('Name').fill('Cottons'); await form.getByRole('button', { name: 'Cotton', exact: true }).click(); await form.getByRole('button', { name: 'Darks', exact: true }).click(); for (const t of ['Cold', '30°', '40°']) await form.getByRole('button', { name: t, exact: true }).click(); await form.getByLabel('Load, kg').fill('7'); await form.getByRole('button', { name: W.save, exact: true }).click();
  await dresser.until(s => s.machine?.programmes.length === 1); await expect(main.getByRole('list', { name: L.programmes, exact: true })).toContainText('Up to 40°');
  // and one that dries, for the same machine
  await main.getByRole('button', { name: 'Add programme' }).click(); await form.getByLabel('Name').fill('Low Dry'); await form.getByRole('combobox', { name: 'Does' }).click(); await page.getByRole('option', { name: 'Dry', exact: true }).click(); await form.getByRole('button', { name: 'Cotton', exact: true }).click(); await form.getByRole('button', { name: 'Low', exact: true }).click(); await form.getByLabel('Minutes').fill('70'); await form.getByRole('button', { name: W.save, exact: true }).click();
  await dresser.until(s => s.settings.dryer && s.settings.dries?.length === 1); await expect(main.getByRole('list', { name: L.drying })).toContainText('Low heat');
  await main.getByRole('button', { name: W.close }).click(); await expect(page.getByRole('dialog', { name: L.settings })).toContainText('Norda WX 840'); await expect(page.getByRole('switch', { name: L.dryer })).toBeChecked(); await page.getByRole('dialog', { name: L.settings }).getByRole('button', { name: W.close }).click(); expect(new URL(page.url()).hash).toBe('#laundry');
  await expect(page.getByRole('list', { name: L.loads })).toContainText('Cottons · 30°'); await expect(page.getByRole('list', { name: L.loads })).toContainText('Then Low Dry · 1 h 10');
});
test('the example machine shows every step, and leaves with the sample wardrobe', async ({ page, dresser }) => {
  const s = await dresser.state(), w = loads(s).find(x => x.items.some(i => i.id === 's4'))! /* the white shirt with the stain */; expect(s.machine!.sample).toBe(true); expect(w.set!.programme.by).toBe('example'); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 'laundry'); await expect(button(page, L.addMachine)).toHaveCount(0); const row = page.getByRole('list', { name: L.loads }).getByRole('listitem').filter({ hasText: settingText(w) }).filter({ hasText: w.name }); await expect(row).toHaveCount(1); expect(settingText(w)).toMatch(/ · \d+° · \d+ rpm · /); expect(dryOf(w).length).toBeGreaterThan(0); for (const t of dryOf(w)) await expect(row).toContainText(t);
  await row.getByRole('button', { name: new RegExp('^' + w.name) }).click(); const d = page.getByRole('dialog', { name: w.name }); await expect(d.getByRole('heading', { level: 3 })).toHaveText([/^Put in/, 'Prepare', /^Detergent/, 'Select', 'Dry', 'Iron']); await expect(d).toContainText('Treat stain'); await expect(d.getByRole('checkbox')).toHaveCount(w.items.length); expect(await sound(page, 'a load')).toEqual([]); await d.getByRole('button', { name: W.close }).click();
  await button(page, L.settings).click(); await expect(page.getByRole('dialog', { name: L.settings })).toContainText('In the washing machine'); await dresser.call('DELETE', '/api/sample'); expect((await dresser.state()).machine).toBeUndefined();
});
