import type { Page } from '@playwright/test';
import { button, choose, expect, menu, open, test, undo, W } from './test.ts';

const cards = (p: Page) => p.locator('main#view a[href^="#item-"]'), search = (p: Page) => p.getByRole('searchbox', { name: W.search });
test('find something, open it, and come back to the same place', async ({ page, dresser }) => {
  const all = (await dresser.state()).items.length; await open(page, 'wardrobe'); await expect(cards(page)).toHaveCount(all); await search(page).fill('oatmeal'); await expect(cards(page)).toHaveCount(1); await cards(page).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cable jumper'); await page.goBack(); await expect(page).toHaveURL(/#wardrobe/); await expect(search(page)).toHaveValue('oatmeal'); await expect(cards(page)).toHaveCount(1);
  await search(page).fill('nothing like this'); await expect(cards(page)).toHaveCount(0); await button(page, 'Clear filters').click(); await expect(cards(page)).toHaveCount(all);
});

test('kinds, filters and sorting', async ({ page, dresser }) => {
  const s = await dresser.state(); await open(page, 'wardrobe'); const kind = page.getByRole('group', { name: 'Kind' });
  await kind.getByRole('button', { name: W.kinds.shoes }).click(); await expect(kind.getByRole('button', { name: W.kinds.shoes })).toHaveAttribute('aria-pressed', 'true'); await expect(cards(page)).toHaveCount(3); await kind.getByRole('button', { name: W.all, exact: true }).click();
  await menu(page, W.status, W.statuses.wash, 'menuitemcheckbox'); await page.keyboard.press('Escape'); await expect(cards(page)).toHaveCount(s.items.filter(i => i.status === 'basket').length); await button(page, W.clear).first().click(); await expect(cards(page)).toHaveCount(s.items.length);
  await choose(page, W.sort, W.sorts.most); await expect(cards(page).first()).toContainText([...s.items].sort((a, b) => b.total - a.total)[0].name);
});

test('change several at once, and undo', async ({ page, dresser }) => {
  await open(page, 'wardrobe'); await page.getByRole('button', { name: W.select, exact: true }).click(); const bar = page.getByRole('region', { name: W.selected }); await expect(bar).toBeVisible(); await expect(bar.getByRole('button', { name: W.piece.basket })).toBeDisabled();
  for (const n of [/^merino crew/i, /^zip-free hoodie/i]) await page.locator('main#view').getByRole('button', { name: n }).click(); await expect(bar).toContainText('2');
  const both = (st: string) => dresser.until(s => { const l = s.items.filter(i => /^(merino crew|zip-free hoodie)$/i.test(i.name)); return l.length === 2 && l.every(i => i.status === st); });
  await bar.getByRole('button', { name: W.piece.basket }).click(); await both('basket'); await expect(bar).toBeHidden(); await undo(page); await both('ready');
});
