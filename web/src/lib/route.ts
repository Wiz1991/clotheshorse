// Hash routes: #today, #item-<id>, #trip-<id>. Hashes keep every screen linkable and the back button working in a home-screen app.
import { useSyncExternalStore } from 'react';

const MOVED: Record<string, string> = {
  shop: 'wardrobe-wanted',
  'shop-saved': 'wardrobe-wanted',
  'fit-check': 'wardrobe-wanted',
  fit: 'you-size',
  'fit-style': 'you-style',
  'fit-tryon': 'you-photos',
  setup: 'you-settings',
};

/** Where an address of version 0.1 leads now. Alerts that were sent, bookmarks and the way back from Google still use them. */
export const moved = (address: string): string =>
  MOVED[address] ??
  address
    .replace(/^setup-/, 'you-')
    .replace(/^you-photos\//, 'tryon-')
    .replace(/^fit-(.+)$/, 'item-$1/fit');

const readAddress = () => location.hash.slice(1);

function watchAddress(onChange: () => void) {
  addEventListener('hashchange', onChange);
  return () => removeEventListener('hashchange', onChange);
}

export interface Route {
  name: string;
  id: string;
  /** What stands behind a slash: #item-<id>/fit is that garment with Fit open. An id never holds one, it is encoded. */
  part: string;
}

export function useRoute(): Route {
  const address = moved(useSyncExternalStore(watchAddress, readAddress) || 'today');
  const dash = address.indexOf('-');
  if (dash < 0) {
    return { name: address, id: '', part: '' };
  }
  const [id, part = ''] = address.slice(dash + 1).split('/');
  return { name: address.slice(0, dash), id: decodeURIComponent(id), part };
}

/** These pieces, ready to be tried on. */
export const tryOn = (items: { id: string }[]) =>
  `#tryon-${items.map(item => encodeURIComponent(item.id)).join()}`;

export function go(address: string) {
  location.hash = address;
}
