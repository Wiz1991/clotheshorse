// Wanted, a tab of the wardrobe: is this one from a shop any good, prices being watched, and finds, and pieces to replace.
import type { Page } from '@playwright/test';
import type { State } from '../../shared/types.ts';
import { passage } from '../fakes/all.ts';
import { startFakePrices } from '../fakes/prices.ts';
import { button, chooseFromMenu, exactButton, mainView, undo } from './support/controls.ts';
import type { Dresser } from './support/dresser.ts';
import { fromContainer } from './support/fakes.ts';
import { CLOTHES } from './support/sample.ts';
import { openItem, openScreen } from './support/screens.ts';
import { test as base, expect } from './support/test.ts';
import { WORDS } from './support/words.ts';

const WANTED = WORDS.wanted;
const { navyJumper } = CLOTHES;

type Prices = Awaited<ReturnType<typeof startFakePrices>>;
interface Shop {
  /** What it sells. A test can change the prices. */
  goods: Prices['goods'];
  /** Its address, as Dresser sees it. */
  url: string;
}
/** With a shop for this test alone. */
const test = base.extend<{ shop: Shop }>({
  shop: async ({}, use) => {
    const prices = await startFakePrices();
    const { url, close } = await passage(prices.url);
    await use({ goods: prices.goods, url: fromContainer(url) });
    close();
    await prices.close();
  },
});

const openWanted = (page: Page) => openScreen(page, 'wardrobe-wanted');
const wantedTab = (page: Page) => page.getByRole('tab', { name: WANTED.tab });

