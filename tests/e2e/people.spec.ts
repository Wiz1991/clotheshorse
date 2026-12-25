// Several people on one server: only addresses on the owner's list come in, both keep to their own things, one tablet shows both, and whoever is taken off the list is out.
import type { Page } from '@playwright/test';
import { button, exactButton, mainView } from './support/controls.ts';
import { openSignedOutDevice, WALL_SCREEN } from './support/devices.ts';
import type { Dresser } from './support/dresser.ts';
import { findFaults } from './support/faults.ts';
import { styleTab } from './support/outfits.ts';
import { openScreen } from './support/screens.ts';
import {
  enterPairingCode,
  makePairingCode,
  openTabletMenu,
  pairFromSignIn,
  tabletCookie,
} from './support/tablet.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const BEN = 'ben@example.com';
const NOT_ON_THE_LIST = /not on the list/;
test.use({ env: { ALLOWED_EMAILS: BEN } });

const BENS_TEE = { type: 'tee', name: 'Ben tee', hex: '#26324a' };
const bensTeeOn = (page: Page) => page.getByText(BENS_TEE.name).first();

/** Ben, let in the way the owner would do it. Gives back his cookie. */
async function letBenIn(dresser: Dresser) {
  const cookie = await dresser.signIn(BEN);
  await dresser.call('PATCH', '/api/settings', { onboarded: true, name: 'Ben' }, cookie);
  await dresser.call('POST', '/api/items', BENS_TEE, cookie);
  return cookie;
}

test('somebody on the list of the server gets a wardrobe of their own, and is out once they are taken off it', async ({
  page,
  dresser,
  browser,
  problems,
}, testInfo) => {
  test.slow();
  problems.allow(/failed|console|50\d/);
  const itemCount = (await dresser.state()).items.length;
  expect(itemCount).toBeGreaterThan(20);
  const bensPhone = await openSignedOutDevice(browser, dresser, testInfo);

  await test.step('nobody else gets a link, and the settings do not show the list', async () => {
    await expect(dresser.signInLink('eve@example.com')).rejects.toThrow(NOT_ON_THE_LIST);
    await openScreen(page, 'setup');
    await expect(mainView(page)).not.toContainText(BEN);
  });

  await test.step('his link opens the first steps', async () => {
    await bensPhone.goto(await dresser.signInLink(BEN));
    const welcome = bensPhone.locator('main#view.v-welcome');
    await expect(welcome, 'the first steps').toBeVisible();
  });

  await test.step('what he adds is his alone', async () => {
    const cookies = await bensPhone.context().cookies();
    const session = cookies.find(({ name }) => name === 'dresser.session_token')!;
    const cookie = `${session.name}=${session.value}`;
    await dresser.call('PATCH', '/api/settings', { onboarded: true }, cookie);
    await dresser.call('POST', '/api/items', BENS_TEE, cookie);

    await openScreen(bensPhone, 'wardrobe');
    await expect(bensTeeOn(bensPhone)).toBeVisible();
    const { items } = await dresser.state();
    expect(items.some(item => item.name === BENS_TEE.name)).toBe(false);
  });

  await test.step('off the list he is out, and the owner keeps everything', async () => {
    dresser.options.env = { ...dresser.options.env, ALLOWED_EMAILS: '' };
    await dresser.replace();
    await bensPhone.goto('/#today');
    const signInScreen = bensPhone.getByText(WORDS.signIn.noGoogle);
    await expect(signInScreen, 'out with the next start').toBeVisible({ timeout: 30_000 });
    await expect(dresser.signInLink(BEN)).rejects.toThrow(NOT_ON_THE_LIST);
    expect((await dresser.state()).items).toHaveLength(itemCount);
  });
});

/** Everything that Dresser has put in the storage of the browser, as text. */
const readStorage = (page: Page) =>
  page.evaluate(() =>
    JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]),
  );
