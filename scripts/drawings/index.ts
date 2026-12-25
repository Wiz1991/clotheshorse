// Every drawing of the app: the same chest of drawers, in the state that the page is in. The name is the file in web/src/components/drawings.
import type { DrawingName } from '../../web/src/components/Drawing.tsx';
import { CHEST_TOP, chest, type Drawers, knobOnFloor } from './chest.ts';
import { FLOOR, garment } from './shapes.ts';
import { basket, emptyHangers, type Folded, mirror, parcel, pile, suitcase } from './things.ts';

const NAVY: Folded = { colour: '#26304f' };
const SAND: Folded = { colour: '#d6cbb6' };
const WINE: Folded = { colour: '#6d2430' };
const BRETON: Folded = { colour: '#efede6', stripe: '#27345e' };
const DENIM: Folded = { colour: '#2b3f66' };
const TAN: Folded = { colour: '#b7a27f' };
const GREEN: Folded = { colour: '#5b6247' };

const MIDDLE = 160;
/** Pulled out like stairs, so that all three can be looked into. */
const ALL_OPEN: Drawers = [{ open: 8 }, { open: 18 }, { open: 30 }];
const topOpen = (clothes?: string): Drawers => [{ open: 24, clothes }, {}, {}];

const drawings = {
  empty: () => chest(ALL_OPEN),

  folded: () =>
    pile(119, CHEST_TOP, 74, [NAVY, SAND, WINE, BRETON]) +
    pile(202, CHEST_TOP, 66, [DENIM, TAN, GREEN]) +
    chest(),

  'all-worn': () =>
    `<g transform="translate(-34 0)">${chest(ALL_OPEN)}</g>` +
    basket(
      254,
      garment('wine', { x: 236, top: FLOOR - 87, width: 84, turn: -28 }) +
        garment('jeans', { x: 278, top: FLOOR - 87, width: 70, turn: 32 }) +
        garment('oxford', { x: 262, top: FLOOR - 85, width: 84, turn: 14 }) +
        garment('breton', { x: 246, top: FLOOR - 75, width: 80, turn: -6 }),
    ),

  hangers: () => emptyHangers(MIDDLE, 22) + chest(),

  searched: () =>
    chest([
      {
        open: 9,
        clothes:
          garment('oxford', { x: 124, top: 88, width: 104, turn: -9 }) +
          garment('wine', { x: 200, top: 92, width: 100, turn: 10 }),
      },
      {
        open: 19,
        clothes:
          garment('cable', { x: 188, top: 134, width: 104, turn: -5 }) +
          garment('green', { x: 112, top: 138, width: 96, turn: 8 }),
      },
      {
        open: 31,
        clothes:
          garment('breton', { x: 134, top: 184, width: 100, turn: 5 }) +
          garment('navy', { x: 206, top: 188, width: 96, turn: -8 }),
      },
    ]),

  missing: () => chest([{}, { isMissing: true }, {}]),

  suitcase: () => suitcase(MIDDLE, CHEST_TOP) + chest(topOpen()),

  parcels: () => parcel(126, CHEST_TOP) + parcel(200, CHEST_TOP, 54, 30) + chest(topOpen()),

  mirror: () =>
    mirror(202, CHEST_TOP) +
    chest(
      topOpen(
        garment('green', { x: 176, top: 88, width: 100, turn: 7 }) +
          garment('breton', { x: 124, top: 86, width: 104, turn: -5 }),
      ),
    ),

  broken: () => chest([{}, { hasLostKnob: true }, {}]) + knobOnFloor(272),

  full: () =>
    garment('beanie', { x: 112, top: CHEST_TOP - 59, width: 58 }) +
    pile(200, CHEST_TOP, 70, [DENIM, SAND, BRETON]) +
    chest(
      topOpen(
        garment('wine', { x: 206, top: 90, width: 100, turn: 6 }) +
          garment('green', { x: 158, top: 86, width: 104, turn: 2 }) +
          garment('oxford', { x: 114, top: 88, width: 100, turn: -5 }),
      ),
    ),
} satisfies Record<DrawingName, () => string>;

export const DRAWING_WIDTH = 292;
export const DRAWING_HEIGHT = 274;

/** Every drawing as SVG, by its name. */
export const drawAll = () =>
  Object.entries(drawings).map(([name, draw]) => ({
    name,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 0 ${DRAWING_WIDTH} ${DRAWING_HEIGHT}" width="${DRAWING_WIDTH}" height="${DRAWING_HEIGHT}">${draw()}</svg>`,
  }));
