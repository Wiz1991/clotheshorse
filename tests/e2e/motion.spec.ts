import type { Page } from '@playwright/test';
import { mainView } from './support/controls.ts';
import { loadList } from './support/laundry.ts';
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

/** Where things stand on the screen, after a press and with every movement stopped at a moment of it. */
interface Moment {
  tops: number[];
  scrolled: number;
}

/** Presses something and looks at the others at some moments of the movement, in milliseconds. A movement that is stopped does not depend on how fast the computer is. With `again` something else is pressed at the last of them, and what that starts is looked at as well. */
const pressAndLook = (page: Page, press: string, others: string, moments: number[], again = '') =>
  page.evaluate(
    async ([press, others, moments, again]) => {
      /** The page has changed by then, and nothing has been drawn yet: on a slow computer a movement could be over by the next task. */
      const waitForChange = async () => {
        for (let turn = 0; turn < 50; turn++) {
          await null;
        }
      };
      const look = (): Moment => {
        const all = [...document.querySelectorAll<HTMLElement>(others)];
        const tops = all.map(element => element.getBoundingClientRect().top);
        return { tops, scrolled: scrollY };
      };
      const stopped = new Set<Animation>();
      const stopAt = (time: number, isNew = (_: Animation) => true) => {
        for (const animation of document.getAnimations().filter(isNew)) {
          animation.pause();
          animation.currentTime = time;
          stopped.add(animation);
        }
      };
      const seen = [look()];
      const pressOne = async (target: string) => {
        document.querySelector<HTMLElement>(target)!.click();
        await waitForChange();
      };
      await pressOne(press);
      for (const moment of moments) {
        stopAt(moment);
        seen.push(look());
      }
      if (again) {
        await pressOne(again);
        // what began before stays where it was stopped
        stopAt(0, animation => !stopped.has(animation));
        seen.push(look());
      }
      for (const animation of document.getAnimations()) {
        animation.finish();
      }
      await waitForChange();
      return [...seen, look()];
    },
    [press, others, moments, again] as const,
  );

/** Everything that can be seen is where it was a moment ago. */
function expectSamePlaces(page: Page, one: Moment, other: Moment) {
  const { height } = page.viewportSize()!;
  const seen = one.tops.map((top, index) => ({ top, now: other.tops[index] }));
  const leaps = seen.filter(({ top, now }) => top > 0 && top < height && Math.abs(top - now) > 2);
  expect(leaps).toEqual([]);
}

/** Nothing goes further than its new place, and nothing turns round. */
function expectOneWay(moments: Moment[]) {
  for (const index of moments[0].tops.keys()) {
    const tops = moments.map(moment => moment.tops[index]);
    const way = Math.sign(tops.at(-1)! - tops[0]);
    const goesBack = tops.some((top, moment) => moment > 0 && (top - tops[moment - 1]) * way < -1);
    expect(goesBack, tops.map(Math.round).join(', ')).toBe(false);
  }
}

const row = (index: number) => `[aria-label="Loads"] > li:nth-of-type(${index}) > button`;
const ROWS = '[aria-label="Loads"] > li > button';

test('another load opens in one movement, wherever the page is scrolled to', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 1024, 'a laptop shows it beside the list');
  await openScreen(page, 'laundry');
  await expect(loadList(page).getByRole('button', { expanded: true })).toHaveCount(1);

  await test.step('the one below', async () => {
    const [before, atStart, ...rest] = await pressAndLook(page, row(2), ROWS, [0, 50, 150, 300]);
    expectSamePlaces(page, before, atStart);
    expectOneWay([atStart, ...rest]);
    const scrolled = [atStart, ...rest].map(moment => moment.scrolled);
    expect(new Set(scrolled).size, 'the page is scrolled once, before anything is drawn').toBe(1);
  });

  await test.step('the first one, from the end of the page', async () => {
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const [before, atStart, ...rest] = await pressAndLook(page, row(1), ROWS, [0, 50, 150, 300]);
    expectSamePlaces(page, before, atStart);
    expectOneWay([atStart, ...rest]);
  });

  await test.step('and another one while that still moves', async () => {
    const seen = await pressAndLook(page, row(2), ROWS, [0, 100], row(3));
    const [halfWay, pressedAgain] = seen.slice(2);
    expectSamePlaces(page, halfWay, pressedAgain);
  });
});

test('the clothes make room for the filters without a leap', async ({ page }) => {
  await openScreen(page, 'wardrobe');
  await expect(garments(page).first()).toBeVisible();
  const filter = page.getByRole('button', { name: /^Filter/ }).filter({ visible: true });
  await filter.first().evaluate(button => {
    button.dataset.pressed = '';
  });
  const press = '[data-pressed]';
  const [before, atStart, ...rest] = await pressAndLook(page, press, '[data-id]', [0, 50, 150]);
  expectSamePlaces(page, before, atStart);
  expectOneWay([atStart, ...rest]);
});

test('a sheet on a phone is pulled down to close it', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 640, 'only a phone has sheets at the bottom');
  await openScreen(page, 'wardrobe');
  await garments(page).first().click();
  const sheet = page.getByRole('dialog');
  // one that is caught while it still comes in is so low that a little is enough
  await expect(sheet).toBeInViewport({ ratio: 0.99 });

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
