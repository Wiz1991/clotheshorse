// Every screen, on every size, in light and dark: nothing sticks out, nothing too small to tap, nothing a screen reader trips over, no errors.
import { mkdirSync } from 'node:fs';
import type { Page, TestInfo } from '@playwright/test';
import { button } from './support/controls.ts';
import { openSignedOutDevice } from './support/devices.ts';
import { findFaults } from './support/faults.ts';
import { backHome, changeButton, comeHome, styleTab, wearThis } from './support/outfits.ts';
import { OLD_TEE } from './support/sample.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

/** In two halves, so that they can run at the same time. */
const SCREENS = [
  [
    'today',
    'wardrobe',
    'item-s1',
    'item-s4',
    'add',
    'laundry',
    'plan',
    'trip-sample-t1',
    'wardrobe-wanted',
  ],
  [
    'you',
    'you-size',
    'you-style',
    'you-photos',
    'you-general',
    'you-connections',
    'you-tablet',
    'you-account',
    'tryon',
    'wall',
  ],
];
const EMPTY_SCREENS = [
  'today',
  'wardrobe',
  'laundry',
  'plan',
  'wardrobe-wanted',
  'you',
  'you-size',
  'you-photos',
  'tryon',
];

/** Where the pictures go, for somebody who wants to look at them all. */
const PICTURES = 'test-results/screens';
mkdirSync(PICTURES, { recursive: true });

const takePicture = (page: Page, testInfo: TestInfo, name: string) =>
  page.screenshot({
    path: `${PICTURES}/${testInfo.project.name}-${name}.png`,
    fullPage: true,
  });

for (const colorScheme of ['light', 'dark'] as const) {
  for (const [index, screens] of SCREENS.entries()) {
    test(`${colorScheme} ${index + 1}: ${screens.join(', ')}`, async ({ page }, testInfo) => {
      test.slow();
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const faults: string[] = [];

      for (const screen of screens) {
        await openScreen(page, screen);
        await page.waitForTimeout(350);
        await takePicture(page, testInfo, `${screen}-${colorScheme}`);
        faults.push(...(await findFaults(page, screen)));
      }

      expect(faults).toEqual([]);
    });
  }
}

for (const screen of ['today', 'wall']) {
  test(`choosing what to wear, on ${screen}`, async ({ page }, testInfo) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const faults: string[] = [];
    const sheet = page.getByRole('dialog');
    const changeTee = changeButton(page, OLD_TEE);

    const check = async (moment: string) => {
      const name = `${screen} ${moment}`;
      await page.waitForTimeout(350);
      await takePicture(page, testInfo, name.replaceAll(' ', '-'));
      faults.push(...(await findFaults(page, name)));
    };
    const closeByButton = async () => {
      await button(sheet, WORDS.close).click();
      await expect(sheet).toBeHidden();
    };

    await openScreen(page, screen);
    await changeTee.click();
    await expect(sheet).toBeVisible();
    await check('sheet for home');
    await closeByButton();

    await styleTab(page, 'smartcasual').click();
    await expect(wearThis(page)).toBeVisible();
    await check('outfit');

    await wearThis(page).click();
    await expect(backHome(page)).toBeVisible();
    await check('outside');

    await backHome(page).click();
    await expect(sheet).toBeVisible();
    await check('coming home');
    await closeByButton();

    await styleTab(page, 'home').click();
    await expect(changeTee).toBeVisible();
    await check('home seen from outside');

    await comeHome(page);
    await expect(backHome(page)).toHaveCount(0);

    expect(faults).toEqual([]);
  });
}

test('the sign-in and first screens', async ({ browser, dresser }, testInfo) => {
  const page = await openSignedOutDevice(browser, dresser, testInfo);
  await page.goto('/');
  const asTablet = button(page, /tablet/i);
  await expect(asTablet).toBeVisible();
  const faults = await findFaults(page, 'sign in');

  await asTablet.click();
  faults.push(...(await findFaults(page, 'connect a tablet')));

  await page.context().close();
  expect(faults).toEqual([]);
});

test.describe('an empty wardrobe', () => {
  test.use({ begin: 'empty' });

  test('welcome and empty screens', async ({ page }, testInfo) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const faults: string[] = [];

    for (const screen of EMPTY_SCREENS) {
      await openScreen(page, screen);
      await page.waitForTimeout(250);
      await takePicture(page, testInfo, `${screen}-empty`);
      faults.push(...(await findFaults(page, `${screen} (empty)`)));
    }

    expect(faults).toEqual([]);
  });
});

test.describe('a broken answer', () => {
  // or the service worker asks the server itself, past the answer that is changed here
  test.use({ serviceWorkers: 'block' });

  test('a fault in one screen leaves the others open', async ({ page, problems }) => {
    problems.allow(/flatMap|undefined is not an object/);
    await page.route('**/api/state', async route => {
      const state = await (await route.fetch()).json();
      // an outfit without its pieces, which no server sends
      await route.fulfill({ json: { ...state, outfits: [{ id: 'broken', name: 'Broken' }] } });
    });

    await openScreen(page, 'wardrobe-outfits');
    await expect(page.getByRole('heading', { name: 'This page has a fault' })).toBeVisible();

    await page.getByRole('link', { name: 'Laundry' }).filter({ visible: true }).first().click();
    await expect(page.getByRole('heading', { name: 'This page has a fault' })).toHaveCount(0);
  });
});
