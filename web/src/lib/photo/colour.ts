import type { Px } from './pixels.ts';

/** From the stored value of a channel to the amount of light. */
const LINEAR = Float32Array.from({ length: 256 }, (_, value) => {
  const share = value / 255;
  return share > 0.04045 ? ((share + 0.055) / 1.055) ** 2.4 : share / 12.92;
});

const toPerceived = (light: number) =>
  light > 0.008856 ? Math.cbrt(light) : 7.787 * light + 16 / 116;

/** A colour as the eye sees it (CIE Lab): lightness, green to red, blue to yellow. */
export function toLab(red: number, green: number, blue: number): [number, number, number] {
  const r = LINEAR[red];
  const g = LINEAR[green];
  const b = LINEAR[blue];
  const y = toPerceived(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const x = toPerceived((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const z = toPerceived((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** The colour there is most of, ignoring highlights and shadows. */
export function findMainColour({ data, width, height }: Px, found?: { mask: Uint8Array } | null) {
  /** pixels and the sum of their red, green and blue, for every similar colour */
  const groups = new Map<number, number[]>();
  for (let pixel = 0; pixel < width * height; pixel += 3) {
    if (found && !found.mask[pixel]) {
      continue;
    }
    const red = data[pixel * 4];
    const green = data[pixel * 4 + 1];
    const blue = data[pixel * 4 + 2];
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const group = groups.get(key) ?? [0, 0, 0, 0];
    group[0]++;
    group[1] += red;
    group[2] += green;
    group[3] += blue;
    groups.set(key, group);
  }
  const [count, ...sums] = [...groups.values()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 5)
    .reduce((total, group) => total.map((value, at) => value + group[at]), [0, 0, 0, 0]);
  const channels = sums.map(sum => Math.round(sum / Math.max(1, count)));
  return `#${channels.map(value => value.toString(16).padStart(2, '0')).join('')}`;
}
