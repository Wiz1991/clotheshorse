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
  Object.hasOwn(MOVED, address)
    ? MOVED[address]
    : address
        .replace(/^setup-/, 'you-')
        .replace(/^you-photos\//, 'tryon-')
        .replace(/^fit-(.+)$/, 'item-$1/fit');

const readAddress = () => location.hash.slice(1);

/** Shows the page of the new address, now or in a moment. */
type Turn = (from: string, to: string, show: () => void) => void;

let turn: Turn = (_from, _to, show) => show();
/** How one page gives way to the next. Without it the next one is just there. */
export const turnPagesWith = (chosen: Turn) => {
  turn = chosen;
};

const watchers = new Set<() => void>();
/** The address of the page on the screen. */
let shown = '';
/** The address has changed already and the page has not. */
let isTurning = false;

function show() {
  isTurning = false;
  shown = readAddress();
  for (const onChange of watchers) {
    onChange();
  }
}

function followAddress() {
  isTurning = true;
  turn(shown, readAddress(), show);
}

function watchAddress(onChange: () => void) {
  if (!watchers.size) {
    shown = readAddress();
    addEventListener('hashchange', followAddress);
  }
  watchers.add(onChange);
  return () => {
    watchers.delete(onChange);
    if (!watchers.size) {
      removeEventListener('hashchange', followAddress);
    }
  };
}

const getShownAddress = () => (isTurning ? shown : readAddress());

export interface Route {
  name: string;
  id: string;
  /** What stands behind a slash: #item-<id>/fit is that garment with Fit open. An id never holds one, it is encoded. */
  part: string;
}

/** An address that was cut off or typed wrong stands for nothing, which is no reason to fail. */
function decode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** What an address stands for. An empty one is Today. */
export function readRoute(written: string): Route {
  const address = moved(written || 'today');
  const dash = address.indexOf('-');
  if (dash < 0) {
    return { name: address, id: '', part: '' };
  }
  const [id, part = ''] = address.slice(dash + 1).split('/');
  return { name: address.slice(0, dash), id: decode(id), part };
}

export const useRoute = () => readRoute(useSyncExternalStore(watchAddress, getShownAddress));

/** These pieces, ready to be tried on. */
export const tryOn = (items: { id: string }[]) =>
  `#tryon-${items.map(item => encodeURIComponent(item.id)).join()}`;

export function go(address: string) {
  location.hash = address;
}
