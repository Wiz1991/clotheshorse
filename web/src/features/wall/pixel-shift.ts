import type { CSSProperties } from 'react';
import { MINUTE } from './use-minute.ts';

const STEPS = [
  [0, 0],
  [3, 1],
  [5, 4],
  [2, 5],
  [-2, 4],
  [-5, 2],
  [-4, -2],
  [-1, -5],
  [3, -4],
  [5, -1],
];

/** Moves the picture a few pixels every three minutes, because it stands on the screen all day. */
export function getPixelShift(now: number): CSSProperties {
  const [x, y] = STEPS[Math.floor(now / (3 * MINUTE)) % STEPS.length];
  return { transform: `translate(${x}px, ${y}px)` };
}
