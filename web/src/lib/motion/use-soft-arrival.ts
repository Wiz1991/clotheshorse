import { type SyntheticEvent, useRef } from 'react';
import { play } from './play.ts';
import { SPRINGS } from './spring.ts';

/** Sooner than this it was there with the page. In milliseconds. */
const SOON = 120;

/** For `onLoad` of a picture: one that comes later than the page fades in instead of popping up. */
export function useSoftArrival() {
  const waitingSince = useRef<number | null>(null);
  waitingSince.current ??= performance.now();
  return ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
    const isLate = performance.now() - waitingSince.current! > SOON;
    // the same picture in another size takes its place without a word
    waitingSince.current = Number.POSITIVE_INFINITY;
    // from now on it is never empty for a moment when the box around it starts to move
    currentTarget.decoding = 'sync';
    if (isLate) {
      play(currentTarget, [{ opacity: 0 }, {}], SPRINGS.move);
    }
  };
}
