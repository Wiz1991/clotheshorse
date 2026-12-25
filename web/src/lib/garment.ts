// What the pictures and the lines under them need to know about a garment.
import { where } from '../../../shared/logic.ts';
import type { Item, State } from '../../../shared/types.ts';
import { drawGarmentArt } from './art/index.ts';
import { statusText } from './words.ts';

export interface ShownPhoto {
  id: string;
  kind: 'flat' | 'shop' | 'front' | 'back';
}

const PLAIN_GREY = '#8a8d94';
const drawings = new Map<string, string>();

/** The drawing used until there is a photo. */
export function drawGarment(item: Item): string {
  const look = item.art ?? {
    type: item.type,
    color: /^#[0-9a-f]{6}$/i.test(item.hex) ? item.hex : PLAIN_GREY,
    tex: item.pattern && item.pattern !== 'plain' ? item.pattern : item.texture,
    cut: 'straight',
  };
  const key = JSON.stringify(look);
  const known = drawings.get(key);
  if (known !== undefined) {
    return known;
  }
  const drawing = drawGarmentArt(look);
  drawings.set(key, drawing);
  return drawing;
}

/** Which picture stands for a garment, following what the person chose. Never the cut-out: that is only there to measure and to draw from. */
export function findShownPhoto({ photos = {} }: Partial<Item>): ShownPhoto | null {
  const chosen = photos.shown === 'cut' ? undefined : photos.shown;
  // a shop picture with somebody in it comes after the person's own photo
  const usual = photos.worn
    ? (['flat', 'front', 'back', 'shop'] as const)
    : (['flat', 'shop', 'front', 'back'] as const);
  for (const kind of [chosen, ...usual]) {
    const id = kind && photos[kind];
    if (id) {
      return { id, kind };
    }
  }
  return null;
}

export const getMediaUrl = (id: string, width?: number) =>
  `/media/${encodeURIComponent(id)}${width ? `?w=${width}` : ''}`;

/** The same picture for a product box, with the garment as large as in every other box. */
export const getTileUrl = (id: string, width: number) =>
  `/media/${encodeURIComponent(id)}/tile?w=${width}`;

/** Shop pictures and photos come with what is around the garment. A product picture is clear there. */
export const hasBackground = ({ kind }: ShownPhoto) => kind !== 'flat';

/** A picture on the board somebody follows. The server fetches it from Pinterest. */
export const getLookPictureUrl = (id: string) => `/looks/${encodeURIComponent(id)}`;

export const linkToGarment = (item: Item) => `#item-${encodeURIComponent(item.id)}`;

export function describeGarment(item: Item, state: Pick<State, 'again' | 'settings' | 'now'>) {
  const isReady = where(item, state.now, state.settings).k === 'ready';
  return state.again.includes(item.id) && isReady ? 'Wear again' : statusText(item, state.settings);
}
