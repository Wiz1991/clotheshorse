// Today: what is on, getting dressed, coming home, and the clothes for at home.
import type { Page } from '@playwright/test';
import { slot, after as whereItGoes } from '../../shared/logic.ts';
import type { Item, State } from '../../shared/types.ts';
import { button, chooseFromMenu, exactButton, mainView, toast, undo } from './support/controls.ts';
import { openSignedInDevice } from './support/devices.ts';
import { homeOutfitIn, itemIn, outingsIn } from './support/dresser.ts';
import {
  backHome,
  changeButton,
  comeHome,
  getDressed,
  laundryButton,
  namesOfPieces,
  sortingButton,
  stage,
  styleTab,
  styleTabs,
  wearThis,
} from './support/outfits.ts';
import { CLOTHES, OLD_TEE, SWEATPANTS } from './support/sample.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { DAY, HOUR, pause } from './support/time.ts';
import { type StyleName, WORDS } from './support/words.ts';

const STYLES = Object.keys(WORDS.styles) as StyleName[];
const { sweatpants, oldTee } = CLOTHES;

const openToday = (page: Page) => openScreen(page, 'today');
const namesOnStage = (page: Page) => namesOfPieces(stage(page));

/** Home is picked, and exactly these pieces are shown. */
async function expectAtHome(page: Page, names: string[]) {
  await expect(styleTab(page, 'home')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await namesOnStage(page)).sort()).toEqual(names.toSorted());
}

/** Something worn at home goes in the laundry from where it is changed. */
async function putInLaundry(page: Page, name: string) {
  await changeButton(page, name).click();
  const sheet = page.getByRole('dialog');
  await laundryButton(sheet, name).click();
  await expect(sheet).toBeHidden();
}

const totalOf = (state: State, id: string) => itemIn(state, id).total;
const washingIn = (state: State) => state.items.filter(item => item.status === 'washing');

test('home comes first, and a tap on a style shows a whole outfit in the same place', async ({
  page,
  dresser,
}) => {
  const { items } = await dresser.state();
  const slotsOf = (names: string[]) =>
    new Set(names.flatMap(name => items.filter(item => item.name === name).map(slot)));

  await test.step('home comes first', async () => {
    await openToday(page);
    await expectAtHome(page, [SWEATPANTS, OLD_TEE]);
    await expect(styleTab(page, 'home')).toHaveAccessibleName(/on now/);
    await expect(wearThis(page), 'no outfit before a tap').toHaveCount(0);
  });

  for (const style of STYLES) {
    await test.step(`${style} shows a whole outfit`, async () => {
      await styleTab(page, style).click();
      await expect(styleTab(page, style)).toHaveAttribute('aria-pressed', 'true');
      const pressed = styleTabs(page).getByRole('button', { pressed: true });
      await expect(pressed, 'one at a time').toHaveCount(1);
      await expect(wearThis(page)).toBeVisible();
      await expect(button(page, WORDS.differentOutfit)).toBeVisible();

      const slots = slotsOf(await namesOnStage(page));
      expect(slots, style).toContain('bottom');
      expect(slots, style).toContain('shoes');
      expect(slots.has('top') || slots.has('mid'), style).toBe(true);
      expect(await namesOnStage(page), 'home clothes stay at home').not.toContain(SWEATPANTS);
    });
  }

  await test.step('back to home, and nothing was put on by looking', async () => {
    await styleTab(page, 'home').click();
    await expectAtHome(page, [SWEATPANTS, OLD_TEE]);
    await expect(wearThis(page)).toHaveCount(0);
    expect((await dresser.state()).wearing).toBeNull();
  });
});

test('get dressed, come home, the right things go in the basket, and undo', async ({
  page,
  dresser,
}) => {
  const before = await dresser.state();

  const outfit = await test.step('get dressed', async () => {
    await openToday(page);
    await getDressed(page);
    await expect(toast(page)).toContainText(WORDS.wearing);
    const wearing = await dresser.until(state => state.wearing);
    expect(wearing.occ).toBe('casual');
    expect(wearing.ids.length).toBeGreaterThanOrEqual(3);
    await expect(styleTab(page, 'casual')).toHaveAccessibleName(/on now/);
    return wearing;
  });

  await test.step('come home after a reload: each piece goes where its kind goes', async () => {
    await page.reload();
    await expect(mainView(page)).toBeVisible();
    await comeHome(page);
    const after = await dresser.untilState(state => !state.wearing);
    for (const id of outfit.ids) {
      const item = itemIn(before, id);
      const status = whereItGoes(item) === 'laundry' ? 'basket' : 'ready';
      expect(totalOf(after, id), item.name).toBe(item.total + 1);
      expect(itemIn(after, id).status, item.name).toBe(status);
    }
  });

  await test.step('undo', async () => {
    await undo(page);
    const undone = await dresser.untilState(state => state.wearing);
    expect(undone.wearing!.ids).toEqual(outfit.ids);
    for (const id of outfit.ids) {
      expect(totalOf(undone, id), itemIn(before, id).name).toBe(totalOf(before, id));
    }
  });
});

