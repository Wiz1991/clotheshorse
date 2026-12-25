// Clothes coming in: from photos, a shop, the mailbox and a receipt.
import type { Page } from '@playwright/test';
import {
  button,
  chooseFromList,
  exactButton,
  mainView,
  widthOfPicture,
} from './support/controls.ts';
import { fakes, fakeUrl } from './support/fakes.ts';
import { asFile, garment, label, receipt, texture } from './support/pictures.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const ADDING = WORDS.adding;
const ANGLES = { front: garment, texture, label };
type Angle = keyof typeof ANGLES;

const toReview = (page: Page) => page.getByRole('region', { name: ADDING.toReview });
const chooseSeveral = (page: Page) => mainView(page).locator('input[type=file][multiple]').first();
const saveFirst = (page: Page) => button(toReview(page), new RegExp(`^${WORDS.save}`)).first();

/** One picture for the garment on screen: the next angle on a phone, its own tile elsewhere. A drawn picture may be doubted, and then it is used anyway. */
async function addPhoto(page: Page, angle: Angle) {
  const photo = await asFile(angle, ANGLES[angle]());
  const tile = page.getByLabel(new RegExp(`^add ${ADDING[angle]} photo`, 'i'));
  if (await tile.count()) {
    await tile.first().setInputFiles(photo);
  } else {
    const angles = page.getByRole('group', { name: ADDING.angles });
    await button(angles, new RegExp(`^${ADDING[angle]}`, 'i')).click();
    await mainView(page).locator('input[type=file]').first().setInputFiles(photo);
  }

  await expect(page.getByText(ADDING.checking)).toHaveCount(0, { timeout: 30_000 });
  const useAnyway = exactButton(page, ADDING.useAnyway);
  if (await useAnyway.isVisible()) {
    await useAnyway.click();
  }
}

const openFirstReview = (page: Page) =>
  mainView(page).locator('a[href^="#add-review-"]').first().click();

/** On some screens the review opens by itself, on others it is opened from the list. */
async function openReviewUnlessOpen(page: Page) {
  if (!page.url().includes('add-review')) {
    await openScreen(page, 'add');
    await openFirstReview(page);
  }
}

/** Check what was found and take it into the wardrobe. */
async function accept(page: Page, type?: string) {
  const save = exactButton(page, WORDS.save);
  await expect(save).toBeEnabled({ timeout: 90_000 });
  if (type) {
    await chooseFromList(page, ADDING.type, type);
  }
  const review = page.url();
  await save.click();
  await expect(page, 'it goes on by itself').not.toHaveURL(review);
}

async function lookUpLink(page: Page, url: string) {
  await openScreen(page, 'add-link');
  await page.getByRole('textbox', { name: ADDING.productPage }).fill(url);
  await exactButton(page, ADDING.find).click();
}

