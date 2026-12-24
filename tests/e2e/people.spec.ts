// Several people on one server: only addresses on the owner's list come in, both keep to their own things, one tablet shows both, and whoever is taken off the list is out.
import { another, button, card, expect, open, openTablet, sound, test, W } from './test.ts';

const P = W.people, BEN = 'ben@example.com';
test.use({ env: { ALLOWED_EMAILS: BEN } });
const TEE = { type: 'tee', name: 'Ben tee', hex: '#26324a' };
/** Somebody else, let in the way the owner would do it. Gives back their cookie. */
async function join(dresser: import('./dresser.ts').Dresser) { const cookie = await dresser.enter(BEN); await dresser.call('PATCH', '/api/settings', { onboarded: true, name: 'Ben' }, cookie); await dresser.call('POST', '/api/items', TEE, cookie); return cookie; }

test('somebody on the list of the server gets a wardrobe of their own, and is out once they are taken off it', async ({ page, dresser, browser, problems }, info) => {
  test.slow(); const all = (await dresser.state()).items.length; expect(all).toBeGreaterThan(20); problems.allow(/failed|console|50\d/); await expect(dresser.link('eve@example.com')).rejects.toThrow(/not on the list/); await open(page, 'setup'); await expect(page.locator('main#view')).not.toContainText(BEN); const b = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false }); await b.goto(await dresser.link(BEN)); await expect(b.locator('main#view.v-welcome'), 'the first steps').toBeVisible();
  const c = (await b.context().cookies()).find(c => c.name === 'dresser.session_token')!, cookie = `${c.name}=${c.value}`; await dresser.call('PATCH', '/api/settings', { onboarded: true }, cookie); await dresser.call('POST', '/api/items', TEE, cookie); await open(b, 'wardrobe'); await expect(b.getByText(TEE.name).first()).toBeVisible(); expect((await dresser.state()).items.some(i => i.name === TEE.name)).toBe(false);
  dresser.o.env = { ...dresser.o.env, ALLOWED_EMAILS: '' }; await dresser.replace(); await b.goto('/#today'); await expect(b.getByText(W.login.none), 'out with the next start').toBeVisible({ timeout: 30_000 }); await expect(dresser.link(BEN)).rejects.toThrow(/not on the list/); expect((await dresser.state()).items).toHaveLength(all);
});

test('one browser, two people: nothing of the one before is left', async ({ page, dresser, problems }) => {
  problems.allow(/\b401\b/); await join(dresser); await open(page, 'wardrobe'); await page.evaluate(() => { localStorage.setItem('dresser.draft-edits', '{"d1":{"name":"annsecret"}}'); sessionStorage.setItem('dresser.receipt', 'annsecret'); localStorage.setItem('dresser.theme', 'dark'); });
  await open(page, 'you-account'); await button(page, W.setup.signOut).click(); await expect(page.getByText(W.login.none)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)])), 'cleared as soon as they are out').not.toContain('annsecret');
  await page.goto(await dresser.link(BEN)); await open(page, 'wardrobe'); await expect(page.getByText(TEE.name).first()).toBeVisible();
  const kept = await page.evaluate(async () => { const out: string[] = [...Object.entries(localStorage), ...Object.entries(sessionStorage)].flat(); for (const k of 'caches' in window ? await caches.keys() : []) if (/^dresser-(data|media)/.test(k)) for (const q of await (await caches.open(k)).keys()) out.push(await (await (await caches.open(k)).match(q))!.text()); return out.join('\n'); });
  expect(kept).not.toContain('annsecret'); expect(kept).not.toContain('Oxford shirt'); expect(kept, 'the theme belongs to the device').toContain('dark');
});

test('a tablet for two shows one wall at a time', async ({ page, dresser, browser }, info) => {
  const ben = await join(dresser); await dresser.call('PATCH', '/api/settings', { name: 'Ann' }); const { code } = await dresser.call('POST', '/api/tablets/code'), t = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false, viewport: { width: 810, height: 1080 } }); await t.goto('/'); await button(t, W.login.tablet).click(); await t.getByRole('textbox', { name: W.login.pairCode }).fill(code); await button(t, W.login.connect).click();
  const names = t.getByRole('group', { name: P.wall }), at = (n: string) => names.getByRole('button', { name: n, exact: true }), tee = t.getByRole('heading', { name: TEE.name }); await expect(card(t, 'casual')).toBeVisible(); await expect(names, 'they are behind the clock').toHaveCount(0);
  const d = await openTablet(t), more = await dresser.call('POST', '/api/tablets/code', undefined, ben); await d.getByRole('button', { name: P.add }).click(); await t.getByRole('textbox', { name: W.login.pairCode }).fill(more.code); await button(t, W.login.connect).click(); await expect(t.getByText(/, Ben$/)).toBeVisible(); await openTablet(t);
  await expect(at('Ben')).toHaveAttribute('aria-pressed', 'true'); expect((await dresser.call('GET', '/api/state', undefined, ben)).tablets).toHaveLength(1); expect(await sound(t, 'a wall for two')).toEqual([]); await at('Ann').click(); await expect(t.getByText(/, Ann$/)).toBeVisible(); await expect(tee).toHaveCount(0); const cookie = 'dresser_wall=' + (await t.context().cookies()).find(c => c.name === 'dresser_wall')!.value; expect((await dresser.call('GET', '/api/state', undefined, cookie)).items).toHaveLength((await dresser.state()).items.length);
  // Ben takes himself off; Ann's wall stays
  const [mine] = (await dresser.call('GET', '/api/state', undefined, ben)).tablets; await dresser.call('DELETE', '/api/tablets/' + mine.id, undefined, ben); await expect(t.getByText(/, Ann$/)).toHaveCount(0); await expect(card(t, 'casual')).toBeVisible(); expect((await dresser.state()).tablets).toHaveLength(1); void page;
});
