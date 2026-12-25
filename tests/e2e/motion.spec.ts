import type { Page } from '@playwright/test';
import { mainView } from './support/controls.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';

const garments = (page: Page) => mainView(page).locator('[data-id]');
/** What is on its way out. */
const leaving = (page: Page) => page.locator('[data-leaving]');

/** A finger that goes down over the middle of the sheet. WebKit has no way to send real ones. */
const pullDown = (page: Page, distance: number) =>
  page.getByRole('dialog').evaluate(async (sheet, way) => {
    const { left, top, width } = sheet.getBoundingClientRect();
    const x = left + width / 2;
    const send = (type: string, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      const touches = type === 'touchend' ? [] : [{ clientX: x, clientY: y }];
      Object.defineProperty(event, 'touches', { value: touches });
      sheet.dispatchEvent(event);
    };
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const start = top + 20;
    send('touchstart', start);
    for (let step = 1; step <= 10; step++) {
      send('touchmove', start + (way * step) / 10);
      await nextFrame();
    }
    // held still, so only how far it was pulled counts
    await new Promise(resolve => setTimeout(resolve, 120));
    send('touchend', start + way);
  }, distance);

/** What goes when a sheet closes, from the lowest to the one on top. */
const watchLeaving = (page: Page) =>
  page.evaluateHandle(() => {
    const seen: string[] = [];
    new MutationObserver(() => {
      const gone = document.querySelectorAll<HTMLElement>('body > [data-leaving]');
      if (gone.length > 1) {
        seen.splice(0, seen.length, ...[...gone].map(({ dataset }) => dataset.slot ?? ''));
      }
    }).observe(document.body, { childList: true });
    return seen;
  });

test('a sheet on a phone is pulled down to close it', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 640, 'only a phone has sheets at the bottom');
  await openScreen(page, 'wardrobe');
  await garments(page).first().click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();

  await test.step('a little is not enough: it springs back', async () => {
    await pullDown(page, 60);
    await page.waitForTimeout(700);
    await expect(sheet).toBeInViewport({ ratio: 0.99 });
  });

  await test.step('further down it goes, and nothing of it stays', async () => {
    const { height } = (await sheet.boundingBox())!;
    const order = await watchLeaving(page);
    await pullDown(page, height * 0.7);
    await expect(sheet).toHaveCount(0);
    await expect(leaving(page)).toHaveCount(0);
    expect(await order.jsonValue(), 'the veil stays under the sheet').toEqual([
      'dialog-overlay',
      'dialog-content',
    ]);
  });
});

test('whoever is quick does not wait for a page to arrive', async ({ page }) => {
  await openScreen(page, 'today');
  await page.evaluate(() => {
    for (const address of ['wardrobe', 'laundry', 'plan', 'wardrobe']) {
      location.hash = address;
    }
  });
  await expect(page).toHaveURL(/#wardrobe$/);
  await expect(garments(page).first()).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-turn');
});

test('with less motion pages and sheets still open and close', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openScreen(page, 'wardrobe');
  await garments(page).first().click();
  await page.getByRole('link', { name: /Details/ }).click();
  await expect(page).toHaveURL(/#item-/);
  await page.goBack();
  await expect(garments(page).first()).toBeVisible();
  await expect(leaving(page)).toHaveCount(0);
});
