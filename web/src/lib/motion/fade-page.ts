import { flushSync } from 'react-dom';
import { withoutGliding } from './page-change.ts';

/** For a change after which the whole page has another shape, such as one column instead of two. Nothing could be followed on its way, so the old page fades into the new one, which can be used at once. `onShown`: as soon as the new one stands. */
export function fadePage(change: () => void, onShown?: () => void) {
  const show = () => {
    withoutGliding(() => flushSync(change));
    onShown?.();
  };
  if (!('startViewTransition' in document) || document.hidden) {
    show();
    return;
  }
  const { ready } = document.startViewTransition(show);
  // refused when the next one comes before it has begun: the page has changed all the same
  ready.catch(() => {});
}