/** The same, and every answer that the service worker has kept. */
const readStorageAndCaches = (page: Page) =>
  page.evaluate(async () => {
    const texts = [...Object.entries(localStorage), ...Object.entries(sessionStorage)].flat();
    const cacheNames = 'caches' in window ? await caches.keys() : [];
    for (const name of cacheNames.filter(name => /^dresser-(data|media)/.test(name))) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const answer = (await cache.match(request))!;
        texts.push(await answer.text());
      }
    }
    return texts.join('\n');
  });

test('one browser, two people: nothing of the one before is left', async ({
  page,
  dresser,
  problems,
}) => {
  problems.allow(/\b401\b/);
  await letBenIn(dresser);

  await test.step('Ann leaves things behind in the browser', async () => {
    await openScreen(page, 'wardrobe');
    await page.evaluate(() => {
      localStorage.setItem('dresser.draft-edits', '{"d1":{"name":"annsecret"}}');
      sessionStorage.setItem('dresser.receipt', 'annsecret');
      localStorage.setItem('dresser.theme', 'dark');
    });
  });

  await test.step('they are cleared as soon as she is out', async () => {
    await openScreen(page, 'you-account');
    await button(page, WORDS.settings.signOut).click();
    await expect(page.getByText(WORDS.signIn.noGoogle)).toBeVisible();
    expect(await readStorage(page), 'cleared as soon as they are out').not.toContain('annsecret');
  });

  await test.step('Ben finds nothing of hers but the theme', async () => {
    await page.goto(await dresser.signInLink(BEN));
    await openScreen(page, 'wardrobe');
    await expect(bensTeeOn(page)).toBeVisible();

    const kept = await readStorageAndCaches(page);
    expect(kept).not.toContain('annsecret');
    expect(kept).not.toContain('Oxford shirt');
    expect(kept, 'the theme belongs to the device').toContain('dark');
  });
});

test('a tablet for two shows one wall at a time', async ({ dresser, browser }, testInfo) => {
  const bensCookie = await letBenIn(dresser);
  await dresser.call('PATCH', '/api/settings', { name: 'Ann' });
  const tablet = await openSignedOutDevice(browser, dresser, testInfo, WALL_SCREEN);
  const people = tablet.getByRole('group', { name: WORDS.tablet.people });
  const annsWall = tablet.getByText(/, Ann$/);
  const bensWall = tablet.getByText(/, Ben$/);

  await test.step('it starts with the wall of Ann', async () => {
    await pairFromSignIn(tablet, await makePairingCode(dresser));
    await expect(styleTab(tablet, 'casual')).toBeVisible();
    await expect(people, 'they are behind the clock').toHaveCount(0);
  });

  await test.step('Ben is added, and his wall is shown', async () => {
    const menu = await openTabletMenu(tablet);
    const bensCode = await makePairingCode(dresser, bensCookie);
    await button(menu, WORDS.tablet.addPerson).click();
    await enterPairingCode(tablet, bensCode);
    await expect(bensWall).toBeVisible();

    await openTabletMenu(tablet);
    await expect(exactButton(people, 'Ben')).toHaveAttribute('aria-pressed', 'true');
    expect((await dresser.state(bensCookie)).tablets).toHaveLength(1);
    expect(await findFaults(tablet, 'a wall for two')).toEqual([]);
  });

  await test.step('a tap goes back to Ann, with nothing of Ben', async () => {
    await exactButton(people, 'Ann').click();
    await expect(annsWall).toBeVisible();
    await expect(tablet.getByRole('heading', { name: BENS_TEE.name })).toHaveCount(0);
    const seenByTablet = await dresser.state(await tabletCookie(tablet));
    expect(seenByTablet.items).toHaveLength((await dresser.state()).items.length);
  });

  await test.step("Ben takes himself off; Ann's wall stays", async () => {
    const [bensTablet] = (await dresser.state(bensCookie)).tablets;
    await dresser.call('DELETE', `/api/tablets/${bensTablet.id}`, undefined, bensCookie);
    // with one person left there is no name beside the clock
    await expect(annsWall).toHaveCount(0);
    await expect(styleTab(tablet, 'casual')).toBeVisible();
    expect((await dresser.state()).tablets).toHaveLength(1);
  });
});
