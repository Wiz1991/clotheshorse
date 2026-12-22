// Several people can use one browser, one after the other. Whoever comes next must find nothing of the one before: no last known state, no pictures, no half-typed forms, no photos that were still waiting to be sent, no alerts.
import { forget } from './pwa.tsx';
import { setWho } from './api.ts';
const KEY = 'clotheshorse.who', LEFT = 'clotheshorse.left', NOBODY = '-', FIRST = 'owner', /** about this device, not about a person */ DEVICE = ['clotheshorse.theme', 'clotheshorse.unit', 'clotheshorse.install'];
/** Empties a store of the browser without making one that was not there. */
const empty = (name: string) => new Promise<void>(ok => { try { const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction!.abort(); r.onerror = r.onblocked = () => ok(); r.onsuccess = () => { const d = r.result, all = [...d.objectStoreNames], end = () => { d.close(); ok(); }; if (!all.length) return end(); const t = d.transaction(all, 'readwrite'); for (const s of all) t.objectStore(s).clear(); t.oncomplete = t.onerror = t.onabort = end; }; } catch { ok(); } });
/** Remove everything of the person who was here. The page still holds some of it in memory, so reload afterwards. */
export async function wipe() {
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('clotheshorse') && !DEVICE.includes(k)) localStorage.removeItem(k); sessionStorage.clear(); } catch { /* storage is switched off: nothing was kept */ }
  const names = await indexedDB.databases?.().then(a => a.map(d => d.name ?? ''), () => []) ?? []; await Promise.all([...new Set(['clotheshorse-queue', ...names])].filter(n => n.startsWith('clotheshorse')).map(empty));
  // or the alerts of the one before would go on arriving here
  await navigator.serviceWorker?.getRegistration().then(r => r?.pushManager?.getSubscription()).then(s => s?.unsubscribe()).catch(() => {}); await forget();
}
/** Noted before signing out, because the page may be reloaded before everything is cleared. Call the answer when they stay after all. */
export function leaving() { try { localStorage.setItem(LEFT, '1'); } catch { /* storage is switched off */ } return () => { try { localStorage.removeItem(LEFT); } catch { /* storage is switched off */ } }; }
/** Nobody is signed in: clear what the one who signed out left. A session that merely ended keeps unsent photos for its person, until somebody else comes. */
export async function cleared() { try { if (!localStorage.getItem(LEFT)) return; await wipe(); localStorage.setItem(KEY, NOBODY); } catch { /* storage is switched off */ } }
/** Called with the person who is signed in. False when somebody else was here before: their things are gone now, and the page has to start afresh. */
export async function settle(who: string) {
  let was = who; try { was = localStorage.getItem(KEY) ?? FIRST; /* nothing noted: from the time when there was only one */ } catch { /* storage is switched off */ }
  const same = was === who || was === NOBODY; if (!same) await wipe(); try { localStorage.setItem(KEY, who); } catch { return true; } setWho(who); return same;
}
/** A tablet that shows somebody else's wall now. It has nothing of its own to clear but the last known state and pictures. */
export async function turn(who: string) { try { localStorage.setItem(KEY, who); } catch { /* storage is switched off */ } setWho(who); await forget(); }
