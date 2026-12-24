const NAMED: Record<string, string> = {
  black: '#1c1d21',
  white: '#f5f4f0',
  navy: '#26304f',
  grey: '#8a8d94',
  gray: '#8a8d94',
  red: '#b5382c',
  blue: '#3f5f95',
  green: '#3f5f45',
  brown: '#5a3521',
  beige: '#cdbfa4',
  cream: '#ece5d3',
  pink: '#d9a3a8',
  yellow: '#d9b44a',
  orange: '#c96f2e',
  purple: '#5b4470',
};
const NEUTRAL = '#8a8d94';

/** A channel from 0 to 255 as two hex digits. */
export const toHexPair = (value: number) =>
  Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0');
const toHex = (channels: number[]) => `#${channels.map(toHexPair).join('')}`;
const doubleDigits = (digits: string) => [...digits].map(digit => digit + digit).join('');

/** Any colour someone may have stored becomes #rrggbb; nonsense becomes the fallback. Also keeps stray text out of the markup. */
export function cleanColour(stored: unknown, fallback = NEUTRAL): string {
  const text = String(stored ?? '')
    .trim()
    .toLowerCase();
  if (NAMED[text]) {
    return NAMED[text];
  }
  const digits = /^#?([0-9a-f]{3,8})$/.exec(text)?.[1];
  if (digits && (digits.length === 6 || digits.length === 8)) {
    return `#${digits.slice(0, 6)}`;
  }
  if (digits && (digits.length === 3 || digits.length === 4)) {
    return `#${doubleDigits(digits.slice(0, 3))}`;
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(text);
  return rgb ? toHex(rgb.slice(1, 4).map(Number)) : fallback;
}

/** Red, green and blue, 0 to 255. */
function readChannels(colour: string): [number, number, number] {
  const value = parseInt(cleanColour(colour).slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** An amount below 0 is darker, above 0 lighter. */
export const shadeColour = (colour: string, amount: number): string =>
  toHex(
    readChannels(colour).map(channel =>
      amount < 0 ? channel * (1 + amount) : channel + (255 - channel) * amount,
    ),
  );

/** From 0 for black to 1 for white. */
export function lightness(colour: string): number {
  const [red, green, blue] = readChannels(colour);
  return (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
}

/** Cloth in the light: brighter in its own hue first, then a little whiter, so blue never turns chalky. */
export function lightUp(colour: string): string {
  const channels = readChannels(colour);
  const brightening = Math.min(2.2, 255 / Math.max(...channels, 1));
  return toHex(channels.map(channel => channel * brightening * 0.62 + 255 * 0.38));
}

/** A see-through colour, #rrggbbaa. Never opacity on a single shape: Safari then paints it through a layer of its own, which doubles the cost of a drawing. */
export function addOpacity(colour: string, opacity: number): string {
  if (opacity >= 1) {
    return colour;
  }
  const isShort = colour.length === 4;
  return (isShort ? `#${doubleDigits(colour.slice(1))}` : colour) + toHexPair(opacity * 255);
}
