// Several people on one server: only addresses on the owner's list come in, both keep to their own things, one tablet shows both, and whoever is taken off the list is out.
import { another, button, card, expect, hold, open, sound, test, W } from './test.ts';

const P = W.people, BEN = 'ben@example.com';
test.use({ env: { ALLOWED_EMAILS: BEN } });
const TEE = { type: 'tee', name: 'Ben tee', hex: '#26324a' };
/** Somebody else, let in the way the owner would do it. Gives back their cookie. */
async function join(horse: import('./horse.ts').Clotheshorse) { const cookie = await horse.enter(BEN); await horse.call('PATCH', '/api/settings', { onboarded: true, name: 'Ben' }, cookie); await horse.call('POST', '/api/items', TEE, cookie); return cookie; }

test('somebody on the list of the server gets a wardrobe of their own, and is out once they are taken off it', async ({ page, horse, browser, problems }, info) => {
  test.slow(); const all = (await horse.state()).items.length; expect(all).toBeGreaterThan(20); problems.allow(/failed|console|50\d/); await expect(horse.link('eve@example.com')).rejects.toThrow(/not on the list/); await open(page, 'setup'); await expect(page.locator('main#view')).not.toContainText(BEN); const b = await another(browser, horse, { ...info.project.use as object, baseURL: horse.url, signedIn: false }); await b.goto(await horse.link(BEN)); await expect(b.locator('main#view.v-welcome'), 'the first steps').toBeVisible();
  const c = (await b.context().cookies()).find(c => c.name === 'clotheshorse.session_token')!, cookie = `${c.name}=${c.value}`; await horse.call('PATCH', '/api/settings', { onboarded: true }, cookie); await horse.call('POST', '/api/items', TEE, cookie); await open(b, 'wardrobe'); await expect(b.getByText(TEE.name).first()).toBeVisible(); expect((await horse.state()).items.some(i => i.name === TEE.name)).toBe(false);
  horse.o.env = { ...horse.o.env, ALLOWED_EMAILS: '' }; await horse.replace(); await b.goto('/#today'); await expect(b.getByText(W.login.none), 'out with the next start').toBeVisible({ timeout: 30_000 }); await expect(horse.link(BEN)).rejects.toThrow(/not on the list/); expect((await horse.state()).items).toHaveLength(all);
});

test('one browser, two people: nothing of the one before is left', async ({ page, horse, problems }) => {
  problems.allow(/\b401\b/); await join(horse); await open(page, 'wardrobe'); await page.evaluate(() => { localStorage.setItem('clotheshorse.draft-edits', '{"d1":{"name":"annsecret"}}'); sessionStorage.setItem('clotheshorse.receipt', 'annsecret'); localStorage.setItem('clotheshorse.theme', 'dark'); });
  await open(page, 'setup'); await button(page, W.setup.signOut).click(); await expect(page.getByText(W.login.none)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)])), 'cleared as soon as they are out').not.toContain('annsecret');
  await page.goto(await horse.link(BEN)); await open(page, 'wardrobe'); await expect(page.getByText(TEE.name).first()).toBeVisible();
  const kept = await page.evaluate(async () => { const out: string[] = [...Object.entries(localStorage), ...Object.entries(sessionStorage)].flat(); for (const k of 'caches' in window ? await caches.keys() : []) if (/^clotheshorse-(data|media)/.test(k)) for (const q of await (await caches.open(k)).keys()) out.push(await (await (await caches.open(k)).match(q))!.text()); return out.join('\n'); });
  expect(kept).not.toContain('annsecret'); expect(kept).not.toContain('Oxford shirt'); expect(kept, 'the theme belongs to the device').toContain('dark');
});

test('a tablet for two shows one wall at a time', async ({ page, horse, browser }, info) => {
  const ben = await join(horse); await horse.call('PATCH', '/api/settings', { name: 'Ann' }); const { code } = await horse.call('POST', '/api/tablets/code'), t = await another(browser, horse, { ...info.project.use as object, baseURL: horse.url, signedIn: false, viewport: { width: 810, height: 1080 } }); await t.goto('/'); await button(t, W.login.tablet).click(); await t.getByRole('textbox', { name: W.login.pairCode }).fill(code); await button(t, W.login.connect).click();
  const names = t.getByRole('group', { name: P.wall }), at = (n: string) => names.getByRole('button', { name: n, exact: true }), tee = t.getByRole('heading', { name: TEE.name }); await expect(card(t, 'casual')).toBeVisible(); await expect(names, 'one person needs no buttons').toHaveCount(0);
  const d = await hold(t), more = await horse.call('POST', '/api/tablets/code', undefined, ben); await d.getByRole('textbox', { name: W.login.pairCode }).fill(more.code); await d.getByRole('button', { name: W.add, exact: true }).click();
  await expect(at('Ben')).toHaveAttribute('aria-pressed', 'true'); expect((await horse.call('GET', '/api/state', undefined, ben)).tablets).toHaveLength(1); expect(await sound(t, 'a wall for two')).toEqual([]); await at('Ann').click(); await expect(at('Ann')).toHaveAttribute('aria-pressed', 'true'); await expect(tee).toHaveCount(0); const cookie = 'clotheshorse_wall=' + (await t.context().cookies()).find(c => c.name === 'clotheshorse_wall')!.value; expect((await horse.call('GET', '/api/state', undefined, cookie)).items).toHaveLength((await horse.state()).items.length);
  // Ben takes himself off; Ann's wall stays
  const [mine] = (await horse.call('GET', '/api/state', undefined, ben)).tablets; await horse.call('DELETE', '/api/tablets/' + mine.id, undefined, ben); await expect(names).toHaveCount(0); await expect(card(t, 'casual')).toBeVisible(); expect((await horse.state()).tablets).toHaveLength(1); void page;
});
