import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from '../../lib/cn.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';

export interface SlidingMarkProps {
  /** Finds what is chosen in the row. */
  chosen: string;
  className?: string;
}

const placeOf = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement) => ({
  left: `${offsetLeft}px`,
  top: `${offsetTop}px`,
  width: `${offsetWidth}px`,
  height: `${offsetHeight}px`,
});

function usePlace(mark: RefObject<HTMLElement | null>, chosen: string) {
  const place = (isMoving: boolean) => {
    const element = mark.current;
    const target = element?.parentElement?.querySelector<HTMLElement>(chosen);
    if (!element || !target) {
      element?.style.setProperty('display', 'none');
      return;
    }
    const wasShown = !!element.style.width && element.style.display !== 'none';
    const next = placeOf(target);
    const hasMoved = (['left', 'top', 'width'] as const).some(
      side => element.style[side] !== next[side],
    );
    if (!hasMoved && element.style.height === next.height && wasShown) {
      return;
    }
    // where it is seen now, also half way
    const { left, top, width, height } = getComputedStyle(element);
    for (const animation of element.getAnimations()) {
      animation.cancel();
    }
    Object.assign(element.style, next, { display: '' });
    if (isMoving && wasShown && hasMoved && !isCalm()) {
      play(element, [{ left, top, width, height }, next], SPRINGS.move);
    }
  };
  // after every change of the row
  useLayoutEffect(() => place(true));
  useEffect(() => {
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => place(false));
    });
    const row = mark.current?.parentElement;
    if (row) {
      observer.observe(row);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);
}

/** Lies behind what is chosen in a row and slides to the next choice. Stands last in a box that is `relative isolate`. */
export function SlidingMark({ chosen, className }: SlidingMarkProps) {
  const mark = useRef<HTMLSpanElement>(null);
  usePlace(mark, chosen);
  return <span ref={mark} aria-hidden="true" className={cn('absolute -z-10', className)} />;
}
