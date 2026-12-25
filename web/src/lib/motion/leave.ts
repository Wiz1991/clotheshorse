// The ways something goes that stands in the page by itself. For `useLeaving`.
import { isCalm, play } from './play.ts';
import { SPRINGS } from './spring.ts';
import type { Leaving } from './use-leaving.ts';

export const fadeAway = (element: Element, { opacity }: Pick<Leaving, 'opacity'>) =>
  play(element, [{ opacity }, { opacity: 0 }], SPRINGS.move, { stays: true });

/** Over the lower edge of the screen, as fast as it was pulled. */
export function slideDown(element: HTMLElement, { transform, opacity, speed }: Leaving) {
  if (isCalm()) {
    return fadeAway(element, { opacity });
  }
  const way = element.offsetHeight - new DOMMatrixReadOnly(transform).m42;
  return play(element, [{ transform }, { transform: 'translateY(100%)' }], SPRINGS.sheet, {
    speed: way > 0 ? speed / way : 0,
    stays: true,
  });
}
