// Buttons, lists, menus and messages, the way they work on every screen.
import { expect, type Locator, type Page } from '@playwright/test';
import { WORDS } from './words.ts';

/** A page, or a part of one. */
export type Place = Page | Locator;

/** The part of a screen below the bar at the top. */
export const mainView = (page: Page) => page.locator('main#view');

/** Without `exact` a text also fits a longer name: "Save" is in "Save outfit". */
export const button = (place: Place, name: RegExp | string) => place.getByRole('button', { name });
export const exactButton = (place: Place, name: string) =>
  place.getByRole('button', { name, exact: true });

/** Choose from a list that opens on a button, such as Currency or Sort. */
export async function chooseFromList(page: Page, list: string, option: string) {
  await page.getByRole('combobox', { name: list }).first().click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

/** Choose from the menu behind a button. */
export async function chooseFromMenu(page: Page, menu: string, entry: string) {
  await exactButton(page, menu).first().click();
  await page.getByRole('menuitem', { name: entry, exact: true }).click();
}

/** Type a town and take the first suggestion that fits. */
export async function choosePlace(place: Place, town: string, country: RegExp) {
  await place.getByRole('combobox', { name: /town|city|where|place/i }).fill(town);
  const suggestions = place.getByRole('listbox');
  await suggestions.getByRole('option', { name: country }).first().click();
}

/** Closes a sheet if one is open. On a laptop the same thing stands beside the page. */
export async function closeSheet(page: Page) {
  const sheet = page.getByRole('dialog');
  if (await sheet.isVisible()) {
    await page.keyboard.press('Escape');
  }
  await expect(sheet).toHaveCount(0);
}

/** Agree if the app asks whether you are sure, and carry on if it does not. */
export async function agreeIfAsked(page: Page, name: RegExp) {
  await page.waitForTimeout(500);
  const yes = button(page.getByRole('dialog'), name).last();
  if (await yes.isVisible()) {
    await yes.click();
  }
}

/** Gives a name in the sheet that asks for one. */
export async function giveName(page: Page, name: string) {
  const box = page.getByRole('dialog').getByRole('textbox', { name: 'Name' });
  await box.fill(name);
  await box.press('Enter');
}

/** The message at the bottom after a change. */
export const toast = (page: Page) => page.locator('#toast');

/** Takes the last change back, from that message. */
export async function undo(page: Page) {
  await button(toast(page), WORDS.undo).click();
  await expect(toast(page)).toContainText(/undone/i);
}

/** How wide a picture really is, once it has loaded. A broken one gives an error. */
export const widthOfPicture = (picture: Locator) =>
  picture.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    return image.naturalWidth;
  });
