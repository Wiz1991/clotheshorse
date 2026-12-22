// Hash routes: #today, #item-<id>, #trip-<id>. Hashes keep every screen linkable and the back button working in a home-screen app.
import { useSyncExternalStore } from 'react';
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export const useRoute = () => { const h = useSyncExternalStore(sub, () => location.hash.slice(1)) || 'today', k = h.indexOf('-'); return k < 0 ? { name: h, id: '' } : { name: h.slice(0, k), id: decodeURIComponent(h.slice(k + 1)) }; };
export const go = (h: string) => { location.hash = h; };
