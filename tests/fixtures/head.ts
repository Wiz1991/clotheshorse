// A drawn head on a white wall, for the tests that measure the colours of a person in a photo.
import sharp from 'sharp';
import { hexLab } from '../../shared/clothes/lab.ts';

export const SKIN = '#c89f7f';
export const HAIR = '#3a2a22';
export const EYE = '#6a4326';
const WALL = '#e6e6e6';

const WIDTH = 1200;
const HEIGHT = 1500;
const spot = (x: number, y: number): [number, number] => [x / WIDTH, y / HEIGHT];
/** Where to tap: the skin right on a shiny spot, the eye next to the pupil. */
export const SPOTS = {
  skin: spot(430, 860),
  hair: spot(600, 240),
  eyes: spot(463, 700),
  white: spot(80, 100),
};

/** How different two colours look. Below 3 it is hard to see. */
export function colourDistance(one: string, other: string) {
  const target = hexLab(other);
  return Math.hypot(...hexLab(one).map((value, axis) => value - target[axis]));
}

/** A photo of the head under a lamp of this colour: how much of red, green and blue is in its light. */
export function aHead(lamp = [1, 1, 1]) {
  const lit = (colour: string) => underLamp(colour, lamp);
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <rect width="${WIDTH}" height="${HEIGHT}" fill="${lit(WALL)}"/>
    <ellipse cx="600" cy="560" rx="330" ry="400" fill="${lit(HAIR)}"/>
    <ellipse cx="600" cy="760" rx="290" ry="390" fill="${lit(SKIN)}"/>
    <circle cx="480" cy="700" r="26" fill="${lit(EYE)}"/>
    <circle cx="480" cy="700" r="9" fill="#0a0a0a"/>
    <circle cx="490" cy="692" r="4" fill="#fff"/>
    <circle cx="430" cy="860" r="5" fill="#fff"/>
  </svg>`;
  return sharp(Buffer.from(drawing)).jpeg({ quality: 92 }).toBuffer();
}

function underLamp(colour: string, lamp: number[]) {
  const channels = [1, 3, 5].map((start, channel) => {
    const value = parseInt(colour.slice(start, start + 2), 16) / 255;
    // light adds up in linear values, not in the ones of a hex colour
    const light = ((value + 0.055) / 1.055) ** 2.4 * lamp[channel];
    const shown = Math.min(1, 1.055 * light ** (1 / 2.4) - 0.055);
    return Math.round(255 * shown)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}
