import { type ReactNode, useRef } from 'react';
import { BeforeChange } from '../../lib/motion/BeforeChange.tsx';
import { glide, glideLike } from '../../lib/motion/glide.ts';
import { type Changing, measure } from '../../lib/motion/page-change.ts';
import { isCalm, play } from '../../lib/motion/play.ts';
import { fadeOut, putBack } from '../../lib/motion/put-back.ts';
import { SPRINGS } from '../../lib/motion/spring.ts';

/** Nothing is seen below its lower edge. Above it there is room for the longest list. */
const CUT_BELOW = 'inset(-9999px -100vmax 0 -100vmax)';

/** The edge is seen where it was and goes with what is below. What is above it stands still. */
function moveEdge(edge: HTMLElement, content: HTMLElement, grown: number) {
  edge.style.clipPath = CUT_BELOW;
  glide(edge, { x: 0, y: -grown }, () => edge.style.removeProperty('clip-path'));
  glide(content, { x: 0, y: grown });
}

function describeReveal(box: HTMLElement, isText?: boolean): Changing {
  const edge = box.lastElementChild as HTMLElement;
  const content = edge.firstElementChild as HTMLElement;
  const old = [...content.children] as HTMLElement[];
  const { height } = measure(box);
  return {
    show() {
      const now = measure(box);
      const grown = now.height - height;
      const gone = old.filter(child => !child.isConnected);
      const come = [...content.children].filter(child => !old.includes(child as HTMLElement));
      // without movement what is below has its place at once, and nothing should lie over it
      if (gone.length && (come.length || !isCalm())) {
        // in the same frame, so that both end at the same edge
        const [oldEdge, oldContent] = [edge, content].map(() => document.createElement('div'));
        oldContent.append(...gone);
        oldEdge.append(oldContent);
        putBack(box, oldEdge, { x: 0, y: 0, width: now.width, height: now.height });
        if (!isCalm()) {
          glideLike(oldEdge, edge);
          glideLike(oldContent, content);
          moveEdge(oldEdge, oldContent, grown);
        }
        fadeOut(oldEdge);
      }
      if (!gone.length || isText) {
        for (const child of come) {
          play(child, [{ opacity: 0 }, {}], SPRINGS.move);
        }
      }
      if (Math.abs(grown) >= 1 && !isCalm()) {
        moveEdge(edge, content, grown);
      }
    },
  };
}

export interface RevealProps {
  /** Nothing while it is closed. */
  children: ReactNode;
  className?: string;
  /** When other words take their place, both fade. Pictures are there at once under the old ones, or the page would flicker. */
  isText?: boolean;
}

/** Makes room for what opens in the middle of a page, and takes it back when that closes. The room is there at once; what is below slides away from it and uncovers it. */
export function Reveal({ children, className, isText }: RevealProps) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <>
      <BeforeChange box={box} describe={element => describeReveal(element, isText)} />
      <div ref={box} className={className}>
        <div>
          <div>{children}</div>
        </div>
      </div>
    </>
  );
}
