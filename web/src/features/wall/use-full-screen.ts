import { useEffect } from 'react';

// older versions of Safari have these under names of their own
interface SafariDocument extends Document {
  webkitFullscreenElement?: Element | null;
}
interface SafariElement extends HTMLElement {
  webkitRequestFullscreen?: HTMLElement['requestFullscreen'];
}

const isInstalled = () =>
  matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
  !!(navigator as { standalone?: boolean }).standalone;

function enterFullScreen() {
  const page = document.documentElement as SafariElement;
  try {
    const request = page.requestFullscreen ?? page.webkitRequestFullscreen;
    Promise.resolve(request?.call(page, { navigationUI: 'hide' })).catch(() => {});
  } catch {
    // not supported
  }
}

/** Full screen on the first tap, once. Someone who leaves it on purpose is left alone. */
export function useFullScreen() {
  useEffect(() => {
    if (isInstalled()) {
      return;
    }
    const wall = document as SafariDocument;
    const enterOnTap = (event: Event) => {
      if ((event.target as Element).closest?.('a')) {
        return;
      }
      document.removeEventListener('click', enterOnTap);
      if (!wall.fullscreenElement && !wall.webkitFullscreenElement) {
        enterFullScreen();
      }
    };
    document.addEventListener('click', enterOnTap);
    return () => {
      document.removeEventListener('click', enterOnTap);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);
}
