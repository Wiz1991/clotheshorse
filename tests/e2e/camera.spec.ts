// The guided camera, with a drawn person who walks into the outline instead of a real camera. Only Chromium can be given one; what happens without a camera is in first-run.spec.ts.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { posed } from '../fakes/drawn.ts';
import { button, expect, open, sound, test, W } from './test.ts';
const B = W.body, SIZE = { w: 1080, h: 1920 };
/** Pictures one after the other at 30 a second, over and over: an empty room for a second, three steps, then standing there. */
async function film() {
  const parts: [Promise<Buffer>, number][] = [[posed(null, SIZE), 30], [posed('front', { ...SIZE, x: 60, y: 30, size: 1.4 }), 20], [posed('front', { ...SIZE, x: 26, y: 12, size: 1.15 }), 20], [posed('front', SIZE), 1200]]; return Buffer.concat((await Promise.all(parts.map(async ([p, n]) => Array<Buffer>(n).fill(await p)))).flat());
}
test.use({ launchOptions: [async ({ browserName }, use) => {
  if (browserName !== 'chromium') return use({}); const dir = mkdtempSync(join(tmpdir(), 'dresser-film-')), f = join(dir, 'me.mjpeg'); writeFileSync(f, await film());
  try { await use({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${f}`] }); } finally { rmSync(dir, { recursive: true, force: true }); }
}, { scope: 'worker' }] });
test.describe('with a camera', () => {
  test.use({ begin: 'empty', viewport: { width: 390, height: 700 } }); test.skip(({ browserName }) => browserName !== 'chromium', 'needs a stand-in for the camera');
  test('one tap takes all three photos, which are kept after one yes', async ({ page, dresser }) => {
    test.setTimeout(120_000); await page.addInitScript(() => { const m = navigator.mediaDevices, get = m.getUserMedia.bind(m), all: MediaStream[] = (window as any).streams = []; m.getUserMedia = async c => { const s = await get(c); all.push(s); return s; }; });
    const running = () => page.evaluate(() => ((window as any).streams as MediaStream[]).flatMap(s => s.getTracks()).filter(t => t.readyState === 'live').length);
    await open(page, 'today'); await button(page, B.take).click(); const start = page.getByRole('button', { name: B.start, exact: true }); await expect(start).toBeEnabled(); expect(await sound(page, 'camera')).toEqual([]);
    await start.click(); await expect(page.getByRole('timer')).toHaveText(/[1-5]/); await page.getByRole('button', { name: B.stop, exact: true }).click(); await expect(page.getByRole('timer')).toHaveCount(0); await start.click();
    const save = page.getByRole('button', { name: W.save, exact: true }); await expect(save).toBeEnabled({ timeout: 60_000 }); expect(await running(), 'the camera is off').toBe(0); const d = page.getByRole('dialog'); for (const p of B.poses) await expect(d.getByAltText(`${p} photo`)).toBeVisible(); expect((await dresser.state()).bodyPhotos, 'nothing is kept yet').toHaveLength(0); expect(await sound(page, 'photos')).toEqual([]);
    await save.click(); await page.getByRole('button', { name: W.confirm, exact: true }).click(); await expect(page.locator('main#view')).toContainText('2 of 4'); const s = await dresser.state(); expect(s.bodyPhotos.map(p => p.kind).sort()).toEqual(['face', 'front', 'threequarter']); expect(s.settings.adultConfirmed).toBe(true);
    const r = await fetch(`${dresser.url}/media/${s.bodyPhotos.find(p => p.kind === 'front')!.id}`, { headers: { cookie: dresser.cookie } }), m = await sharp(Buffer.from(await r.arrayBuffer())).metadata(); expect([m.width, m.height], 'all the camera gives').toEqual([1080, 1620]);
  });
  test('leaving the screen turns the camera off', async ({ page }) => {
    await page.addInitScript(() => { const m = navigator.mediaDevices, get = m.getUserMedia.bind(m); m.getUserMedia = async c => (window as any).last = await get(c); }); await open(page, 'today'); await button(page, B.take).click(); await expect(page.getByRole('button', { name: B.start, exact: true })).toBeEnabled();
    await page.evaluate(() => { location.hash = '#wardrobe'; }); await expect(page.locator('main#view.v-wardrobe')).toBeVisible(); expect(await page.evaluate(() => ((window as any).last as MediaStream).getTracks().map(t => t.readyState))).toEqual(['ended']);
  });
});
