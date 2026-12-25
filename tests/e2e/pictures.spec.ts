// Pictures that a service makes: product pictures and try-ons.
import { button, exactButton, mainView, widthOfPicture } from './support/controls.ts';
import type { Dresser } from './support/dresser.ts';
import { asFile, asForm, face, garment, person } from './support/pictures.ts';
import { CLOTHES } from './support/sample.ts';
import { openItem, openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const PRODUCT_PICTURE = WORDS.productPicture;
const TRY_ON = WORDS.tryOn;
const { whiteShirt } = CLOTHES;

/** Puts a photo of a garment on the server and gives its id. */
async function uploadPhoto(dresser: Dresser): Promise<string> {
  const photo = await asForm(garment(), { kind: 'front' });
  const { data } = await dresser.call('POST', '/api/media', photo);
  return data.id;
}

test.describe('with a picture service', () => {
  test.use({ keys: true, heavy: true });

  test('a product picture is made from the photo and shown at once, and the photo stays', async ({
    page,
    dresser,
  }) => {
    test.setTimeout(150_000);
    const photoId = await uploadPhoto(dresser);
    await dresser.call('PATCH', `/api/items/${whiteShirt}`, {
      photos: { front: photoId },
      hex: '#2f5a86',
    });

    await test.step('it is made', async () => {
      await openItem(page, whiteShirt);
      await button(page, PRODUCT_PICTURE.make).click();
      const made = await dresser.until(
        ({ flatlays }) =>
          flatlays.find(({ itemId, state }) => itemId === whiteShirt && state !== 'working'),
        120_000,
      );
      expect(made.error, 'it worked').toBeFalsy();
    });

    await test.step('it is the main picture, and says that AI made it', async () => {
      await dresser.until(({ items }) => items.find(({ id }) => id === whiteShirt)!.photos.flat);
      await expect(mainView(page)).toContainText(PRODUCT_PICTURE.madeByAi);
      await expect(button(page, PRODUCT_PICTURE.makeAnother)).toBeVisible();
      const { photos } = await dresser.item(whiteShirt);
      expect(photos.front, 'the original stays').toBe(photoId);
    });
  });

  test('see an outfit on me, with the calculated fit beside it', async ({ page, dresser }) => {
    test.setTimeout(150_000);
    // a drawing is not enough to try on
    const photoId = await uploadPhoto(dresser);
    for (const { id } of (await dresser.state()).items) {
      await dresser.call('PATCH', `/api/items/${id}`, { photos: { front: photoId } });
    }
    const go = exactButton(page, TRY_ON.go);
    const picture = page.getByAltText(TRY_ON.onYou);

    await test.step('it needs a photo of me first', async () => {
      await openScreen(page, 'you-photos');
      await page.getByRole('link', { name: TRY_ON.go, exact: true }).click();
      await expect(go).toBeDisabled();
    });

    await test.step('the photo is kept after a yes', async () => {
      const me = await asFile('me', person());
      await page.getByLabel(TRY_ON.addFrontPhoto).setInputFiles(me);
      const question = page.getByRole('dialog');
      await expect(question).toContainText('I am an adult');
      const { settings } = await dresser.state();
      expect(settings.adultConfirmed, 'nobody says it for them').toBeFalsy();

      await exactButton(question, WORDS.confirm).click();
      // the photo was kept and went on by itself
      await dresser.until(
        ({ settings, bodyPhotos }) => settings.adultConfirmed && bodyPhotos.length,
      );
    });

    await test.step('the picture is made, with the fit beside it', async () => {
      await expect(go).toBeEnabled();
      await go.click();
      const tryOn = await dresser.until(
        ({ tryons }) => tryons.find(({ state }) => state !== 'working'),
        120_000,
      );
      expect(tryOn.error, 'it worked').toBeFalsy();
      await expect(picture).toBeVisible();
      expect(await widthOfPicture(picture)).toBeGreaterThan(200);
      await expect(mainView(page)).toContainText(TRY_ON.madeByAi);
      const fit = page.getByRole('list', { name: TRY_ON.fit });
      await expect(fit.getByRole('listitem').first()).toBeVisible();
      const ownPhoto = page.getByAltText('Your photo');
      await expect(ownPhoto, 'only the new picture is shown').toHaveCount(0);
    });

    await test.step('it can be kept', async () => {
      await exactButton(page, TRY_ON.keep).click();
      await dresser.until(({ tryons }) => tryons[0].keep);
      await expect(exactButton(page, TRY_ON.kept)).toBeVisible();
    });

    await test.step('it is kept under Photos, opens from there, and can be deleted', async () => {
      await openScreen(page, 'you-photos');
      await mainView(page).locator('a[href^="#tryon-/"]').first().click();
      await expect(picture).toBeVisible();
      await exactButton(page, WORDS.delete).click();
      await dresser.until(({ tryons }) => !tryons.length);
    });
  });

  test('make a studio photo and use it for try-ons', async ({ page, dresser }) => {
    test.setTimeout(150_000);
    await dresser.call('PATCH', '/api/settings', { adultConfirmed: true });
    const front = await asForm(person(), { kind: 'front', anyway: '1' });
    await dresser.call('POST', '/api/body/photos', front);
    await openScreen(page, 'you-photos');
    const make = exactButton(page, TRY_ON.makeStudioPhoto);
    await expect(make, 'not without a face').toBeDisabled();

    const closeup = await asForm(face(), { kind: 'face', anyway: '1' });
    await dresser.call('POST', '/api/body/photos', closeup);
    await make.click();
    await exactButton(page, TRY_ON.use).click({ timeout: 120_000 });

    await dresser.until(({ bodyPhotos }) => bodyPhotos.find(({ kind }) => kind === 'studio'));
    await expect(page.getByAltText(TRY_ON.studioInUse)).toBeVisible();
  });
});

test('without a service for pictures the tools are not offered anywhere', async ({ page }) => {
  const tryOn = exactButton(page, TRY_ON.go).or(
    page.getByRole('link', { name: TRY_ON.go, exact: true }),
  );
  for (const screen of ['you-photos', 'tryon', `item-${whiteShirt}`, 'today']) {
    await openScreen(page, screen);
    await expect(tryOn, screen).toHaveCount(0);
  }
});
