// The tablet on the wall: pairing it, what it may do, and using it all day.
import type { Page } from '@playwright/test';
import type { State } from '../../shared/types.ts';
import { button, exactButton, undo } from './support/controls.ts';
import { openSignedOutDevice, WALL_SCREEN } from './support/devices.ts';
import { homeOutfitIn, itemIn, outingsIn } from './support/dresser.ts';
import {
  backHome,
  changeButton,
  changeButtons,
  comeHome,
  getDressed,
  laundryButton,
  namesOfPieces,
  otherPieceIn,
  styleTab,
  wearThis,
} from './support/outfits.ts';
import { CLOTHES, OLD_TEE, SWEATPANTS } from './support/sample.ts';
import { openScreen } from './support/screens.ts';
import {
  makePairingCode,
  openTabletMenu,
  pairFromSignIn,
  pairingCodeBox,
  tabletCookie,
} from './support/tablet.ts';
import { expect, test } from './support/test.ts';
import { HOUR, zoneAt } from './support/time.ts';
import { WORDS } from './support/words.ts';

const LAUNDRY = WORDS.laundry;
const SIGN_IN = WORDS.signIn;

const openWall = (page: Page) => openScreen(page, 'wall');
const mainMenu = (page: Page) => page.getByRole('navigation', { name: WORDS.mainMenu });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const wakeButton = (page: Page) => button(page, WORDS.tablet.wakeScreen);
/** With its number: the clothes for at home have a Laundry button each. */
const laundryCounter = (page: Page) => button(page, /^Laundry \d/);

const washingIn = (state: State) => state.items.filter(item => item.status === 'washing');

test('pair the tablet on the wall, use it, and take its access away', async ({
  page,
  dresser,
  browser,
}, testInfo) => {
  test.slow();
  const tablet = await openSignedOutDevice(browser, dresser, testInfo, WALL_SCREEN);
  const crashes: string[] = [];
  tablet.on('pageerror', error => crashes.push(error.message));

  await test.step('pair it with the code on the phone', async () => {
    await openScreen(page, 'you-tablet');
    await button(page, WORDS.settings.connectDevice).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toContainText(/\d{3} \d{3}/);
    const [code] = /\d{3} \d{3}/.exec(await sheet.innerText())!;
    await pairFromSignIn(tablet, code.replace(/\s/g, ''));
  });

  await test.step('the phone or laptop that made the code sees it arrive', async () => {
    await expect(page.getByRole('dialog', { name: 'Tablet connected' })).toBeVisible();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('textbox', { name: 'Name' }).fill('Hallway');
    await button(sheet, WORDS.done).click();
    await dresser.until(({ tablets }) => tablets[0]?.name === 'Hallway');
  });

  await test.step('it only ever sees the wall', async () => {
    await expect(styleTab(tablet, 'casual')).toBeVisible();
    await tablet.goto('/#you-account');
    await expect(styleTab(tablet, 'casual')).toBeVisible();
    await expect(mainMenu(tablet)).toHaveCount(0);
    await expect(button(tablet, WORDS.settings.signOut)).toHaveCount(0);
  });

  await test.step('get dressed and come home from it', async () => {
    await getDressed(tablet);
    const wearing = await dresser.until(state => state.wearing);
    expect(wearing.ids.length).toBeGreaterThan(2);
    await comeHome(tablet);
    await dresser.until(state => !state.wearing);
    await expect(styleTab(tablet, 'casual')).toBeVisible();
  });

  const cookie = await tabletCookie(tablet);
  /** What the server answers when this is sent from the tablet. */
  const statusFor = (method: string, path: string, body?: unknown): Promise<number> =>
    dresser.call(method, path, body, cookie).then(
      () => 200,
      error => error.status,
    );

  await test.step('what it may not do, whatever is sent from it', async () => {
    const FORBIDDEN: [method: string, path: string, body?: unknown][] = [
      ['DELETE', '/api/items/s1'],
      ['PATCH', '/api/items/s1', { name: 'x' }],
      ['PATCH', '/api/settings', { name: 'x' }],
      ['GET', '/api/export'],
      ['GET', '/api/secrets'],
      ['POST', '/api/tablets/code'],
      ['POST', '/api/google/mail'],
      ['DELETE', '/api/google/calendar'],
      ['DELETE', '/api/sample'],
    ];
    for (const [method, path, body] of FORBIDDEN) {
      expect(await statusFor(method, path, body), `${method} ${path}`).toBe(403);
    }
  });

  await test.step('it learns nothing about the body', async () => {
    const seen = await dresser.state(cookie);
    expect(seen.role).toBe('tablet');
    expect(seen.settings.body).toEqual({});
    expect(seen.bodyPhotos).toEqual([]);
    expect(seen.tryons).toEqual([]);
  });

  await test.step('its access is taken away from the settings', async () => {
    await button(page, `${WORDS.remove} Hallway`).click();
    await dresser.until(({ tablets }) => !tablets.length);
    expect(await statusFor('GET', '/api/state')).toBe(401);
    const signInScreen = button(tablet, SIGN_IN.connect)
      .or(button(tablet, SIGN_IN.asTablet))
      .first();
    await expect(signInScreen, 'by itself').toBeVisible();
  });

  expect(crashes).toEqual([]);
});

