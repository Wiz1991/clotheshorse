// One picture that shows the whole outfit, laid out as it is worn. For services that take a single product picture.
import sharp from 'sharp';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { groundForAll } from '../ground.ts';

const WIDTH = 1500;
const HEIGHT = 1900;
const UPPER = ['top', 'mid', 'outer', 'full'];

interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface GarmentOnBoard {
  buf: Buffer;
  item: Item;
}

export async function board(garments: GarmentOnBoard[]): Promise<Buffer> {
  const items = garments.map(garment => garment.item);
  const parts = await Promise.all(
    garments.map(({ buf, item }) => fitInto(buf, placeOf(item, items))),
  );
  const background = groundForAll(items.map(item => item.hex));
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background } })
    .composite(parts)
    .jpeg({ quality: 93 })
    .toBuffer();
}

/** In the middle of its place, as large as it goes. */
async function fitInto(picture: Buffer, { left, top, width, height }: Place) {
  const { data, info } = await sharp(picture)
    .trim({ threshold: 8 })
    .resize({ width, height, fit: 'inside' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return {
    input: data,
    left: left + ((width - info.width) >> 1),
    top: top + ((height - info.height) >> 1),
  };
}

function placeOf(item: Item, all: Item[]): Place {
  const place = slot(item);
  if (place === 'bottom') {
    return { left: 420, top: 930, width: 660, height: 800 };
  }
  if (place === 'shoes') {
    return { left: 40, top: 1500, width: 360, height: 360 };
  }
  if (place === 'extra') {
    const row = all.filter(other => slot(other) === 'extra').indexOf(item);
    return { left: 1140, top: 940 + row * 310, width: 320, height: 290 };
  }
  return upperPlace(item, all);
}

/** Tops, jackets and dresses lie side by side in the upper half. */
function upperPlace(item: Item, all: Item[]): Place {
  const upper = all.filter(other => UPPER.includes(slot(other)));
  const GAP = 20;
  const width = Math.min(860, (WIDTH - 60) / upper.length - GAP);
  const rowWidth = upper.length * (width + GAP);
  const before = upper.indexOf(item) * (width + GAP);
  return {
    left: Math.round((WIDTH - rowWidth) / 2 + before + GAP / 2),
    top: 30,
    width: Math.floor(width),
    height: slot(item) === 'full' ? 1500 : 870,
  };
}
