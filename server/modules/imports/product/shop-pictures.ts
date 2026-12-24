// Pictures of shops: which addresses are worth a download, and which picture of several shows a garment best.
import sharp from 'sharp';
import type { Dresser } from '../../../core/context.ts';
import { safeFetch } from '../../../core/safe-fetch.ts';
import { isAway } from '../../../storage/storage.ts';

const MOST_PIXELS = 80e6;
const LARGEST_FILE = 15 * 2 ** 20;
const MOST_DOWNLOADS = 6;

const JUNK =
  /(?:^|[/_.-])(?:pixel|track(?:ing|er)?|beacon|open|spacer|blank|transparent|logo|logos|icon|icons|sprite|badge|social|facebook|instagram|twitter|tiktok|youtube|pinterest|app-?store|google-?play|banner|header|footer|visa|mastercard|paypal|klarna)(?:[/_.-]|$)|1x1|\.gif(?:\?|$)|\.svg(?:\?|$)/i;

export function looksLikePicture(address: string) {
  if (!URL.canParse(address)) {
    return false;
  }
  const { protocol, pathname } = new URL(address);
  return /^https?:$/.test(protocol) && !JUNK.test(pathname) && address.length < 1500;
}

/** The same picture asked for in a useful size, then as it was given. */
export function largerAddresses(address: string): string[] {
  const url = new URL(address);
  if (url.hostname === 'images.asos-media.com' && !url.search) {
    return [`${url.href}?$n_1280w$&wid=1125&fit=constrain`, address];
  }
  if (url.hostname === 'static.nike.com' && url.pathname.includes('/t_default/')) {
    return [url.href.replace('/t_default/', '/t_PDP_1728_v1/'), address];
  }
  let isChanged = false;
  for (const field of [...url.searchParams.keys()]) {
    const isWidth = /^(?:w|width|wid|imwidth|sw|imw)$/i.test(field);
    if (isWidth && Number(url.searchParams.get(field)) < 1000) {
      url.searchParams.set(field, '1200');
      isChanged = true;
    } else if (/^(?:h|height|hei|sh|imh)$/i.test(field)) {
      url.searchParams.delete(field);
      isChanged = true;
    }
  }
  const largerPath = url.pathname
    .replace(/\/w\/\d{2,3}\//, '/w/1126/')
    .replace(/_(?:\d{2,3}x\d{0,3}|small|medium|thumb|compact)(?=\.(?:jpe?g|png|webp)$)/i, '');
  if (largerPath !== url.pathname) {
    url.pathname = largerPath;
    isChanged = true;
  }
  return isChanged ? [url.href, address] : [address];
}

/** Null when none of its addresses gives a real picture. `shortest`: what its shorter side must have, in pixels. */
export async function downloadPicture(address: string, shortest: number): Promise<Buffer | null> {
  for (const larger of largerAddresses(address)) {
    try {
      const { status, body } = await safeFetch(larger, {
        accept: 'image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5',
        max: LARGEST_FILE,
        timeout: 12_000,
      });
      if (status === 200 && (await hasGoodShape(body, shortest)) && !(await isSpacer(body))) {
        return body;
      }
    } catch {
      /* the next address may work */
    }
  }
  return null;
}

async function hasGoodShape(picture: Buffer, shortest: number) {
  const {
    format,
    width = 0,
    height = 0,
  } = await sharp(picture, { limitInputPixels: MOST_PIXELS }).metadata();
  const isLongStrip = width / height > 2.6 || height / width > 3.2;
  return format !== 'svg' && width >= shortest && height >= shortest && !isLongStrip;
}

/** One flat colour. */
async function isSpacer(picture: Buffer) {
  const { channels, isOpaque } = await sharp(picture).stats();
  return isOpaque && channels.slice(0, 3).every(channel => channel.stdev < 3);
}

/** Downloads the best garment picture from a list and stores it. Returns its media id, or null when none is a real picture. */
export async function shopPicture(
  dresser: Dresser,
  addresses: string[],
  options: {
    /** shortest side in pixels */
    min?: number;
    max?: number;
  } = {},
): Promise<string | null> {
  const wanted = [...new Set(addresses)].filter(looksLikePicture).slice(0, MOST_DOWNLOADS);
  const downloads = await Promise.all(
    wanted.map(address => downloadPicture(address, options.min ?? 120)),
  );
  const pictures = downloads.filter(picture => !!picture);
  if (!pictures.length) {
    return null;
  }
  const scored = await Promise.all(
    pictures.map(async (picture, i) => {
      const plainness = await plainnessOf(picture).catch(() => -9);
      // the shop's own order breaks ties
      return { picture, score: plainness - i * 0.04 };
    }),
  );
  const [best] = scored.sort((a, b) => b.score - a.score);
  try {
    return (await dresser.media.save(best.picture, 'shop', { max: options.max ?? 2000 })).id;
  } catch (error) {
    if (isAway(error)) {
      throw error;
    }
    return null;
  }
}

/* ---------- a garment alone, or a model ---------- */
const WIDTH = 48;
const HEIGHT = 60;
/** A face would be in this part. */
const TOP = 26;

/** How much of a picture is skin, and how even its edge is: a garment alone on a plain ground is worth more than a model shot. */
async function plainnessOf(picture: Buffer) {
  const pixels = await sharp(picture, { limitInputPixels: MOST_PIXELS })
    .flatten({ background: '#fff' })
    .resize(WIDTH, HEIGHT, { fit: 'fill' })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer();
  let skin = 0;
  const edge: [red: number[], green: number[], blue: number[]] = [[], [], []];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const at = (y * WIDTH + x) * 3;
      const colour = [pixels[at], pixels[at + 1], pixels[at + 2]];
      if (y < TOP && isSkin(colour)) {
        skin++;
      }
      if (x < 2 || y < 2 || x > WIDTH - 3 || y > HEIGHT - 3) {
        edge.forEach((values, channel) => values.push(colour[channel]));
      }
    }
  }
  const unevenness = edge.reduce((sum, values) => sum + deviationOf(values), 0) / 3;
  return -(skin / (WIDTH * TOP)) * 4 - unevenness / 40;
}

function isSkin([red, green, blue]: number[]) {
  const blueness = 128 - 0.169 * red - 0.331 * green + 0.5 * blue;
  const redness = 128 + 0.5 * red - 0.419 * green - 0.081 * blue;
  return (
    red > 80 && redness > 138 && redness < 172 && blueness > 85 && blueness < 125 && red - blue > 25
  );
}

function deviationOf(values: number[]) {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
  return Math.sqrt(squares / values.length);
}
