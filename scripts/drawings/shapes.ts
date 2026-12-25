// Small helpers for the drawings of the chest of drawers. Sizes are in units of the drawing, 292 wide and 274 high.
import type { Art } from '../../shared/types.ts';
import { drawGarmentArt } from '../../web/src/lib/art/index.ts';

export const FLOOR = 268;
const GARMENT_HEIGHT_PER_WIDTH = 1.2;

let lastId = 0;
/** Names inside one SVG have to differ. */
export const makeId = () => `d${++lastId}`;

/** The clothes of the sample wardrobe that lie around in the drawings. */
const CLOTHES = {
  breton: { type: 'tee', color: '#efede6', color2: '#27345e', tex: 'stripe' },
  oxford: { type: 'shirt', color: '#a9c0dc', tex: 'oxford' },
  navy: { type: 'knit', color: '#26304f', tex: 'knit' },
  cable: { type: 'knit', color: '#d6cbb6', tex: 'cable' },
  wine: { type: 'knit', color: '#6d2430', tex: 'waffle' },
  green: { type: 'overshirt', color: '#5b6247', tex: 'cord' },
  jeans: { type: 'jeans', color: '#2b3f66', tex: 'twill', cut: 'straight' },
  beanie: { type: 'beanie', color: '#b5382c', tex: 'rib' },
} satisfies Record<string, Partial<Art>>;

interface Place {
  /** Of its middle. */
  x: number;
  top: number;
  width: number;
  turn?: number;
}

export function garment(name: keyof typeof CLOTHES, { x, top, width, turn = 0 }: Place) {
  const height = width * GARMENT_HEIGHT_PER_WIDTH;
  const url = drawGarmentArt(CLOTHES[name]);
  return `<image href="${url}" x="${x - width / 2}" y="${top}" width="${width}" height="${height}" transform="rotate(${turn} ${x} ${top + height / 2})"/>`;
}

/** A soft shadow where something stands on the floor. */
export function floorShadow(x: number, width: number) {
  const id = makeId();
  return `<filter id="${id}" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="4"/></filter><ellipse cx="${x}" cy="${FLOOR - 1}" rx="${width / 2}" ry="3.5" fill="#000" opacity=".35" filter="url(#${id})"/>`;
}
