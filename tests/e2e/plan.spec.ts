// The week, events and trips. They are made and changed by talking to the assistant.
import type { Locator, Page } from '@playwright/test';
import { pack, upcoming, washTasks } from '../../shared/logic.ts';
import type { State } from '../../shared/types.ts';
import {
  leaveAssistant,
  openAssistant,
  ownMessage,
  ownMessages,
  say,
  sidebar,
} from './support/assistant.ts';
import { button, closeSheet, exactButton, mainView, undo } from './support/controls.ts';
import { otherPieceIn } from './support/outfits.ts';
import { CLOTHES, LISBON_TRIP, OFFICE_DAY } from './support/sample.ts';
import { openPlan, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { DAY, testZone } from './support/time.ts';
import { WORDS } from './support/words.ts';

const PLAN = WORDS.plan;
const TRIP = WORDS.trip;

const planIn = (state: State, id: string) => state.plans.find(plan => plan.id === id)!;
const hasPlan = (state: State, title: string) => state.plans.some(plan => plan.title === title);
const tripIn = (state: State, id: string) => state.trips.find(trip => trip.id === id);
const tripTo = (state: State, place: string) => state.trips.find(trip => trip.place === place);

/** A day some days from now, the way a person writes it: "3 January". */
const dateIn = (days: number) =>
  new Date(Date.now() + days * DAY).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: testZone(),
  });
const timeOf = (at: number) =>
  new Date(at).toLocaleTimeString('en-GB', {
    timeZone: testZone(),
    hour: '2-digit',
    minute: '2-digit',
  });

/** The buttons that swap a piece of the outfit that is shown. */
const swapButtons = (place: Page | Locator) => button(place, new RegExp(`^${PLAN.swap} `));
const timeBox = (page: Page) => page.getByLabel(PLAN.time, { exact: true });
const packingList = (page: Page) => page.getByRole('region', { name: TRIP.packingList });

test('an event in words, with an outfit and when to wash for it', async ({ page, dresser }) => {
  const { whiteShirt, blueShirt, rollNeck, woolTrousers } = CLOTHES;
  await dresser.call('POST', '/api/laundry/basket', {
    ids: [whiteShirt, blueShirt, rollNeck, woolTrousers],
    on: true,
  });
  await openScreen(page, 'plan');
  // two days ahead: time for a wash, and tomorrow has a plan already
  const day = new Date(Date.now() + 2 * DAY);
  const dayName = day.toLocaleDateString('en-GB', { timeZone: testZone(), weekday: 'long' });
  await say(page, `Dinner with Anna on ${dayName} at 8pm`);
  const plan = await dresser.until(({ plans }) => plans.find(({ title }) => /anna/i.test(title)));

  await test.step('the words are understood', async () => {
    expect(plan.occ).toBe('smartcasual');
    const date = new Date(plan.at);
    expect(date.getDay()).toBe(day.getDay());
    const hour = date.toLocaleString('en-GB', { timeZone: testZone(), hour: '2-digit' });
    expect(hour).toBe('20');
  });

  await test.step('the outfit is shown under the answer and in the week', async () => {
    const answer = sidebar(page).getByRole('region', { name: plan.title });
    const picture = answer.locator('img').first();
    await expect(picture, 'the outfit is shown under the answer').toBeVisible();
    await leaveAssistant(page);

    await openPlan(page, plan.id);
    await closeSheet(page);
    const row = button(mainView(page), /anna/i).first();
    await expect(row).toBeVisible();
    await expect(row.locator('img').first()).toBeVisible();
  });

  await test.step('it says when to wash for it', async () => {
    const state = await dresser.state();
    const planned = upcoming(state).find(coming => coming.plan.id === plan.id)!;
    expect(planned.pick, 'an outfit is ready for it').toBeTruthy();
    expect(washTasks(state).length).toBeGreaterThan(0);

    // whether the best outfit needs a wash depends on the day, so choose one that does
    await dresser.call('PATCH', `/api/plans/${plan.id}`, {
      ids: [whiteShirt, CLOTHES.chinos, CLOTHES.chelseaBoots],
    });
    await expect(mainView(page)).toContainText(/wash by/i);

    await openScreen(page, 'laundry');
    const laundry = mainView(page);
    await expect(laundry, 'the load that is open says what it is for').toContainText(/by .* for /i);
  });
});

