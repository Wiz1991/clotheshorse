// Takes the pictures that the install window of Chrome and Edge shows (manifest "screenshots"). Needs Clotheshorse running with the sample wardrobe and nothing private in it.
// CLOTHESHORSE_URL=http://localhost:8198 CLOTHESHORSE_LINK=<a link from server/sign-in.ts> node scripts/shots.ts
import { join } from 'node:path';
import { chromium, type BrowserContextOptions } from '@playwright/test';
import sharp from 'sharp';
const url = process.env.CLOTHESHORSE_URL ?? 'http://localhost:8080', out = join(import.meta.dirname, '..', 'web', 'public');
const SIZES = [['phone', 390, 844, 2], ['laptop', 1280, 800, 1]] as const, VIEWS = [['today', 1], ['wardrobe', 2], ['laundry', 3]] as const;
const b = await chromium.launch(); let state: BrowserContextOptions['storageState']; // the link works once, so its cookie is used for both sizes
for (const [kind, width, height, deviceScaleFactor] of SIZES) {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor, colorScheme: 'light', reducedMotion: 'reduce', locale: 'en-GB', serviceWorkers: 'block', storageState: state }), p = await c.newPage();
  await p.addInitScript(() => localStorage.setItem('clotheshorse.install', 'done')); await p.goto(state ? url : process.env.CLOTHESHORSE_LINK!); await p.locator('#bar').waitFor(); state ??= await c.storageState();
  for (const [view, n] of VIEWS) { await p.goto(`${url}/#${view}`); await p.locator('main.v-' + view).waitFor(); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForFunction(() => [...document.images].filter(i => i.getBoundingClientRect().top < innerHeight).every(i => i.complete && i.src.startsWith('blob:') || i.src.includes('/media/'))).catch(() => {}); await p.waitForTimeout(500); await sharp(await p.screenshot()).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(join(out, `shot-${kind}-${n}.png`)); }
  await c.close();
}
await b.close();
