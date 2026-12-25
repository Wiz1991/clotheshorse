import type { Page } from '@playwright/test';
import sharp from 'sharp';
import type { ItemStatus } from '../../shared/types.ts';
import { button, exactButton, mainView, undo } from './support/controls.ts';
import { asForm } from './support/pictures.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const WARDROBE = WORDS.wardrobe;

const garments = (page: Page) => mainView(page).locator('[data-id]');
const searchBox = (page: Page) => page.getByRole('searchbox', { name: WARDROBE.search });

test('find something, open it, and come back to the same place', async ({ page, dresser }) => {
  const itemCount = (await dresser.state()).items.length;

  await test.step('find it', async () => {
    await openScreen(page, 'wardrobe');
    await expect(garments(page)).toHaveCount(itemCount);
    await searchBox(page).fill('oatmeal');
    await expect(garments(page)).toHaveCount(1);
  });

  await test.step('open it', async () => {
    await garments(page).first().click();
    await page.getByRole('link', { name: WORDS.item.details, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cable jumper');
  });

  await test.step('come back to the same place', async () => {
    await page.goBack();
    await expect(page).toHaveURL(/#wardrobe/);
    await expect(searchBox(page)).toHaveValue('oatmeal');
    await expect(garments(page)).toHaveCount(1);
  });

  await test.step('a search without a result can be cleared', async () => {
    await searchBox(page).fill('nothing like this');
    await expect(garments(page)).toHaveCount(0);
    await button(page, WARDROBE.clearFilters).click();
    await expect(garments(page)).toHaveCount(itemCount);
  });
});

test('every picture has a box of the same size, whatever its shape', async ({ page, dresser }) => {
  const { items } = await dresser.state();
  const shapes = [
    { width: 400, height: 1200 },
    { width: 1200, height: 400 },
    { width: 600, height: 600 },
  ];
  for (const [index, shape] of shapes.entries()) {
    const picture = await sharp({ create: { ...shape, channels: 3, background: '#26304f' } })
      .jpeg()
      .toBuffer();
    const form = await asForm(Promise.resolve(picture), { kind: 'shop' });
    const { data } = await dresser.call('POST', '/api/media', form);
    await dresser.call('PATCH', `/api/items/${items[index].id}`, { photos: { shop: data.id } });
  }
  await openScreen(page, 'wardrobe');
  await expect(garments(page)).toHaveCount(items.length);
  await expect(garments(page).locator('img.photo')).toHaveCount(shapes.length);
  // a picture loads once its card is near the screen; before that there is nothing in the card to scroll to
  for (const card of await garments(page)
    .filter({ has: page.locator('img.photo') })
    .all()) {
    await card.scrollIntoViewIfNeeded();
    await expect
      .poll(() => card.locator('img.photo').evaluate(img => (img as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
  }

  const sizes = await garments(page)
    .locator('.bg-tile')
    .evaluateAll(boxes =>
      boxes.map(box => `${(box as HTMLElement).offsetWidth}x${(box as HTMLElement).offsetHeight}`),
    );
  expect([...new Set(sizes)]).toHaveLength(1);
});

test('kinds, filters and sorting', async ({ page, dresser }) => {
  const { items } = await dresser.state();
  const press = (group: string, name: string) =>
    exactButton(page.getByRole('group', { name: group, exact: true }), name).click();
  await openScreen(page, 'wardrobe');

  await test.step('one kind', async () => {
    const kinds = page.getByRole('group', { name: WARDROBE.kind });
    const shoes = button(kinds, WARDROBE.shoes);
    await shoes.click();
    await expect(shoes).toHaveAttribute('aria-pressed', 'true');
    await expect(garments(page)).toHaveCount(3);
    await exactButton(kinds, WORDS.all).click();
  });

  await test.step('one status', async () => {
    const inLaundry = items.filter(item => item.status === 'basket');
    await button(page, WARDROBE.filter).click();
    await press(WARDROBE.status, WARDROBE.inLaundry);
    await expect(garments(page)).toHaveCount(inLaundry.length);
    await press(WARDROBE.status, WORDS.all);
    await expect(garments(page)).toHaveCount(items.length);
  });

  await test.step('the most worn first', async () => {
    const [mostWorn] = items.toSorted((one, other) => other.total - one.total);
    await press(WARDROBE.sort, WARDROBE.mostWorn);
    await expect(garments(page).first()).toContainText(mostWorn.name);
  });
});

test('change several at once, and undo', async ({ page, dresser }) => {
  const bar = page.getByRole('region', { name: WARDROBE.selected });
  const toLaundry = button(bar, WORDS.toLaundry);
  const untilBoth = (status: ItemStatus) =>
    dresser.until(({ items }) => {
      const chosen = items.filter(({ name }) => /^(merino crew|zip-free hoodie)$/i.test(name));
      return chosen.length === 2 && chosen.every(item => item.status === status);
    });

  await test.step('select two', async () => {
    await openScreen(page, 'wardrobe');
    await exactButton(page, WARDROBE.select).click();
    await expect(bar).toBeVisible();
    await expect(toLaundry).toBeDisabled();
    await button(mainView(page), /^merino crew/i).click();
    await button(mainView(page), /^zip-free hoodie/i).click();
    await expect(bar).toContainText('2');
  });

  await test.step('put both in the laundry', async () => {
    await toLaundry.click();
    await untilBoth('basket');
    await expect(bar).toBeHidden();
  });

  await test.step('undo', async () => {
    await undo(page);
    await untilBoth('ready');
  });
});

test('turning a tablet keeps what is being selected', async ({ page }) => {
  const bar = page.getByRole('region', { name: WARDROBE.selected });
  const upright = { width: 820, height: 1180 };
  const landscape = { width: 1180, height: 820 };

  await page.setViewportSize(upright);
  await openScreen(page, 'wardrobe');
  await exactButton(page, WARDROBE.select).click();
  await button(mainView(page), /^merino crew/i).click();
  for (const size of [landscape, upright, landscape]) {
    await page.setViewportSize(size);
    await expect(bar).toContainText('1 selected');
    await expect(bar, 'it is not on its way out').not.toHaveAttribute('data-leaving');
    await expect(button(bar, WORDS.toLaundry)).toBeEnabled();
  }
});
