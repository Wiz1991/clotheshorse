import type { Page } from '@playwright/test';
import { dryHours, loadOf } from '../../shared/logic.ts';
import type { Item, ItemStatus, State } from '../../shared/types.ts';
import { button, mainView, toast, undo } from './support/controls.ts';
import { itemIn } from './support/dresser.ts';
import { findFaults } from './support/faults.ts';
import { goBackToLaundry, loadList, loadWith, openLoad } from './support/laundry.ts';
import { laundryButton } from './support/outfits.ts';
import { CLOTHES, OLD_TEE } from './support/sample.ts';
import { openItem, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { DAY, HOUR, MINUTE, pause } from './support/time.ts';
import { WORDS } from './support/words.ts';

const LAUNDRY = WORDS.laundry;
/** The server takes no wash that began earlier than this. */
const MOST_MINUTES_AGO = DAY / MINUTE;

/** A black tee, washed with other dark things. */
const DARK_PIECE = CLOTHES.blackTee;
const LIGHT_PIECE = CLOTHES.whiteShirt;

const allHaveStatus = (state: State, ids: string[], status: ItemStatus) =>
  ids.every(id => itemIn(state, id).status === status);

/** The buttons of the days, on the page of the machine. */
const washDays = (page: Page) => page.getByRole('group', { name: LAUNDRY.washDays });

test('start a wash, and it moves on by the clock', async ({ page, dresser }) => {
  const { items: darks, name } = loadWith(await dresser.state(), DARK_PIECE);
  const ids = darks.map(item => item.id);
  expect(darks.length).toBeGreaterThan(1);
  const main = mainView(page);
  const startButton = button(page, `${LAUNDRY.startWash}, ${name}`);

  await test.step('start it', async () => {
    await openScreen(page, 'laundry');
    await expect(main.getByRole('list', { name: LAUNDRY.loads })).toContainText(name);
    await openLoad(page, name);
    await startButton.click();
    await expect(toast(page)).toBeVisible();
    await dresser.until(state => allHaveStatus(state, ids, 'washing'));
    await expect(button(main, `${LAUNDRY.emptied}, ${name}`)).toBeVisible();
    await expect(main).toContainText(/ready \d\d:\d\d/i);
  });

  await test.step('take that back', async () => {
    await undo(page);
    await dresser.until(state => allHaveStatus(state, ids, 'basket'));
    await expect(startButton).toBeVisible();
  });

  await test.step('started three hours ago: washed, now drying', async () => {
    await dresser.call('POST', '/api/laundry/start', { ids, minutesAgo: 180 });
    await expect(main).toContainText(LAUNDRY.finished);
    await button(page, `${LAUNDRY.emptied}, ${name}`).click();
    await expect(button(page, `${LAUNDRY.putAway}, ${name}`)).toBeVisible();
    await expect(main).toContainText(/dry /i);

    const jeans = darks.find(item => item.type === 'jeans')!; // never in the dryer
    await openItem(page, jeans.id);
    await expect(main).toContainText(/drying|dry /i);
  });

  await test.step('long enough ago that everything is dry: clean without anyone ticking it off', async () => {
    const tee = darks.find(item => item.type === 'tee')!;
    const minutesUntilDry = ((dryHours(tee) + 3) * HOUR) / MINUTE;
    await dresser.call('POST', '/api/laundry/basket', { ids, on: true });
    await dresser.call('POST', '/api/laundry/start', {
      ids,
      minutesAgo: Math.min(MOST_MINUTES_AGO, minutesUntilDry),
    });

    await openItem(page, tee.id);
    await expect(button(page, WORDS.item.wearToday)).toBeVisible();
    await expect(main).not.toContainText(/drying/i);
  });
});

test('a wash that is taken out early dries, and is clean once it is put away', async ({
  page,
  dresser,
}) => {
  const { items, name } = loadWith(await dresser.state(), DARK_PIECE);
  const ids = items.map(item => item.id);
  await dresser.call('POST', '/api/laundry/start', { ids });
  await openScreen(page, 'laundry');
  await openLoad(page, name);

  await button(page, `${LAUNDRY.emptied}, ${name}`).click();
  await button(page, `${LAUNDRY.putAway}, ${name}`).click();

  const state = await dresser.untilState(state => allHaveStatus(state, ids, 'ready'));
  expect(ids.every(id => itemIn(state, id).wears === 0)).toBe(true);
});

test('put pieces in the laundry: one from the list of worn ones, two by picking, one out again', async ({
  page,
  dresser,
}) => {
  const { items } = await dresser.state();
  const hoodie = items.find(item => item.name === 'Zip-free hoodie')!;
  await openScreen(page, 'laundry');

  await test.step('one from the list of worn ones', async () => {
    await expect(laundryButton(page, hoodie.name)).toBeVisible();
    const showAll = button(page, 'Show all');
    if (await showAll.isVisible()) {
      await showAll.click();
    }
    const onAtHome = laundryButton(page, OLD_TEE);
    await expect(onAtHome, 'what is on at home is not in the pile').toHaveCount(0);

    await laundryButton(page, hoodie.name).click();
    await dresser.until(state => itemIn(state, hoodie.id).status === 'basket');
  });

  await test.step('two by picking', async () => {
    await button(page, LAUNDRY.addClothes).click();
    const sheet = page.getByRole('dialog', { name: LAUNDRY.addToLaundry });
    await expect(sheet).toBeVisible();
    await button(sheet, /^Merino crew/).click();
    await button(sheet, /^Oxford shirt/).click();
    await expect(sheet).toContainText('2 selected');
    await button(sheet, new RegExp(`^${WORDS.add}`))
      .last()
      .click();
    await expect(sheet).toBeHidden();
  });

  const canBePicked = ({ name, status }: Item) =>
    ['Merino crew', 'Oxford shirt'].includes(name) && status === 'ready';
  const pickable = items.filter(canBePicked).map(item => item.id);
  const state = await dresser.untilState(
    state => pickable.filter(id => itemIn(state, id).status === 'basket').length === 2,
  );

  // a load opens on its pieces. One that is left out stays in the laundry, and can be taken out of it
  await test.step('one out again', async () => {
    await openLoad(page, loadWith(state, hoodie.id).name);
    await button(page, `${LAUNDRY.leaveOut} ${hoodie.name}`).click();
    await expect(button(page, `${LAUNDRY.putBack} ${hoodie.name}`)).toBeVisible();
    await button(page, `${WORDS.remove} ${hoodie.name}`).click();
    await dresser.until(state => itemIn(state, hoodie.id).status === 'ready');
  });
});

test('mark a stain at the load, and it says what to do', async ({ page, dresser }) => {
  await dresser.call('POST', '/api/laundry/basket', { ids: [DARK_PIECE], on: true });
  const { name } = loadWith(await dresser.state(), DARK_PIECE);
  const piece = await dresser.item(DARK_PIECE);
  const sheet = page.getByRole('dialog', { name: LAUNDRY.stain });
  await openScreen(page, 'laundry');
  await openLoad(page, name);

  await button(mainView(page), LAUNDRY.stain).click();
  const pieceButton = button(sheet, new RegExp(`^${piece.name}`));
  if (await pieceButton.isVisible()) {
    await pieceButton.click();
  }
  await button(sheet, LAUNDRY.coffee).click();
  await expect(sheet).toContainText('Soak in cold water');
  expect(await findFaults(page, 'stain')).toEqual([]);
  await button(sheet, WORDS.save).click();

  await expect(sheet).toBeHidden();
  await dresser.until(state => itemIn(state, DARK_PIECE).tags.includes('stain: drink'));
  const row = mainView(page).getByRole('listitem').filter({ hasText: piece.name });
  await expect(row.last()).toContainText('Soak in cold water');
});

test('two wash days tapped one right after the other are both kept, also on a slow connection', async ({
  page,
  dresser,
}) => {
  await page.route('**/api/settings', async route => {
    await pause(700);
    await route.continue();
  });
  await openScreen(page, 'laundry-settings');
  const days = washDays(page);

  await button(days, 'Monday').click();
  await button(days, 'Thursday').click();

  await page.waitForTimeout(2500);
  expect((await dresser.state()).settings.washDays).toEqual([1, 4]);
  await expect(days.getByRole('button', { pressed: true })).toHaveCount(2);
});

test('wash days: several, one tap each, and a load says on which one', async ({
  page,
  dresser,
}) => {
  const inDays = (count: number) => {
    const date = new Date();
    date.setDate(date.getDate() + count);
    return date;
  };
  const weekday = (date: Date, length: 'long' | 'short') =>
    date.toLocaleDateString('en-GB', { weekday: length });
  const chosen = [inDays(2), inDays(5)];
  const main = mainView(page);
  const days = washDays(page);
  expect(loadOf(await dresser.item(LIGHT_PIECE))).toBe('light');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await test.step('no day is chosen at the start', async () => {
    await openScreen(page, 'laundry');
    const machine = page
      .locator('main, header')
      .getByRole('link', { name: LAUNDRY.machine, exact: true });
    await machine.click();
    await expect(main).toContainText(LAUNDRY.anyDay);
    await expect(days.getByRole('button')).toHaveText([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
  });

  await test.step('two are chosen', async () => {
    for (const date of chosen) {
      const day = button(days, weekday(date, 'long'));
      await day.click();
      await expect(day).toHaveAttribute('aria-pressed', 'true');
    }
    const numbers = chosen.map(date => date.getDay()).sort();
    await dresser.until(state => state.settings.washDays.join() === numbers.join());
    await expect(days.getByRole('button', { pressed: true })).toHaveCount(2);
    await expect(main).not.toContainText(LAUNDRY.anyDay);
    expect(await findFaults(page, 'laundry settings')).toEqual([]);
  });

  await test.step('a load that a plan needs says on which one', async () => {
    await goBackToLaundry(page);
    await dresser.call('POST', '/api/plans', {
      title: 'Concert',
      occ: 'smartcasual',
      at: inDays(4).setHours(19, 0, 0, 0),
      ids: [LIGHT_PIECE, CLOTHES.woolTrousers, CLOTHES.chelseaBoots],
    });
    const { name } = loadWith(await dresser.state(), LIGHT_PIECE);
    const load = loadList(page).getByRole('listitem').filter({ hasText: name });
    const washOnFirstDay = new RegExp(`wash ${weekday(chosen[0], 'short')}`, 'i');
    await expect(load).toContainText(washOnFirstDay);
  });

  await test.step('a second tap takes a day off', async () => {
    await openScreen(page, 'laundry-settings');
    await button(days, weekday(chosen[0], 'long')).click();
    await dresser.until(state => state.settings.washDays.length === 1);
  });
});
