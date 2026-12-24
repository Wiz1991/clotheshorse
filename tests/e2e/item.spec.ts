import type { Page } from '@playwright/test';
import { button, dress, expect, menu, open, soil, test, toast, undo, W } from './test.ts';
import { file, form, garment, label } from './pictures.ts';

const section = (p: Page, name: string) => p.getByRole('region', { name, exact: true });
const editing = async (p: Page, id: string) => { await open(p, 'item-' + id); await p.getByRole('link', { name: W.edit, exact: true }).click(); const form = p.getByRole('form', { name: W.edit }); await expect(form).toBeVisible(); return form; };
const tell = (p: Page, name: string) => p.getByRole('group', { name: W.actions }).getByRole('button', { name, exact: true });

test('wear it, put it in the laundry, wash it, have it back clean', async ({ page, dresser }) => {
  const st = (want: string) => dresser.until(s => s.items.find(i => i.id === 's7')!.status === want), was = (await dresser.state()).items.find(i => i.id === 's7')!;
  // at home it joins what is on there, and stays on
  await open(page, 'item-s7'); await tell(page, W.wearToday).click(); const at = await dresser.until(s => s.day.find(o => o.home && !o.end && o.ids.includes('s7'))); expect(at.ids.toSorted()).toEqual(['s23', 's24', 's7']); expect((await dresser.state()).wearing).toBeNull(); await expect(soil(page, was.name)).toBeVisible(); await expect(page.locator('main#view')).toContainText(W.wearing);
  await soil(page, was.name).click(); await st('basket'); expect((await dresser.state()).items.find(i => i.id === 's7')!.total).toBe(was.total + 1);
  await tell(page, W.startWash).click(); await st('washing'); await tell(page, W.clean).click(); await st('ready'); expect((await dresser.state()).items.find(i => i.id === 's7')!.wears).toBe(0);
  await tell(page, W.toBasket).click(); await st('basket'); await undo(page); await st('ready');
});

test('outside it goes on over what is worn, and into its place', async ({ page, dresser }) => {
  await open(page, 'today'); await dress(page, 'smart'); const was = await dresser.until(s => s.wearing), shoes = ['s18', 's19', 's20'], other = shoes.find(x => !was.ids.includes(x))!; expect(was.ids.filter(x => shoes.includes(x))).toHaveLength(1);
  await open(page, 'item-' + other); await tell(page, W.wearToday).click(); const now = await dresser.until(s => s.wearing?.ids.includes(other) ? s.wearing : null); expect(now.ids.filter(x => shoes.includes(x)), 'one pair of shoes').toEqual([other]); expect(now.ids).toHaveLength(was.ids.length); expect(now.occ).toBe('smart');
});

test('what it goes with opens as an outfit, which can be saved', async ({ page, dresser }) => {
  await open(page, 'item-s7'); const before = await dresser.state(), rows = section(page, W.goesWith).getByRole('button'); await expect(rows.first()).toBeVisible(); expect(await rows.count()).toBeLessThanOrEqual(4);
  await rows.first().click(); await expect(page.getByRole('link', { name: 'Merino crew' })).toBeVisible(); const now = await dresser.state(); expect([now.wearing, now.plans.length], 'looking changes nothing').toEqual([null, before.plans.length]);
  await button(page, W.saveOutfit).click(); const box = page.getByRole('dialog').getByRole('textbox', { name: 'Name' }); await box.fill('Navy day'); await box.press('Enter'); const kept = await dresser.until(s => s.outfits.find(o => o.name === 'Navy day')); expect(kept.ids).toContain('s7'); await expect(button(page, W.saved)).toBeDisabled();
});

test('its styles and its description are written in the form, and the page follows', async ({ page, dresser }) => {
  const sheet = await editing(page, 's7'); await sheet.getByRole('button', { name: W.more, exact: true }).click(); const styles = sheet.getByRole('group', { name: W.itemStyles }), one = (k: keyof typeof W.style) => styles.getByRole('button', { name: W.style[k], exact: true });
  await expect(styles.getByRole('button')).toHaveText(Object.values(W.style)); await expect(one('smart')).toHaveAttribute('aria-pressed', 'true'); await expect(one('street')).toHaveAttribute('aria-pressed', 'false'); for (const k of ['smart', 'casual', 'street'] as const) await one(k).click(); await expect(sheet.getByText(/formality|dressiness/i)).toHaveCount(0);
  await sheet.getByLabel(W.description).fill('Fine knit, close at the neck'); await sheet.getByRole('button', { name: W.save }).click(); await expect(sheet).toBeHidden(); const i = await dresser.until(s => s.items.find(i => i.id === 's7' && i.look)); expect(i.styles).toEqual(['street', 'smartcasual']); await expect(page.locator('main#view')).toContainText('Fine knit, close at the neck');
});

