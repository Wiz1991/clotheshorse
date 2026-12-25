import type { Look, ShotKind } from '../../../lib/photo/index.ts';

export type { ShotKind };

export const SHOTS: ShotKind[] = ['front', 'texture', 'label', 'back'];
export const MOST_AT_ONCE = 40;
/** A long label can take several photos. */
export const MOST_OF_A_KIND = 6;

/** The place of a photo in a garment. The first of a kind has the name of the kind, the next is "label-2". */
export type ShotSlot = ShotKind | `${ShotKind}-${number}`;
export const kindOf = (slot: ShotSlot) => slot.split('-')[0] as ShotKind;
/** 1 for the first of its kind. */
export const numberOf = (slot: ShotSlot) => Number(slot.split('-')[1] ?? 1);
const slotAt = (kind: ShotKind, number: number): ShotSlot =>
  number > 1 ? `${kind}-${number}` : kind;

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
  shots: Partial<Record<ShotSlot, QueuedPhoto>>;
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

export const listPhotos = (garment: QueuedGarment): QueuedPhoto[] =>
  Object.values(garment.shots).filter(photo => !!photo);

/** The places that are taken, by kind and then in the order they were photographed. */
export const listSlots = ({ shots }: Pick<QueuedGarment, 'shots'>, kinds = SHOTS): ShotSlot[] =>
  (Object.keys(shots) as ShotSlot[])
    .filter(slot => kinds.includes(kindOf(slot)))
    .sort(
      (a, b) => kinds.indexOf(kindOf(a)) - kinds.indexOf(kindOf(b)) || numberOf(a) - numberOf(b),
    );

/** Where one more photo of this kind goes. Nothing when there are enough. */
export function findFreeSlot(
  garment: Pick<QueuedGarment, 'shots'> | undefined,
  kind: ShotKind,
): ShotSlot | undefined {
  const count = garment ? listSlots(garment, [kind]).length : 0;
  return count < MOST_OF_A_KIND ? slotAt(kind, count + 1) : undefined;
}

/** Without one photo. Those after it move up, so that there is always a first of a kind. */
export function withoutShot({ shots }: QueuedGarment, slot: ShotSlot): QueuedGarment['shots'] {
  const kind = kindOf(slot);
  const left = listSlots({ shots }, [kind]).filter(other => other !== slot);
  const others = Object.entries(shots).filter(([other]) => kindOf(other as ShotSlot) !== kind);
  return Object.fromEntries([
    ...others,
    ...left.map((other, index) => [slotAt(kind, index + 1), shots[other]]),
  ]);
}

/** Changes every photo of a garment. */
export const mapPhotos = (
  { shots }: QueuedGarment,
  change: (photo: QueuedPhoto) => QueuedPhoto,
): QueuedGarment['shots'] =>
  Object.fromEntries((Object.keys(shots) as ShotSlot[]).map(slot => [slot, change(shots[slot]!)]));
