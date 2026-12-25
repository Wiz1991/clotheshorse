// What React has taken out of the middle of a page stands there again for the moment it needs to fade. What stands by itself, such as a sheet, does it with `keepForExit`.

import { makeGhost } from './keep-for-exit.ts';
import type { Place } from './page-change.ts';

/** As quick as one page fades into the next. In milliseconds. */
const FADE = 200;

/** On top of what is there now. `place`: from the corner of the box. */
export function putBack(box: HTMLElement, element: HTMLElement, { x, y, width, height }: Place) {
  makeGhost(element);
  if (getComputedStyle(box).position === 'static') {
    box.style.position = 'relative';
  }
  Object.assign(element.style, {
    position: 'absolute',
    margin: '0',
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: 'none',
    contentVisibility: 'visible',
    zIndex: '1',
  });
  // first, so that the lines between the others stay as they are
  box.prepend(element);
}

export function fadeOut(element: HTMLElement) {
  const fade = [{ opacity: 1 }, { opacity: 0 }];
  const remove = () => element.remove();
  element.animate(fade, { duration: FADE, fill: 'forwards' }).finished.then(remove, remove);
}
