// Reads the words printed on a garment, when the language files are there.
import sharp, { type Region } from 'sharp';
import { alike, type ReadWords } from './fidelity/words.ts';

type ReadPrint = (pictures: Buffer[]) => Promise<string>;
interface Readings {
  wide: string[];
  narrow: string[];
}
/** A part around the middle of the picture, as shares of its size. */
interface Share {
  width: number;
  height: number;
}
/** Cloth easily looks like letters, so the inside of the body is read at two sizes. */
const WIDE: Share = { width: 0.58, height: 0.72 };
const NARROW: Share = { width: 0.5, height: 0.56 };
const CHEST: Share = { width: 0.3, height: 0.5 };
/** More words than this are no print but cloth taken for letters. */
const MOST_WORDS = 12;
/** Without something this much lighter or darker on it there is no print, only grain that would be read as letters. */
const LEAST_CONTRAST = 45;

/** `sure` keeps only what both sizes agree on. Undefined when nothing can be read here. */
export async function printReader(): Promise<ReadWords | undefined> {
  const { canRead, readPrint } = await import('../capture/ocr.ts').catch(() => ({
    canRead: () => false,
    readPrint: async () => '',
  }));
  if (!canRead()) {
    return;
  }
  // the real one is compared with each version, and read once
  const seen = new WeakMap<Buffer, Promise<Readings>>();
  return async (picture, sure) => {
    const reading = seen.get(picture) ?? readTwice(picture, readPrint);
    seen.set(picture, reading);
    const { wide, narrow } = await reading;
    if (!sure) {
      return [...wide, ...narrow];
    }
    const agreed = wide.filter(word => narrow.some(other => alike(word, other) > 0.85));
    return agreed.length > MOST_WORDS ? [] : agreed;
  };
}

const readTwice = async (picture: Buffer, readPrint: ReadPrint): Promise<Readings> => ({
  wide: await wordsIn(picture, WIDE, readPrint),
  narrow: await wordsIn(picture, NARROW, readPrint),
});

async function wordsIn(picture: Buffer, share: Share, readPrint: ReadPrint): Promise<string[]> {
  const { width, height } = await sharp(picture).metadata();
  const middle = (part: Share): Region => ({
    left: Math.round((width! * (1 - part.width)) / 2),
    top: Math.round((height! * (1 - part.height)) / 2),
    width: Math.round(width! * part.width),
    height: Math.round(height! * part.height),
  });
  const chest = await sharp(picture).extract(middle(CHEST)).flatten().toBuffer();
  const [r, g, b] = await sharp(chest).resize(1, 1, { fit: 'fill' }).raw().toBuffer();
  const onOwnColour = await sharp(picture)
    .flatten({ background: { r, g, b } })
    .extract(middle(share))
    .toBuffer();
  const smooth = await sharp(onOwnColour).blur(1.4).png().toBuffer();
  if ((await contrastOf(smooth)) < LEAST_CONTRAST) {
    return [];
  }
  const text = await readPrint([smooth]);
  const words = text
    .split(/\s+/)
    .map(word => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(word => word.length > 2);
  return [...new Set(words)];
}

/** From its darkest to its lightest parts, without the odd pixel. */
async function contrastOf(picture: Buffer) {
  const grey = await sharp(picture).greyscale().resize({ width: 220 }).raw().toBuffer();
  const sorted = [...grey].sort((a, b) => a - b);
  const at = (share: number) => sorted[Math.floor(sorted.length * share)];
  return at(0.995) - at(0.005);
}