test('change a plan: another outfit, another time, by talking, and remove it with undo', async ({
  page,
  dresser,
}) => {
  const timeOfPlan = async () => timeOf(planIn(await dresser.state(), OFFICE_DAY).at);
  await openPlan(page, OFFICE_DAY);

  await test.step('another outfit', async () => {
    const pieces = () =>
      swapButtons(page).evaluateAll(buttons =>
        buttons.map(piece => piece.getAttribute('aria-label')).join(),
      );
    await expect.poll(pieces).not.toBe('');
    const before = await pieces();
    await button(page, WORDS.differentOutfit).click();
    await expect.poll(pieces).not.toBe(before);
  });

  await test.step('another time', async () => {
    await timeBox(page).fill('11:15');
    await timeBox(page).press('Enter');
    await expect.poll(timeOfPlan).toBe('11:15');
  });

  await test.step('another time by talking', async () => {
    await button(page, PLAN.change).click();
    await expect(button(page, 'Not about Office day')).toBeVisible();
    await say(page, 'at 10:30');
    await expect.poll(timeOfPlan).toBe('10:30');
    await leaveAssistant(page);
  });

  await test.step('remove it, and take that back', async () => {
    await openPlan(page, OFFICE_DAY);
    await button(page, WORDS.remove).click();
    await dresser.until(state => !hasPlan(state, 'Office day'));
    await closeSheet(page);
    await undo(page);
    await dresser.until(state => hasPlan(state, 'Office day'));
  });
});

test('a second outfit on the same day, each with its own time', async ({ page, dresser }) => {
  const CASUAL = WORDS.styles.casual;
  await openPlan(page, OFFICE_DAY);

  await button(page, PLAN.addOutfit).click();
  await exactButton(page, CASUAL).click();

  const state = await dresser.untilState(state => hasPlan(state, CASUAL));
  const added = state.plans.find(plan => plan.title === CASUAL)!;
  const officeDay = planIn(state, OFFICE_DAY);
  expect(new Date(added.at).toDateString()).toBe(new Date(officeDay.at).toDateString());
  expect(added.at).toBeGreaterThan(officeDay.at);

  const outfits = page.getByRole('group', { name: WORDS.outfits, exact: true });
  const casualTab = button(outfits, new RegExp(`^${CASUAL}`));
  await expect(casualTab).toHaveAttribute('aria-pressed', 'true');
  await button(outfits, /^Office day/).click();
  await expect(timeBox(page)).toHaveValue('09:00');
});

test('today shows what was worn before, which can be saved as an outfit', async ({
  page,
  dresser,
}) => {
  const { waffleJumper, chinos, loafers } = CLOTHES;
  await dresser.call('POST', '/api/wear', { ids: [waffleJumper, chinos, loafers], occ: 'casual' });
  await dresser.call('POST', '/api/return', { to: {} });

  await openScreen(page, 'plan');

  const today = page.getByRole('list', { name: 'Week' }).locator('[aria-current=date]');
  await expect(today).toContainText(WORDS.home);
  await button(today, /^Casual/).click();
  await expect(button(page, WORDS.saveOutfit)).toBeVisible();
});

test('without a date it asks for one instead of guessing', async ({ page, dresser }) => {
  const planCount = (await dresser.state()).plans.length;
  await openScreen(page, 'plan');

  await say(page, 'Something nice');
  const question = sidebar(page).getByText(WORDS.assistant.when, { exact: true });
  await expect(question).toBeVisible();
  expect((await dresser.state()).plans).toHaveLength(planCount);

  await say(page, 'tomorrow');
  await dresser.until(state => hasPlan(state, 'Something nice'));
});

test('it says what it did not understand', async ({ page, dresser }) => {
  await openScreen(page, 'plan');

  await say(page, `Oslo from ${dateIn(6)} to ${dateIn(8)} with my parents`);

  await expect(sidebar(page)).toContainText(/Not understood: .*with my parents/);
  await dresser.until(state => tripTo(state, 'Oslo'));
});

