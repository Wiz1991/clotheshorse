// Talking to the assistant in a scenario. It is one sidebar for every page, opened by the button at the top, on a phone by the one at the bottom: beside the page on a laptop, over it on anything narrower.
import { expect, type Page } from '@playwright/test';
import { button, exactButton, mainView } from './controls.ts';
import { WORDS } from './words.ts';

/** From this width on it stands beside the page. */
const LAPTOP = 1024;
export const isBesidePage = (page: Page) => (page.viewportSize()?.width ?? 0) >= LAPTOP;

export const sidebar = (page: Page) =>
  page.locator(`section[aria-label="${WORDS.assistant.name}"]`);

/** The way in: only one of the two is there. */
export const assistantButton = (page: Page) =>
  exactButton(page.locator('#bar, nav'), WORDS.assistant.name);

export const messageBox = (page: Page) =>
  sidebar(page).getByRole('textbox', { name: WORDS.assistant.message });

/** What the person wrote, in the conversation. */
export const ownMessages = (page: Page) => sidebar(page).locator('[data-mine]');
export const ownMessage = (page: Page, text: string) =>
  ownMessages(page).filter({ hasText: text }).last();

/** Opens it unless it is open. On a phone it is there again by itself after a reload, like any page one can go back from. */
export async function openAssistant(page: Page) {
  await expect(mainView(page)).toBeVisible();
  const comesBackByItself = await page.evaluate(() => Boolean(history.state?.assistant));
  if (!comesBackByItself && !(await sidebar(page).isVisible())) {
    await assistantButton(page).click();
  }
  await expect(sidebar(page)).toBeVisible();
}

/** Sends a message and waits until the answer is complete. */
export async function say(page: Page, text: string) {
  await openAssistant(page);
  await messageBox(page).fill(text);
  await button(sidebar(page), WORDS.assistant.send).click();
  await expect(ownMessage(page, text)).toBeVisible();
  await expect(button(sidebar(page), WORDS.assistant.stop)).toHaveCount(0);
}

/** Out of it again: "Back" where it covers the page, "Close" beside it. */
export async function leaveAssistant(page: Page) {
  if (await sidebar(page).isVisible()) {
    const wayOut = new RegExp(`^(${WORDS.assistant.back}|${WORDS.close})$`);
    await button(sidebar(page), wayOut).filter({ visible: true }).click();
  }
  await expect(sidebar(page)).toBeHidden();
}
