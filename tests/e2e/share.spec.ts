// Sharing from other apps of the phone: Android opens Komoda itself, an iPhone sends through a Shortcut with an address of its own.
import type { Page } from '@playwright/test';
import { button, exactButton } from './support/controls.ts';
import { garment } from './support/pictures.ts';
import { openScreen, waitForServiceWorker } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const SHARING = WORDS.sharing;
// nothing answers there: what counts is where it lands
const LINK = 'http://127.0.0.1:9/shirt-1023456002.html';

/** What Android does with a choice in its share menu, by the share_target of the manifest. */
async function shareFromAndroid(page: Page, shared: { text?: string; photos?: Buffer[] }) {
  await openScreen(page, 'today');
  await waitForServiceWorker(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const photos = (shared.photos ?? []).map(photo => photo.toString('base64'));
  await page.evaluate(
    async ({ text, photos }) => {
      const { share_target: target } = await (await fetch('/manifest.webmanifest')).json();
      const form = document.createElement('form');
      Object.assign(form, {
        action: target.action,
        method: target.method,
        enctype: target.enctype,
      });
      const add = (name: string, type: string) => {
        const field = Object.assign(document.createElement('input'), { name, type });
        form.append(field);
        return field;
      };
      add(target.params.text, 'text').value = text ?? '';
      const files = new DataTransfer();
      for (const photo of photos) {
        const bytes = Uint8Array.from(atob(photo), letter => letter.charCodeAt(0));
        files.items.add(new File([bytes], 'photo.jpg', { type: 'image/jpeg' }));
      }
      const field = add(target.params.files[0].name, 'file');
      field.multiple = true;
      field.files = files.files;
      document.body.append(form);
      form.submit();
    },
    { text: shared.text, photos },
  );
}

test.describe('from an Android phone', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'only Chromium browsers can do this');

  test('a link is something to have or something to want', async ({ page, dresser }) => {
    await test.step('wanted', async () => {
      await shareFromAndroid(page, { text: `Look at this ${LINK}` });
      await exactButton(page.getByRole('dialog'), SHARING.wanted).click();
      await dresser.until(state => state.watches.find(watch => watch.url === LINK));
      await expect(page).toHaveURL(/#wardrobe-wanted$/);
    });

    await test.step('mine', async () => {
      await shareFromAndroid(page, { text: LINK });
      await exactButton(page.getByRole('dialog'), SHARING.mine).click();
      await dresser.until(state => state.drafts.find(draft => draft.from === 'link'));
      await expect(page).toHaveURL(/#add$/);
    });
  });

  test('a photo lands with the photos, once', async ({ page }) => {
    await shareFromAndroid(page, { photos: [await garment()] });

    await expect(page).toHaveURL(/#add-photos$/);
    await expect(page.locator('main#view img').first()).toBeVisible();
    expect(await page.evaluate(() => caches.has('dresser-shared'))).toBe(false);
  });

  test('several photos ask whether that is one garment', async ({ page }) => {
    await shareFromAndroid(page, { photos: [await garment(), await garment('#803030')] });

    await expect(page.getByRole('dialog')).toContainText('2 photos');
  });
});

test('an iPhone gets an address for its Shortcut, which adds until it is turned off', async ({
  page,
  dresser,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copied = text;
        },
      },
    });
  });
  const share = (address: string) =>
    page.request.post(address, { data: { text: LINK, to: 'want' }, headers: { cookie: '' } });

  await openScreen(page, 'you-connections');
  await expect(page.getByText('Weather', { exact: true })).toBeVisible();
  await expect(button(page, SHARING.setUp), 'not without the Shortcut').toHaveCount(0);
  await dresser.putFile('Komoda.shortcut', 'AEA1');
  await page.reload();
  await button(page, SHARING.setUp).click();
  const sheet = page.getByRole('dialog');
  await exactButton(sheet, SHARING.copy).click();
  await expect(page.locator('html')).toHaveAttribute('data-copied', /\/api\/share\/[\w-]{32}$/);
  const address = (await page.locator('html').getAttribute('data-copied'))!;

  const file = await sheet.getByRole('link', { name: SHARING.get }).getAttribute('href');
  expect(await (await page.request.get(file!)).text()).toBe('AEA1');

  const answer = await share(address);
  expect(await answer.text()).toBe('Added to Wanted');
  await dresser.until(state => state.watches.find(watch => watch.url === LINK));

  await openScreen(page, 'you-general');
  await openScreen(page, 'you-connections');
  await expect(page.getByText(/^Last used/)).toBeVisible();
  await button(page, SHARING.options).click();
  await button(sheet, SHARING.turnOff).click();
  await expect(button(page, SHARING.setUp)).toBeVisible();
  expect((await share(address)).status()).toBe(401);
});
