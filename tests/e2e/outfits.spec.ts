import type { Page } from '@playwright/test';
import { button, dress, expect, open, test, undo, W } from './test.ts';

/** Beside the list on a laptop, in a sheet on a phone. */
const show = async (page: Page, name: string) => { await open(page, 'wardrobe-outfits'); await page.locator('main#view').getByRole('button', { name: new RegExp('^' + name) }).click(); await expect(page.getByRole('heading', { name, exact: true })).toBeVisible(); };

test('wear a saved outfit', async ({ page, dresser }) => {
  const saved = (await dresser.state()).outfits.find(o => o.name === 'Office')!; await show(page, 'Office'); await button(page, W.wearToday).click();
  const on = await dresser.until(s => s.wearing); expect(on.ids.toSorted()).toEqual(saved.ids.toSorted());
});

test('an outfit with a piece in the laundry says which, and is not offered to wear', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/laundry/basket', { ids: ['s7', 's8', 's10', 's5'], on: true }); const s = await dresser.state(), dirty = s.items.filter(i => i.status !== 'ready').map(i => i.id), o = s.outfits.find(o => o.ids.some(id => dirty.includes(id)))!;
  await open(page, 'wardrobe-outfits'); await expect(page.locator('main#view').getByRole('button', { name: new RegExp('^' + o.name) })).toContainText(/in laundry/i); await show(page, o.name); await expect(button(page, W.wearToday)).toHaveCount(0);
});

test('rename one, delete it, and take that back', async ({ page, dresser }) => {
  await show(page, 'Dinner'); await button(page, W.rename).click(); const box = page.getByRole('dialog').getByRole('textbox', { name: 'Name' }); await box.fill('Late dinner'); await box.press('Enter'); await dresser.until(s => s.outfits.find(o => o.name === 'Late dinner'));
  await button(page, W.delete).click(); await dresser.until(s => !s.outfits.some(o => o.name === 'Late dinner')); await undo(page); await dresser.until(s => s.outfits.some(o => o.name === 'Late dinner'));
});

test('save what is worn today', async ({ page, dresser }) => {
  await open(page, 'today'); await dress(page); const on = await dresser.until(s => s.wearing); await button(page, W.saveOutfit).click(); const box = page.getByRole('dialog').getByRole('textbox', { name: 'Name' }); await box.fill('Thursday'); await box.press('Enter');
  const o = await dresser.until(s => s.outfits.find(o => o.name === 'Thursday')); expect(o.ids.toSorted()).toEqual(on.ids.toSorted());
});
