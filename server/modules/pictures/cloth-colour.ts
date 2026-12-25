// Picture models keep the print and lose the colour. This brings each cloth of a made picture back to the colour measured on the real one.
import sharp from 'sharp';
import { clothDist, type Lab, palette, toLab } from '../capture/colour.ts';
import { clothDeltaE, rgb } from '../capture/colour-space.ts';

/** Further apart than this is another garment, not another light. */
const ANOTHER_COLOUR = 12;
const JUST_VISIBLE = 1.5;
/** How far a colour may lie from a cloth and still count as that cloth. */
const SAME_CLOTH = 12;
const SMALLEST_SHARE = 0.06;

interface Pixels {
  data: Buffer;
  width: number;
  height: number;
  lab: Float32Array;
}
interface Cloth {
  /** the average, to recognise its pixels by */
  centre: Lab;
  /** the colour of its lit parts, which is what a person calls its colour */
  lit: Lab;
  share: number;
}
interface Move {
  centre: Lab;
  by: Lab;
}

async function readPixels(picture: Buffer, width?: number): Promise<Pixels> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .resize({ width, withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  return { data, width: w, height: h, lab: toLab(data, w * h, 4) };
}

const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

function litColour(lab: Float32Array, members: number[]): Lab {
  const byLight = members.sort((a, b) => lab[a * 3] - lab[b * 3]);
  const lit = byLight.slice(byLight.length * 0.45, byLight.length * 0.85 + 1);
  return [0, 1, 2].map(channel => middle(lit.map(i => lab[i * 3 + channel]))) as Lab;
}

function clothsOf({ data, lab }: Pixels): Cloth[] {
  const isSolid = (i: number) => data[i * 4 + 3] > 250;
  return palette(lab, isSolid, SAME_CLOTH, 5)
    .filter(swatch => swatch.share > SMALLEST_SHARE)
    .flatMap(swatch => {
      const members: number[] = [];
      for (let i = 0; i < lab.length / 3; i++) {
        if (isSolid(i) && clothDist(lab, swatch.lab, i * 3) < SAME_CLOTH) {
          members.push(i);
        }
      }
      return members.length
        ? [{ centre: swatch.lab, lit: litColour(lab, members), share: swatch.share }]
        : [];
    });
}

const nearestCloth = (cloth: Cloth, others: Cloth[]) =>
  others.reduce((best, other) =>
    clothDeltaE(cloth.lit, other.lit) < clothDeltaE(cloth.lit, best.lit) ? other : best,
  );

/** Cameras turn white cloth grey, blue or yellow indoors, so white that was drawn white is left alone. */
const isWhite = ([lightness, a, b]: Lab) => lightness > 62 && Math.hypot(a, b) < 12;

/** A lamp turns black cloth brown and noise lifts it to grey, so black that was drawn black is left alone too. */
const isBlack = ([lightness, a, b]: Lab) => lightness < 18 && Math.hypot(a, b) < 6;

/** What each cloth of the made picture has to move by. Null when its main cloth is another colour altogether. */
function movesBetween(made: Cloth[], real: Cloth[]): Move[] | null {
  const moves: Move[] = [];
  for (const [rank, cloth] of made.entries()) {
    const target = nearestCloth(cloth, real);
    if (clothDeltaE(cloth.lit, target.lit) > ANOTHER_COLOUR) {
      if (rank === 0) {
        return null;
      }
      continue;
    }
    const stays = [isWhite, isBlack].some(is => is(cloth.lit) && is(target.lit));
    const by = [0, 1, 2].map(channel => (stays ? 0 : target.lit[channel] - cloth.lit[channel]));
    moves.push({ centre: cloth.centre, by: by as Lab });
  }
  return moves;
}

/** Each pixel follows the cloths it resembles, so a white print stays white while the black around it moves. */
function shiftOf(colour: Lab, moves: Move[]): Lab {
  const shift: Lab = [0, 0, 0];
  let total = 0;
  for (const { centre, by } of moves) {
    const distance = Math.hypot(
      (colour[0] - centre[0]) * 0.25,
      colour[1] - centre[1],
      colour[2] - centre[2],
    );
    const weight = Math.exp(-((distance / SAME_CLOTH) ** 2));
    total += weight;
    for (let channel = 0; channel < 3; channel++) {
      shift[channel] += weight * by[channel];
    }
  }
  return shift.map(value => value / Math.max(1, total)) as Lab;
}

function repaint({ data, lab }: Pixels, moves: Move[]) {
  for (let i = 0; i < lab.length / 3; i++) {
    if (!data[i * 4 + 3]) {
      continue;
    }
    const colour: Lab = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
    const shift = shiftOf(colour, moves);
    const lightness = Math.max(0, Math.min(100, colour[0] + shift[0]));
    data.set(rgb([lightness, colour[1] + shift[1], colour[2] + shift[2]]), i * 4);
  }
}

/** Both pictures are cut-outs. `moved` is how far the main cloth was off, in CIEDE2000. Null: nothing to do, or beyond repair. */
export async function matchColour(
  real: Buffer,
  made: Buffer,
): Promise<{ image: Buffer; moved: number } | null> {
  const realCloths = clothsOf(await readPixels(real, 400));
  const madeCloths = clothsOf(await readPixels(made, 400));
  if (!realCloths.length || !madeCloths.length) {
    return null;
  }
  const moves = movesBetween(madeCloths, realCloths);
  if (!moves) {
    return null;
  }
  const distances = madeCloths.map(cloth => {
    const distance = clothDeltaE(cloth.lit, nearestCloth(cloth, realCloths).lit);
    return distance > ANOTHER_COLOUR ? 0 : distance;
  });
  if (Math.max(...distances) < JUST_VISIBLE) {
    return null;
  }
  const pixels = await readPixels(made);
  repaint(pixels, moves);
  const image = await sharp(pixels.data, {
    raw: { width: pixels.width, height: pixels.height, channels: 4 },
  })
    .png()
    .toBuffer();
  return { image, moved: distances[0] };
}
