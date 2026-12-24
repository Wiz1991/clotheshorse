import { zoneAt } from './dresser.ts';
import type { Page } from '@playwright/test';
import { another, button, card, dress, expect, goHome, open, openTablet, outs, test, undo, W } from './test.ts';

const names = (p: Page) => p.getByRole('button', { name: new RegExp(`^${W.change} `) }).evaluateAll(l => l.map(b => b.getAttribute('aria-label')!.replace(/^\S+ /, '')));

test('pair the tablet on the wall, use it, and take its access away', async ({ page, dresser, browser }, info) => {
  test.slow(); await open(page, 'you-tablet'); await button(page, W.setup.tablet).click(); const d = page.getByRole('dialog'); await expect(d).toContainText(/\d{3} \d{3}/); const code = /\d{3} \d{3}/.exec(await d.innerText())![0];
  const t = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false, viewport: { width: 810, height: 1080 } }), bad: string[] = []; t.on('pageerror', e => bad.push(e.message));
  await t.goto('/'); await button(t, W.login.tablet).click(); await t.getByRole('textbox', { name: W.login.pairCode }).fill(code.replace(/\s/g, '')); await button(t, W.login.connect).click();
  // the phone or laptop that made the code sees it arrive
  await expect(page.getByRole('dialog', { name: 'Tablet connected' })).toBeVisible(); await page.getByRole('dialog').getByRole('textbox', { name: 'Name' }).fill('Hallway'); await page.getByRole('dialog').getByRole('button', { name: W.done }).click(); await dresser.until(s => s.tablets[0]?.name === 'Hallway');
  // it only ever sees the wall
  await expect(card(t, 'casual')).toBeVisible(); await t.goto('/#you-account'); await expect(card(t, 'casual')).toBeVisible(); await expect(t.getByRole('navigation', { name: W.main })).toHaveCount(0); await expect(button(t, W.setup.signOut)).toHaveCount(0);
  await dress(t); const w = await dresser.until(s => s.wearing); expect(w.ids.length).toBeGreaterThan(2);
  await goHome(t); await dresser.until(s => !s.wearing); await expect(card(t, 'casual')).toBeVisible();
  // what it may not do, whatever is sent from it
  const cookie = (await t.context().cookies()).find(c => c.name === 'dresser_wall')!; const as = (m: string, u: string, b?: unknown) => dresser.call(m, u, b, 'dresser_wall=' + cookie.value).then(() => 200, e => e.status);
  for (const [m, u, b] of [['DELETE', '/api/items/s1'], ['PATCH', '/api/items/s1', { name: 'x' }], ['PATCH', '/api/settings', { name: 'x' }], ['GET', '/api/export'], ['GET', '/api/secrets'], ['POST', '/api/tablets/code'], ['POST', '/api/google/mail'], ['DELETE', '/api/google/calendar'], ['DELETE', '/api/sample']] as const) expect(await as(m, u, b), `${m} ${u}`).toBe(403);
  const seen = await dresser.call('GET', '/api/state', undefined, 'dresser_wall=' + cookie.value); expect(seen.role).toBe('tablet'); expect(seen.settings.body).toEqual({}); expect(seen.bodyPhotos).toEqual([]); expect(seen.tryons).toEqual([]);
  // taken away from the settings
  await button(page, `${W.remove} Hallway`).click(); await dresser.until(s => !s.tablets.length); expect(await as('GET', '/api/state')).toBe(401); await expect(button(t, W.login.connect).or(button(t, W.login.tablet)).first(), 'by itself').toBeVisible(); expect(bad).toEqual([]);
});

test('turn the device in hand into the tablet, and leave it again', async ({ page, dresser, problems }) => {
  // Settings is still open while this becomes the tablet: what it asks for on the way is refused, once signed out and then as a tablet
  problems.allow(/\b401\b/, /\b403\b.*\/api\/(secrets|system)$/); await open(page, 'you-tablet'); await button(page, W.setup.here).click(); const d = page.getByRole('dialog'); await d.getByRole('textbox', { name: 'Name' }).fill('Bathroom'); await d.getByRole('button', { name: 'Use as tablet' }).click();
  await expect(card(page, 'casual')).toBeVisible(); await expect(page.getByRole('navigation', { name: W.main })).toHaveCount(0); expect((await page.context().cookies()).map(c => c.name)).toEqual(['dresser_wall']); await dresser.setUp(); expect((await dresser.state()).tablets.map(t => t.name)).toEqual(['Bathroom']);
  await (await openTablet(page)).getByRole('button', { name: W.people.leave }).click(); await page.getByRole('dialog', { name: W.people.leave }).getByRole('button', { name: 'Leave', exact: true }).click();
  // it asks for the code of a tablet first; the way back to being somebody's own is one tap further
  await expect(page.getByRole('textbox', { name: W.login.pairCode })).toBeVisible(); await button(page, W.back).click(); await expect(page.getByText(W.login.none)).toBeVisible(); expect(await page.context().cookies(), 'nothing is left of the tablet').toEqual([]);
});

