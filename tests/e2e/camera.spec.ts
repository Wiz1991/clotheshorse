// The guided camera, with a drawn person who walks into the outline instead of a real camera. Only Chromium can be given one; what happens without a camera is in first-run.spec.ts.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import sharp from 'sharp';
import { posed } from '../fakes/drawn.ts';
import { button, exactButton, mainView } from './support/controls.ts';
import { findFaults } from './support/faults.ts';
import { openScreen } from './support/screens.ts';
import { expect, test } from './support/test.ts';
import { WORDS } from './support/words.ts';

const BODY = WORDS.body;

const SIZE = { w: 1080, h: 1920 };
const ONE_SECOND = 30;

/** Pictures one after the other at 30 a second, over and over: an empty room for a second, three steps, then standing there. */
async function film() {
  const emptyRoom = await posed(null, SIZE);
  const tooClose = await posed('front', { ...SIZE, x: 60, y: 30, size: 1.4 });
  const almostThere = await posed('front', { ...SIZE, x: 26, y: 12, size: 1.15 });
  const inTheOutline = await posed('front', SIZE);
  const repeat = (picture: Buffer, times: number) => Array<Buffer>(times).fill(picture);
  return Buffer.concat([
    ...repeat(emptyRoom, ONE_SECOND),
    ...repeat(tooClose, 20),
    ...repeat(almostThere, 20),
    ...repeat(inTheOutline, 1200),
  ]);
}

test.use({
  launchOptions: [
    async ({ browserName }, use) => {
      if (browserName !== 'chromium') {
        return use({});
      }
      const folder = mkdtempSync(join(tmpdir(), 'dresser-film-'));
      const file = join(folder, 'me.mjpeg');
      writeFileSync(file, await film());
      try {
        await use({
          args: [
            '--use-fake-ui-for-media-stream',
            '--use-fake-device-for-media-stream',
            `--use-file-for-fake-video-capture=${file}`,
          ],
        });
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    },
    { scope: 'worker' },
  ],
});

/** Keeps every camera stream that the page opens, so that a test can see whether it still runs. */
const watchCamera = (page: Page) =>
  page.addInitScript(() => {
    const { mediaDevices } = navigator;
    const getUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);
    const streams: MediaStream[] = [];
    (window as any).streams = streams;
    mediaDevices.getUserMedia = async constraints => {
      const stream = await getUserMedia(constraints);
      streams.push(stream);
      return stream;
    };
  });
/** 'live' or 'ended' for every camera that was opened. */
const cameraStates = (page: Page) =>
  page.evaluate(() => {
    const streams: MediaStream[] = (window as any).streams;
    return streams.flatMap(stream => stream.getTracks()).map(track => track.readyState);
  });

test.describe('with a camera', () => {
  test.use({ begin: 'empty', viewport: { width: 390, height: 700 } });
  test.skip(({ browserName }) => browserName !== 'chromium', 'needs a stand-in for the camera');

  test('one tap takes all three photos, which are kept after one yes', async ({
    page,
    dresser,
  }) => {
    test.setTimeout(120_000);
    await watchCamera(page);
    const start = exactButton(page, BODY.start);
    const save = exactButton(page, WORDS.save);
    const countdown = page.getByRole('timer');

    await test.step('open the camera', async () => {
      await openScreen(page, 'today');
      await button(page, BODY.takePhotos).click();
      await expect(start).toBeEnabled();
      expect(await findFaults(page, 'camera')).toEqual([]);
    });

    await test.step('the countdown can be stopped', async () => {
      await start.click();
      await expect(countdown).toHaveText(/[1-5]/);
      await exactButton(page, BODY.stop).click();
      await expect(countdown).toHaveCount(0);
    });

    await test.step('one tap takes three photos and turns the camera off', async () => {
      await start.click();
      await expect(save).toBeEnabled({ timeout: 60_000 });
      const running = (await cameraStates(page)).filter(state => state === 'live');
      expect(running, 'the camera is off').toHaveLength(0);
      for (const pose of BODY.poses) {
        await expect(page.getByRole('dialog').getByAltText(`${pose} photo`)).toBeVisible();
      }
      expect((await dresser.state()).bodyPhotos, 'nothing is kept yet').toHaveLength(0);
      expect(await findFaults(page, 'photos')).toEqual([]);
    });

    await test.step('they are kept after one yes', async () => {
      await save.click();
      await exactButton(page, WORDS.confirm).click();
      await expect(mainView(page)).toContainText('2 of 5');
      const { bodyPhotos, settings } = await dresser.state();
      expect(bodyPhotos.map(photo => photo.kind).sort()).toEqual(['face', 'front', 'threequarter']);
      expect(settings.adultConfirmed).toBe(true);
    });

    await test.step('in the size the camera gives', async () => {
      const { bodyPhotos } = await dresser.state();
      const front = bodyPhotos.find(photo => photo.kind === 'front')!;
      const answer = await dresser.get(`/media/${front.id}`, { cookie: dresser.cookie });
      const picture = Buffer.from(await answer.arrayBuffer());
      const { width, height } = await sharp(picture).metadata();
      expect([width, height], 'all the camera gives').toEqual([1080, 1620]);
    });
  });

  test('leaving the screen turns the camera off', async ({ page }) => {
    await watchCamera(page);
    await openScreen(page, 'today');
    await button(page, BODY.takePhotos).click();
    await expect(exactButton(page, BODY.start)).toBeEnabled();

    await page.evaluate(() => {
      location.hash = '#wardrobe';
    });

    await expect(page.locator('main#view.v-wardrobe')).toBeVisible();
    expect(await cameraStates(page)).toEqual(['ended']);
  });
});
