// Getting dressed and coming home, on Today and on the tablet on the wall: both have the same row of styles with the clothes below it.
import { expect, type Locator, type Page } from '@playwright/test';
import { button, exactButton, type Place } from './controls.ts';
import { type StyleName, WORDS } from './words.ts';

/** Home or one style in the row on Today and on the wall. "Smart" is not "Smart casual", and the one that is on adds "on now". */
export function styleTab(place: Place, style: StyleName | 'home') {
  const label = style === 'home' ? WORDS.home : WORDS.styles[style];
  return button(styleTabs(place), new RegExp(`^${label}(,|$)`));
}
export const styleTabs = (place: Place) =>
  place.getByRole('group', { name: WORDS.whatToWear, exact: true });

/** That row on Today, with the clothes below it. */
export const stage = (page: Page) =>
  page.getByRole('region', { name: WORDS.whatToWear, exact: true });

export const wearThis = (page: Page) => exactButton(page, WORDS.wearThis);
export const backHome = (page: Page) => exactButton(page, WORDS.backHome);

/** The button on a piece that is shown, which offers others for it. */
export const changeButton = (page: Page, name: string) => button(page, `${WORDS.change} ${name}`);
export const changeButtons = (place: Place) => button(place, new RegExp(`^${WORDS.change} `));

/** The names of the pieces that are shown. */
export const namesOfPieces = (place: Place) =>
  changeButtons(place).evaluateAll(buttons =>
    buttons.map(piece => piece.getAttribute('aria-label')!.replace(/^\S+ /, '')),
  );

/** The first piece in an open sheet that could be put on in place of this one. */
export const otherPieceIn = (sheet: Locator) =>
  sheet.locator('button:has(img):not([aria-pressed=true]):not([disabled])').first();

/** Go out: tap a style, then wear what it shows. */
export async function getDressed(page: Page, style: StyleName = 'casual') {
  await styleTab(page, style).click();
  await wearThis(page).click();
}

/** Come home: press the button, change what is asked, and Done. */
export async function comeHome(page: Page, change?: (sheet: Locator) => Promise<unknown>) {
  await backHome(page).click();
  const sheet = page.getByRole('dialog', { name: WORDS.backHome });
  await expect(sheet).toBeVisible();
  await change?.(sheet);
  await exactButton(sheet, WORDS.done).click();
  await expect(sheet).toBeHidden();
}

/** Keep or Laundry for one piece in that sheet. */
export const sortingButton = (sheet: Locator, name: string, to: 'keep' | 'toLaundry') =>
  exactButton(sheet.getByRole('group', { name, exact: true }), WORDS[to]);

/** The button that puts one garment in the laundry. */
export const laundryButton = (place: Place, name: string) => exactButton(place, `${name}: laundry`);
