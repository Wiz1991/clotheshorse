// Makes the pictures of the chest of drawers that empty pages, the start and errors show. Run after a change in scripts/drawings: node scripts/draw.ts
// They are pictures and not SVG in the page, because Safari needs long for the clothes in them. The background is left out, so one file serves both themes.
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { DRAWING_HEIGHT, DRAWING_WIDTH, drawAll } from './drawings/index.ts';

const out = join(import.meta.dirname, '..', 'web/src/components/drawings');
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: DRAWING_WIDTH, height: DRAWING_HEIGHT },
  deviceScaleFactor: 2.5,
});
for (const { name, svg } of drawAll()) {
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  const png = await page.screenshot({ omitBackground: true });
  await sharp(png)
    .webp({ quality: 93, alphaQuality: 95 })
    .toFile(join(out, `${name}.webp`));
}
await browser.close();
