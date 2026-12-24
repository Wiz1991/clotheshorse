// Installing, updating and forgetting. The service worker itself is web/public/sw.js.
import { useSyncExternalStore } from 'react';
import { Button } from '../ui/shadcn/button.tsx';
import { logoUrl } from '../ui/Logo.tsx';
let waiting: ServiceWorker | null = null, applying = false, touched = Date.now(); const subs = new Set<() => void>();
const ready = (w: ServiceWorker | null) => { waiting = w; subs.forEach(f => f()); };
export const useUpdate = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => !!waiting);
/** Switch to the new version. Every open window reloads once it has taken over. */
export const applyUpdate = () => { applying = true; waiting ? waiting.postMessage('apply') : location.reload(); };
export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
/** iPads say they are Macs, but Macs have no touch screen. */
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

async function heal() { if (waiting) return applyUpdate(); if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('dresser-shell-')) await caches.delete(k); location.reload(); }

export function startPwa() {
  // a page whose files are gone (server updated, storage cleared) heals itself, once. Safari also reports this for a page that is being left; that one is gone before the wait is over
  addEventListener('vite:preloadError', e => { const k = 'dresser:healed'; if (Date.now() - +(sessionStorage.getItem(k) ?? 0) < 60_000) return; e.preventDefault(); setTimeout(() => { sessionStorage.setItem(k, String(Date.now())); heal(); }, 500); });
  if (isIos() && !standalone()) startImages();
  const sw = navigator.serviceWorker; if (!sw) return; // only on https or localhost
  if (!import.meta.env.PROD) { sw.getRegistrations().then(a => a.forEach(r => r.unregister())); return; }
  let had = !!sw.controller; sw.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  sw.addEventListener('message', e => { if (e.data?.type === 'go' && typeof e.data.hash === 'string') location.hash = e.data.hash || '#today'; if (e.data?.type === 'fresh') dispatchEvent(new Event('dresser:fresh')); });
  for (const k of ['pointerdown', 'keydown'] as const) addEventListener(k, () => { touched = Date.now(); }, { passive: true, capture: true });
  sw.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    const look = () => { const w = reg.waiting; if (w && reg.active && sw.controller) ready(w); }; // on a first visit Safari names the new one as controller before it is active: nothing to update then
    look(); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') look(); }); });
    let last = Date.now(); const check = () => { if (document.hidden || Date.now() - last < 15 * 6e4) return; last = Date.now(); reg.update().catch(() => {}); }; document.addEventListener('visibilitychange', check); setInterval(check, 30 * 6e4);
    // a wall tablet is never closed and nobody reads its messages, so it updates when no one has touched it for a while
    setInterval(() => { if (waiting && !applying && Date.now() - touched > 3 * 6e4 && location.hash.startsWith('#wall')) applyUpdate(); }, 6e4);
  }).catch(() => {});
}
/** Remove everything private this browser stored. */
export async function forget() { if (!('caches' in window)) return; const c = navigator.serviceWorker?.controller; if (c) await Promise.race([new Promise(f => { const m = new MessageChannel(); m.port1.onmessage = f; c.postMessage('forget', [m.port2]); }), new Promise(f => setTimeout(f, 1500))]); await Promise.all(['dresser-data', 'dresser-media'].map(k => caches.delete(k))).catch(() => {}); }

/** iPhones show a blank screen while an app from the Home Screen starts, unless there is a picture of exactly the screen's size. Drawn here for this very screen, in both themes. */
function startImages() {
  const k = devicePixelRatio, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
  for (const dark of [false, true]) { const img = new Image(); img.onload = () => { for (const [w, h, way] of [[a, b, 'portrait'], [b, a, 'landscape']] as const) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); if (!x) return; c.width = w * k; c.height = h * k; x.fillStyle = dark ? '#0a0a0a' : '#ffffff'; x.fillRect(0, 0, c.width, c.height); const s = 88 * k; x.drawImage(img, (c.width - s) / 2, (c.height - s) / 2, s, s);
    const l = document.createElement('link'); l.rel = 'apple-touch-startup-image'; l.media = `(prefers-color-scheme: ${dark ? 'dark' : 'light'}) and (device-width: ${a}px) and (device-height: ${b}px) and (-webkit-device-pixel-ratio: ${k}) and (orientation: ${way})`; l.href = c.toDataURL('image/png'); document.head.append(l);
  } }; img.src = logoUrl(dark ? '#fafafa' : '#111', 88 * k); }
}
export function UpdateBar() { return useUpdate() ? <div className="fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-[55] flex w-max -translate-x-1/2 items-center gap-3 rounded-md border bg-background py-1 pr-1 pl-4 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]" role="status">Update ready<Button type="button" variant="ghost" size="sm" onClick={applyUpdate}>Reload</Button></div> : null; }
