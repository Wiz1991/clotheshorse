// The drawing kit: lines, patches, ribbing, buttons, labels and zips.
import { addOpacity, lightness } from './colour.ts';
import type { Kit } from './layer.ts';
import { format } from './paths.ts';

/** Joins are rounded for the whole drawing, ends only where this is added. */
export const ROUND_ENDS = `stroke-linecap='round'`;

export const drawLine = (path: string, colour: string, width: number, opacity = 1, more = '') =>
  `<path d='${path}' fill='none' stroke='${addOpacity(colour, opacity)}' stroke-width='${format(width)}'${more && ` ${more}`}/>`;

export const drawFill = (path: string, colour: string, opacity = 1, more = '') =>
  `<path d='${path}' fill='${addOpacity(colour, opacity)}'${more && ` ${more}`}/>`;

/** The attribute that gives a filled shape a dark edge. */
export const inkEdge = (kit: Kit, opacity = 0.5) => `stroke='${addOpacity(kit.ink, opacity)}'`;

/** A sewn-on piece in the same cloth: pocket, placket, cuff. */
export const drawPatch = (kit: Kit, path: string, tone = 0.03, edge = 0.5) =>
  drawFill(path, kit.tone(tone)) + drawFill(path, `url(#${kit.id}t)`, 1, inkEdge(kit, edge));

/** Ribbing: a wide stroke along the band, dashed across, so the ribs follow every curve. */
export function drawRibbing(kit: Kit, path: string, width: number, tone = -0.05, pitch = 4.4) {
  const shade = `stroke-dasharray='1.4 ${format(pitch - 1.4)}'`;
  const light = `stroke-dasharray='1.3 ${format(pitch - 1.3)}' stroke-dashoffset='-2'`;
  return (
    drawLine(path, kit.tone(tone), width) +
    drawLine(path, kit.ink, width, kit.shadow * 0.5, shade) +
    drawLine(path, '#fff', width, kit.highlight * 0.3, light)
  );
}

/** One button is drawn, the others are copies of it. */
export function drawButtons(kit: Kit, places: number[][], size: number, colour: string): string {
  const id = `${kit.id}B${Math.round(size * 10)}`;
  const [[firstX, firstY], ...others] = places;
  const ring = lightness(colour) > 0.4 ? '#000000' : '#ffffff';
  const shadow = `<circle cx='${format(firstX + 0.6)}' cy='${format(firstY + 1.2)}' r='${size}' fill='#00000047'/>`;
  const button = `<circle cx='${firstX}' cy='${firstY}' r='${size}' fill='${colour}' stroke='#00000066' stroke-width='.7'/>`;
  const rim = `<circle cx='${firstX}' cy='${firstY}' r='${format(size * 0.6)}' fill='none' stroke='${ring}38' stroke-width='.8'/>`;
  const copies = others.map(([x, y]) => {
    const right = x === firstX ? '' : ` x='${format(x - firstX)}'`;
    return `<use href='#${id}'${right} y='${format(y - firstY)}'/>`;
  });
  return `<g id='${id}'>${shadow}${button}${rim}</g>${copies.join('')}`;
}

export const drawLabel = (x: number, y: number, width = 17, height = 9) =>
  `<path d='M${format(x - width / 2)} ${y}h${width}v${height}h${-width}z' fill='#f1eee6'/><path d='M${format(x - width * 0.28)} ${format(y + height * 0.5)}h${format(width * 0.56)}' stroke='#55534e' stroke-width='1.3'/>`;

/** The slider sits at `pull`; without one there is none to see. */
export function drawZip(
  kit: Kit,
  x: number,
  top: number,
  bottom: number,
  pull?: number,
  metal = '#b4b2ab',
): string {
  const path = `M${x} ${top}L${x} ${bottom}`;
  const teeth =
    drawLine(path, kit.tone(kit.lightness < 0.3 ? -0.45 : -0.3), 7) +
    drawLine(path, metal, 3, 0.9, `stroke-dasharray='1.3 1.2'`);
  if (pull === undefined) {
    return teeth;
  }
  return `${teeth}<path d='M${x - 2.5} ${pull}h5v7h-5zM${format(x - 1.8)} ${pull + 7}h3.6v13q-1.8 2 -3.6 0z' fill='${metal}' stroke='#00000073' stroke-width='.7'/>`;
}

/** The blurs every drawing has: for the shadow, for broad folds and for fine ones. */
export type Blur = 's' | 'b' | 'f';

/** A soft stroke. Safari cuts a blurred group to the box of its bare paths and forgets how wide the strokes are, so an unseen box as large as the stroke really is comes first. */
export function drawBlurred(
  kit: Kit,
  blur: Blur,
  path: string,
  colour: string,
  width: number,
  opacity: number,
): string {
  const numbers = (path.match(/-?[\d.]+/g) ?? []).map(Number);
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  const left = Math.floor(Math.min(...xs) - width);
  const top = Math.floor(Math.min(...ys) - width);
  const right = Math.ceil(Math.max(...xs) + width);
  const bottom = Math.ceil(Math.max(...ys) + width);
  return `<g filter='url(#${kit.id}${blur})'><path d='M${left} ${top}H${right}V${bottom}H${left}z' fill='none'/>${drawLine(path, colour, width, opacity, ROUND_ENDS)}</g>`;
}

/** A reflection on leather. */
export const drawGloss = (kit: Kit, path: string, width: number, strength: number) =>
  drawBlurred(kit, 'f', path, '#fff', width, Math.min(0.8, kit.highlight * strength));
