// The page of one garment.
import type { Locator, Page } from '@playwright/test';
import type { ItemStatus, State } from '../../shared/types.ts';
import {
  button,
  chooseFromMenu,
  exactButton,
  giveName,
  mainView,
  toast,
  undo,
  widthOfPicture,
} from './support/controls.ts';
import { type Dresser, homeOutfitIn, itemIn } from './support/dresser.ts';
import { getDressed, laundryButton } from './support/outfits.ts';
import { asFile, asForm, garment, label } from './support/pictures.ts';
import { CLOTHES } from './support/sample.ts';
import { openItem, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { pause } from './support/time.ts';
import { type StyleName, WORDS } from './support/words.ts';

const ITEM = WORDS.item;
const { navyJumper, cableJumper, whiteTee } = CLOTHES;

const section = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
/** One of the large buttons under the picture. */
const action = (page: Page, name: string) =>
  exactButton(page.getByRole('group', { name: ITEM.actions }), name);

async function openEditForm(page: Page, id: string) {
  await openItem(page, id);
  await page.getByRole('link', { name: ITEM.edit, exact: true }).click();
  const form = page.getByRole('form', { name: ITEM.edit });
  await expect(form).toBeVisible();
  return form;
}
async function saveForm(form: Locator) {
  await button(form, WORDS.save).click();
  await expect(form).toBeHidden();
}

async function addTag(page: Page, tag: string) {
  const box = mainView(page).getByLabel(ITEM.addTag);
  await box.fill(tag);
  await box.press('Enter');
}

test('wear it, put it in the laundry, wash it, have it back clean', async ({ page, dresser }) => {
  const before = await dresser.item(navyJumper);
  const untilStatus = (status: ItemStatus) =>
    dresser.until(state => itemIn(state, navyJumper).status === status);

  await test.step('at home it joins what is on there, and stays on', async () => {
    await openItem(page, navyJumper);
    await action(page, ITEM.wearToday).click();

    const outfit = await dresser.until(state => {
      const atHome = homeOutfitIn(state);
      return atHome?.ids.includes(navyJumper) ? atHome : null;
    });
    const { sweatpants, oldTee } = CLOTHES;
    expect(outfit.ids.toSorted()).toEqual([sweatpants, oldTee, navyJumper]);
    expect((await dresser.state()).wearing).toBeNull();
    await expect(laundryButton(page, before.name)).toBeVisible();
    await expect(mainView(page)).toContainText(WORDS.wearing);
  });

  await test.step('in the laundry it counts as worn once more', async () => {
    await laundryButton(page, before.name).click();
    await untilStatus('basket');
    expect((await dresser.item(navyJumper)).total).toBe(before.total + 1);
  });

  await test.step('washed and clean, it starts at nought', async () => {
    await action(page, ITEM.startWash).click();
    await untilStatus('washing');
    await action(page, ITEM.clean).click();
    await untilStatus('ready');
    expect((await dresser.item(navyJumper)).wears).toBe(0);
  });

  await test.step('into the laundry again, and undo', async () => {
    await action(page, WORDS.toLaundry).click();
    await untilStatus('basket');
    await undo(page);
    await untilStatus('ready');
  });
});

test('outside it goes on over what is worn, and into its place', async ({ page, dresser }) => {
  const SHOES: string[] = [CLOTHES.trainers, CLOTHES.chelseaBoots, CLOTHES.loafers];
  const shoesIn = (ids: string[]) => ids.filter(id => SHOES.includes(id));
  await openScreen(page, 'today');
  await getDressed(page, 'smart');
  const before = await dresser.until(state => state.wearing);
  expect(shoesIn(before.ids)).toHaveLength(1);
  const otherPair = SHOES.find(id => !before.ids.includes(id))!;

  await openItem(page, otherPair);
  await action(page, ITEM.wearToday).click();

  const after = await dresser.until(({ wearing }) =>
    wearing?.ids.includes(otherPair) ? wearing : null,
  );
  expect(shoesIn(after.ids), 'one pair of shoes').toEqual([otherPair]);
  expect(after.ids).toHaveLength(before.ids.length);
  expect(after.occ).toBe('smart');
});

test('what it goes with opens as an outfit, which can be saved', async ({ page, dresser }) => {
  await openItem(page, navyJumper);
  const before = await dresser.state();
  const suggestions = section(page, ITEM.goesWith).getByRole('button');

  await test.step('a few outfits are offered', async () => {
    await expect(suggestions.first()).toBeVisible();
    expect(await suggestions.count()).toBeLessThanOrEqual(4);
  });

  await test.step('looking at one changes nothing', async () => {
    await suggestions.first().click();
    await expect(page.getByRole('link', { name: 'Merino crew' })).toBeVisible();
    const { wearing, plans } = await dresser.state();
    expect([wearing, plans.length], 'looking changes nothing').toEqual([null, before.plans.length]);
  });

  await test.step('it can be saved', async () => {
    await button(page, WORDS.saveOutfit).click();
    await giveName(page, 'Navy day');
    const saved = await dresser.until(state =>
      state.outfits.find(outfit => outfit.name === 'Navy day'),
    );
    expect(saved.ids).toContain(navyJumper);
    await expect(button(page, WORDS.saved)).toBeDisabled();
  });
});

test('its styles and its description are written in the form, and the page follows', async ({
  page,
  dresser,
}) => {
  const form = await openEditForm(page, navyJumper);
  await exactButton(form, WORDS.more).click();
  const styles = form.getByRole('group', { name: ITEM.styles });
  const styleButton = (style: StyleName) => exactButton(styles, WORDS.styles[style]);
  await expect(styles.getByRole('button')).toHaveText(Object.values(WORDS.styles));
  await expect(styleButton('smart')).toHaveAttribute('aria-pressed', 'true');
  await expect(styleButton('street')).toHaveAttribute('aria-pressed', 'false');

  await styleButton('smart').click();
  await styleButton('casual').click();
  await styleButton('street').click();
  await expect(form.getByText(/formality|dressiness/i)).toHaveCount(0);
  await form.getByLabel(ITEM.description).fill('Fine knit, close at the neck');
  await saveForm(form);

  const item = await dresser.until(({ items }) =>
    items.find(({ id, look }) => id === navyJumper && look),
  );
  expect(item.styles).toEqual(['street', 'smartcasual']);
  await expect(mainView(page)).toContainText('Fine knit, close at the neck');
});

test('correct the details of an item, and undo', async ({ page, dresser }) => {
  const form = await openEditForm(page, navyJumper);

  await form.getByLabel(/^name/i).first().fill('Favourite navy jumper');
  await form.getByLabel(/^size/i).first().fill('L');
  await saveForm(form);
  await dresser.until(({ items }) =>
    items.some(({ name, size }) => name === 'Favourite navy jumper' && size === 'L'),
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Favourite navy jumper');

  await undo(page);
  await dresser.until(state => {
    const { name, size } = itemIn(state, navyJumper);
    return name === 'Merino crew' && size === 'M';
  });
});

test('tag it, write a note, and find it by the tag', async ({ page, dresser }) => {
  await test.step('add a tag', async () => {
    await openItem(page, cableJumper);
    await addTag(page, 'ski trip');
    await dresser.until(state => itemIn(state, cableJumper).tags.includes('ski trip'));
  });

  await test.step('write a note', async () => {
    const notes = mainView(page).getByLabel(ITEM.notes, { exact: true });
    await notes.fill('Left cuff mended');
    await notes.blur();
    await dresser.until(state => itemIn(state, cableJumper).notes === 'Left cuff mended');
  });

  await test.step('find it by the tag', async () => {
    await openScreen(page, 'wardrobe');
    await page.getByRole('searchbox', { name: WORDS.wardrobe.search }).fill('ski trip');
    await expect(mainView(page).locator('[data-id]')).toHaveCount(1);
  });

  await test.step('take the tag off', async () => {
    await openItem(page, cableJumper);
    await button(page, `${WORDS.remove} ski trip`).click();
    await dresser.until(state => !itemIn(state, cableJumper).tags.length);
  });
});

test('two tags typed one right after the other are both kept, also on a slow connection', async ({
  page,
  dresser,
}) => {
  await page.route(`**/api/items/${cableJumper}`, async route => {
    await pause(700);
    await route.continue();
  });
  await openItem(page, cableJumper);

  await addTag(page, 'ski trip');
  await addTag(page, 'mended');

  await dresser.until(state => itemIn(state, cableJumper).tags.includes('mended'));
  await page.waitForTimeout(1500); // nothing older arrives after it
  expect((await dresser.item(cableJumper)).tags).toEqual(['ski trip', 'mended']);
  for (const tag of ['ski trip', 'mended']) {
    await expect(button(mainView(page), `${WORDS.remove} ${tag}`)).toBeVisible();
  }
});

test('change where it goes after wearing', async ({ page, dresser }) => {
  await openItem(page, navyJumper);

  await button(section(page, ITEM.care), ITEM.afterWearing).click();

  await dresser.until(state => itemIn(state, navyJumper).after === 'laundry');
});

test('duplicate it, lend it out, look for another one, delete it', async ({ page, dresser }) => {
  const itemCount = (await dresser.state()).items.length;
  const isThere = (state: State) => state.items.some(item => item.id === navyJumper);
  await openItem(page, navyJumper);

  await test.step('lend it out, and have it back', async () => {
    await chooseFromMenu(page, WORDS.more, ITEM.lendOrStore);
    await dresser.until(state => itemIn(state, navyJumper).status === 'away');
    await action(page, WORDS.back).click();
    await dresser.until(state => itemIn(state, navyJumper).status === 'ready');
  });

  await test.step('look for another one', async () => {
    await chooseFromMenu(page, WORDS.more, WORDS.replace);
    await dresser.until(state => itemIn(state, navyJumper).tags.includes('replace'));
  });

  await test.step('duplicate it, which opens the copy', async () => {
    await chooseFromMenu(page, WORDS.more, ITEM.duplicate);
    await dresser.until(state => state.items.length === itemCount + 1);
    await expect(page).not.toHaveURL(/#item-s7$/);
  });

  await test.step('delete it, and take that back', async () => {
    await openItem(page, navyJumper);
    await chooseFromMenu(page, WORDS.more, WORDS.delete);
    await dresser.until(state => !isThere(state));
    await expect(page).toHaveURL(/#wardrobe/);
    await button(toast(page), WORDS.undo).click();
    await dresser.until(isThere);
  });
});

/** Gives the white tee a real photo. */
async function photographWhiteTee(dresser: Dresser): Promise<string> {
  const photo = await asForm(garment(), { kind: 'front' });
  const { data } = await dresser.call('POST', '/api/media', photo);
  await dresser.call('PATCH', `/api/items/${whiteTee}`, { photos: { front: data.id } });
  return data.id;
}

test('the original photo stays available beside the picture that is shown', async ({
  page,
  dresser,
}) => {
  const photoId = await photographWhiteTee(dresser);

  await openItem(page, whiteTee);

  const photo = mainView(page).locator(`img[src*="${photoId}"]`).first();
  await expect(photo).toBeVisible();
  expect(await widthOfPicture(photo)).toBeGreaterThan(100);
});

test.describe('with an AI key', () => {
  test.use({ keys: true });

  test('the care label is read for an item that is already there', async ({ page, dresser }) => {
    test.slow();
    await dresser.call('PATCH', `/api/items/${whiteTee}`, { comp: [], care: null });
    await openItem(page, whiteTee);
    const care = section(page, ITEM.care);

    const photo = await asFile('label', label());
    await care.locator('input[type=file]').first().setInputFiles(photo);

    const item = await dresser.until(
      ({ items }) =>
        items.find(({ id, photos, comp }) => id === whiteTee && photos.label && comp.length),
      60_000,
    );
    expect(item.comp).toEqual([{ fibre: 'cotton', pct: 100 }]);
    expect(item.src.comp, 'to be checked').toBe('guess');
    expect(item.care).toMatchObject({ wash: 'machine', temp: 30 });
    await expect(care).toContainText(/cotton\s*100\s*%/i);
  });
});
