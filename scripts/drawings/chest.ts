// The chest of drawers, a komoda, seen from the front. An open drawer comes towards you: it is drawn a little larger and lower, with a dark gap above it.
import { FLOOR, floorShadow, makeId } from './shapes.ts';

const OAK = {
  top: '#dcb98c',
  front: '#cfa873',
  edge: '#a07a48',
  leg: '#b48c57',
  hole: '#3b2a18',
  knob: '#1f1f1f',
  knobEdge: '#6a6a6a', // a black knob on a black page would not be seen
};
const LEFT = 76;
const WIDTH = 168;
const FIRST_DRAWER = 112;
const DRAWER = { left: LEFT + 5, width: WIDTH - 10, height: 36, step: 39 };
const BOTTOM = FIRST_DRAWER + 3 * DRAWER.step + 5;
const TOP_THICKNESS = 8;
/** What stands on the chest stands here. */
export const CHEST_TOP = FIRST_DRAWER - 3 - TOP_THICKNESS;
/** How much wider a drawer looks for each unit it is open, on each side. */
const GROWTH = 0.22;
const KNOBS = [0.25, 0.75];

export interface Drawer {
  /** How far it is pulled out. */
  open?: number;
  clothes?: string;
  isMissing?: boolean;
  hasLostKnob?: boolean;
}

export type Drawers = [Drawer, Drawer, Drawer];

const SHUT: Drawers = [{}, {}, {}];

export function chest(drawers: Drawers = SHUT) {
  const placed = drawers.map((drawer, index) => ({
    ...drawer,
    top: FIRST_DRAWER + index * DRAWER.step,
  }));
  const isOpen = (drawer: Drawer) => !!drawer.open || !!drawer.isMissing;
  const nearestLast = placed
    .filter(drawer => !drawer.isMissing)
    .sort((a, b) => (a.open ?? 0) - (b.open ?? 0));
  return [
    frame(),
    ...placed.filter(isOpen).map(({ top }) => hole(top)),
    ...nearestLast.map(({ top, ...drawer }) => drawDrawer(drawer, top)),
  ].join('');
}

function frame() {
  const leg = (x: number, lean: number) =>
    `<path d="M${x} ${BOTTOM - 1}h12l${lean} ${FLOOR - BOTTOM}h-5z" fill="${OAK.leg}"/>`;
  const box = (paint: string) =>
    `<rect x="${LEFT}" y="${FIRST_DRAWER - 4}" width="${WIDTH}" height="${BOTTOM - FIRST_DRAWER + 4}" rx="2" ${paint}/>`;
  return [
    floorShadow(LEFT + WIDTH / 2, 200),
    leg(LEFT + 14, -9),
    leg(LEFT + WIDTH - 26, 2),
    box(`fill="${OAK.front}"`),
    box('fill="#000" opacity=".07"'),
    `<rect x="${LEFT - 6}" y="${CHEST_TOP}" width="${WIDTH + 12}" height="${TOP_THICKNESS}" rx="1.5" fill="${OAK.top}"/>`,
    fade(LEFT, FIRST_DRAWER - 3, WIDTH, 4, 0.22),
  ].join('');
}

/** Dark at the top, gone at the bottom: the shadow of what lies above. */
function fade(x: number, y: number, width: number, height: number, strength: number) {
  const id = makeId();
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="${strength}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#${id})"/>`;
}

const hole = (top: number) =>
  `<rect x="${DRAWER.left}" y="${top}" width="${DRAWER.width}" height="${DRAWER.height}" fill="${OAK.hole}"/>` +
  fade(DRAWER.left, top, DRAWER.width, 16, 0.45);

function drawDrawer({ open = 0, clothes, hasLostKnob }: Drawer, holeTop: number) {
  const top = holeTop + open;
  const left = DRAWER.left - open * GROWTH;
  const width = DRAWER.width + 2 * open * GROWTH;
  const height = DRAWER.height + (open ? 1.5 : 0);
  const front = (paint: string) =>
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="1.5" ${paint}/>`;
  const light = makeId();
  const isLost = (place: number) => !!hasLostKnob && place > 0.5;
  return [
    open ? shadowBelow(left, top, width) : '',
    clothes ? insideDrawer(clothes, holeTop, top) : '',
    front(`fill="${OAK.front}"`),
    `<linearGradient id="${light}"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>`,
    front(`fill="url(#${light})" stroke="${OAK.edge}" stroke-width=".8"`),
    open
      ? `<rect x="${left}" y="${top}" width="${width}" height="2.4" rx="1.2" fill="${OAK.top}"/>`
      : '',
    ...KNOBS.map(place => {
      const x = left + width * place;
      const y = top + DRAWER.height / 2;
      return isLost(place)
        ? `<circle cx="${x}" cy="${y}" r="1.6" fill="${OAK.hole}"/>`
        : knob(x, y);
    }),
  ].join('');
}

function shadowBelow(left: number, top: number, width: number) {
  const id = makeId();
  return `<filter id="${id}" x="-20%" y="-50%" width="140%" height="260%"><feGaussianBlur stdDeviation="3"/></filter><rect x="${left + 2}" y="${top + 6}" width="${width - 4}" height="${DRAWER.height}" fill="#000" opacity=".38" filter="url(#${id})"/>`;
}

/** Clothes may stick out at the top, but not through the sides of the hole or below the front of the drawer. */
function insideDrawer(clothes: string, holeTop: number, frontTop: number) {
  const id = makeId();
  const right = DRAWER.left + DRAWER.width;
  return `<clipPath id="${id}"><path d="M0-60h320V${holeTop}H${right}V${frontTop + 8}H${DRAWER.left}V${holeTop}H0z"/></clipPath><g clip-path="url(#${id})">${clothes}</g>`;
}

const knob = (x: number, y: number, size = 4.3) =>
  `<ellipse cx="${x + 1}" cy="${y + 2.5}" rx="${size}" ry="${size}" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="${size}" fill="${OAK.knob}" stroke="${OAK.knobEdge}" stroke-width=".8"/><circle cx="${x - 1.3}" cy="${y - 1.5}" r="1.2" fill="#fff" opacity=".5"/>`;

export const knobOnFloor = (x: number) => floorShadow(x, 14) + knob(x, FLOOR - 6, 5.2);
