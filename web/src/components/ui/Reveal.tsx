import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { isCalm, play } from '../../lib/motion/play.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';
import { canLeave } from '../../lib/motion/use-leaving.ts';
import { useMoves } from '../../lib/motion/use-moves.ts';

export interface RevealProps {
  /** Nothing while it is closed. */
  children: ReactNode;
  className?: string;
}

/** Makes room for what opens in the middle of a page, and takes it back when that closes, so that what is below slides instead of jumping. */
export function Reveal({ children, className }: RevealProps) {
  const box = useMoves<HTMLDivElement>();
  /** As it is seen: on the way it is somewhere between. */
  const height = useRef<number | null>(null);
  const running = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const before = height.current;
    running.current?.cancel();
    const now = element.offsetHeight;
    height.current = now;
    if (before === null || Math.abs(before - now) < 1 || isCalm() || !canLeave()) {
      return;
    }
    const path = [before, now].map(size => ({ height: `${size}px`, overflow: 'clip' }));
    running.current = play(element, path, SPRINGS.move);
  });
  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([{ borderBoxSize }]) => {
      height.current = borderBoxSize[0].blockSize;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