test('turn the device in hand into the tablet, and leave it again', async ({
  page,
  dresser,
  problems,
}) => {
  // Settings is still open while this becomes the tablet: what it asks for on the way is refused, once signed out and then as a tablet
  problems.allow(/\b401\b/, /\b403\b.*\/api\/(secrets|system|share-key|memory)$/);

  await test.step('it becomes the tablet', async () => {
    await openScreen(page, 'you-tablet');
    await button(page, WORDS.settings.useAsTablet).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('textbox', { name: 'Name' }).fill('Bathroom');
    await button(sheet, SIGN_IN.asTablet).click();

    await expect(styleTab(page, 'casual')).toBeVisible();
    await expect(mainMenu(page)).toHaveCount(0);
    const cookies = await page.context().cookies();
    expect(cookies.map(cookie => cookie.name)).toEqual(['dresser_wall']);
    await dresser.signInAsOwner();
    const { tablets } = await dresser.state();
    expect(tablets.map(tablet => tablet.name)).toEqual(['Bathroom']);
  });

  await test.step('and leaves again', async () => {
    const menu = await openTabletMenu(page);
    await button(menu, WORDS.tablet.leave).click();
    const question = page.getByRole('dialog', { name: WORDS.tablet.leave });
    await exactButton(question, 'Leave').click();
  });

  // it asks for the code of a tablet first; the way back to being somebody's own is one tap further
  await test.step('nothing is left of it', async () => {
    await expect(pairingCodeBox(page)).toBeVisible();
    await button(page, WORDS.back).click();
    await expect(page.getByText(SIGN_IN.noGoogle)).toBeVisible();
    const cookies = await page.context().cookies();
    expect(cookies, 'nothing is left of the tablet').toEqual([]);
  });
});

test('from the wall: swap a piece', async ({ page }) => {
  await openWall(page);
  await styleTab(page, 'casual').click();
  await expect(wearThis(page)).toBeVisible();
  const swap = changeButtons(page).nth(1);
  await expect(swap).toBeVisible();
  const nameBefore = (await swap.getAttribute('aria-label'))!;

  await swap.click();
  const sheet = page.getByRole('dialog');
  await otherPieceIn(sheet).click();

  await expect(sheet).toBeHidden();
  await expect(exactButton(page, nameBefore)).toHaveCount(0);
});

test('from the wall: start and finish a wash', async ({ page, dresser }) => {
  await openWall(page);
  await laundryCounter(page).click();
  const sheet = page.getByRole('dialog');
  const washingBefore = washingIn(await dresser.state()).length;

  await button(sheet, LAUNDRY.startWash).first().click();
  await dresser.until(state => washingIn(state).length > washingBefore);

  const clean = button(sheet, new RegExp(`^${LAUNDRY.clean}, `)).first();
  await expect(clean).toBeVisible();
  await clean.click();
  await dresser.until(state => !washingIn(state).length);
});

