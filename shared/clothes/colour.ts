// Colours as hue, saturation and lightness.

interface Hsl {
  h: number;
  s: number;
  l: number;
}
const MOST_REMEMBERED = 5000;
const known = new Map<string, Hsl>();

export const hsl = (hex: string): Hsl => {
  let colour = known.get(hex);
  if (!colour) {
    if (known.size > MOST_REMEMBERED) {
      known.clear();
    }
    colour = toHsl(hex);
    known.set(hex, colour);
  }
  return colour;
};

/** Red, green and blue from 0 to 255. What is no colour is grey. */
export function channelsOf(hex: string): [number, number, number] {
  const value = parseInt((/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#888888').slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

function toHsl(hex: string): Hsl {
  const [red, green, blue] = channelsOf(hex).map(channel => channel / 255);
  const highest = Math.max(red, green, blue);
  const lowest = Math.min(red, green, blue);
  const lightness = (highest + lowest) / 2;
  const range = highest - lowest;
  if (!range) {
    return { h: 0, s: 0, l: lightness };
  }
  let sixth = (red - green) / range + 4;
  if (highest === red) {
    sixth = ((green - blue) / range + 6) % 6;
  } else if (highest === green) {
    sixth = (blue - red) / range + 2;
  }
  return { h: sixth * 60, s: range / (1 - Math.abs(2 * lightness - 1)), l: lightness };
}

/** Goes with every other colour: greys, near black, near white, dark blue, sand and dark brown. */
export const isNeutral = (hex: string) => {
  const { h, s, l } = hsl(hex);
  return (
    s < 0.18 ||
    l < 0.16 ||
    l > 0.9 ||
    (h > 205 && h < 250 && l < 0.4) ||
    (h > 25 && h < 50 && s < 0.42) ||
    (h > 12 && h < 40 && l < 0.3)
  );
};
