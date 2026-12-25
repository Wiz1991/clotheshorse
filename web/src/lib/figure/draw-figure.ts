// Clothes on a body, drawn to scale from centimetres. It shows size honestly, which generated try-on pictures do not.
// All shapes are in centimetres with y going up from the floor; one group flips them for the screen.
// The markup only ever contains numbers, checked #rrggbb colours and the fixed words below, never text from an item.
import { type FitRow, slot } from '../../../../shared/logic.ts';
import type { Body, Item } from '../../../../shared/types.ts';
import { type GarmentType, type Slot } from '../../../../shared/types.ts';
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
import { type GarmentInput, stretchTo } from './garment.ts';
import { drawLegs } from './legs.ts';
import {
  cleanHex,
  drawBothSides,
  drawLine,
  drawPath,
  drawWhole,
  format,
  mirror,
  mix,
  type Point,
  RIB_PLACEHOLDER,
  STITCHES,
} from './paths.ts';
import { drawShoes } from './shoes.ts';
import { type FullFit, guessFit } from './typical-fit.ts';
import type { Unit } from './units.ts';
import { drawUpper } from './upper.ts';

// Which clothes of an outfit are drawn, in what order, and how they are worn over each other.

/** From the first thing drawn to the last. */
const DRAWING_ORDER: Slot[] = ['shoes', 'bottom', 'top', 'full', 'mid', 'outer'];
/** From the skin outwards. */
const UPPER_LAYERS: Slot[] = ['top', 'full', 'mid', 'outer'];
const OPENS_AT_THE_FRONT: GarmentType[] = [
  'coat',
  'jacket',
  'shell',
  'overshirt',
  'cardigan',
  'gilet',
];
/** Worn over a tucked-in shirt without hiding that it is tucked in. */
const SHOWS_THE_WAIST: GarmentType[] = ['blazer', 'cardigan', 'overshirt'];

/** One piece for each part of the body, tops first drawn below the waistband when they are tucked in. */
function arrangeOutfit(items: Item[], focusId?: string): Item[] {
  const worn = DRAWING_ORDER.map(part => items.find(item => slot(item) === part)).filter(
    item => item !== undefined,
  );
  if (!isTuckedIn(worn, focusId)) {
    return worn;
  }
  const shoes = worn.filter(item => slot(item) === 'shoes');
  const tops = worn.filter(item => slot(item) === 'top');
  return [...shoes, ...tops, ...worn.filter(item => !shoes.includes(item) && !tops.includes(item))];
}

/** Shirts and roll necks go into anything but jeans. The piece that is looked at stays out, so its length can be seen. */
function isTuckedIn(worn: Item[], focusId?: string): boolean {
  const hasSmartBottom = worn.some(item => slot(item) === 'bottom' && item.type !== 'jeans');
  const isCovered = worn.some(item => slot(item) === 'mid' && !SHOWS_THE_WAIST.includes(item.type));
  const hasTuckableTop = worn.some(
    item =>
      slot(item) === 'top' &&
      item.id !== focusId &&
      (item.type === 'roll' || item.type === 'shirt'),
  );
  return hasSmartBottom && hasTuckableTop && !isCovered;
}

/** The measurements of a piece as it is worn: whatever is over it holds it in. */
function findWornFit(item: Item, worn: Item[], body: FullBody): FullFit {
  const fit = completeFit(item, body);
  const layer = UPPER_LAYERS.indexOf(slot(item));
  if (layer < 0) {
    return fit;
  }
  for (const over of worn.filter(other => UPPER_LAYERS.indexOf(slot(other)) > layer)) {
    const overFit = completeFit(over, body);
    fit.chest = Math.min(fit.chest, overFit.chest - 1.5);
    fit.shoulder = Math.min(fit.shoulder, overFit.shoulder - 0.6);
    if (overFit.sleeve > 4) {
      fit.sleeve = 0;
    }
  }
  return fit;
}

const completeFit = (item: Item, body: FullBody) =>
  ({ ...guessFit(item, body), ...item.fit }) as FullFit;

/** A coat over something is worn open, so both can be seen. */
const isWornOpen = (item: Item, worn: Item[]) =>
  OPENS_AT_THE_FRONT.includes(item.type) &&
  worn.some(other => other !== item && ['top', 'full', 'mid'].includes(slot(other)));

function drawSkirt({ fit, body, marks, colour }: GarmentInput): DrawnGarment {
  const top = marks.waist - 1;
  const hem = Math.max(1, top - fit.length);
  const waistHalf = stretchTo(marks.waistHalf, fit.waist, body.waist) + 0.35;
  const hipHalf = stretchTo(marks.hipHalf, fit.hip, body.hip) + 0.2;
  const narrowestHem = hem > marks.hip ? 0 : marks.torsoAt(marks.crotch) * 0.96;
  const hemHalf = Math.max(narrowestHem, fit.hem * 0.47);
  const upperHip = marks.torsoAt(mix(top, hem, 0.18)) + 0.2;

  const outline: Point[] = [
    [0, top - 0.8],
    [waistHalf, top, 1],
    [Math.max(mix(waistHalf, hipHalf, 0.72), upperHip), mix(top, marks.hip, 0.6)],
    [hipHalf, marks.hip],
    [hemHalf, hem + 0.6, 1],
    [hemHalf - 0.2, hem, 1],
    [0, hem - 0.9],
  ];
  const band = drawWhole([
    [0, top - 0.8],
    [waistHalf, top, 1],
    [mix(waistHalf, hipHalf, 0.12), top - 3.4, 1],
    [0, top - 4.2],
  ]);
  const pleatAt = (share: number): Point[] => [
    [waistHalf * share, top - 5],
    [hipHalf * share, marks.hip],
    [hemHalf * share * 1.02, hem + 2.6],
  ];
  const pleats = [0.2, 0.5, 0.8]
    .map(share => drawBothSides(drawLine(pleatAt(share), 0.55, 0.17)))
    .join('');
  const hemLine: Point[] = [
    [-hemHalf, hem + 2],
    [0, hem + 1.4],
    [hemHalf, hem + 2],
  ];
  return {
    cloth: [drawWhole(outline)],
    details: `${pleats}<path d="${band}" fill="${shadeColour(colour, 0.05)}" stroke="#000" stroke-opacity=".38" stroke-width=".3"/>${drawLine(hemLine, 0.24, 0.4, '#000', STITCHES)}`,
    notes: { Waist: [waistHalf, top - 1.5], Hips: [hipHalf, marks.hip] },
  };
}

function drawGarment(input: GarmentInput): DrawnGarment {
  const { type } = input.item;
  const worn = slot(input.item);
  if (worn === 'shoes') {
    return drawShoes(input);
  }
  if (type === 'skirt') {
    return drawSkirt(input);
  }
  if (worn === 'bottom') {
    return drawLegs(input);
  }
  return type === 'jumpsuit' ? drawJumpsuit(input) : drawUpper(input);
}

function drawJumpsuit(input: GarmentInput): DrawnGarment {
  const { waist, waistHalf } = input.marks;
  const upper = drawUpper({ ...input, isOpen: false });
  const legs = drawLegs(input);
  const waistSeam: Point[] = [
    [-waistHalf - 1, waist - 1.4],
    [0, waist - 2.2],
    [waistHalf + 1, waist - 1.4],
  ];
  return {
    cloth: [...legs.cloth, ...upper.cloth],
    details: legs.details + upper.details + drawLine(waistSeam, 0.5, 0.5),
    notes: { ...upper.notes, ...legs.notes },
  };
}

interface FigureOpts {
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