test('from the wall: a style, a different outfit, out, something else, and home again', async ({
  page,
  dresser,
}) => {
  const pieces = async () => (await namesOfPieces(page)).sort();
  const AT_HOME = [SWEATPANTS, OLD_TEE];
  const wearing = async () => (await dresser.state()).wearing;

  await test.step('the clothes for at home are there from the start', async () => {
    await openWall(page);
    await expect(styleTab(page, 'home')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(pieces).toEqual(AT_HOME);
    await expect(wearThis(page), 'no outfit before a tap').toHaveCount(0);
  });

  await test.step('a style, and a different outfit for it', async () => {
    await styleTab(page, 'street').click();
    await expect(title(page)).toHaveText(WORDS.styles.street);
    await expect(wearThis(page)).toBeVisible();
    const firstOutfit = await pieces();
    expect(firstOutfit.length).toBeGreaterThan(2);
    await button(page, WORDS.differentOutfit).click();
    await expect.poll(pieces).not.toEqual(firstOutfit);
  });

  await test.step('back to home, and nothing was put on by looking', async () => {
    await styleTab(page, 'home').click();
    await expect.poll(pieces).toEqual(AT_HOME);
    expect(await wearing()).toBeNull();
  });

  await test.step('out', async () => {
    await getDressed(page, 'street');
    const outfit = await dresser.until(state => state.wearing);
    expect(outfit.occ).toBe('street');
    await expect(title(page)).toHaveText(WORDS.styles.street);
    await expect(styleTab(page, 'street')).toHaveAccessibleName(/on now/);
    await expect(wearThis(page)).toHaveCount(0);
  });

  await test.step('something else', async () => {
    await getDressed(page, 'smart');
    await dresser.until(state => state.wearing?.occ === 'smart');
    expect(outingsIn(await dresser.state())).toHaveLength(2);
  });

  await test.step('home again', async () => {
    await comeHome(page);
    await dresser.until(state => !state.wearing && homeOutfitIn(state));
    await expect(styleTab(page, 'home')).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(pieces).toEqual(AT_HOME);
    await expect(backHome(page)).toHaveCount(0);
  });
});

test('from the wall: another piece for at home, and a clean one for what goes in the laundry', async ({
  page,
  dresser,
}) => {
  const STRIPED_TEE = 'Breton stripe tee';
  const { sweatpants, stripedTee } = CLOTHES;
  const onAtHome = (state: State) => homeOutfitIn(state)?.ids.toSorted() ?? [];
  await openWall(page);

  await test.step('another piece', async () => {
    const sheet = page.getByRole('dialog');
    await changeButton(page, OLD_TEE).click();
    await exactButton(sheet, `${WORDS.wear} ${STRIPED_TEE}`).click();
    await expect(sheet).toBeHidden();

    const state = await dresser.untilState(state => onAtHome(state).includes(stripedTee));
    expect(onAtHome(state)).toEqual([sweatpants, stripedTee]);
    expect(state.settings.homeSet.toSorted()).toEqual([sweatpants, stripedTee]);
    expect(state.wearing).toBeNull();
    await expect.poll(() => namesOfPieces(page)).toContain(STRIPED_TEE);
  });

  await test.step('in the laundry it makes room for a clean one', async () => {
    await laundryButton(page, STRIPED_TEE).click();
    const state = await dresser.untilState(state => itemIn(state, stripedTee).status === 'basket');
    expect(onAtHome(state)).toHaveLength(2);
    const next = onAtHome(state).find(id => id !== sweatpants)!;
    expect(itemIn(state, next)).toMatchObject({ type: 'tee', status: 'ready' });
  });

  await test.step('undo takes both back', async () => {
    await undo(page);
    await dresser.until(
      state =>
        onAtHome(state).join() === `${sweatpants},${stripedTee}` &&
        itemIn(state, stripedTee).status === 'ready',
    );
  });
});

test('a sheet that was opened with the keyboard stays open when the minute turns', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'one keyboard is enough');
  await page.clock.install({ time: new Date() });
  await openWall(page);
  await changeButton(page, OLD_TEE).press('Enter');
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();

  await page.clock.runFor(61_000);
  await page.waitForTimeout(500);

  await expect(sheet).toBeVisible();
});

