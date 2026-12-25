import { useLayoutEffect, useRef } from 'react';
import { isCalm } from '../../lib/motion/play.ts';
import { SPRINGS, solveSpring } from '../../lib/motion/spring.ts';

/** From then on nothing is seen to move. In seconds. */
const END = 0.5;
const TAKE_OVER_EVENTS = ['touchstart', 'wheel', 'keydown'];

/** The rows above change their height on the way, so each frame puts it where it should be by then. Whoever scrolls takes over. */
function glideToTop(row: HTMLElement) {
  const goal = Number.parseFloat(getComputedStyle(row).scrollMarginTop);
  const start = row.getBoundingClientRect().top;
  const positionAt = solveSpring(SPRINGS.move);
  const startedAt = performance.now();
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const name of TAKE_OVER_EVENTS) {
      removeEventListener(name, stop);
    }
  };
  const follow = () => {
    const time = (performance.now() - startedAt) / 1000;
    const wanted = start + (goal - start) * (time < END ? positionAt(time) : 1);
    scrollBy({ top: row.getBoundingClientRect().top - wanted, behavior: 'instant' });
    if (time < END) {
      frame = requestAnimationFrame(follow);
    } else {
      stop();
    }
  };
  for (const name of TAKE_OVER_EVENTS) {
    addEventListener(name, stop, { passive: true });
  }
  frame = requestAnimationFrame(follow);
  return stop;
}

/** The one that was open above it closes, which would push this one out of sight. */
export function useScrollOnOpen(isOpen: boolean) {
  const row = useRef<HTMLLIElement>(null);
  const wasOpen = useRef(isOpen);
  useLayoutEffect(() => {
    const hasOpened = isOpen && !wasOpen.current;
    wasOpen.current = isOpen;
    if (!hasOpened || !row.current) {
      return;
    }
    if (isCalm()) {
      row.current.scrollIntoView({ block: 'start' });
      return;
    }
    return glideToTop(row.current);
  }, [isOpen]);
  return row;
}
