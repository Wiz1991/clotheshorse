import { useLayoutEffect, useRef } from 'react';
import { measure } from '../../lib/motion/page-change.ts';

/** The one that was open above it closes, which would push this one out of sight. It moves only as far as it has to: until all of it can be seen, at most to the top. The page is scrolled at once, and the list slides there with everything else (lib/motion/page-change.ts). */
export function useScrollOnOpen(isOpen: boolean) {
  const row = useRef<HTMLLIElement>(null);
  const wasOpen = useRef(isOpen);
  /** Where it stood on the screen when it was tapped. */
  const top = useRef(0);
  useLayoutEffect(() => {
    const element = row.current;
    const hasOpened = isOpen && !wasOpen.current;
    wasOpen.current = isOpen;
    if (!hasOpened || !element) {
      return;
    }
    const { y, height } = measure(element);
    const { scrollMarginTop, scrollMarginBottom } = getComputedStyle(element);
    const highest = Number.parseFloat(scrollMarginTop);
    const lowest = innerHeight - Number.parseFloat(scrollMarginBottom) - height;
    const wanted = Math.max(highest, Math.min(top.current, lowest));
    scrollBy({ top: y - wanted, behavior: 'instant' });
  }, [isOpen]);
  const noteTop = () => {
    top.current = row.current ? measure(row.current).y : 0;
  };
  return { row, noteTop };
}
