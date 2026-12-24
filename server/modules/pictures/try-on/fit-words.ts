// The calculated fit, in words for the picture model.
import { fit, slot } from '../../../../shared/logic.ts';
import type { Body, Item } from '../../../../shared/types.ts';

/** Shares of body height, from the ground up. */
const NECK = 0.845;
const WAIST = 0.61;
/** A hem at this height or above it, down to the ankle. */
const HEMS: [from: number, words: string][] = [
  [0.585, 'at the waist'],
  [0.52, 'at the hips'],
  [0.465, 'just below the hips'],
  [0.41, 'at the top of the thigh'],
  [0.315, 'mid-thigh'],
  [0.24, 'at the knee'],
  [0.13, 'mid-calf'],
];
const HANGS_FROM_NECK = ['top', 'mid', 'outer', 'full'];

/** Where a hem ends, from the garment's length and the person's height. */
export function hemAt(item: Item, body: Body): string | null {
  const length = item.fit?.length;
  const place = slot(item);
  const hasHem = HANGS_FROM_NECK.includes(place) || item.type === 'skirt';
  if (!length || !body.height || !hasHem) {
    return null;
  }
  const start = (place === 'bottom' ? WAIST : NECK) * body.height;
  const end = (start - length) / body.height;
  const [, words] = HEMS.find(([from]) => end >= from) ?? [0, 'at the ankle'];
  return `hem ends ${words}`;
}

export function fitWords(item: Item, body: Body): string {
  const rows = (fit(item, body)?.rows ?? []).map(({ part, diff }) =>
    partWords(part.toLowerCase(), diff),
  );
  return [hemAt(item, body), ...rows].filter(Boolean).join(', ');
}

/** `difference`: centimetres the garment is larger than the body. */
function partWords(part: string, difference: number): string {
  const centimetres = Math.round(Math.abs(difference));
  const isLarger = difference > 0;
  if (part === 'chest' || part === 'waist' || part === 'hips') {
    return centimetres < 1
      ? `${part} exactly body size`
      : `${centimetres} cm ${isLarger ? 'looser' : 'tighter'} than the ${part}`;
  }
  if (centimetres < 1) {
    return '';
  }
  if (part === 'shoulders') {
    return `shoulder seams ${centimetres} cm ${isLarger ? 'wider' : 'narrower'} than the shoulders`;
  }
  const what = part === 'sleeves' ? 'sleeves' : 'legs';
  return `${what} ${centimetres} cm too ${isLarger ? 'long' : 'short'}`;
}