test('from the wall: swap a piece, and start and finish a wash', async ({ page, dresser }) => {
  await open(page, 'wall'); await card(page, 'casual').click(); await expect(button(page, W.wearThis)).toBeVisible(); const swap = page.getByRole('button', { name: new RegExp(`^${W.change} `) }).nth(1); await expect(swap).toBeVisible(); const was = (await swap.getAttribute('aria-label'))!; await swap.click(); const d = page.getByRole('dialog'); await d.locator('button:has(img):not([aria-pressed=true]):not([disabled])').first().click(); await expect(d).toBeHidden(); await expect(page.getByRole('button', { name: was, exact: true })).toHaveCount(0);
  await button(page, /^Laundry \d/).click(); const n = (await dresser.state()).items.filter(i => i.status === 'washing').length; await d.getByRole('button', { name: W.startWash }).first().click(); await dresser.until(s => s.items.filter(i => i.status === 'washing').length > n); await expect(d.getByRole('button', { name: new RegExp(`^${W.clean}, `) }).first()).toBeVisible(); await d.getByRole('button', { name: new RegExp(`^${W.clean}, `) }).first().click(); await dresser.until(s => !s.items.some(i => i.status === 'washing'));
});

test('from the wall: a style, a different outfit, out, something else, and home again', async ({ page, dresser }) => {
  await open(page, 'wall'); const h = page.getByRole('heading', { level: 1 }), wear = button(page, W.wearThis), home = ['Loopback sweatpants', 'Old washed tee'], all = async () => (await names(page)).sort();
  await expect(card(page, 'home')).toHaveAttribute('aria-pressed', 'true'); await expect.poll(all).toEqual(home); await expect(wear, 'no outfit before a tap').toHaveCount(0); await card(page, 'street').click(); await expect(h).toHaveText(W.style.street); await expect(wear).toBeVisible(); const first = await all(); expect(first.length).toBeGreaterThan(2); await button(page, W.another).click(); await expect.poll(all).not.toEqual(first);
  await card(page, 'home').click(); await expect.poll(all).toEqual(home); expect((await dresser.state()).wearing).toBeNull(); await dress(page, 'street'); const one = await dresser.until(s => s.wearing); expect(one.occ).toBe('street'); await expect(h).toHaveText(W.style.street); await expect(card(page, 'street')).toHaveAccessibleName(/on now/); await expect(wear).toHaveCount(0);
  await dress(page, 'smart'); await dresser.until(s => s.wearing?.occ === 'smart'); expect(outs(await dresser.state())).toHaveLength(2);
  await goHome(page); await dresser.until(s => !s.wearing && s.day.some(o => o.home && !o.end)); await expect(card(page, 'home')).toHaveAttribute('aria-pressed', 'true'); await expect.poll(all).toEqual(home); await expect(button(page, W.backHome)).toHaveCount(0);
});

test('from the wall: another piece for at home, and a clean one for what goes in the laundry', async ({ page, dresser }) => {
  await open(page, 'wall'); const d = page.getByRole('dialog'), inside = (s: Awaited<ReturnType<typeof dresser.state>>) => s.day.findLast(o => o.home && !o.end)?.ids.toSorted() ?? []; await button(page, `${W.change} Old washed tee`).click(); await d.getByRole('button', { name: `${W.wear} Breton stripe tee`, exact: true }).click(); await expect(d).toBeHidden();
  const s = await dresser.until(s => inside(s).includes('s3') ? s : null); expect(inside(s)).toEqual(['s23', 's3']); expect(s.settings.homeSet.toSorted()).toEqual(['s23', 's3']); expect(s.wearing).toBeNull(); await expect.poll(() => names(page)).toContain('Breton stripe tee');
  await button(page, 'Breton stripe tee: laundry').click(); const n = await dresser.until(s => s.items.find(i => i.id === 's3')!.status === 'basket' ? s : null), next = inside(n).find(x => x !== 's23')!; expect(inside(n)).toHaveLength(2); expect(n.items.find(i => i.id === next)).toMatchObject({ type: 'tee', status: 'ready' }); await undo(page); await dresser.until(s => inside(s).join() === 's23,s3' && s.items.find(i => i.id === 's3')!.status === 'ready');
});

