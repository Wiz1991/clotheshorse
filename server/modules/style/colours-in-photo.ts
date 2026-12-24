// The colours of skin, hair and eyes in a photo. A model may find the places; the colours are measured in the picture itself.
import sharp from 'sharp';
import { z } from 'zod';
import type { Look } from '../../../shared/types.ts';
import { ask } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';

/** Shares of width and height. */
export type Spot = [x: number, y: number];
export interface Spots {
  skin: Spot;
  hair?: Spot;
  eyes?: Spot;
  white?: Spot;
}
/** Red, green and blue as amounts of light, from 0 to 1, which can be averaged and compared. */
type Light = number[];

/** The colour at each spot. Something white in the same light takes the tint of the lamp out. */
export async function coloursAt(
  photo: Buffer,
  spots: Spots,
): Promise<Pick<Look, 'skin' | 'hair' | 'eyes'>> {
  const picture = await openPicture(photo);
  const gain = spots.white ? gainFor(lightAt(picture, spots.white, 0.012)) : [1, 1, 1];
  const colourAt = (spot: Spot, radius: number, isEye = false) =>
    toHex(lightAt(picture, spot, radius, isEye).map((value, channel) => value * gain[channel]));
  return {
    skin: colourAt(spots.skin, 0.018),
    ...(spots.hair && { hair: colourAt(spots.hair, 0.012) }),
    ...(spots.eyes && { eyes: colourAt(spots.eyes, 0.004, true) }),
  };
}

interface Picture {
  data: Buffer;
  width: number;
  height: number;
}
async function openPicture(photo: Buffer): Promise<Picture> {
  const { data, info } = await sharp(photo)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** The middle colour of a small square. `radius` is a share of the shorter side. */
function lightAt(picture: Picture, spot: Spot, radius: number, isEye = false): Light {
  const pixels = pixelsAround(picture, spot, radius).sort(
    (one, other) => brightness(one) - brightness(other),
  );
  // an eye: leave out the pupil and the light reflected in it. Skin and hair: leave out shine.
  const darkest = Math.floor(pixels.length * (isEye ? 0.25 : 0.1));
  const brightest = Math.ceil(pixels.length * 0.75);
  const typical = pixels.length < 8 ? pixels : pixels.slice(darkest, brightest);
  return [0, 1, 2].map(channel => median(typical.map(pixel => pixel[channel])));
}
function pixelsAround({ data, width, height }: Picture, [x, y]: Spot, radius: number): Light[] {
  const column = Math.round(x * (width - 1));
  const row = Math.round(y * (height - 1));
  const reach = Math.max(1, Math.round(Math.min(width, height) * radius));
  const pixels: Light[] = [];
  for (let v = Math.max(0, row - reach); v <= Math.min(height - 1, row + reach); v++) {
    for (let u = Math.max(0, column - reach); u <= Math.min(width - 1, column + reach); u++) {
      const start = (v * width + u) * 3;
      pixels.push([...data.subarray(start, start + 3)].map(toLight));
    }
  }
  return pixels;
}
const brightness = ([red, green, blue]: Light) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;
const median = (values: number[]) =>
  values.sort((one, other) => one - other)[Math.floor(values.length / 2)];

/** How much each channel has to be raised to make this white. A spot that is too dark was not white, and changes nothing. */
function gainFor(white: Light): number[] {
  if (Math.max(...white) <= 0.12) {
    return [1, 1, 1];
  }
  return white.map(value => Math.min(2.6, Math.max(0.6, 0.8 / Math.max(value, 0.02))));
}

/* The curve of sRGB, there and back. */
function toLight(byte: number): number {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
function toByte(light: number): number {
  const value = light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.round(255 * Math.min(1, Math.max(0, value)));
}
const toHex = (light: Light) =>
  '#' + light.map(value => toByte(value).toString(16).padStart(2, '0')).join('');

/* ---------- where to measure ---------- */
const Point = z.object({ x: z.number(), y: z.number() }).nullable();
const FoundSpots = z.object({
  skin: Point,
  hair: Point,
  eye: Point,
  white: Point,
  bald: z.boolean().nullable(),
});
const FIND_SPOTS =
  'Point at places in a portrait so that software can measure colours there. x and y run from 0 to 1, from the left and from the top.';
const WHICH_SPOTS =
  'Give the middle of: an evenly lit patch of bare skin on the cheek or forehead without shine, shadow, beard or make-up; the hair on the head, away from highlights; the coloured ring of one open eye, beside the pupil; something plainly white in the same light, such as paper, a wall or a shirt, or null when nothing is. bald is true when there is no hair on the head.';

/** Where to measure, found by a model. It points; the numbers come from the picture. */
export async function findSpots(
  dresser: Dresser,
  photo: Buffer,
): Promise<{ at: Spots; bald?: boolean }> {
  const found = await ask(dresser, {
    what: 'style:spots',
    images: [photo],
    schema: FoundSpots,
    maxTokens: 2000,
    system: FIND_SPOTS,
    text: WHICH_SPOTS,
  });
  const skin = spotIn(found.skin);
  if (!skin) {
    throw new Fail(
      422,
      'no_face',
      'No face was found in your selfie. Take a new one in even light.',
    );
  }
  const hair = found.bald ? undefined : spotIn(found.hair);
  return {
    at: { skin, hair, eyes: spotIn(found.eye), white: spotIn(found.white) },
    ...(found.bald && { bald: true }),
  };
}
/** Nothing when it points outside the picture. */
function spotIn(point: z.infer<typeof Point>): Spot | undefined {
  const isShare = (value: number) => value >= 0 && value <= 1;
  return point && isShare(point.x) && isShare(point.y) ? [point.x, point.y] : undefined;
}
