// Somebody who swipes back on an iPhone has already seen the page move under the finger. It must not move a second time.
const SAME_MOMENT = 100;

let movedAt = -Infinity;

/** Called once at the start. */
export function watchBrowserSwipes() {
  addEventListener('popstate', event => {
    movedAt = event.hasUAVisualTransition ? performance.now() : -Infinity;
  });
}

export const isMovedByBrowser = () => performance.now() - movedAt < SAME_MOMENT;
