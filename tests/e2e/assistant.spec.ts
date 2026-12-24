import { leave, opener, openTalk, say, talk } from './assistant.ts';
import { button, expect, open, sound, test, W } from './test.ts';

test('one button on every page opens the sidebar, and it never listens by itself', async ({ page }) => {
  test.slow(); const wide = (page.viewportSize()?.width ?? 0) >= 1024; await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 'today'); await expect(page.locator('main#view').getByRole('textbox'), 'no box on the page').toHaveCount(0);
  for (const s of ['today', 'wardrobe', 'item-s7', 'laundry', 'plan', 'wardrobe-wanted', 'you']) {
    await open(page, s); await expect(opener(page), s).toHaveAttribute('aria-expanded', 'false'); await expect(talk(page)).toHaveCount(0); await opener(page).click(); await expect(talk(page)).toBeVisible(); await expect(talk(page).getByRole('textbox', { name: W.plan.message })).toBeFocused(); await expect(button(talk(page), 'Stop listening')).toHaveCount(0);
    // beside the page a second press closes it, over the page "Back" does
    if (wide) { await expect(opener(page)).toHaveAttribute('aria-expanded', 'true'); await opener(page).click(); await expect(talk(page)).toHaveCount(0); } else await leave(page); await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
  }
  await open(page, 'plan'); await page.getByRole('button', { name: W.plan.trip, exact: true }).click(); await expect(talk(page)).toBeVisible(); expect(await sound(page, 'the sidebar')).toEqual([]);
});
test('say what you wear at home, and take it back', async ({ page, dresser }) => {
  await open(page, 'today'); await say(page, "I'm wearing the dark grey sweatpants and the black heavyweight t-shirt at home"); const on = await dresser.until(s => s.day.findLast(o => o.home && !o.end && o.ids.includes('s2'))); expect(on.ids.toSorted()).toEqual(['s2', 's23']); expect((await dresser.state()).settings.homeSet.toSorted()).toEqual(['s2', 's23']);
  await expect(talk(page).locator('img').first(), 'what was understood is shown').toBeVisible(); await button(talk(page), W.undo).click(); await expect(talk(page)).toContainText(/undone/i); await dresser.until(s => !on.ids.every(x => s.settings.homeSet.includes(x)));
});
test('when several could be meant it shows them, and does nothing before the tap', async ({ page, dresser }) => {
  await open(page, 'today'); const all = (await dresser.state()).items.length; await say(page, 'I threw away the t-shirt'); const ask = talk(page).getByRole('group'); await expect(ask.getByRole('button').first()).toBeVisible(); expect(await ask.getByRole('button').count()).toBeGreaterThan(1); expect((await dresser.state()).items).toHaveLength(all);
  await page.reload(); await openTalk(page); await ask.getByRole('button').first().click(); await dresser.until(s => s.items.length === all - 1); await button(talk(page), W.undo).last().click(); await dresser.until(s => s.items.length === all); // the question is still there after a reload
  await say(page, 'delete the t-shirt'); await button(talk(page), W.plan.none).click(); await expect(ask).toHaveCount(0); expect((await dresser.state()).items).toHaveLength(all);
});
test('on the page of a garment "this" is that one', async ({ page, dresser }) => { await open(page, 'item-s7'); await openTalk(page); await say(page, 'this is a bit small now'); await dresser.until(s => s.items.find(i => i.id === 's7')?.tags.includes('too small')); await leave(page); await expect(page.locator('main#view')).toBeVisible(); });
test('the laundry by talking, and a plain word when nothing fits', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/laundry/basket', { ids: ['s7'], on: true }); await open(page, 'laundry'); const all = (await dresser.state()).items.length; await say(page, 'I threw away the pink gloves'); await expect(talk(page)).toContainText('Not found: “pink gloves”');
  // there is one scarf, and it is blue: it asks instead of throwing that one away
  await say(page, 'I threw away the pink scarf'); await expect(talk(page).getByRole('group').getByRole('button', { name: /Checked scarf/ })).toBeVisible(); expect((await dresser.state()).items).toHaveLength(all); await button(talk(page), W.plan.none).click(); await say(page, 'what am I wearing?'); await say(page, 'wash the darks'); expect((await dresser.state()).items.some(i => i.status === 'washing')).toBe(true);
});
test('the way back closes it on a phone', async ({ page }) => { test.skip((page.viewportSize()?.width ?? 0) >= 1024, 'it stands beside the page there'); await open(page, 'wardrobe'); await openTalk(page); await page.goBack(); await expect(talk(page)).toBeHidden(); await expect(page).toHaveURL(/#wardrobe/); });