test('pack for a trip, leave, and come back', async ({ page, dresser }) => {
  await openScreen(page, `trip-${LISBON_TRIP}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lisbon');
  const list = packingList(page);
  const pieces = (checked: boolean) =>
    list
      .getByRole('listitem')
      .filter({ has: page.locator('img') })
      .getByRole('checkbox', { checked });
  await expect(pieces(false).first()).toBeVisible();
  const packedCount = Math.min(3, await pieces(false).count());

  await test.step('pack some pieces and one other thing', async () => {
    for (let packed = 1; packed <= packedCount; packed++) {
      await pieces(false).first().click();
      await expect(pieces(true)).toHaveCount(packed);
    }
    await list.getByRole('checkbox').last().click();
    await dresser.until(({ trips }) => trips[0].packed.length === packedCount + 1);
    await page.reload();
    await expect(pieces(true)).toHaveCount(packedCount);
  });

  await test.step('what is not in the suitcase is named, and can be packed or left', async () => {
    await button(page, TRIP.donePacking).click();
    const question = page.getByRole('dialog');
    await expect(question).toContainText(/not packed/i);
    await expect(button(question, TRIP.leaveOut)).toBeVisible();
    await button(question, TRIP.packAll).click();
    const { items } = await dresser.untilState(({ trips }) => trips[0].state === 'away');
    const packed = items.filter(item => item.status === 'packed');
    expect(packed.length).toBeGreaterThan(packedCount);
  });

  await test.step('come back', async () => {
    await button(page, TRIP.finish).click();
    const { items } = await dresser.untilState(({ trips }) => trips[0]?.state === 'done');
    expect(items.filter(item => item.status === 'packed')).toHaveLength(0);
    await expect(button(page, TRIP.finish)).toHaveCount(0);
  });
});

test('a day of the trip gets something else to do by talking, and another piece with a tap', async ({
  page,
  dresser,
}) => {
  await openScreen(page, `trip-${LISBON_TRIP}`);

  await test.step('something else to do', async () => {
    await button(page, PLAN.change).click();
    await expect(button(page, 'Not about Lisbon')).toBeVisible();
    await say(page, 'hiking on day 2, can wash on day 3, no boots');

    const trip = await dresser.until(({ trips }) =>
      trips.find(({ id, acts }) => id === LISBON_TRIP && acts[1] === 'sporty'),
    );
    expect(trip.how).toMatchObject({ what: { 1: 'Hiking' }, wash: [2], not: ['boot'] });
    const { list } = pack(await dresser.state(), trip);
    expect(list.some(item => item.type === 'boot')).toBe(false);
    await leaveAssistant(page);
  });

  await test.step('another piece', async () => {
    const day = mainView(page).getByRole('listitem').filter({ hasText: 'Hiking' }).first();
    const swap = swapButtons(day).last();
    const nameBefore = (await swap.getAttribute('aria-label'))!;
    await swap.click();

    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    await otherPieceIn(sheet).click();
    const save = exactButton(sheet, WORDS.save);
    if (await save.isVisible().catch(() => false)) {
      await save.click();
    }
    await expect(sheet).toBeHidden();
    await dresser.until(state => tripIn(state, LISBON_TRIP)!.swaps);
    await expect(exactButton(day, nameBefore)).toHaveCount(0);
  });
});

test('a whole trip from one sentence', async ({ page, dresser }) => {
  await openScreen(page, 'plan');
  await say(
    page,
    `Oslo from ${dateIn(5)} to ${dateIn(8)}, a day of hiking, one nice dinner, hand luggage only`,
  );

  const trip = await dresser.until(state => tripTo(state, 'Oslo'));
  await test.step('every part of it is understood', async () => {
    expect(trip).toMatchObject({ days: 4, how: { bag: 'hand' } });
    expect(trip.lat).toBeCloseTo(59.9, 0);
    expect(trip.acts).toContain('sporty');
    expect(trip.acts).toContain('smartcasual');
  });

  await test.step('the answer shows weather, days and clothes, and leads to the trip', async () => {
    const answer = sidebar(page).getByRole('region', { name: 'Oslo' });
    await expect(answer).toContainText(/-?\d+°/);
    await expect(answer.getByRole('listitem')).toHaveCount(4);
    await expect(answer.locator('img').first()).toBeVisible();
    await answer.getByRole('link').first().click();
    await expect(page).toHaveURL(new RegExp(`#trip-${trip.id}`));
    await expect(packingList(page)).toBeVisible();
  });
});

test.describe('with a model', () => {
  test.use({ keys: true });

  test('looks, packs, answers; the talk is kept until it is cleared', async ({ page, dresser }) => {
    await dresser.call('DELETE', `/api/trips/${LISBON_TRIP}`);
    const answer = sidebar(page).getByRole('region', { name: 'Lisbon' });
    await openScreen(page, 'plan');
    await say(page, 'Lisbon in two weeks, two days of hiking');
    const trip = await dresser.until(state => tripTo(state, 'Lisbon'));

    await test.step('it looks, packs and answers', async () => {
      expect(trip.acts[1]).toBe('sporty');
      await expect(answer).toContainText(PLAN.wornAgain);
      const { days } = pack(await dresser.state(), trip);
      expect(days.every(day => day.outfit)).toBe(true);
    });

    await test.step('a change goes to the same trip', async () => {
      await say(page, 'no boots');
      await dresser.until(state => tripIn(state, trip.id)?.how?.not?.includes('boot'));
      await expect(answer, 'one card, under the last answer about it').toHaveCount(1);
    });

    await test.step('the talk is there after a reload', async () => {
      await page.reload();
      await openAssistant(page);
      await expect(ownMessage(page, 'no boots')).toBeAttached();
    });

    await test.step('delete the trip, and take that back', async () => {
      await say(page, 'delete it');
      await dresser.until(state => !tripIn(state, trip.id));
      await button(sidebar(page), WORDS.undo).last().click();
      await dresser.until(state => tripIn(state, trip.id));
      expect(await dresser.countPaid('chat')).toBeGreaterThan(5);
    });

    await test.step('clear the talk', async () => {
      await button(sidebar(page), WORDS.more).click();
      await page.getByRole('menuitem', { name: WORDS.assistant.clear }).click();
      await expect(ownMessages(page)).toHaveCount(0);
      const examples = page.getByRole('list', { name: WORDS.assistant.examples });
      await expect(examples).toBeVisible();
    });
  });
});