test.describe('starting from nothing', () => {
  test.use({ begin: 'empty', heavy: true });

  test('photograph a garment and find it in the wardrobe, without any key', async ({
    page,
    dresser,
  }) => {
    test.setTimeout(150_000);

    await test.step('take three photos', async () => {
      await openScreen(page, 'add-photos');
      await addPhoto(page, 'front');
      await addPhoto(page, 'texture');
      await addPhoto(page, 'label');
      await exactButton(page, ADDING.done).click();

      const draft = await dresser.until(
        state => state.drafts.find(draft => draft.state === 'ready'),
        90_000,
      );
      expect(draft.item.photos!.cut, 'the background is gone').toBeTruthy();
    });

    await test.step('review it', async () => {
      await openScreen(page, 'add');
      const heading = page.getByRole('heading', { name: new RegExp(ADDING.toReview) });
      await expect(heading).toBeVisible();
      await openFirstReview(page);
      await accept(page, 'Shirt');
    });

    const item = await dresser.until(state => state.items[0], 20_000);
    await test.step('what the photos and the label say is kept', async () => {
      expect(item.type).toBe('shirt');
      expect(item.photos.front).toBeTruthy();
      expect(item.photos.label).toBeTruthy();
      expect(item.comp).toEqual([
        { fibre: expect.stringMatching(/cotton/i), pct: 80 },
        { fibre: expect.stringMatching(/polyamide/i), pct: 20 },
      ]);
      expect(item.src.comp).toBe('label');
      expect(item.size).toBe('M');
    });

    await test.step('it is in the wardrobe with its picture', async () => {
      await openScreen(page, 'wardrobe');
      // a doubtful cut-out is kept, but the photo is shown
      const { shown, front, cut } = item.photos;
      const shownId = shown === 'front' ? front : cut;
      const picture = mainView(page).locator(`img[src*="${shownId}"]`).first();
      await expect(picture).toBeVisible();
      expect(await widthOfPicture(picture)).toBeGreaterThan(50);
    });

    await test.step('it has a page of its own', async () => {
      await page.goto(`/#item-${item.id}`);
      // on a phone it stands in the bar at the top
      const heading = page.getByRole('heading', { name: item.name, exact: true }).first();
      await expect(heading).toBeVisible();
    });
  });

  test('photos added right after opening are sent once, also when the look for unfinished ones is slow', async ({
    page,
    dresser,
  }) => {
    test.setTimeout(120_000);
    // the second look, four seconds after opening, gets its answer from the disk six seconds late; meanwhile everything is sent
    await page.addInitScript(() => {
      const SLOW_LOOK = 2;
      const DELAY = 6000;
      const getAllKeys = IDBObjectStore.prototype.getAllKeys;
      let looks = 0;
      IDBObjectStore.prototype.getAllKeys = function (...args) {
        const request = getAllKeys.apply(this, args);
        const transaction = this.transaction;
        looks++;
        if (looks === SLOW_LOOK) {
          Object.defineProperty(transaction, 'oncomplete', {
            set(onComplete) {
              transaction.addEventListener('complete', event => {
                (window as any).hasLooked = true;
                setTimeout(() => {
                  onComplete.call(transaction, event);
                  (window as any).hasAnswered = true;
                }, DELAY);
              });
            },
          });
        }
        return request;
      };
    });
    await page.route('**/api/drafts', async route => {
      await page.waitForFunction(() => (window as any).hasLooked);
      await route.continue();
    });

    await openScreen(page, 'add-photos');
    await chooseSeveral(page).setInputFiles([
      await asFile('a', garment('#2f5a86')),
      await asFile('b', garment('#7a2f3a')),
    ]);
    await button(page, ADDING.oneItemEach).click();

    await dresser.until(state => state.drafts.length === 2, 30_000);
    const hasAnswered = await page.evaluate(() => (window as any).hasAnswered);
    expect(hasAnswered, 'all sent before the late answer').toBeFalsy();
    await page.waitForFunction(() => (window as any).hasAnswered);
    await page.waitForTimeout(4000);
    expect((await dresser.state()).drafts).toHaveLength(2);
  });

  test('three garments at once from one pile of pictures', async ({ page, dresser }) => {
    test.setTimeout(180_000);

    await test.step('each picture becomes a garment to review', async () => {
      await openScreen(page, 'add-photos');
      const pile = await Promise.all([
        asFile('blue', garment('#2f5a86')),
        asFile('red', garment('#7a2f3a')),
        asFile('sand', garment('#c9b28a')),
      ]);
      await chooseSeveral(page).setInputFiles(pile);
      await button(page, ADDING.oneItemEach).click();
      await dresser.until(
        state => state.drafts.filter(draft => draft.state === 'ready').length === 3,
        150_000,
      );

      await openScreen(page, 'add');
      await expect(toReview(page).getByRole('listitem')).toHaveCount(3);
    });

    await test.step('one is accepted, and the next one opens', async () => {
      await openFirstReview(page);
      await accept(page, 'T-shirt');
      await dresser.until(state => state.items.length === 1 && state.drafts.length === 2);
      await expect(page, 'goes on with the next one').toHaveURL(/#add-review-/);
    });

    await test.step('one is deleted', async () => {
      await button(page, ADDING.discard).click();
      await dresser.until(state => state.drafts.length === 1);
    });
  });
});

test.describe('from a shop', () => {
  test.use({ heavy: true });

  test('a shop link fills in name, price, colour and cloth', async ({ page, dresser }) => {
    test.slow();
    const NAME = 'Regular Fit Oxford shirt';

    await lookUpLink(page, `${fakeUrl('shop')}/en_gb/productpage.1023456002.html`);
    await dresser.until(state => state.drafts.find(draft => draft.state === 'ready'), 60_000);
    await openReviewUnlessOpen(page);
    await expect(page.getByRole('heading', { name: NAME })).toBeVisible();
    await accept(page);

    const item = await dresser.until(state => state.items.find(item => item.name === NAME));
    expect(item).toMatchObject({
      type: 'shirt',
      brand: 'H&M',
      colour: 'Light blue',
      price: 19.99,
      currency: 'GBP',
      comp: [{ fibre: expect.stringMatching(/^cotton$/i), pct: 100 }],
    });
    expect(item.photos.shop).toBeTruthy();
    expect(item.src.comp).toBe('shop');
  });
});

test('a link that leads nowhere says so in words', async ({ page, dresser }) => {
  await lookUpLink(page, `${fakeUrl('shop')}/walled`);
  await dresser.until(state => state.drafts.find(draft => draft.state === 'failed'), 20_000);

  await openReviewUnlessOpen(page);
  await expect(mainView(page).getByRole('alert').first()).toBeVisible();

  await button(page, ADDING.discard).click();
  await dresser.until(state => !state.drafts.length);
});

test.describe('from the mailbox', () => {
  test.use({ heavy: true });

  test('order emails: connect the mailbox, tick, add, and never act on what a letter says', async ({
    page,
    dresser,
  }) => {
    test.slow();
    const ownItems = async () => (await dresser.state()).items.filter(item => !item.sample);
    const ownItem = async (name: RegExp) => (await ownItems()).find(item => name.test(item.name));

    await test.step('connect the mailbox', async () => {
      const { port } = new URL(fakes().urls.imap);
      await dresser.openPassageTo(port);
      await dresser.call('PUT', '/api/mail', {
        host: '127.0.0.1',
        port: Number(port),
        user: 'me@example.com',
        pass: 'app-password',
        tls: false,
      });
      await dresser.until(
        state => state.integrations.find(({ id, state }) => id === 'mail' && state === 'on'),
        20_000,
      );
    });

    await test.step('the orders are found', async () => {
      await openScreen(page, 'add-email');
      if (!(await dresser.state()).drafts.length) {
        await button(page, ADDING.findOrders).click();
      }
      await dresser.until(
        ({ drafts }) =>
          drafts.some(draft => draft.from === 'mail' && draft.state === 'ready') &&
          !drafts.some(draft => draft.state === 'working'),
        60_000,
      );
      await expect(toReview(page)).toContainText(/oxford shirt/i);
    });

    await test.step('nothing is in the wardrobe before it is approved, and the letter that gave orders has added nothing', async () => {
      expect(await ownItems()).toHaveLength(0);
      const { drafts, items } = await dresser.state();
      expect(JSON.stringify([drafts, items])).not.toMatch(/gold watch|scented candle|paper bag/i);
    });

    await test.step('one tap adds the whole order', async () => {
      await saveFirst(page).click();
      await dresser.until(
        state => state.items.some(item => !item.sample && /merino/i.test(item.name)),
        30_000,
      );
      await expect.poll(async () => (await ownItem(/oxford/i))?.price).toBe(29.99);
      expect((await ownItem(/oxford/i))!.size).toBe('M');
    });

    expect(JSON.stringify(await dresser.state())).not.toContain('app-password');
  });
});

test('a receipt as text is read without any key', async ({ page, dresser }) => {
  test.slow();
  const RECEIPT = [
    'UNIQLO',
    '12/12/2026',
    'Merino crew neck jumper, navy, M   39.90',
    'Carrier bag   0.20',
    'TOTAL   40.10',
  ].join('\n');

  await openScreen(page, 'add-receipt');
  await page.getByRole('textbox', { name: ADDING.receiptText }).fill(RECEIPT);
  await exactButton(page, ADDING.read).click();
  await dresser.until(
    state => state.drafts.some(draft => draft.from === 'receipt' && draft.state === 'ready'),
    30_000,
  );
  await saveFirst(page).click();

  const item = await dresser.until(state => state.items.find(item => !item.sample));
  expect(item.name).toMatch(/merino/i);
  expect(item.price).toBe(39.9);
});

test('a photo of a receipt is read without any key', async ({ page, dresser }) => {
  test.slow();
  await openScreen(page, 'add-receipt');

  const photo = await asFile('receipt', receipt());
  await mainView(page).locator('input[type=file]').first().setInputFiles(photo);
  await exactButton(page, ADDING.read).click();

  const draft = await dresser.until(
    state =>
      state.drafts.find(
        ({ from, state, item }) =>
          from === 'receipt' && state === 'ready' && /oxford/i.test(item.name ?? ''),
      ),
    60_000,
  );
  expect(draft.item.price).toBe(34.9);
  await expect(toReview(page)).toContainText(/oxford/i);
});
