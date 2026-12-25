import { useLayoutEffect, useRef } from 'react';
import { isCalm, play } from './play.ts';
import { SPRINGS } from './spring.ts';

/** How far it comes from the side, as a share of its width. */
const FROM_SIDE = 0.25;

/** For what is one of a row, such as a week: with another `position` it comes from the side the new one lies on. */
export function useArrival<Box extends HTMLElement>(position: number) {
  const box = useRef<Box>(null);
  const last = useRef(position);
  useLayoutEffect(() => {
    const direction = Math.sign(position - last.current);
    last.current = position;
    if (!direction || !box.current) {
      return;
    }
    const start = isCalm() ? {} : { transform: `translateX(${direction * FROM_SIDE * 100}%)` };
    play(box.current, [{ opacity: 0, ...start }, {}], SPRINGS.page);
  }, [position]);
  return box;
}
