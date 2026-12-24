import { another, button, card, choosePlace, expect, open, sound, sure, test, W } from './test.ts';
import { posed } from '../fakes/drawn.ts';
import { file } from './pictures.ts';

const L = W.login, B = W.body;
test.describe('a new server', () => {
  test.use({ begin: 'new' });
  test('opens with a link from the server, once, and then asks five things', async ({ page, dresser, problems, browser }, info) => {
    problems.allow(/^401 /, /console: .*401/); await page.goto('/'); await expect(page.getByText(L.none), 'without Google it says how to get in').toBeVisible(); await expect(page.getByText('node server/sign-in.ts')).toBeVisible(); await expect(button(page, L.google)).toHaveCount(0);
    const link = await dresser.link(); await page.goto(link); await expect(page.locator('main#view')).toBeVisible(); const h = page.getByRole('heading', { level: 1 });
    // five short steps: photos, sizes, taste, where you live, and how to start
    await expect(h).toContainText('Photos'); await button(page, L.skip).click(); await expect(h).toContainText(B.fit); await page.getByLabel(B.height).fill('182'); await button(page, B.next).click(); await expect(h).toContainText('Style'); await button(page, L.skip).click(); await expect(h).toContainText('Location'); await choosePlace(page, 'Lisbon', /portugal/i); await button(page, L.sample).click(); await expect(page).toHaveURL(/#today/); await expect(card(page, 'casual')).toBeVisible();
    await dresser.setUp(); const s = await dresser.until(s => s.items.length > 20 && s.items.every(i => i.sample) ? s : null); expect(s.settings.place?.name).toMatch(/lisbon/i); expect(s.settings.body.height, 'the sample does not replace it').toBe(182); await dresser.until(s => s.forecast, 20_000);
    // the same link does not work a second time, and an address that is not on the list gets none
    const p2 = await another(browser, dresser, { ...info.project.use as object, baseURL: dresser.url, signedIn: false }); await p2.goto(link); await expect(p2.getByRole('alert')).toContainText(/no longer works/i); await expect(p2.locator('main#view')).toHaveCount(0); await expect(dresser.link('eve@example.com')).rejects.toThrow(/not on the list/);
  });
  test.describe('with Google', () => {
    test.use({ env: { GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'test-secret' } });
    test('one button leads to Google, which is asked only who this is', async ({ page, dresser, problems }) => {
      problems.allow(/^401 /, /console: .*401/); let to = ''; await page.route('https://accounts.google.com/**', r => { to = r.request().url(); return r.fulfill({ contentType: 'text/html', body: '<h1>Google</h1>' }); }); await page.goto('/'); await button(page, L.google).click(); await expect(page.getByRole('heading', { name: 'Google' })).toBeVisible();
      const q = new URL(to).searchParams; expect(q.get('scope')!.split(' ').sort()).toEqual(['email', 'openid', 'profile']); expect(q.get('redirect_uri')).toBe(dresser.url + '/api/auth/callback/google'); expect(q.get('client_id')).toBe('test.apps.googleusercontent.com');
      // somebody Google sends back who is not on the list
      await page.goto('/?error=not_allowed'); await expect(page.getByRole('alert')).toContainText(/not on the list/i); await expect(page).toHaveURL(dresser.url + '/');
    });
    test('Connect Gmail is one press', async ({ page, dresser }) => {
      let to = ''; await dresser.setUp(); await dresser.call('PATCH', '/api/settings', { onboarded: true }); await page.goto(await dresser.link()); await expect(page.locator('main#view')).toBeVisible(); await page.route('https://accounts.google.com/**', r => { to = r.request().url(); return r.fulfill({ contentType: 'text/html', body: '<h1>Google</h1>' }); });
      await open(page, 'you-connections'); await button(page, W.mail.gmail).click(); await expect(page.getByRole('heading', { name: 'Google', exact: true }), 'not the row for Google Calendar').toBeVisible(); expect(new URL(to).searchParams.get('scope')).toContain('gmail.readonly'); expect(new URL(to).searchParams.get('access_type')).toBe('offline');
    });
  });
});

test('signing out ends the session on the server', async ({ page, dresser, problems }) => {
  problems.allow(/\b401\b/); // a request that was on its way is refused
  await open(page, 'today'); await open(page, 'you-account'); await button(page, W.setup.signOut).click(); await sure(page, /sign out/i);
  await expect(page.getByText(L.none)).toBeVisible(); await page.goBack().catch(() => null); await expect(page.locator('main#view')).toHaveCount(0); await expect(dresser.state()).rejects.toMatchObject({ status: 401 });
});

test.describe('someone starting from nothing', () => {
  test.use({ begin: 'empty' });
  test('every step can be skipped, and every screen offers what to do next', async ({ page, dresser }) => {
    const bad: string[] = []; await open(page, 'today'); for (let i = 0; i < 5; i++) { await expect(page.locator('main#view')).toContainText(`${i + 1} of 5`); bad.push(...await sound(page, `step ${i + 1}`)); await button(page, L.skip).click(); } expect(bad).toEqual([]); await dresser.until(s => s.settings.onboarded);
    for (const s of ['today', 'wardrobe', 'laundry', 'plan', 'wardrobe-wanted', 'you', 'add', 'you-settings']) { await open(page, s); const v = page.locator('main#view'); await expect.poll(async () => (await v.innerText()).trim().length, s).toBeGreaterThan(8); await expect(v.getByRole('button').or(v.getByRole('link')).filter({ visible: true }).first(), `${s} offers something to do`).toBeVisible(); }
  });
  test('without a camera the photos are chosen, agreed to once and kept, and nothing typed is lost', async ({ page, dresser }) => {
    await page.addInitScript(() => { const m = navigator.mediaDevices; if (m) m.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
    await open(page, 'today'); const h = page.locator('main#view').getByRole('heading', { level: 1 }), d = page.getByRole('dialog'), save = d.getByRole('button', { name: W.save, exact: true }); await button(page, B.take).click();
    await expect(d).toContainText(B.blocked); await expect(save).toBeDisabled(); await page.getByLabel(B.front).setInputFiles(await file('empty', posed(null))); await expect(d).toContainText(B.nobody); await page.getByLabel(/front photo/i).last().setInputFiles(await file('me', posed('front'))); await expect(d.getByText(B.nobody)).toHaveCount(0); await expect(save).toBeEnabled(); await save.click();
    const ask = page.getByRole('dialog').filter({ hasText: 'I am an adult' }); expect((await dresser.state()).bodyPhotos, 'not before the yes').toHaveLength(0); await ask.getByRole('button', { name: W.confirm, exact: true }).click(); await expect(h).toContainText(B.fit); const s = await dresser.state(); expect(s.settings.adultConfirmed).toBe(true); expect(s.bodyPhotos.map(p => p.kind)).toEqual(['front']);
    // what was typed outlives a look at another screen and a reload, and going back shows the photo
    await page.getByLabel(B.height).fill('168'); await page.getByLabel(B.born).fill('1991'); await page.getByLabel(B.shoes, { exact: true }).fill('39'); await page.reload(); await expect(h).toContainText(B.fit); await expect(page.getByLabel(B.height)).toHaveValue('168'); await button(page, B.back).click(); await expect(page.locator('main#view img')).toHaveCount(1); await button(page, B.next).click(); await expect(page.getByLabel(B.shoes, { exact: true })).toHaveValue('39');
    await button(page, B.next).click(); await expect(h).toContainText('Style'); await page.getByLabel('What you like to wear').fill('Heavy cotton'); await button(page, B.next).click(); await dresser.until(s => s.settings.look.note === 'Heavy cotton'); await expect(h).toContainText('Location'); const t = (await dresser.state()).settings; expect([t.body.height, t.look.born, t.sizes.shoes]).toEqual([168, 1991, '39']); for (let i = 0; i < 2; i++) await button(page, L.skip).click(); await expect(page.getByRole('navigation', { name: W.main })).toBeVisible(); expect((await dresser.state()).settings.onboarded).toBe(true);
    // the steps can be opened again, and closed
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('dresser.welcome')), 'the last step is through').toBeNull(); await open(page, 'welcome'); await expect(page.locator('main#view')).toContainText('1 of 5'); await page.getByRole('link', { name: W.close }).click(); await expect(page).toHaveURL(/#you-settings$/);
  });
});
