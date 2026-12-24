// Coming back from an item puts everything where it was. Coming from anywhere else starts fresh.
import { useEffect, useRef } from 'react';
import type { ClothesView } from './clothes-view.ts';

interface KeptPlace {
  view: ClothesView;
  /** The piece that was open. */
  id: string;
  /** How high its card stood on the screen. */
  top: number;
}
let kept: KeptPlace | null = null;

export const getKeptPlace = () => kept;

const TAKE_OVER_EVENTS = ['touchstart', 'wheel', 'keydown'];
const STILL_FRAMES = 12;
const MOST_FRAMES = 90;

/** The card of a piece in the list. */
const findCard = (id: string) =>
  document.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);

/** Boxes above get their real height only once they have been near the screen, so this keeps correcting until it holds still or the person takes over. */
function holdInPlace({ id, top }: KeptPlace) {
  let frame = 0;
  let tries = 0;
  let still = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const name of TAKE_OVER_EVENTS) {
      removeEventListener(name, stop);
    }
  };
  const correct = () => {
    const card = findCard(id);
    const distance = card ? card.getBoundingClientRect().top - top : 0;
    if (Math.abs(distance) > 1) {
      scrollBy({ top: distance, behavior: 'instant' });
      still = 0;
    } else {
      still++;
    }
    tries++;
    if (still < STILL_FRAMES && tries < MOST_FRAMES) {
      frame = requestAnimationFrame(correct);
    } else {
      stop();
    }
  };
  frame = requestAnimationFrame(correct);
  for (const name of TAKE_OVER_EVENTS) {
    addEventListener(name, stop, { passive: true });
  }
  return stop;
}

/** Puts the same item at the same height, however the page is laid out now, and remembers the place when somebody leaves. */
export function useKeptPlace(view: ClothesView, openId: string) {
  const start = useRef(kept);
  useEffect(() => {
    kept = null;
    if (start.current?.id) {
      return holdInPlace(start.current);
    }
  }, []);

  const current = useRef({ view, id: openId });
  current.current = { view, id: openId };
  useEffect(() => {
    // the address has already changed when it leaves, so remember on the tap
    const remember = (event: MouseEvent) => {
      if ((event.target as Element).closest?.('a[href^="#item-"]')) {
        const { id } = current.current;
        kept = { ...current.current, top: findCard(id)?.getBoundingClientRect().top ?? 0 };
      }
    };
    addEventListener('click', remember, true);
    return () => {
      removeEventListener('click', remember, true);
      if (/^#(item-|add)/.test(location.hash)) {
        kept ??= { view: current.current.view, id: '', top: 0 };
      } else {
        kept = null;
      }
    };
  }, []);
}
