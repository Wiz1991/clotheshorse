import type { Look, ShotKind } from '../../../lib/photo/index.ts';

export type { ShotKind };

export const SHOTS: ShotKind[] = ['front', 'texture', 'label', 'back'];
export const MOST_AT_ONCE = 40;

/** ask: the check found a problem and the person has not said "use it anyway" yet. ready: waiting for its turn to be sent. */
export type PhotoState = 'checking' | 'ask' | 'ready' | 'sending' | 'sent' | 'failed';

// The names of the properties are also those in the browser's storage: with other ones, photos that wait there would be lost.
export interface QueuedPhoto {
  id: string;
  file?: Blob;
  small?: Blob;
  url?: string;
  check?: Look;
  state: PhotoState;
  /** Used whatever the check says. */
  use?: boolean;
  /** Its id on the server, once it is there. */
  media?: string;
  error?: string;
}

export interface QueuedGarment {
  id: string;
  created: number;
  shots: Partial<Record<ShotKind, QueuedPhoto>>;
  /** It has all its photos. */
  closed: boolean;
  bulk?: boolean;
  noLabel?: boolean;
  /** The draft the server made of it. */
  draft?: string;
  error?: string;
  /** Refused by the server, so it is not tried again by itself. */
  stuck?: boolean;
  /** The open tab that looks after it. */
  tab?: string;
}

export const createId = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const listPhotos = (garment: QueuedGarment): QueuedPhoto[] => Object.values(garment.shots);

/** Changes every photo of a garment. */
export const mapPhotos = (
  { shots }: QueuedGarment,
  change: (photo: QueuedPhoto) => QueuedPhoto,
): QueuedGarment['shots'] =>
  Object.fromEntries(Object.entries(shots).map(([kind, photo]) => [kind, change(photo)]));
