// Installing, updating and forgetting. The service worker itself is web/public/sw.js.
import { useSyncExternalStore } from 'react';
import { getLogoUrl } from '../components/Logo.tsx';
import { Button } from '../components/ui/button.tsx';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/* ---------- the new version ---------- */
let waitingWorker: ServiceWorker | null = null;
let isApplying = false;
let lastTouch = Date.now();
const listeners = new Set<() => void>();

function setWaitingWorker(worker: ServiceWorker) {
  waitingWorker = worker;
  for (const listener of listeners) {
    listener();
  }
}

function watchWaiting(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True when a new version is ready. */
export const useUpdate = () => useSyncExternalStore(watchWaiting, () => !!waitingWorker);

/** Switch to the new version. Every open window reloads once it has taken over. */
export function applyUpdate() {
  isApplying = true;
  if (waitingWorker) {
    waitingWorker.postMessage('apply');
  } else {
    location.reload();
  }
}

/* ---------- the device ---------- */
export const standalone = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/** iPads say they are Macs, but Macs have no touch screen. */
export const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- at the start ---------- */
const HEALED_KEY = 'dresser:healed';

const isServerThere = () =>
  fetch('/healthz', { cache: 'no-store' }).then(
    answer => answer.ok,
    () => false,
  );

/** Files are also missing while the server restarts. Reloading then would leave the browser's own error page. */
async function waitForServer() {
  while (!(await isServerThere())) {
    await new Promise(resolve => setTimeout(resolve, 3 * SECOND));
  }
}

async function heal() {
  await waitForServer();
  sessionStorage.setItem(HEALED_KEY, String(Date.now()));
  if (waitingWorker) {
    applyUpdate();
    return;
  }
  if ('caches' in window) {
    for (const name of await caches.keys()) {
      if (name.startsWith('dresser-shell-')) {
        await caches.delete(name);
      }
    }
  }
  location.reload();
}

/** A page whose files are gone (server updated, storage cleared) heals itself, once. */
function healOnMissingFiles() {
  let isHealing = false;
  addEventListener('vite:preloadError', event => {
    const healedAt = Number(sessionStorage.getItem(HEALED_KEY) ?? 0);
    if (Date.now() - healedAt < MINUTE) {
      return;
    }
    event.preventDefault();
    if (isHealing) {
      return;
    }
    isHealing = true;
    // Safari also reports this for a page that is being left; that one is gone before the wait is over
    setTimeout(heal, 500);
  });
}

function listenToWorker(workers: ServiceWorkerContainer) {
  let hadController = !!workers.controller;
  workers.addEventListener('controllerchange', () => {
    if (hadController) {
      location.reload();
      return;
    }
    hadController = true;
    // what was loaded before it was there has not been stored: once more, or the first start without a connection shows nothing
    fetch('/api/session').catch(() => {});
    dispatchEvent(new Event('dresser:fresh'));
  });
  workers.addEventListener('message', ({ data }) => {
    if (data?.type === 'go' && typeof data.hash === 'string') {
      location.hash = data.hash || '#today';
    }
    if (data?.type === 'fresh') {
      dispatchEvent(new Event('dresser:fresh'));
    }
  });
}

function noteTouches() {
  const noteTouch = () => {
    lastTouch = Date.now();
  };
  for (const name of ['pointerdown', 'keydown'] as const) {
    addEventListener(name, noteTouch, { passive: true, capture: true });
  }
}

/** Tells the page once a new version is there. */
function watchInstalled(workers: ServiceWorkerContainer, registration: ServiceWorkerRegistration) {
  const findWaiting = () => {
    const worker = registration.waiting;
    // on a first visit Safari names the new one as controller before it is active: nothing to update then
    if (worker && registration.active && workers.controller) {
      setWaitingWorker(worker);
    }
  };
  findWaiting();
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        findWaiting();
      }
    });
  });
}

/** Asks the server for a new version when somebody comes back to the page, and now and then. */
function checkForUpdates(registration: ServiceWorkerRegistration) {
  let lastCheck = Date.now();
  const check = () => {
    if (document.hidden || Date.now() - lastCheck < 15 * MINUTE) {
      return;
    }
    lastCheck = Date.now();
    registration.update().catch(() => {});
  };
  document.addEventListener('visibilitychange', check);
  setInterval(check, 30 * MINUTE);
}

