import type { Page } from '@playwright/test';
import {
  assistantButton,
  isBesidePage,
  leaveAssistant,
  messageBox,
  openAssistant,
  say,
  sidebar,
} from './support/assistant.ts';
import { button, exactButton, mainView } from './support/controls.ts';
import { homeOutfitIn, itemIn } from './support/dresser.ts';
import { findFaults } from './support/faults.ts';
import { CLOTHES } from './support/sample.ts';
import { openItem, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

/** The pictures under a question of the assistant. */
const question = (page: Page) => sidebar(page).getByRole('group');

test('one button on every page opens the sidebar, and it never listens by itself', async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await openScreen(page, 'today');
  await expect(mainView(page).getByRole('textbox'), 'no box on the page').toHaveCount(0);

  const SCREENS = ['today', 'wardrobe', 'item-s7', 'laundry', 'plan', 'wardrobe-wanted', 'you'];
  for (const screen of SCREENS) {
    await test.step(screen, async () => {
      await openScreen(page, screen);
      await expect(assistantButton(page), screen).toHaveAttribute('aria-expanded', 'false');
      await expect(sidebar(page)).toHaveCount(0);

      await assistantButton(page).click();
      await expect(sidebar(page)).toBeVisible();
      await expect(messageBox(page)).toBeFocused();
      await expect(button(sidebar(page), 'Stop listening')).toHaveCount(0);

      // beside the page a second press closes it, over the page "Back" does
      if (isBesidePage(page)) {
        await expect(assistantButton(page)).toHaveAttribute('aria-expanded', 'true');
        await assistantButton(page).click();
        await expect(sidebar(page)).toHaveCount(0);
      } else {
        await leaveAssistant(page);
      }
      await expect(assistantButton(page)).toHaveAttribute('aria-expanded', 'false');
    });
  }

  await test.step('planning a trip opens it too', async () => {
    await openScreen(page, 'plan');
    await exactButton(page, WORDS.plan.planTrip).click();
    await expect(sidebar(page)).toBeVisible();
    expect(await findFaults(page, 'the sidebar')).toEqual([]);
  });
});

/** Whether the field has the focus before the tap is over. Phones and tablets open their keyboard for nothing that comes later. */
async function tapAndLook(page: Page) {
  const isInField = page.evaluate(
    () =>
      new Promise<boolean>(resolve => {
        const look = () => resolve(document.activeElement instanceof HTMLTextAreaElement);
        document.addEventListener('click', look, { once: true });
      }),
  );
  await assistantButton(page).click();
  return isInField;
}

/** It is loaded a moment after the page, so that it is there at the first tap. */
async function waitForSidebarFile(page: Page) {
  const file = await page.waitForFunction(
    () =>
      performance
        .getEntriesByType('resource')
        .find(({ name }) => /AssistantSidebar[^/]*\.js$/.test(name))?.name,
  );
  await file.evaluate(name => import(name as string));
}

test('the keyboard opens with it, the first time and the next', async ({ page }) => {
  await openScreen(page, 'today');
  await waitForSidebarFile(page);
  for (const time of ['first', 'second']) {
    expect(await tapAndLook(page), time).toBe(true);
    await expect(messageBox(page)).toBeFocused();
    await leaveAssistant(page);
  }
});

test('say what you wear at home, and take it back', async ({ page, dresser }) => {
  const SAID = [CLOTHES.blackTee, CLOTHES.sweatpants];

  await openScreen(page, 'today');
  await say(page, "I'm wearing the dark grey sweatpants and the black heavyweight t-shirt at home");

  const outfit = await dresser.until(state => {
    const atHome = homeOutfitIn(state);
    return atHome?.ids.includes(CLOTHES.blackTee) ? atHome : null;
  });
  expect(outfit.ids.toSorted()).toEqual(SAID);
  expect((await dresser.state()).settings.homeSet.toSorted()).toEqual(SAID);
  const picture = sidebar(page).locator('img').first();
  await expect(picture, 'what was understood is shown').toBeVisible();

  await button(sidebar(page), WORDS.undo).click();
  await expect(sidebar(page)).toContainText(/undone/i);
  await dresser.until(({ settings }) => !outfit.ids.every(id => settings.homeSet.includes(id)));
});

test('when several could be meant it shows them, and does nothing before the tap', async ({
  page,
  dresser,
}) => {
  const countItems = async () => (await dresser.state()).items.length;
  const itemCount = await countItems();
  const choices = question(page).getByRole('button');

  await test.step('it asks which one', async () => {
    await openScreen(page, 'today');
    await say(page, 'I threw away the t-shirt');
    await expect(choices.first()).toBeVisible();
    expect(await choices.count()).toBeGreaterThan(1);
    expect(await countItems()).toBe(itemCount);
  });

  await test.step('the question is still there after a reload, and a tap answers it', async () => {
    await page.reload();
    await openAssistant(page);
    await choices.first().click();
    await dresser.until(state => state.items.length === itemCount - 1);
  });

  await test.step('undo brings the piece back', async () => {
    await button(sidebar(page), WORDS.undo).last().click();
    await dresser.until(state => state.items.length === itemCount);
  });

  await test.step('none of these leaves everything as it is', async () => {
    await say(page, 'delete the t-shirt');
    await button(sidebar(page), WORDS.assistant.noneOfThese).click();
    await expect(question(page)).toHaveCount(0);
    expect(await countItems()).toBe(itemCount);
  });
});

test('on the page of a garment "this" is that one', async ({ page, dresser }) => {
  await openItem(page, CLOTHES.navyJumper);
  await openAssistant(page);

  await say(page, 'this is a bit small now');

  await dresser.until(state => itemIn(state, CLOTHES.navyJumper).tags.includes('too small'));
  await leaveAssistant(page);
  await expect(mainView(page)).toBeVisible();
});

test('what does not exist is not found, and a near miss is asked about', async ({
  page,
  dresser,
}) => {
  await openScreen(page, 'laundry');
  const itemCount = (await dresser.state()).items.length;

  await say(page, 'I threw away the pink gloves');
  await expect(sidebar(page)).toContainText('Not found: “pink gloves”');

  // there is one scarf, and it is blue: it asks instead of throwing that one away
  await say(page, 'I threw away the pink scarf');
  await expect(button(question(page), /Checked scarf/)).toBeVisible();
  expect((await dresser.state()).items).toHaveLength(itemCount);
});

test('a wash is started by talking, also after a question that was turned down', async ({
  page,
  dresser,
}) => {
  await dresser.call('POST', '/api/laundry/basket', { ids: [CLOTHES.navyJumper], on: true });
  await openScreen(page, 'laundry');
  await say(page, 'I threw away the pink scarf');
  await button(sidebar(page), WORDS.assistant.noneOfThese).click();

  await say(page, 'what am I wearing?');
  await say(page, 'wash the darks');

  const { items } = await dresser.state();
  expect(items.some(item => item.status === 'washing')).toBe(true);
});

test('the way back closes it on a phone', async ({ page }) => {
  test.skip(isBesidePage(page), 'it stands beside the page there');
  await openScreen(page, 'wardrobe');
  await openAssistant(page);

  await page.goBack();

  await expect(sidebar(page)).toBeHidden();
  await expect(page).toHaveURL(/#wardrobe/);
});