test('correct the details of an item, and undo', async ({ page, dresser }) => {
  const sheet = await editing(page, 's7');
  await sheet.getByLabel(/^name/i).first().fill('Favourite navy jumper'); await sheet.getByLabel(/^size/i).first().fill('L'); await sheet.getByRole('button', { name: W.save }).click(); await expect(sheet).toBeHidden();
  await dresser.until(s => s.items.some(i => i.name === 'Favourite navy jumper' && i.size === 'L')); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Favourite navy jumper');
  await undo(page); await dresser.until(s => s.items.some(i => i.id === 's7' && i.name === 'Merino crew' && i.size === 'M'));
});

test('tag it, write a note, and find it by the tag', async ({ page, dresser }) => {
  await open(page, 'item-s8'); const part = page.locator('main#view'), box = part.getByLabel(W.addTag); await box.fill('ski trip'); await box.press('Enter');
  await dresser.until(s => s.items.find(i => i.id === 's8')!.tags.includes('ski trip')); await part.getByLabel(W.notesBox, { exact: true }).fill('Left cuff mended'); await part.getByLabel(W.notesBox, { exact: true }).blur(); await dresser.until(s => s.items.find(i => i.id === 's8')!.notes === 'Left cuff mended');
  await open(page, 'wardrobe'); await page.getByRole('searchbox', { name: W.search }).fill('ski trip'); await expect(page.locator('main#view [data-id]')).toHaveCount(1);
  await open(page, 'item-s8'); await page.getByRole('button', { name: `${W.remove} ski trip` }).click(); await dresser.until(s => !s.items.find(i => i.id === 's8')!.tags.length);
});

test('two tags typed one right after the other are both kept, also on a slow connection', async ({ page, dresser }) => {
  await page.route('**/api/items/s8', async r => { await new Promise(f => setTimeout(f, 700)); await r.continue(); }); await open(page, 'item-s8'); const part = page.locator('main#view'), box = part.getByLabel(W.addTag); for (const t of ['ski trip', 'mended']) { await box.fill(t); await box.press('Enter'); }
  await dresser.until(s => s.items.find(i => i.id === 's8')!.tags.includes('mended')); await page.waitForTimeout(1500); /* nothing older arrives after it */ expect((await dresser.state()).items.find(i => i.id === 's8')!.tags).toEqual(['ski trip', 'mended']); for (const t of ['ski trip', 'mended']) await expect(part.getByRole('button', { name: `${W.remove} ${t}` })).toBeVisible();
});

test('change where it goes after wearing', async ({ page, dresser }) => { await open(page, 'item-s7'); await button(section(page, W.care), W.toLaundry).click(); await dresser.until(s => s.items.find(i => i.id === 's7')!.after === 'laundry'); });

test('duplicate it, lend it out, look for another one, delete it', async ({ page, dresser }) => {
  const it = (s: any) => s.items.find((i: any) => i.id === 's7'), all = (await dresser.state()).items.length; await open(page, 'item-s7'); await menu(page, W.more, W.away); await dresser.until(s => it(s).status === 'away'); await tell(page, W.back).click(); await dresser.until(s => it(s).status === 'ready');
  await menu(page, W.more, W.replace); await dresser.until(s => it(s).tags.includes('replace')); await menu(page, W.more, W.duplicate); await dresser.until(s => s.items.length === all + 1); await expect(page).not.toHaveURL(/#item-s7$/);
  await open(page, 'item-s7'); await menu(page, W.more, W.delete); await dresser.until(s => !it(s)); await expect(page).toHaveURL(/#wardrobe/); await toast(page).getByRole('button', { name: W.undo }).click(); await dresser.until(s => it(s));
});

test('the original photo stays available beside the picture that is shown', async ({ page, dresser }) => {
  const m = await dresser.call('POST', '/api/media', await form(garment(), { kind: 'front' })); await dresser.call('PATCH', '/api/items/s1', { photos: { front: m.data.id } });
  await open(page, 'item-s1'); const img = page.locator(`main#view img[src*="${m.data.id}"]`).first(); await expect(img).toBeVisible(); expect(await img.evaluate((e: HTMLImageElement) => e.decode().then(() => e.naturalWidth))).toBeGreaterThan(100);
});

test('the care label is read on the server for an item that is already there', async ({ page, dresser }) => {
  test.slow(); await dresser.call('PATCH', '/api/items/s1', { comp: [], care: null }); await open(page, 'item-s1'); await section(page, W.care).locator('input[type=file]').first().setInputFiles(await file('label', label()));
  const i = await dresser.until(s => s.items.find(i => i.id === 's1' && i.photos.label && i.comp.length), 60_000); expect(i.comp).toEqual([{ fibre: 'cotton', pct: 80 }, { fibre: 'polyamide', pct: 20 }]); expect(i.src.comp).toBe('label'); expect(i.care).toMatchObject({ wash: 'machine', tumble: false, bleach: false });
  await expect(section(page, W.care)).toContainText(/cotton\s*80\s*%/i);
});