test('not wearing it after all: nothing is counted, and home is on again', async ({
  page,
  dresser,
}) => {
  /** How often everything was worn outside. */
  const totals = (state: State) => state.items.map(item => [item.id, item.home ? 0 : item.total]);
  const before = await dresser.state();
  await openToday(page);
  await getDressed(page, 'smart');
  await dresser.until(state => state.wearing);

  await chooseFromMenu(page, WORDS.more, WORDS.notWearingThis);

  const after = await dresser.untilState(state => !state.wearing && homeOutfitIn(state));
  expect(outingsIn(after)).toEqual([]);
  expect(totals(after)).toEqual(totals(before));
  await expectAtHome(page, [SWEATPANTS, OLD_TEE]);
});

test('coming home asks once: what is changed there counts, the rest is sorted by its kind, and closing changes nothing', async ({
  page,
  dresser,
}) => {
  await openToday(page);
  await getDressed(page);
  const outfit = await dresser.until(state => state.wearing);
  const before = await dresser.state();
  const pieces = outfit.ids.map(id => itemIn(before, id));
  /** A coat or a shoe hangs in the wardrobe again without a question. */
  const hung = pieces.filter(item => whereItGoes(item) === 'wardrobe');
  const asked = pieces.filter(item => !hung.includes(item));
  const [changed, ...others] = asked;
  const usual = (item: Item) => (whereItGoes(item) === 'laundry' ? 'toLaundry' : 'keep');
  const changedTo = usual(changed) === 'toLaundry' ? 'keep' : 'toLaundry';

  await test.step('outside there is nothing to sort', async () => {
    expect(asked.length).toBeGreaterThanOrEqual(2);
    expect(hung.length).toBeGreaterThan(0);
    const laundry = exactButton(stage(page), WORDS.toLaundry);
    await expect(laundry, 'no buttons under the pieces outside').toHaveCount(0);
  });

  const sheet = page.getByRole('dialog', { name: WORDS.backHome });
  await test.step('every piece is already sorted by its kind', async () => {
    await backHome(page).click();
    for (const item of asked) {
      const choice = sortingButton(sheet, item.name, usual(item));
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
    }
    for (const item of hung) {
      const row = sheet.getByRole('listitem').filter({ hasText: item.name });
      await expect(row).toContainText(WORDS.keep);
      await expect(
        sortingButton(sheet, item.name, 'toLaundry'),
        'a coat or a shoe is never asked about',
      ).toHaveCount(0);
    }
  });

  await test.step('closing changes nothing', async () => {
    await sortingButton(sheet, changed.name, changedTo).click();
    await button(sheet, WORDS.close).click();
    await expect(sheet).toBeHidden();
    const state = await dresser.state();
    expect(state.wearing!.ids).toEqual(outfit.ids);
    expect(outingsIn(state)[0].did).toEqual({});
  });

  await test.step('what is changed there counts', async () => {
    await comeHome(page, async openSheet => {
      await sortingButton(openSheet, changed.name, changedTo).click();
      await button(openSheet, WORDS.tooCold).click();
    });
    const after = await dresser.untilState(state => !state.wearing);
    const [outing] = outingsIn(after);
    expect(outing.did[changed.id]).toBe(changedTo === 'keep' ? 'worn' : 'basket');
    for (const item of [...others, ...hung]) {
      const place = whereItGoes(item) === 'laundry' ? 'basket' : 'worn';
      expect(outing.did[item.id], item.name).toBe(place);
    }
    expect(after.settings.warm, 'warmer next time').toBeCloseTo(before.settings.warm + 0.08);
    const entry = after.log.find(worn => worn.id === `w${outing.id}`)!;
    expect(entry.feel).toBe('cold');
  });
});

