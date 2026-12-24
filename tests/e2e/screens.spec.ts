// Every screen, on every size, in light and dark: nothing sticks out, nothing too small to tap, nothing a screen reader trips over, no errors.
import { mkdirSync } from 'node:fs';
import { another, button, card, expect, goHome, open, sound, test, W } from './test.ts';
const SCREENS = ['today', 'wardrobe', 'item-s1', 'item-s4', 'add', 'laundry', 'plan', 'trip-sample-t1', 'wardrobe-wanted', 'you', 'you-size', 'you-style', 'you-photos', 'you-general', 'you-connections', 'you-tablet', 'you-account', 'tryon', 'wall'];
const shots = 'test-results/screens'; mkdirSync(shots, { recursive: true });
for (const scheme of ['light', 'dark'] as const) for (const [n, group] of [SCREENS.slice(0, 9), SCREENS.slice(9)].entries()) test(`${scheme} ${n + 1}: ${group.join(', ')}`, async ({ page }, info) => {
  test.slow(); await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); const bad: string[] = [];
  for (const s of group) { await open(page, s); await page.waitForTimeout(350); await page.screenshot({ path: `${shots}/${info.project.name}-${s}-${scheme}.png`, fullPage: true }); bad.push(...await sound(page, s)); }
  expect(bad).toEqual([]);
});
test('choosing what to wear, on Today and on the wall', async ({ page }, info) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' }); const bad: string[] = [], d = page.getByRole('dialog'), look = async (name: string) => { await page.waitForTimeout(350); await page.screenshot({ path: `${shots}/${info.project.name}-${name.replaceAll(' ', '-')}.png`, fullPage: true }); bad.push(...await sound(page, name)); };
  for (const s of ['today', 'wall']) {
    await open(page, s); await button(page, `${W.change} Old washed tee`).click(); await expect(d).toBeVisible(); await look(s + ' sheet for home'); await d.getByRole('button', { name: W.close }).click(); await expect(d).toBeHidden();
    await card(page, 'smartcasual').click(); await expect(button(page, W.wearThis)).toBeVisible(); await look(s + ' outfit'); await button(page, W.wearThis).click(); await expect(button(page, W.backHome)).toBeVisible(); await look(s + ' outside'); await button(page, W.backHome).click(); await expect(d).toBeVisible(); await look(s + ' coming home'); await d.getByRole('button', { name: W.close }).click(); await expect(d).toBeHidden();
    await card(page, 'home').click(); await expect(button(page, `${W.change} Old washed tee`)).toBeVisible(); await look(s + ' home seen from outside'); await goHome(page); await expect(button(page, W.backHome)).toHaveCount(0);
  }
  expect(bad).toEqual([]);
});
test('the sign-in and first screens', async ({ page, browser, dresser }, info) => {
  const p = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false }); await p.goto('/'); await expect(p.getByRole('button', { name: /tablet/i })).toBeVisible(); const bad = await sound(p, 'sign in'); await p.getByRole('button', { name: /tablet/i }).click(); bad.push(...await sound(p, 'connect a tablet')); await p.context().close(); expect(bad).toEqual([]); void page;
});
test.describe('an empty wardrobe', () => {
  test.use({ begin: 'empty' });
  test('welcome and empty screens', async ({ page }, info) => { test.slow(); const bad: string[] = []; await page.emulateMedia({ reducedMotion: 'reduce' }); for (const s of ['today', 'wardrobe', 'laundry', 'plan', 'wardrobe-wanted', 'you', 'you-size', 'you-photos', 'tryon']) { await open(page, s); await page.waitForTimeout(250); await page.screenshot({ path: `${shots}/${info.project.name}-${s}-empty.png`, fullPage: true }); bad.push(...await sound(page, s + ' (empty)')); } expect(bad).toEqual([]); });
});
