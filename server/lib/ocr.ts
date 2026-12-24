// Reading print from pictures without any outside service. Good for till receipts lying flat; everything it returns is treated as unsure.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import { DATA } from '../db.ts';

const dir = () => join(process.env.MODELS_DIR ?? join(DATA, 'models'), 'ocr');
const BY: Record<string, string> = {
  DE: 'deu',
  AT: 'deu',
  CH: 'deu',
  FR: 'fra',
  BE: 'fra',
  LU: 'fra',
  ES: 'spa',
  IT: 'ita',
  PT: 'por',
  NL: 'nld',
};
export const canRead = () => existsSync(join(dir(), 'eng.traineddata'));
/** The text of each picture, lines kept. Throws when the language files are missing. */
export async function readPrint(pics: Buffer[], country = 'GB'): Promise<string> {
  const more = BY[country];
  const langs = ['eng', ...(more && existsSync(join(dir(), `${more}.traineddata`)) ? [more] : [])];
  const w = await createWorker(langs, 1, {
    langPath: dir(),
    gzip: false,
    cacheMethod: 'none',
    logger: () => {},
    errorHandler: () => {},
  });
  try {
    await w.setParameters({
      tessedit_pageseg_mode: '6' as any,
      preserve_interword_spaces: '1',
      user_defined_dpi: '300',
    });
    const out: string[] = []; // 6: one block of text, so a name and its price stay on one line
    for (const p of pics) {
      const img = await sharp(p, { limitInputPixels: 80e6 })
        .rotate()
        .greyscale()
        .resize({ width: 1700, height: 5000, fit: 'inside' })
        .normalise()
        .sharpen()
        .png()
        .toBuffer();
      out.push((await w.recognize(img)).data.text);
    }
    return out.join('\n');
  } finally {
    await w.terminate();
  }
}
