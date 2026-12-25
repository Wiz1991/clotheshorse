// What stands on the chest of drawers, beside it or above it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FLOOR, floorShadow, makeId } from './shapes.ts';

const LEATHER = '#7a4f2c';
const BRASS = '#d8b65c';
const STEEL = '#9d9d9a'; // can be seen on white and on black

/** One folded piece of clothing; `stripe` for a striped one. */
export interface Folded {
  colour: string;
  stripe?: string;
}

const FOLD_HEIGHT = 13;
/** No pile is perfectly straight: how far each piece is moved, and how much narrower it is. */
const UNEVEN = [
  { shift: 0, narrower: 0 },
  { shift: 2, narrower: 3 },
  { shift: -1.5, narrower: 1 },
  { shift: 1, narrower: 5 },
];

/** Folded clothes on each other, the lowest first. */
export const pile = (x: number, bottom: number, width: number, clothes: Folded[]) =>
  clothes
    .map((folded, index) => {
      const { shift, narrower } = UNEVEN[index % UNEVEN.length];
      const top = bottom - (index + 1) * (FOLD_HEIGHT - 0.4);
      return drawFolded(folded, x - (width - narrower) / 2 + shift, top, width - narrower);
    })
    .join('');

function drawFolded({ colour, stripe }: Folded, left: number, top: number, width: number) {
  const light = makeId();
  const outline = makeId();
  const half = FOLD_HEIGHT / 2;
  const shape = `M${left + 5} ${top}h${width - 7}q3 0 3 2.5v${FOLD_HEIGHT - 5}q0 2.5-3 2.500h${7 - width}q-5.5 0-5.5-${half}t5.5-${half}z`;
  const stripes = Array.from(
    { length: Math.ceil(width / 7) },
    (_, index) =>
      `<rect x="${left + 3 + index * 7}" y="${top}" width="2.4" height="${FOLD_HEIGHT}" fill="${stripe}"/>`,
  );
  return [
    `<linearGradient id="${light}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>`,
    `<path d="${shape}" fill="${colour}"/>`,
    stripe
      ? `<clipPath id="${outline}"><path d="${shape}"/></clipPath><g clip-path="url(#${outline})">${stripes.join('')}</g>`
      : '',
    `<path d="${shape}" fill="url(#${light})"/>`,
    `<path d="M${left + 4} ${top + half}h${width - 5}" stroke="#000" stroke-opacity=".28" stroke-width=".8"/>`,
  ].join('');
}

/** A laundry basket on the floor. */
export function basket(x: number, clothes: string) {
  const width = 74;
  const top = FLOOR - 51;
  const left = x - width / 2;
  const right = x + width / 2;
  const opening = makeId();
  const holes = [0, 1, 2].flatMap(row =>
    [-3, -2, -1, 0, 1, 2, 3].map(column => {
      const middle = x + column * 9 * (1 - row * 0.045); // the basket is narrower at the bottom
      return `<rect x="${middle - 2.4}" y="${top + 13 + row * 11.5}" width="4.8" height="7.5" rx="2.2" fill="#000" opacity=".34"/>`;
    }),
  );
  return [
    floorShadow(x, 72),
    `<clipPath id="${opening}"><path d="M${x - 90} ${top - 90}h180V${top + 4}H${right}v10H${left}v-10H${x - 90}z"/></clipPath><g clip-path="url(#${opening})">${clothes}</g>`,
    `<path d="M${left} ${top + 3}H${right}L${right - 7} ${FLOOR - 4}q-.6 3-4 3H${left + 11}q-3.4 0-4-3z" fill="#dcdcd9" stroke="#b9b9b5" stroke-width=".7"/>`,
    ...holes,
    `<rect x="${left - 3}" y="${top}" width="${width + 6}" height="7" rx="3.5" fill="#f2f2f0" stroke="#b9b9b5" stroke-width=".7"/>`,
  ].join('');
}

export function suitcase(x: number, bottom: number) {
  const width = 88;
  const height = 54;
  const left = x - width / 2;
  const top = bottom - height;
  const strap = (strapLeft: number) =>
    `<rect x="${strapLeft}" y="${top}" width="7" height="${height}" fill="${LEATHER}"/><rect x="${strapLeft - 1.5}" y="${top + 15}" width="10" height="8" rx="1.5" fill="none" stroke="${BRASS}" stroke-width="1.7"/>`;
  return [
    `<path d="M${x - 13} ${top + 1}v-5q0-4 4-4h18q4 0 4 4v5" fill="none" stroke="${LEATHER}" stroke-width="4"/>`,
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="6" fill="#35503f" stroke="#1f3227"/>`,
    `<path d="M${left} ${top + 9}h${width}" stroke="#000" stroke-opacity=".3"/>`,
    strap(left + 14),
    strap(left + width - 21),
  ].join('');
}

export function parcel(x: number, bottom: number, width = 62, height = 40) {
  const left = x - width / 2;
  const top = bottom - height;
  const label = { left: left + width - 23, top: bottom - 18 };
  return [
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" rx="1.5" fill="#e6e3dc" stroke="#bdb9af" stroke-width=".7"/>`,
    `<path d="M${left} ${top + 9}h${width}" stroke="#bdb9af" stroke-width=".8"/>`,
    `<rect x="${x - 6}" y="${top}" width="12" height="${height * 0.5}" fill="#1f1f1f"/>`,
    `<rect x="${label.left}" y="${label.top}" width="17" height="12" fill="#fff" stroke="#bdb9af" stroke-width=".5"/>`,
    `<path d="M${label.left + 2} ${label.top + 3.5}h12m-12 3h9m-9 3h11" stroke="#333"/>`,
  ].join('');
}

export function mirror(x: number, bottom: number) {
  const glass = makeId();
  const middle = bottom - 50;
  return [
    `<linearGradient id="${glass}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9eef1"/><stop offset=".48" stop-color="#cdd6db"/><stop offset=".5" stop-color="#dfe6ea"/><stop offset="1" stop-color="#b9c4ca"/></linearGradient>`,
    `<path d="M${x - 16} ${bottom - 3}h32v3h-32zM${x - 2.5} ${bottom - 15}h5v13h-5z" fill="${LEATHER}"/>`,
    `<circle cx="${x}" cy="${middle}" r="36" fill="url(#${glass})" stroke="${LEATHER}" stroke-width="4"/>`,
  ].join('');
}

const logo = readFileSync(
  join(import.meta.dirname, '..', '..', 'web/src/components/logo.svg'),
  'utf8',
);

/** Two empty hangers, which are the logo of the app, on a rail. */
export const emptyHangers = (x: number, top: number) =>
  `<path d="M${x - 68} ${top}h136" stroke="${STEEL}" stroke-width="3" stroke-linecap="round"/>` +
  [x - 36, x + 36].map(middle => hanger(middle, top - 3, 56)).join('');

const hanger = (x: number, top: number, size: number) =>
  logo
    .replace('<svg', `<svg x="${x - size / 2}" y="${top}" width="${size}" height="${size}"`)
    .replaceAll('currentColor', STEEL);
