// React takes an element away at once. This puts it back for the moment it needs to leave, where nobody can press it, so whoever is quick never waits for it.
import { type RefObject, useLayoutEffect } from 'react';

let isPageTurning = false;

/** While the page changes, the change of the page is the only movement. */
export function withoutLeaving(change: () => void) {
  isPageTurning = true;
  try {
    change();
  } finally {
    isPageTurning = false;
  }
}

export const canLeave = () => !isPageTurning && !document.hidden;

/** How it stood when it was taken away: it goes on from there, also half way in or under a finger. */
export interface Leaving {
  transform: string;
  opacity: string;
  /** In pixels per second, when it was let go by a finger. */
  speed: number;
}

const speeds = new WeakMap<Element, number>();
export const setLeavingSpeed = (element: Element, speed: number) => speeds.set(element, speed);

/** Nobody can press it, read it out or find it by its name. */
export function makeGhost(element: HTMLElement) {
  element.inert = true;
  element.dataset.leaving = '';
  element.setAttribute('aria-hidden', 'true');
  element.removeAttribute('role');
  element.removeAttribute('id');
}

export const removeAfter = (element: Element, animation: Animation) => {
  const remove = () => element.remove();
  animation.finished.then(remove, remove);
};

/** Its content loses how far it was scrolled when it is taken out. */
function keepScroll(element: HTMLElement) {
  const scrolled = [element, ...element.querySelectorAll('*')]
    .filter(({ scrollTop, scrollLeft }) => scrollTop || scrollLeft)
    .map(({ scrollTop: top, scrollLeft: left }, index, all) => ({
      element: all[index],
      top,
      left,
    }));
  return () => {
    for (const { element: box, top, left } of scrolled) {
      box.scrollTo({ top, left, behavior: 'instant' });
    }
  };
}

/** `leave` moves it out. For something that stands in the page by itself: a sheet, a message. */
export function useLeaving(
  box: RefObject<HTMLElement | null>,
  leave: (element: HTMLElement, from: Leaving) => Animation | null,
) {
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    return () => {
      if (!canLeave()) {
        return;
      }
      const { transform, opacity } = getComputedStyle(element);
      const restoreScroll = keepScroll(element);
      // React has taken it out by then, and nothing has been drawn yet
      queueMicrotask(() => {
        if (element.isConnected) {
          return;
        }
        makeGhost(element);
        document.body.append(element);
        restoreScroll();
        const animation = leave(element, { transform, opacity, speed: speeds.get(element) ?? 0 });
        if (animation) {
          removeAfter(element, animation);
        } else {
          element.remove();
        }
      });
    };
  }, []);
}