test('a sheet that was opened with the keyboard stays open when the minute turns', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'one keyboard is enough'); await page.clock.install({ time: new Date() }); await open(page, 'wall'); await button(page, `${W.change} Old washed tee`).press('Enter'); const d = page.getByRole('dialog'); await expect(d).toBeVisible();
  await page.clock.runFor(61_000); await page.waitForTimeout(500); await expect(d).toBeVisible();
});

test('the wall says when a wash is done, and one tap says the machine is empty', async ({ page, dresser }) => {
  await open(page, 'wall'); const box = page.getByRole('region', { name: 'Laundry' }); await box.getByRole('button', { name: new RegExp(`^${W.startWash}`) }).click(); const on = (await dresser.until(s => { const l = s.items.filter(i => i.status === 'washing'); return l.length ? l : null; })).map(i => i.id);
  await box.getByRole('button', { name: W.undo }).click(); await dresser.until(s => on.every(id => s.items.find(i => i.id === id)!.status === 'basket')); await box.getByRole('button', { name: new RegExp(`^${W.startWash}`) }).click(); await dresser.until(s => s.items.some(i => i.status === 'washing'));
  // the browser is four hours ahead: longer than any programme
  await page.clock.install({ time: Date.now() + 4 * 36e5 }); await page.reload(); await expect(box).toContainText('finished'); await box.getByRole('button', { name: W.emptied }).click(); expect((await dresser.until(s => s.emptied?.length ? s : null)).items.filter(i => on.includes(i.id)).every(i => i.status === 'washing'), 'it still has to dry').toBe(true); await expect(box).not.toContainText('finished'); await undo(page); await expect(box).toContainText('finished');
});

test('from the wall: the clock leads to the dark screen and the way out', async ({ page }) => {
  await open(page, 'wall'); const d = await openTablet(page); await d.getByRole('button', { name: 'Night' }).click(); const wake = page.getByRole('button', { name: W.wall.wake }); await expect(wake).toBeVisible(); await wake.click(); await expect(wake).toHaveCount(0); await expect(card(page, 'casual')).toBeVisible();
  await (await openTablet(page)).getByRole('link', { name: W.people.leave }).click(); await expect(page).toHaveURL(/#today$/);
});

test('the keys on the screen take a code, and a wrong one is said', async ({ browser, dresser, problems }, info) => {
  problems.allow(/\b403\b/); const { code } = await dresser.call('POST', '/api/tablets/code'), t = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false }), key = (name: string) => t.getByRole('button', { name, exact: true }), type = async (digits: string) => { for (const digit of digits) await key(digit).click(); };
  await t.goto('/#wall'); await expect(key('OK')).toBeDisabled(); await type(code === '111111' ? '222222' : '111111'); await key('OK').click(); await expect(t.getByRole('alert')).toBeVisible(); await expect(t.getByRole('textbox', { name: W.login.pairCode })).toHaveValue('');
  await type(code.slice(0, 5)); await key('0').click(); await key('Delete').click(); await type(code[5]); await key('OK').click(); await expect(card(t, 'casual')).toBeVisible();
});

test('a wrong pairing code is refused', async ({ dresser }) => { await expect(dresser.call('POST', '/api/tablets/pair', { code: '000000', name: 'x' }, 'x=1')).rejects.toMatchObject({ status: 403 }); });

test.describe('at eight in the evening', () => {
  test.use({ timezoneId: zoneAt(20), env: { TZ: zoneAt(20) } });
  test('coming home leads to the clothes for at home, and going out again is one tap away', async ({ page, dresser }) => {
    await open(page, 'wall'); await dress(page); await dresser.until(s => s.wearing); await goHome(page); await dresser.until(s => !s.wearing);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(W.home); await expect.poll(() => names(page)).toContain('Loopback sweatpants'); await expect(button(page, W.wearThis)).toHaveCount(0); await card(page, 'casual').click(); await expect(button(page, W.wearThis)).toBeVisible();
  });
});
test.describe('at eleven at night', () => {
  test.use({ timezoneId: zoneAt(23), env: { TZ: zoneAt(23) } });
  test('the wall goes dark, and wakes at a touch', async ({ page }) => {
    await page.clock.install(); await open(page, 'wall'); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark'); const wake = page.getByRole('button', { name: W.wall.wake }); await expect(wake).toHaveCount(0);
    await page.clock.fastForward(125_000); await expect(wake).toBeVisible(); await wake.click(); await expect(wake).toHaveCount(0); await expect(card(page, 'casual')).toBeVisible();
  });
});