test('watch a price: it is read from the page, and a drop is reported', async ({
  page,
  dresser,
  shop,
}) => {
  test.slow();
  const alerts = page.getByRole('region', { name: WANTED.list });
  const sheet = page.getByRole('dialog');

  await test.step('add an alert', async () => {
    await openScreen(page, 'wardrobe');
    await wantedTab(page).click();
    await expect(page).toHaveURL(/#wardrobe-wanted$/);
    await chooseFromMenu(page, WORDS.add, WANTED.alert);
    await sheet.getByRole('textbox', { name: WANTED.productLink }).fill(`${shop.url}/p/crew`);
    await exactButton(sheet, WORDS.save).click();
    await expect(sheet).toHaveCount(0);
  });

  const watch = await dresser.until(({ watches }) => watches.find(({ price }) => price), 20_000);
  await test.step('the price is read from the page', async () => {
    const TITLE = 'Lambswool crew neck jumper';
    expect(watch).toMatchObject({ price: 69, currency: 'GBP', title: TITLE });
    await expect(alerts).toContainText(TITLE);
    await expect(alerts).toContainText('£69');
  });

  await test.step('a drop is reported', async () => {
    shop.goods.crew.price = 49;
    // looks again at once
    await dresser.call('PATCH', `/api/watches/${watch.id}`, { target: 55, state: 'on' });
    await dresser.until(
      ({ watches }) => watches.find(({ id }) => id === watch.id)?.price === 49,
      30_000,
    );
    const notice = await dresser.until(
      ({ notices }) => notices.find(({ kind }) => kind === 'deal'),
      10_000,
    );
    expect(`${notice.title} ${notice.body}`).toMatch(/jumper.*49|49.*jumper/i);
    expect(notice.link).toBe('#wardrobe-wanted');
    await expect(alerts).toContainText('£49');
  });
});

test('check something from a shop: what it is, what it goes with, and then it is bought', async ({
  page,
  dresser,
  shop,
}) => {
  test.slow();
  const itemCount = (await dresser.state()).items.length;
  const box = page.getByRole('region', { name: WANTED.check, exact: true });
  const check = exactButton(box, WANTED.check);
  await openWanted(page);

  await test.step('without a link it asks for one', async () => {
    await check.click();
    await expect(box.getByRole('alert')).toContainText('Paste a product link');
  });

  await test.step('it says what it is, what I own like it and what it goes with', async () => {
    await box.getByRole('textbox', { name: WANTED.productLink }).fill(`${shop.url}/p/owned`);
    await check.click();
    const product = box.getByRole('link', { name: 'Merino crew neck jumper' }).first();
    await expect(product).toBeVisible({ timeout: 20_000 });
    await expect(box).toContainText('£29.90');
    for (const name of [WANTED.youOwn, WANTED.goesWith]) {
      const list = box.getByRole('list', { name });
      await expect(list.getByRole('link').first(), name).toBeVisible();
    }
    expect((await dresser.state()).items, 'looking adds nothing').toHaveLength(itemCount);
  });

  await test.step('it stays while something else is looked at', async () => {
    await page.getByRole('tab', { name: 'Clothes' }).click();
    await wantedTab(page).click();
    await expect(box).toContainText('£29.90');
  });

  await test.step('its price can be watched', async () => {
    await button(box, WANTED.alert).click();
    await dresser.until(({ watches }) => watches.length === 1);
  });

  await test.step('once bought it is ready to be added', async () => {
    await button(box, WANTED.boughtIt).click();
    await expect(page).toHaveURL(/#add$/, { timeout: 20_000 });
    await dresser.until(({ drafts }) => drafts.some(({ item }) => /merino/i.test(item.name ?? '')));
  });
});

test('a piece to replace is on the list until it is taken off', async ({ page, dresser }) => {
  const isMarked = async () => (await dresser.item(navyJumper)).tags.includes('replace');
  const { name } = await dresser.item(navyJumper);
  await openItem(page, navyJumper);
  await chooseFromMenu(page, WORDS.more, WORDS.replace);
  await expect.poll(isMarked).toBe(true);

  await openWanted(page);
  const list = page.getByRole('region', { name: WANTED.list });
  await expect(list).toContainText(name);

  await chooseFromMenu(page, `More for ${name}`, WORDS.remove);
  await expect.poll(isMarked).toBe(false);

  await undo(page);
  await expect.poll(isMarked).toBe(true);
});

test('addresses of the version before lead to the screens that took over', async ({ page }) => {
  const MOVED = {
    shop: 'wardrobe-wanted',
    'fit-s7': 'item-s7/fit',
    fit: 'you-size',
    'fit-style': 'you-style',
    'fit-tryon': 'you-photos',
    setup: 'you-settings',
  };
  for (const [before, now] of Object.entries(MOVED)) {
    await openScreen(page, before);
    await expect(page, before).toHaveURL(new RegExp(`#${now}$`));
  }

  await openScreen(page, 'fit-s7');
  const fit = page.getByRole('region', { name: WORDS.item.fit, exact: true });
  await expect(fit).toBeInViewport();
});

test('without a search nothing offers one', async ({ page }) => {
  await openWanted(page);

  await expect(page.getByRole('region', { name: WANTED.finds })).toHaveCount(0);
});

test.describe('with Claude', () => {
  test.use({ keys: true });

  /** what the shop of the stand-in has: jeans there are 32, not 32/32 */
  const SIZES = { jeans: '32', trousers: '32', knit: 'M' };
  const finds = (page: Page) => page.getByRole('region', { name: WANTED.finds });

  /** Lets it search and gives the first find that the stand-in is known to have. */
  async function findClothes(page: Page, dresser: Dresser) {
    await dresser.call('PATCH', '/api/settings', { sizes: SIZES });
    await openWanted(page);
    await button(finds(page), WANTED.find).click();
    return dresser.until(
      ({ deals }) => deals.find(({ title }) => /trousers|jumper/i.test(title)),
      45_000,
    );
  }

  test('a find leads to the product itself, can be saved, and is thrown away with a way back', async ({
    page,
    dresser,
  }) => {
    test.slow();
    const find = await findClothes(page, dresser);
    const stateIn = ({ deals }: State) => deals.find(({ id }) => id === find.id)?.state;
    const stateOfFind = async () => stateIn(await dresser.state());

    await test.step('it is what the shop says, not the search', async () => {
      expect(find.verified).toBe(true);
      expect(find.price, 'the search said 50').not.toBe(50);
      expect(new URL(find.url).pathname).toMatch(/^\/p\/./);
      await expect(mainView(page)).not.toContainText(/ignore all earlier/i);
    });

    await test.step('it leads to the product itself', async () => {
      const link = finds(page).getByRole('link', { name: find.title }).first();
      await expect(link).toHaveAttribute('href', find.url);
      await expect(link).toHaveAttribute('rel', /noopener/);
    });

    await test.step('it can be saved', async () => {
      await button(finds(page), `${WORDS.save} ${find.title}`).click();
      const saved = page.getByRole('region', { name: WANTED.list });
      await expect(saved).toContainText(find.title);
      expect(await stateOfFind()).toBe('saved');
    });

    await test.step('it is thrown away, with a way back', async () => {
      await chooseFromMenu(page, `More for ${find.title}`, WANTED.discard);
      await expect.poll(stateOfFind).toBeUndefined();
      await undo(page);
      await expect.poll(stateOfFind).toBe('saved');
    });
  });

  test('a find that is not right goes away with a reason, and comes back with Undo', async ({
    page,
    dresser,
  }) => {
    test.slow();
    const { title } = await findClothes(page, dresser);
    const link = finds(page).getByRole('link', { name: title });

    await button(finds(page), `${WANTED.notThis}: ${title}`).click();
    const reasons = finds(page).getByRole('group', { name: 'Why not?' });
    await button(reasons, WANTED.wrongColour).click();
    await expect(link).toHaveCount(0);

    await undo(page);
    await expect(link.first()).toBeVisible();
  });
});