test('one load and one plan below the clothes, and the rest where it belongs', async ({
  page,
  dresser,
}) => {
  const { whiteShirt, woolTrousers, chelseaBoots } = CLOTHES;
  await dresser.call('POST', '/api/plans', {
    title: 'Concert',
    occ: 'smartcasual',
    at: new Date(Date.now() + 3 * DAY).setHours(19, 0, 0, 0),
    ids: [whiteShirt, woolTrousers, chelseaBoots],
  });
  await dresser.call('PATCH', '/api/settings', {
    place: { name: 'Lisbon', lat: 38.72, lon: -9.14 },
  });
  await dresser.until(state => state.forecast, 20_000);
  const next = page.getByRole('list', { name: 'Next' });
  const startWash = button(next, new RegExp(`^${WORDS.laundry.startWash}, `));

  await test.step('one load and what is next', async () => {
    await openToday(page);
    await expect(startWash).toHaveCount(1);
    await expect(next.getByRole('link')).toHaveCount(2);
  });

  await test.step('a second plan on that day is named', async () => {
    const { plans } = await dresser.state();
    const [first] = plans
      .filter(plan => plan.at > Date.now())
      .sort((one, other) => one.at - other.at);
    const drinks = { title: 'Drinks', occ: 'casual', at: first.at + HOUR };
    await dresser.call('POST', '/api/plans', drinks);
    const plan = next.getByRole('link').last();
    await expect(plan, 'a second one on that day is named').toContainText(', then Drinks ');
  });

  await test.step('nothing else has a heading of its own', async () => {
    for (const name of ['Laundry', 'Worn', 'Plans', 'Earlier']) {
      const heading = mainView(page).getByRole('heading', { name, exact: true });
      await expect(heading).toHaveCount(0);
    }
  });

  await test.step('the weather opens on the next hours', async () => {
    const sheet = page.getByRole('dialog');
    await button(page, /^Weather in/).click();
    await expect(sheet.getByRole('list', { name: 'Next hours' })).toBeVisible();
    await button(sheet, WORDS.close).click();
  });

  await test.step('the load is started from here', async () => {
    const washingBefore = washingIn(await dresser.state()).length;
    await startWash.click();
    await dresser.until(state => washingIn(state).length > washingBefore);
  });

  await test.step('while the machine runs, no other load is offered', async () => {
    const emptied = button(next, new RegExp(`^${WORDS.laundry.emptied}, `));
    await expect(emptied).toBeVisible();
    await expect(startWash).toHaveCount(0);
    await emptied.click();
    await dresser.until(state => state.emptied?.length);
    await expect(emptied).toHaveCount(0);
  });
});

test('swap one piece of the outfit', async ({ page, dresser }) => {
  await openToday(page);
  await styleTab(page, 'casual').click();
  await expect(wearThis(page)).toBeVisible();
  const [, swapped] = await namesOnStage(page);

  await test.step('choose another one', async () => {
    await changeButton(page, swapped).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    const others = sheet
      .locator('button:has(img):not([aria-pressed=true]):not([disabled])')
      .filter({ visible: true });
    expect(await others.count()).toBeGreaterThan(0);
    await others.first().click();
    await expect(sheet).toBeHidden();
    await expect(changeButton(page, swapped)).toHaveCount(0);
  });

  await test.step('it is what is worn', async () => {
    await wearThis(page).click();
    const { wearing, items } = await dresser.untilState(state => state.wearing);
    const swappedItem = items.find(item => item.name === swapped)!;
    expect(wearing!.ids).not.toContain(swappedItem.id);
  });
});

test('a different outfit of the same style, then a different style', async ({ page, dresser }) => {
  const pieces = async () => (await namesOnStage(page)).join();
  await openToday(page);
  await styleTab(page, 'casual').click();
  await expect(wearThis(page)).toBeVisible();
  const firstOutfit = await pieces();
  expect(firstOutfit).toBeTruthy();

  await button(page, WORDS.differentOutfit).click();
  await expect.poll(pieces).not.toBe(firstOutfit);
  const casual = styleTab(page, 'casual');
  await expect(casual, 'still the same style').toHaveAttribute('aria-pressed', 'true');

  await styleTab(page, 'smart').click();
  await expect(styleTab(page, 'smart')).toHaveAttribute('aria-pressed', 'true');
  await expect(casual).toHaveAttribute('aria-pressed', 'false');
  await wearThis(page).click();
  expect((await dresser.until(state => state.wearing)).occ).toBe('smart');
});