test('the wall says when a wash is done, and one tap says the machine is empty', async ({
  page,
  dresser,
}) => {
  const laundry = page.getByRole('region', { name: 'Laundry' });
  const start = button(laundry, new RegExp(`^${LAUNDRY.startWash}`));
  await openWall(page);

  const ids = await test.step('start a wash', async () => {
    await start.click();
    const washing = await dresser.until(state => {
      const items = washingIn(state);
      return items.length ? items : null;
    });
    return washing.map(item => item.id);
  });

  await test.step('take it back, and start it again', async () => {
    await button(laundry, WORDS.undo).click();
    await dresser.until(state => ids.every(id => itemIn(state, id).status === 'basket'));
    await start.click();
    await dresser.until(state => washingIn(state).length > 0);
  });

  await test.step('it says when it is done', async () => {
    // the browser is four hours ahead: longer than any programme
    await page.clock.install({ time: Date.now() + 4 * HOUR });
    await page.reload();
    await expect(laundry).toContainText('finished');
  });

  await test.step('one tap says the machine is empty', async () => {
    await button(laundry, LAUNDRY.emptied).click();
    const { items } = await dresser.untilState(state => state.emptied?.length);
    const load = items.filter(item => ids.includes(item.id));
    const isStillWet = load.every(item => item.status === 'washing');
    expect(isStillWet, 'it still has to dry').toBe(true);
    await expect(laundry).not.toContainText('finished');
  });

  await test.step('undo brings the message back', async () => {
    await undo(page);
    await expect(laundry).toContainText('finished');
  });
});

test('from the wall: the clock leads to the dark screen and the way out', async ({ page }) => {
  await openWall(page);

  await test.step('the dark screen', async () => {
    const menu = await openTabletMenu(page);
    await button(menu, 'Night').click();
    await expect(wakeButton(page)).toBeVisible();
    await wakeButton(page).click();
    await expect(wakeButton(page)).toHaveCount(0);
    await expect(styleTab(page, 'casual')).toBeVisible();
  });

  await test.step('the way out', async () => {
    const menu = await openTabletMenu(page);
    await menu.getByRole('link', { name: WORDS.tablet.leave }).click();
    await expect(page).toHaveURL(/#today$/);
  });
});

test('the keys on the screen take a code, and a wrong one is said', async ({
  browser,
  dresser,
  problems,
}, testInfo) => {
  problems.allow(/\b403\b/);
  const code = await makePairingCode(dresser);
  const wrongCode = code === '111111' ? '222222' : '111111';
  const tablet = await openSignedOutDevice(browser, dresser, testInfo);
  const key = (name: string) => exactButton(tablet, name);
  const type = async (digits: string) => {
    for (const digit of digits) {
      await key(digit).click();
    }
  };

  await test.step('a wrong code', async () => {
    await tablet.goto('/#wall');
    await expect(key('OK')).toBeDisabled();
    await type(wrongCode);
    await key('OK').click();
    await expect(tablet.getByRole('alert')).toBeVisible();
    await expect(pairingCodeBox(tablet)).toHaveValue('');
  });

  await test.step('the right one, with a slip that is deleted', async () => {
    await type(code.slice(0, 5));
    await key('0').click();
    await key('Delete').click();
    await type(code[5]);
    await key('OK').click();
    await expect(styleTab(tablet, 'casual')).toBeVisible();
  });
});

test('a wrong pairing code is refused', async ({ dresser }) => {
  const body = { code: '000000', name: 'x' };

  const pairing = dresser.call('POST', '/api/tablets/pair', body, 'x=1');

  await expect(pairing).rejects.toMatchObject({ status: 403 });
});

test.describe('at eight in the evening', () => {
  test.use({ timezoneId: zoneAt(20), env: { TZ: zoneAt(20) } });

  test('coming home leads to the clothes for at home, and going out again is one tap away', async ({
    page,
    dresser,
  }) => {
    await openWall(page);
    await getDressed(page);
    await dresser.until(state => state.wearing);

    await comeHome(page);

    await dresser.until(state => !state.wearing);
    await expect(title(page)).toHaveText(WORDS.home);
    await expect.poll(() => namesOfPieces(page)).toContain(SWEATPANTS);
    await expect(wearThis(page)).toHaveCount(0);
    await styleTab(page, 'casual').click();
    await expect(wearThis(page)).toBeVisible();
  });
});

test.describe('at eleven at night', () => {
  test.use({ timezoneId: zoneAt(23), env: { TZ: zoneAt(23) } });

  test('the wall goes dark, and wakes at a touch', async ({ page }) => {
    await page.clock.install();
    await openWall(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(wakeButton(page)).toHaveCount(0);

    await page.clock.fastForward(125_000);
    await expect(wakeButton(page)).toBeVisible();

    await wakeButton(page).click();
    await expect(wakeButton(page)).toHaveCount(0);
    await expect(styleTab(page, 'casual')).toBeVisible();
  });
});
