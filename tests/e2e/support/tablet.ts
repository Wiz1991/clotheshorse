import { expect, type Page } from '@playwright/test';
import { button } from './controls.ts';
import type { Dresser } from './dresser.ts';
import { WORDS } from './words.ts';

/** A code that a tablet can be paired with, as somebody's phone would show it. */
export async function makePairingCode(dresser: Dresser, cookie?: string): Promise<string> {
  const { code } = await dresser.call('POST', '/api/tablets/code', undefined, cookie);
  return code;
}

export const pairingCodeBox = (page: Page) =>
  page.getByRole('textbox', { name: WORDS.signIn.pairingCode });

/** Types a pairing code and connects. */
export async function enterPairingCode(page: Page, code: string) {
  await pairingCodeBox(page).fill(code);
  await button(page, WORDS.signIn.connect).click();
}

/** Makes a tablet out of a browser that is not signed in. */
export async function pairFromSignIn(page: Page, code: string) {
  await page.goto('/');
  await button(page, WORDS.signIn.asTablet).click();
  await enterPairingCode(page, code);
}

/** Tap the clock of a paired tablet, which asks what to do. */
export async function openTabletMenu(page: Page) {
  await button(page, WORDS.tablet.clock).click();
  const menu = page.getByRole('dialog', { name: 'This tablet' });
  await expect(menu).toBeVisible();
  return menu;
}

/** The cookie by which the server knows a paired tablet. */
export async function tabletCookie(page: Page) {
  const cookies = await page.context().cookies();
  const cookie = cookies.find(({ name }) => name === 'dresser_wall')!;
  return `dresser_wall=${cookie.value}`;
}
