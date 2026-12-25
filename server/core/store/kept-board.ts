// The Pinterest board somebody follows, as it is kept: what is worn in each picture, and never the pictures.
import type { LookBoard, SavedLook } from '../../../shared/types.ts';
import type { Store } from './store.ts';

const BOARD = 'style:board';

/** A picture on the board. One without clothes is kept too, so that it is not read again. */
export interface KeptPin extends SavedLook {
  /** The address of the picture. */
  image: string;
}
export interface KeptBoard extends Omit<LookBoard, 'looks'> {
  /** When it was followed. It tells two times of following apart. */
  since: number;
  /** Newest first, or in the order the person gave the board. */
  pins: KeptPin[];
  /** Names of the likes that were read from it. */
  loves: string[];
  /** Those of them that the person took away. They do not come back. */
  refused: string[];
  /** The words and likes in the profile are up to date with the pins. */
  learned: boolean;
}

export const keptBoard = (store: Store) => store.kv<KeptBoard>(BOARD);
export const keepBoard = (store: Store, board: KeptBoard | null) => store.setKv(BOARD, board);

/** As its owner sees it. */
export function boardOf(store: Store): LookBoard | null {
  const board = keptBoard(store);
  if (!board) {
    return null;
  }
  const { url, name, reading, checked, problem, pins } = board;
  return {
    url,
    name,
    reading,
    checked,
    problem,
    looks: pins
      .filter(pin => pin.pieces.length > 0)
      .map(({ image: _image, ...savedLook }) => savedLook),
  };
}