/** A wall tablet is never closed and nobody reads its messages, so it updates when no one has touched it for a while. */
function updateWallByItself() {
  setInterval(() => {
    const isUntouched = Date.now() - lastTouch > 3 * MINUTE;
    if (waitingWorker && !isApplying && isUntouched && location.hash.startsWith('#wall')) {
      applyUpdate();
    }
  }, MINUTE);
}

export function startPwa() {
  healOnMissingFiles();
  if (isIos() && !standalone()) {
    addStartImages();
  }
  const workers = navigator.serviceWorker;
  // only on https or localhost
  if (!workers) {
    return;
  }
  if (!import.meta.env.PROD) {
    workers.getRegistrations().then(registrations => {
      for (const registration of registrations) {
        registration.unregister();
      }
    });
    return;
  }
  listenToWorker(workers);
  noteTouches();
  if (standalone()) {
    // or the browser may clear what is stored when the device runs out of space
    navigator.storage?.persist?.().catch(() => {});
  }
  workers
    .register('/sw.js', { updateViaCache: 'none' })
    .then(registration => {
      watchInstalled(workers, registration);
      checkForUpdates(registration);
      updateWallByItself();
    })
    .catch(() => {});
}

/* ---------- forgetting ---------- */
/** Waits for its answer, but not for long. */
const askWorkerToForget = (worker: ServiceWorker) =>
  Promise.race([
    new Promise(resolve => {
      const channel = new MessageChannel();
      channel.port1.onmessage = resolve;
      worker.postMessage('forget', [channel.port2]);
    }),
    new Promise(resolve => setTimeout(resolve, 1.5 * SECOND)),
  ]);

/** Remove everything private this browser stored. */
export async function forget() {
  if (!('caches' in window)) {
    return;
  }
  const worker = navigator.serviceWorker?.controller;
  if (worker) {
    await askWorkerToForget(worker);
  }
  const names = ['dresser-data', 'dresser-media', 'dresser-shared'];
  await Promise.all(names.map(name => caches.delete(name))).catch(() => {});
}

/* ---------- the picture an iPhone shows while the app starts ---------- */
const LOGO_SIZE = 88;

/** iPhones show a blank screen while an app from the Home Screen starts, unless there is a picture of exactly the screen's size. Drawn here for this very screen, in both themes. */
function addStartImages() {
  for (const isDark of [false, true]) {
    const logo = new Image();
    logo.onload = () => {
      addStartImage(logo, isDark, 'portrait');
      addStartImage(logo, isDark, 'landscape');
    };
    logo.src = getLogoUrl(isDark ? '#fafafa' : '#111', LOGO_SIZE * devicePixelRatio);
  }
}

function addStartImage(
  logo: HTMLImageElement,
  isDark: boolean,
  orientation: 'portrait' | 'landscape',
) {
  const short = Math.min(screen.width, screen.height);
  const long = Math.max(screen.width, screen.height);
  const [width, height] = orientation === 'portrait' ? [short, long] : [long, short];
  const href = drawStartImage(logo, isDark, width, height);
  if (!href) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'apple-touch-startup-image';
  // the size of the device is that of its upright screen, whichever way it is held
  link.media = [
    `(prefers-color-scheme: ${isDark ? 'dark' : 'light'})`,
    `(device-width: ${short}px)`,
    `(device-height: ${long}px)`,
    `(-webkit-device-pixel-ratio: ${devicePixelRatio})`,
    `(orientation: ${orientation})`,
  ].join(' and ');
  link.href = href;
  document.head.append(link);
}

/** The logo in the middle of an empty screen, as a data address. */
function drawStartImage(logo: HTMLImageElement, isDark: boolean, width: number, height: number) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    return undefined;
  }
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  context.fillStyle = isDark ? '#0a0a0a' : '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  const size = LOGO_SIZE * devicePixelRatio;
  const left = (canvas.width - size) / 2;
  const top = (canvas.height - size) / 2;
  context.drawImage(logo, left, top, size, size);
  return canvas.toDataURL('image/png');
}

/* ---------- the message ---------- */
export function UpdateBar() {
  const isReady = useUpdate();
  if (!isReady) {
    return null;
  }
  return (
    <div
      className="fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-[55] flex w-max -translate-x-1/2 items-center gap-3 rounded-md border bg-background py-1 pr-1 pl-4 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]"
      role="status"
    >
      Update ready
      <Button type="button" variant="ghost" size="sm" onClick={applyUpdate}>
        Reload
      </Button>
    </div>
  );
}
