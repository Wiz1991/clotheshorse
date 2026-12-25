// What the person sees of a restart, an update, a backup and a lost connection. The data itself is checked in server.spec.ts.
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { agreeIfAsked, mainView } from './support/controls.ts';
import { openSignedInDevice } from './support/devices.ts';
import { Dresser, itemIn } from './support/dresser.ts';
import { asForm, garment } from './support/pictures.ts';
import { CLOTHES } from './support/sample.ts';
import { openScreen, waitForServiceWorker } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const nameWhiteTee = (dresser: Dresser, name: string) =>
  dresser.call('PATCH', `/api/items/${CLOTHES.whiteTee}`, { name });

test('the browser stays signed in and catches up after a restart and an update', async ({
  page,
  dresser,
  problems,
}) => {
  test.slow();
  problems.allow(/failed|console|50\d/);
  await nameWhiteTee(dresser, 'Kept');
  await openScreen(page, 'wardrobe');

  await dresser.restart();
  await dresser.replace();
  await nameWhiteTee(dresser, 'Changed since');

  const newName = page.getByText('Changed since').first();
  await expect(newName, 'by itself').toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(newName).toBeVisible();
});

test('a first visit does not offer an update', async ({ dresser, browser }, testInfo) => {
  for (let visit = 1; visit <= 5; visit++) {
    const page = await openSignedInDevice(browser, dresser, testInfo);
    await openScreen(page, 'today');
    await waitForServiceWorker(page);
    await page.waitForTimeout(300);
    await expect(page.getByText(WORDS.updateReady)).toHaveCount(0);
    await page.context().close();
  }
});

/** The way to a backup is a link or a button, and a change of its wording is no fault. */
async function findBackupControl(page: Page) {
  const name = /back ?up|download|export/i;
  const link = page.getByRole('link', { name });
  const button = page.getByRole('button', { name });
  await expect(link.or(button).first()).toBeVisible();
  const visibleLink = link.filter({ visible: true });
  return (await visibleLink.count())
    ? visibleLink.first()
    : button.filter({ visible: true }).first();
}

test('download a backup, then restore it on a new server', async ({ page, dresser, problems }) => {
  test.slow();
  problems.allow(/failed|console|401|50\d/);
  const { data: photo } = await dresser.call(
    'POST',
    '/api/media',
    await asForm(garment(), { kind: 'front' }),
  );
  await dresser.call('PATCH', `/api/items/${CLOTHES.whiteTee}`, {
    name: 'From the backup',
    photos: { front: photo.id },
  });

  const zip = await test.step('download it', async () => {
    await openScreen(page, 'you-data');
    const downloading = page.waitForEvent('download', { timeout: 30_000 });
    const backup = await findBackupControl(page);
    await backup.click();
    await agreeIfAsked(page, /download|back ?up/i);
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/\.zip$/);
    return readFile(await download.path());
  });

  await test.step('restore it on a new server', async () => {
    const newServer = await new Dresser().start();
    try {
      await newServer.signInAsOwner();
      const form = new FormData();
      const file = new Blob([new Uint8Array(zip)], { type: 'application/zip' });
      form.set('file', file, 'dresser.zip');
      await newServer.call('POST', '/api/restore', form);
      await newServer.waitUntilReady();

      const restored = await newServer.state();
      expect(itemIn(restored, CLOTHES.whiteTee)?.name).toBe('From the backup');
      expect(restored.items).toHaveLength((await dresser.state()).items.length);
      const picture = await newServer.get(`/media/${photo.id}`, { cookie: newServer.cookie });
      expect(picture.status).toBe(200);
    } finally {
      await newServer.remove();
    }
  });
});

const ONLY_CHROMIUM = 'Playwright can only cut the connection of a service worker in Chromium';
const canCutConnection = (project: string) => project === 'laptop' || !!process.env.E2E_OFFLINE_ALL;

test('opens without a connection and says so', async ({ page, dresser, problems }, testInfo) => {
  problems.allow(/.*/);
  test.skip(!canCutConnection(testInfo.project.name), ONLY_CHROMIUM);
  await openScreen(page, 'wardrobe');
  await waitForServiceWorker(page);
  await page.reload();
  await openScreen(page, 'today');
  await page.waitForTimeout(500);

  await dresser.stop();
  await page.reload();

  await expect(mainView(page)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/^Offline/)).toBeVisible({ timeout: 15_000 });
  await page.goto('/#wardrobe');
  await expect(page.getByText('Cable jumper').first()).toBeVisible();
});

test('pictures nobody has opened yet can be seen without a connection', async ({
  page,
  dresser,
  problems,
}, testInfo) => {
  problems.allow(/.*/);
  test.skip(!canCutConnection(testInfo.project.name), ONLY_CHROMIUM);
  const { data: photo } = await dresser.call(
    'POST',
    '/api/media',
    await asForm(garment(), { kind: 'front' }),
  );
  await dresser.call('PATCH', `/api/items/${CLOTHES.whiteTee}`, { photos: { front: photo.id } });
  await openScreen(page, 'plan');
  await waitForServiceWorker(page);
  await expect
    .poll(() => page.evaluate(id => caches.match(`/media/${id}?w=480`).then(Boolean), photo.id), {
      timeout: 20_000,
    })
    .toBe(true);

  await dresser.stop();
  await openScreen(page, `item-${CLOTHES.whiteTee}`);

  const picture = page.locator(`img[src*="${photo.id}"]`).first();
  await expect(picture).toBeVisible();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
});

test('a change made without a connection is kept and sent later', async ({
  page,
  dresser,
  problems,
}, testInfo) => {
  test.slow();
  problems.allow(/.*/);
  test.skip(!canCutConnection(testInfo.project.name), ONLY_CHROMIUM);
  const isInLaundry = async () =>
    itemIn(await dresser.state(), CLOTHES.whiteTee)?.status === 'basket';
  await dresser.call('POST', '/api/laundry/basket', { ids: [CLOTHES.whiteTee], on: false });
  await openScreen(page, `item-${CLOTHES.whiteTee}`);
  await waitForServiceWorker(page);

  await dresser.stop();
  // the other button of that name chooses what happens after wearing, and is pressed or not
  await page.locator('button:not([aria-pressed])', { hasText: /^Laundry$/ }).click();
  await expect(page.getByText('Offline · 1 to send')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Offline · 1 to send'), 'after closing the app').toBeVisible();

  await dresser.restart();
  await expect(page.getByText(/^Offline/)).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(isInLaundry).toBe(true);
});
