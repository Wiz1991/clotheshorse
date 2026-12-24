// Hash routes: #today, #item-<id>, #trip-<id>. Hashes keep every screen linkable and the back button working in a home-screen app.
import { useSyncExternalStore } from 'react';
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
const TO: Record<string, string> = { shop: 'wardrobe-wanted', 'shop-saved': 'wardrobe-wanted', 'fit-check': 'wardrobe-wanted', fit: 'you-size', 'fit-style': 'you-style', 'fit-tryon': 'you-photos', setup: 'you-settings' };
/** Where an address of version 0.1 leads now. Alerts that were sent, bookmarks and the way back from Google still use them. */
export const moved = (h: string): string => TO[h] ?? h.replace(/^setup-/, 'you-').replace(/^you-photos\//, 'tryon-').replace(/^fit-(.+)$/, 'item-$1/fit');
/** `part` is what stands behind a slash: #item-<id>/fit is that garment with Fit open. An id never holds one, it is encoded. */
export const useRoute = () => { const h = moved(useSyncExternalStore(sub, () => location.hash.slice(1)) || 'today'), k = h.indexOf('-'); if (k < 0) return { name: h, id: '', part: '' }; const [id, part = ''] = h.slice(k + 1).split('/'); return { name: h.slice(0, k), id: decodeURIComponent(id), part }; };
/** These pieces, ready to be tried on. */
export const tryOn = (items: { id: string }[]) => '#tryon-' + items.map(i => encodeURIComponent(i.id)).join();
export const go = (h: string) => { location.hash = h; };
