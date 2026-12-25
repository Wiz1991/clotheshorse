// React takes an element away at once. This puts it back for the moment it needs to leave, where nobody can press it, so whoever is quick never waits for it.
import { isMovedByBrowser } from './browser-swipe.ts';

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

/** Nobody can press it, read it out or find it by its name. */
export function makeGhost(element: HTMLElement) {
  element.inert = true;
  element.dataset.leaving = '';
  element.setAttribute('aria-hidden', 'true');
  element.removeAttribute('role');
  element.removeAttribute('id');
}

/** A `ref` for what stands in the page by itself, such as a sheet. How it goes is in theme.css under `data-leaving`. */
export function keepForExit(element: HTMLElement | null) {
  return () => {
    if (!element || !canLeave() || isMovedByBrowser()) {
      return;
    }
    // it goes on from where it is seen, also half way in
    for (const animation of element.getAnimations({ subtree: true })) {
      if (!(animation.effect as KeyframeEffect).pseudoElement) {
        animation.commitStyles();
      }
    }
    // its content loses how far it was scrolled when it is taken out
    const scrolled = [...element.querySelectorAll('*')]
      .filter(({ scrollTop }) => scrollTop)
      .map(part => [part, part.scrollTop] as const);
    // React has taken it out by then, and nothing has been drawn yet
    queueMicrotask(() => {
      // it stays, and only its `ref` changed
      if (element.isConnected) {
        return;
      }
      makeGhost(element);
      document.body.append(element);
      for (const [part, top] of scrolled) {
        part.scrollTop = top;
      }
      const ends = element.getAnimations({ subtree: true }).map(({ finished }) => finished);
      Promise.allSettled(ends).then(() => element.remove());
    });
  };
}
