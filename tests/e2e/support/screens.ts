// Getting to a screen, and knowing that it is there.
import { expect, type Page } from '@playwright/test';
import { mainView } from './controls.ts';
import { WORDS } from './words.ts';

/** Open a screen by its hash and wait until it has drawn. */
export async function openScreen(page: Page, screen: string) {
  await page.goto(`/#${screen}`);
  const view = mainView(page);
  await expect(view).toBeVisible();
  await expect(page.locator('main#view .spinrow, .fullmsg')).toHaveCount(0);
  await expect(view.getByRole('heading').first()).toBeVisible();
}

export const openItem = (page: Page, id: string) => openScreen(page, `item-${id}`);

/** A plan in its week, with the panel or the sheet of that day open. */
export async function openPlan(page: Page, id: string) {
  await openScreen(page, 'today');
  // the page before may still be there for a moment: an address that leads back to that one opens nothing
  await expect(page.locator('nav [aria-current=page]').filter({ visible: true })).toHaveText(
    /Today/,
  );
  await page.goto(`/#plan-${id}`);
  await expect(page.getByRole('group', { name: WORDS.outfits, exact: true })).toBeVisible();
}

/** From here on the service worker answers when there is no connection. */
export const waitForServiceWorker = (page: Page) =>
  page.waitForFunction(async () => {
    const { active } = await navigator.serviceWorker.ready;
    return active?.state === 'activated';
  });
