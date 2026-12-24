// Clothes on a body, drawn to scale from centimetres. It shows size honestly, which generated try-on pictures do not.
// All shapes are in centimetres with y going up from the floor; one group flips them for the screen.
// The markup only ever contains numbers, checked #rrggbb colours and the fixed words below, never text from an item.
import { type FitRow, slot } from '../../../../shared/logic.ts';
import type { Body, Item } from '../../../../shared/types.ts';
import { lightness, shadeColour } from '../art/colour.ts';
import { drawWeaveTile } from '../art/index.ts';
import {
  completeBody,
  type Department,
  drawHead,
  type FullBody,
  findLandmarks,
  type Landmarks,
  NECK_POINTS,
  outlineBody,
} from './body.ts';
import { drawNotes, drawRuler, layOutPage, type Page } from './figure-notes.ts';
import type { DrawnGarment } from './garment.ts';
import { drawGarment } from './garments.ts';
import { arrangeOutfit, findWornFit, isWornOpen } from './outfit.ts';
import { cleanHex, drawPath, drawWhole, format, mirror, RIB_PLACEHOLDER } from './paths.ts';
import type { Unit } from './units.ts';

export interface FigureOpts {
  /** makes ids unique on the page */
  uid: string;
  dept?: Department;
  rows?: FitRow[];
  focus?: string;
  unit?: Unit;
  outline?: boolean;
  ruler?: boolean;
}

/** The whole picture as SVG markup. Pieces without measurements are drawn in a typical size for this body. */
export function drawFigure(items: Item[], body: Body, options: FigureOpts): string {
  const fullBody = completeBody(body, options.dept);
  const marks = findLandmarks(fullBody);
  const unit = options.unit ?? 'cm';
  const prefix = options.uid.replace(/[^\w-]/g, '');
  const page = layOutPage(marks);
  const outfit = arrangeOutfit(items, options.focus);
  const pieces = outfit.map((item, index) =>
    drawPiece(item, outfit, { body: fullBody, marks, prefix, focus: options.focus, index }),
  );
  const focused = pieces.find(piece => piece.item.id === options.focus);
  const label = body.height || body.chest ? 'your measurements' : 'a standard figure';
  const collect = (key: 'weave' | 'back' | 'markup' | 'front') =>
    pieces.map(piece => piece[key]).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${format(-page.half)} 0 ${format(page.half * 2)} ${format(page.height)}" role="img" aria-label="Clothes drawn to scale on ${label}"><defs>${collect('weave')}${defineRib(prefix)}${defineShading(prefix)}</defs>
${drawFloorShadow(marks, page)}${options.ruler === false ? '' : drawRuler(marks, page, unit)}<g transform="translate(0 ${format(page.floor)}) scale(1 -1)">${collect('back')}${drawSkin(marks, prefix)}${collect('markup')}${collect('front')}${options.outline === false ? '' : drawBodyOutline(marks)}</g>${drawNotes(options.rows ?? [], focused?.notes ?? {}, page, unit)}</svg>`;
}

const drawFloorShadow = (marks: Landmarks, page: Page) =>
  `<ellipse cx="0" cy="${page.toScreen(0.4)}" rx="${format(marks.hipHalf * 1.9)}" ry="3" fill="#000" opacity=".12"/>`;

const defineRib = (prefix: string) =>
  `<pattern id="${prefix}-r" width="1.1" height="4" patternUnits="userSpaceOnUse"><rect width=".45" height="4" fill="#000" opacity=".22"/><rect x=".6" width=".25" height="4" fill="#fff" opacity=".14"/></pattern>`;

/** Light and shade from left to right, which makes every piece look round. */
const defineShading = (prefix: string) =>
  `<linearGradient id="${prefix}-s"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".2" stop-color="#000" stop-opacity=".03"/><stop offset=".42" stop-color="#fff" stop-opacity=".07"/><stop offset=".75" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>`;

const drawSkin = (marks: Landmarks, prefix: string) =>
  [drawWhole(outlineBody(marks)), drawHead(marks)]
    .map(
      path =>
        `<path d="${path}" fill="#d9d9d9" stroke="#a3a3a3" stroke-width=".5"/><path d="${path}" fill="url(#${prefix}-s)" opacity=".5"/>`,
    )
    .join('');

/** The body as a dashed line over the clothes, so what is inside them stays visible. */
function drawBodyOutline(marks: Landmarks): string {
  const half = outlineBody(marks).slice(NECK_POINTS);
  const outline = drawPath([...half, ...mirror(half.slice(0, -1)).reverse()], false);
  return `<path d="${outline}" fill="none" stroke="#111" stroke-opacity=".28" stroke-width=".7"/><path d="${outline}" fill="none" stroke="#fff" stroke-width=".7" stroke-dasharray="1.8 1.5"/>`;
}

interface PieceContext {
  body: FullBody;
  marks: Landmarks;
  prefix: string;
  focus?: string;
  index: number;
}
interface Piece {
  item: Item;
  weave: string;
  back: string;
  markup: string;
  front: string;
  notes: DrawnGarment['notes'];
}

function drawPiece(item: Item, outfit: Item[], context: PieceContext): Piece {
  const { body, marks, prefix, index } = context;
  const colour = cleanHex(item.hex);
  const drawn = drawGarment({
    item,
    fit: findWornFit(item, outfit, body),
    body,
    marks,
    colour,
    isOpen: isWornOpen(item, outfit),
  });
  const weaveId = `${prefix}-t${index}`;
  const weave = drawWeave(item, colour, weaveId);
  const isGuessed = !item.fit && slot(item) !== 'shoes' && item.id === context.focus;
  const cloth = drawn.cloth
    .map(path => drawCloth(path, colour, prefix, weave ? weaveId : null))
    .join('');
  const details = drawn.details.replaceAll(RIB_PLACEHOLDER, `#${prefix}-r`);
  return {
    item,
    weave,
    back: drawn.back ?? '',
    markup: `<g${isGuessed ? ' opacity=".5"' : ''}>${cloth}${details}</g>`,
    front: drawn.front ?? '',
    notes: drawn.notes,
  };
}

/** Too fine to be seen at this size. */
const SMOOTH_WEAVES = ['jersey', 'oxford'];

function drawWeave(item: Item, colour: string, id: string): string {
  const isPatterned = ['stripe', 'check', 'print'].includes(item.pattern);
  const weave = item.art?.tex ?? (isPatterned ? item.pattern : item.texture);
  if (!weave || SMOOTH_WEAVES.includes(weave)) {
    return '';
  }
  const tile = drawWeaveTile(
    {
      ...item.art,
      tex: slot(item) === 'shoes' ? 'leather' : weave,
      color: colour,
      color2: cleanHex(
        item.art?.color2,
        shadeColour(colour, lightness(colour) > 0.5 ? -0.45 : 0.5),
      ),
    },
    id,
  );
  return tile.replace('scale(.5)', 'scale(.13)');
}

function drawCloth(path: string, colour: string, prefix: string, weaveId: string | null): string {
  const isDark = lightness(colour) < 0.2;
  const weave = weaveId ? `<path d="${path}" fill="url(#${weaveId})"/>` : '';
  return `<path d="${path}" fill="${colour}"/>${weave}<path d="${path}" fill="url(#${prefix}-s)"/><path d="${path}" fill="none" stroke="${isDark ? '#fff' : '#000'}" stroke-opacity="${isDark ? 0.2 : 0.34}" stroke-width=".35"/>`;
}
