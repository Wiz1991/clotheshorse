import type { Px } from './pixels.ts';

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
