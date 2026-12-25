import { type ReactNode, useRef } from 'react';
import { BeforeChange } from '../../lib/motion/BeforeChange.tsx';
import { type Changing, measure } from '../../lib/motion/page-change.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { fadeOut, putBack } from '../../lib/motion/put-back.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';

/** How far it goes to the side, as a share of its width. */
const TO_SIDE = 25;

const isElement = (element?: Element | null): element is HTMLElement =>
  element instanceof HTMLElement;

function describePassing(box: HTMLElement): Changing {
  const old = box.lastElementChild;
  const { height } = measure(box);
  return {
    show() {
      const next = box.lastElementChild;
      if (!isElement(old) || !isElement(next) || old.isConnected) {
        return;
      }
      const isForward = Number(next.dataset.position) > Number(old.dataset.position);
      const side = isCalm() ? 0 : TO_SIDE * (isForward ? 1 : -1);
      const { width } = measure(box);
      putBack(box, old, { x: 0, y: 0, width, height });
      play(old, [{}, { transform: `translateX(${-side}%)` }], SPRINGS.page, { stays: true });
      fadeOut(old);
      play(next, [{ opacity: 0, transform: `translateX(${side}%)` }, {}], SPRINGS.page);
    },
  };
}

export interface PassingProps {
  position: number;
  children: ReactNode;
}

/** For what is one of a row, such as a week: with another `position` it comes from the side the new one lies on, and the old one goes to the other. */
export function Passing({ position, children }: PassingProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <>
      <BeforeChange box={box} describe={describePassing} />
      <div ref={box}>
        <div key={position} data-position={position}>
          {children}
        </div>
      </div>
    </>
  );
}