test('a plan of today has a tab of its own', async ({ page, dresser }) => {
  const { data: plan } = await dresser.change('POST', '/api/plans', {
    title: 'Concert',
    occ: 'smart',
    at: new Date().setHours(19, 0, 0, 0),
  });
  await openToday(page);
  const tab = button(styleTabs(page), /^Concert, 19:00/);
  const concertBelow = page.getByRole('list', { name: 'Next' }).getByText('Concert');
  await expect(concertBelow).toBeVisible();

  await tab.click();
  await expect(tab).toHaveAttribute('aria-pressed', 'true');
  await expect(concertBelow, 'it is shown above').toHaveCount(0);
  await wearThis(page).click();

  const outing = await dresser.until(state => outingsIn(state)[0]);
  expect(outing).toMatchObject({ planId: plan.id, occ: 'smart' });
  await expect(tab).toHaveAccessibleName(/on now/);
  await expect(backHome(page)).toBeVisible();
  await expect(concertBelow, 'it is what is worn').toHaveCount(0);
});

test('a stain at Back home sends the piece to the laundry', async ({ page, dresser }) => {
  await openToday(page);
  await getDressed(page);
  const { ids } = await dresser.until(state => state.wearing);
  const state = await dresser.state();
  const trousers = ids.map(id => itemIn(state, id)).find(item => slot(item) === 'bottom')!;
  const home = page.getByRole('dialog', { name: WORDS.backHome });
  const stain = page.getByRole('dialog', { name: WORDS.laundry.stain });

  await backHome(page).click();
  await button(home, WORDS.laundry.stain).click();
  await button(stain, new RegExp(`^${trousers.name}`)).click();
  await button(stain, WORDS.laundry.coffee).click();
  await button(stain, WORDS.save).click();
  await expect(stain).toBeHidden();
  await expect(sortingButton(home, trousers.name, 'toLaundry')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await button(home, WORDS.done).click();

  const after = await dresser.untilState(
    current => itemIn(current, trousers.id).status === 'basket',
  );
  expect(itemIn(after, trousers.id).tags).toContain('stain: drink');
});

test('two outfits in one day', async ({ page, dresser }) => {
  const before = await dresser.state();
  await openToday(page);
  await getDressed(page);
  const wearingFirst = await dresser.until(state => state.wearing);

  await getDressed(page, 'smartcasual');
  const changed = await dresser.untilState(state => outingsIn(state).length === 2);
  const [first, second] = outingsIn(changed);
  await test.step('the second one is on', async () => {
    expect(first.ids).toEqual(wearingFirst.ids);
    expect(second.occ).toBe('smartcasual');
    expect(changed.wearing!.ids).toEqual(second.ids);
  });

  // the first one is still there to put away, piece by piece; what was put on again belongs to the second
  const toSort = first.ids
    .filter(id => !second.ids.includes(id))
    .map(id => itemIn(changed, id))
    .filter(item => whereItGoes(item) !== 'wardrobe');
  const [piece] = toSort;
  await test.step('the first one is put away, piece by piece', async () => {
    expect(toSort.length, 'the second outfit is another one').toBeGreaterThan(0);
    const putAway = button(page, WORDS.putAway);
    const sheet = page.getByRole('dialog');
    const unusual = whereItGoes(piece) === 'laundry' ? 'keep' : 'toLaundry';
    await putAway.click();
    await sortingButton(sheet, piece.name, unusual).click();
    await exactButton(sheet, WORDS.done).click();
    await expect(sheet).toBeHidden();
    await expect(putAway).toHaveCount(0);

    const sorted = await dresser.untilState(state => {
      const { ids, did } = outingsIn(state)[0];
      return ids.every(id => did[id]);
    });
    const { did } = outingsIn(sorted)[0];
    expect(did[piece.id]).toBe(unusual === 'keep' ? 'worn' : 'basket');
    expect(sorted.wearing!.ids, 'the second one stays on').toEqual(second.ids);
  });

  await test.step('worn twice on one day is still one wear', async () => {
    await comeHome(page);
    const after = await dresser.untilState(state => !state.wearing);
    expect(outingsIn(after)).toHaveLength(2);
    for (const id of [...second.ids, piece.id]) {
      expect(totalOf(after, id), itemIn(after, id).name).toBe(totalOf(before, id) + 1);
    }
    await expect(mainView(page)).not.toContainText(/NaN|undefined|Invalid/);
  });
});

test.describe('on a slow connection', () => {
  // what goes through it cannot be slowed down
  test.use({ serviceWorkers: 'block' });

  for (const screen of ['today', 'wall']) {
    test(`${screen}: a tap right after getting dressed or coming home is not taken back`, async ({
      page,
    }) => {
      let slowAnswers = 0;
      await openScreen(page, screen);
      await expect(styleTab(page, 'home')).toHaveAttribute('aria-pressed', 'true');
      await page.route('**/api/state', async route => {
        slowAnswers++;
        await pause(700);
        await route.continue();
      });

      await test.step('after getting dressed', async () => {
        await getDressed(page);
        await expect(backHome(page)).toBeVisible();
        const smart = styleTab(page, 'smart');
        await smart.click();
        await page.waitForTimeout(3000);
        expect(slowAnswers, 'it was slow').toBeGreaterThan(0);
        await expect.soft(smart, 'after getting dressed').toHaveAttribute('aria-pressed', 'true');
      });

      await test.step('after coming home', async () => {
        await styleTab(page, 'casual').click();
        await comeHome(page);
        await expect(styleTab(page, 'home')).toHaveAccessibleName(/on now/);
        const sporty = styleTab(page, 'sporty');
        await sporty.click();
        await page.waitForTimeout(3000);
        await expect.soft(sporty, 'after coming home').toHaveAttribute('aria-pressed', 'true');
      });
    });
  }
});

test('a change on one device shows on the other by itself', async ({ page, dresser, browser }) => {
  await openScreen(page, 'laundry');
  const otherPage = await openSignedInDevice(browser, dresser);
  await openScreen(otherPage, 'wardrobe');

  await dresser.call('PATCH', `/api/items/${CLOTHES.whiteTee}`, {
    name: 'Tee from the other phone',
  });
  await expect(otherPage.getByText('Tee from the other phone').first()).toBeVisible();

  await openToday(otherPage);
  await openToday(page);
  await getDressed(page);
  await expect(backHome(otherPage)).toBeVisible();
});

test('the clothes for at home are chosen once, and are on again after going out and back', async ({
  page,
  dresser,
}) => {
  const CHINOS = 'Washed chinos';
  const CABLE_JUMPER = 'Cable jumper';
  const CHOSEN = [CLOTHES.chinos, CLOTHES.cableJumper];
  const isOn = (state: State) => homeOutfitIn(state)?.ids.toSorted().join() === CHOSEN.join();
  const sheet = page.getByRole('dialog');
  const choose = async (name: string) => {
    await button(sheet, new RegExp(`^${name}`)).click();
    await expect(sheet).toBeHidden();
  };
  await openToday(page);
  await expectAtHome(page, [SWEATPANTS, OLD_TEE]);

  await test.step('another one in its place', async () => {
    await changeButton(page, SWEATPANTS).click();
    await choose(CHINOS);
    await expectAtHome(page, [CHINOS, OLD_TEE]);
  });

  await test.step('one more', async () => {
    await exactButton(stage(page), WORDS.add).click();
    await expect(page.getByRole('dialog', { name: WORDS.add })).toBeVisible();
    await choose(CABLE_JUMPER);
    await expectAtHome(page, [CHINOS, OLD_TEE, CABLE_JUMPER]);
  });

  await test.step('one less', async () => {
    await changeButton(page, OLD_TEE).click();
    await button(sheet, WORDS.takeOff).click();
    await expect(sheet).toBeHidden();
    await expectAtHome(page, [CHINOS, CABLE_JUMPER]);
  });

  await test.step('that is the choice from now on', async () => {
    await dresser.until(isOn);
    const { settings, wearing } = await dresser.state();
    expect(settings.homeSet.toSorted(), 'from now on, not only today').toEqual(CHOSEN);
    expect(wearing, 'being at home is not going out').toBeNull();
  });

  await test.step('outside one can look what waits at home', async () => {
    await getDressed(page, 'sporty');
    await dresser.until(state => state.wearing);
    await expect(backHome(page)).toBeVisible();
    await styleTab(page, 'home').click();
    await expectAtHome(page, [CHINOS, CABLE_JUMPER]);
  });

  await test.step('they are on again after coming home', async () => {
    await comeHome(page);
    await expect(toast(page)).toContainText(WORDS.atHome);
    await dresser.until(state => !state.wearing && isOn(state));
    await expectAtHome(page, [CHINOS, CABLE_JUMPER]);
    const home = styleTab(page, 'home');
    await expect(home, 'they are on, not only named').toHaveAccessibleName(/on now/);
    await page.reload();
    await expectAtHome(page, [CHINOS, CABLE_JUMPER]);
  });
});

test('what goes in the laundry at home makes room for a clean one of the same kind, and one Undo takes both back', async ({
  page,
  dresser,
}) => {
  const before = await dresser.state();
  await openToday(page);
  await putInLaundry(page, OLD_TEE);
  const changed = await dresser.untilState(state => itemIn(state, oldTee).status === 'basket');
  const atHome = homeOutfitIn(changed)!.ids;
  const nextId = atHome.find(id => id !== sweatpants)!;

  await test.step('a clean tee takes its place', async () => {
    expect(atHome, 'the trousers stay on').toContain(sweatpants);
    expect(atHome).toHaveLength(2);
    expect(nextId).not.toBe(oldTee);
    const next = itemIn(changed, nextId);
    expect([next.type, next.status]).toEqual(['tee', 'ready']);
    expect(changed.settings.homeSet.toSorted()).toEqual([sweatpants, nextId].sort());
    await expectAtHome(page, [SWEATPANTS, next.name]);
  });

  await test.step('one Undo takes both back', async () => {
    await undo(page);
    const undone = await dresser.untilState(state => homeOutfitIn(state)?.ids.includes(oldTee));
    expect(itemIn(undone, oldTee).status).toBe('ready');
    expect(homeOutfitIn(undone)!.ids.toSorted()).toEqual([sweatpants, oldTee]);
    expect(undone.settings.homeSet).toEqual(before.settings.homeSet);
    expect(totalOf(undone, nextId)).toBe(totalOf(before, nextId));
    await expectAtHome(page, [SWEATPANTS, OLD_TEE]);
  });
});

test('without a clean one it says where the piece is', async ({ page, dresser }) => {
  const { items } = await dresser.state();
  const otherTees = items.filter(item => item.type === 'tee' && item.id !== oldTee);
  await dresser.call('POST', '/api/laundry/basket', {
    ids: otherTees.map(item => item.id),
    on: true,
  });
  await openToday(page);
  await putInLaundry(page, OLD_TEE);
  await dresser.until(state => itemIn(state, oldTee).status === 'basket');
  const sheet = page.getByRole('dialog');

  await test.step('it stays on, and says that it is in the laundry', async () => {
    await expectAtHome(page, [SWEATPANTS, OLD_TEE]);
    await expect(changeButton(page, OLD_TEE)).toContainText(WORDS.toLaundry);
  });

  await test.step('it cannot go in the laundry twice', async () => {
    await changeButton(page, OLD_TEE).click();
    await expect(sheet).toBeVisible();
    await expect(laundryButton(sheet, OLD_TEE)).toHaveCount(0);
    await button(sheet, WORDS.close).click();
  });

  await test.step('the other piece still can', async () => {
    await changeButton(page, SWEATPANTS).click();
    await expect(laundryButton(sheet, SWEATPANTS)).toBeVisible();
  });
});

test.describe('nothing chosen for at home', () => {
  test.use({ begin: 'empty' });

  test('it asks once, and keeps the answer', async ({ page, dresser }) => {
    const TEE = { type: 'tee', name: 'Soft tee', hex: '#445566' };
    const TROUSERS = { type: 'sweats', name: 'Soft trousers', hex: '#445566' };
    await dresser.call('PATCH', '/api/settings', { onboarded: true });
    await dresser.call('POST', '/api/items', TEE);
    await dresser.call('POST', '/api/items', TROUSERS);
    const sheet = page.getByRole('dialog', { name: WORDS.atHome });
    const wear = exactButton(sheet, WORDS.wear);

    await test.step('it asks', async () => {
      await openToday(page);
      await expect(stage(page)).toContainText(WORDS.whatAtHome);
      await button(stage(page), WORDS.choose).click();
      await expect(wear, 'nothing chosen yet').toBeDisabled();
    });

    await test.step('and keeps the answer', async () => {
      await button(sheet, new RegExp(`^${TEE.name}`)).click();
      await button(sheet, new RegExp(`^${TROUSERS.name}`)).click();
      await wear.click();
      await expect(sheet).toBeHidden();
      await expectAtHome(page, [TEE.name, TROUSERS.name]);
      expect((await dresser.state()).settings.homeSet).toHaveLength(2);
    });
  });
});
