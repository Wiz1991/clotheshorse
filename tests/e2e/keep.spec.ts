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

test('opens without a connection and says so', async ({ page, dresser, problems }, testInfo) => {
  problems.allow(/.*/);
  test.skip(
    testInfo.project.name !== 'laptop' && !process.env.E2E_OFFLINE_ALL,
    'Playwright can only cut the connection of a service worker in Chromium',
  );
  await openScreen(page, 'wardrobe');
  await waitForServiceWorker(page);
  await page.reload();
  await openScreen(page, 'today');
  await page.waitForTimeout(500);

  await dresser.stop();
  await page.reload();

  await expect(mainView(page)).toBeVisible({ timeout: 15_000 });
  const notice = page
    .locator('.offline')
    .or(page.getByText(/no connection|offline/i))
    .first();
  await expect(notice).toBeVisible({ timeout: 15_000 });
  await page.goto('/#wardrobe');
  await expect(page.getByText('Cable jumper').first()).toBeVisible();
});
