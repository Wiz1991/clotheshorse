import type { Art } from '../../../../shared/types.ts';
import { addOpacity } from './colour.ts';
import { GARMENTS } from './garments/index.ts';
import { makeKit } from './kit.ts';
import type { Kit } from './layer.ts';
import { type Fold, type Layer, type Panel } from './layer.ts';
import { format, HEIGHT, WIDTH } from './paths.ts';
import type { Blur } from './strokes.ts';
import { drawFill, drawLine } from './strokes.ts';
import { definePattern, type Tile, WEAVES } from './weaves.ts';

// One lamp, top left, for every garment.

const MIRROR = `matrix(-1 0 0 1 ${WIDTH} 0)`;
/** Folds from this width on are lit as broad shapes, narrower ones as creases. */
const BROAD = 12;
/** Which way is away from the lamp: down and to the right. */
const AWAY_X = 0.8;
const AWAY_Y = 0.6;

type UseShape = (id: string, more?: string) => string;
interface Lighting {
  kit: Kit;
  layer: Layer;
  /** id of the layer, where its clip paths hang */
  id: string;
  use: UseShape;
  /** Light falls from the same side on both pieces of a pair, so this part is worked out twice instead of mirrored. */
  isMirrored: boolean;
}

/** One side of a fold as a long thin lens: the ridge itself, and the same curve bent towards or away from the lamp. */
function drawFoldSide([startX, startY, bendX, bendY, endX, endY, width]: Fold, isLit: boolean) {
  const acrossX = startY - endY;
  const acrossY = endX - startX;
  const length = Math.hypot(acrossX, acrossY) || 1;
  const pointsAway = acrossX * AWAY_X + acrossY * AWAY_Y >= 0;
  const reach = ((pointsAway === isLit ? -1 : 1) * 2 * width) / length;
  const bulgeX = Math.round(bendX + acrossX * reach);
  const bulgeY = Math.round(bendY + acrossY * reach);
  const start = `${Math.round(startX)} ${Math.round(startY)}`;
  const end = `${Math.round(endX)} ${Math.round(endY)}`;
  return `M${start}Q${Math.round(bendX)} ${Math.round(bendY)} ${end}Q${bulgeX} ${bulgeY} ${start}`;
}

/** Moves the points of a fold a little, so no two garments hang the same. */
function loosenFold(fold: Fold, { kit, isMirrored }: Lighting): Fold {
  return fold.map((value, index) => {
    if (index === 6) {
      return value;
    }
    const moved = value + (kit.random() - 0.5) * 7;
    const isX = index % 2 === 0;
    return isMirrored && isX ? WIDTH - moved : moved;
  }) as Fold;
}

/** Shade and light of a group of folds. Shade is plain black: a faint colour that goes through a blur is rounded to whole numbers, and Safari turns navy folds green. */
function drawFolds(kit: Kit, folds: Fold[], darkness: number, brightness: number): string {
  if (!folds.length) {
    return '';
  }
  const shade = folds.map(fold => drawFoldSide(fold, false)).join('');
  const light = folds.map(fold => drawFoldSide(fold, true)).join('');
  const shadeOpacity = Math.min(0.8, kit.shadow * darkness * kit.sheen * 0.82);
  const lightOpacity = Math.min(0.85, kit.highlight * brightness * kit.sheen);
  return drawFill(shade, '#000', shadeOpacity) + drawFill(light, kit.glow, lightOpacity);
}

const formatOpacity = (opacity: number) =>
  String(Math.round(Math.max(0, Math.min(1, opacity)) * 100) / 100).replace('0.', '.');

/** A lit edge on the side of the lamp and a dark one on the other. */
function drawRims({ kit, layer, use, isMirrored }: Lighting): string {
  const hasFlat = layer.panels.some(panel => panel.flat);
  const drawRim = (colour: string, width: number, opacity: number, shift: string) =>
    use(
      hasFlat ? 'r' : 'u',
      `fill='none' stroke='${colour}' stroke-width='${width}' opacity='${formatOpacity(opacity)}' transform='${shift}${isMirrored ? MIRROR : ''}'`,
    );
  return (
    drawRim('#fff', 6, kit.highlight * 0.5 * kit.sheen, 'translate(2 3)') +
    drawRim('#000', 9, kit.shadow * 0.42, 'translate(-2 -3)')
  );
}

function drawLight(lighting: Lighting): string {
  const { kit, layer, id, use, isMirrored } = lighting;
  const flip = isMirrored ? ` transform='${MIRROR}'` : '';
  const folds = (layer.folds ?? []).map(fold => loosenFold(fold, lighting));
  const broad = drawFolds(
    kit,
    folds.filter(fold => fold[6] >= BROAD),
    0.62,
    0.8,
  );
  const creases = drawFolds(
    kit,
    folds.filter(fold => !(fold[6] >= BROAD)),
    0.85,
    0.62,
  );
  // Safari needs an unseen box (see UNSEEN_FRAME), no larger than the garment: a blur costs by the area it covers. The rims already span all but the flat pieces.
  const box = use('u', `fill='none'${flip}`);
  const needsBox = layer.flush || layer.panels.some(panel => panel.flat);
  const blur = (name: Blur, content: string) => `<g filter='url(#${kit.id}${name})'>${content}</g>`;
  const fine = (needsBox ? box : '') + (layer.flush ? '' : drawRims(lighting)) + creases;
  return (
    use('u', `fill='url(#${kit.id}${isMirrored ? 'h' : 'g'})'${flip}`) +
    `<g clip-path='url(#${id}${isMirrored ? 'z' : 'y'})'>${broad && blur('b', box + broad)}${blur('f', fine)}</g>`
  );
}

/** Every panel is rounded by the same gradient; `h` is the same light on a mirrored piece. */
const defineRounding = (kit: Kit, name: 'g' | 'h') => {
  const [from, to] = name === 'g' ? [0, 1] : [1, 0];
  return `<linearGradient id='${kit.id}${name}' x1='${from}' x2='${to}' y2='.4'><stop stop-color='${addOpacity(kit.glow, kit.highlight * 0.4)}'/><stop offset='.28' stop-color='${addOpacity(kit.glow, kit.highlight * 0.6)}'/><stop offset='.5' stop-color='${kit.glow}00'/><stop offset='.56' stop-color='${kit.ink}00'/><stop offset='1' stop-color='${addOpacity(kit.ink, kit.shadow * 0.5)}'/></linearGradient>`;
};

// Puts one layer together: shapes, shadow, cloth, light, seams. Every shape is defined once and used many times, which keeps drawings small.
//
// Ids of a layer, after its own id: a panel is its number; `u` all panels; `r` all but the flat ones; `y` and `z` clip to the panels and
// their mirror image; `m` cloth, `v` details and `w` shadow of a twin; `l` the seams; `q` the whole layer.

/** Safari cuts a clipped group to the box of its bare paths and forgets how wide the strokes are; an unseen path over the whole frame makes that box big enough. */
const UNSEEN_FRAME = `<path d='M0 0h${WIDTH}v${HEIGHT}H0z' fill='none'/>`;
const FLIP = `transform='${MIRROR}'`;

interface Context {
  kit: Kit;
  layer: Layer;
  id: string;
  use: UseShape;
}

const nameOf = (panelIndex: number) => panelIndex.toString(36);

function renderLayer(kit: Kit, layer: Layer, index: number): string {
  const id = kit.id + index;
  const use: UseShape = (name, more = '') => `<use href='#${id}${name}'${more && ` ${more}`}/>`;
  const context: Context = { kit, layer, id, use };
  const drawLighting = (isMirrored: boolean) => drawLight({ ...context, isMirrored });
  const markup = [
    defineShapes(context),
    layer.flush ? '' : drawShadow(context),
    drawCloth(context),
    drawLighting(false),
    layer.twin ? use('m', FLIP) + drawLighting(true) : '',
    drawDetails(context),
    layer.twin ? use('v', FLIP) : '',
  ].join('');
  if (!layer.again) {
    return markup;
  }
  const [x, y] = layer.again;
  return `<g id='${id}q'>${markup}</g><use href='#${id}q' x='${x}' y='${y}'/>`;
}

/** Only a twin is drawn a second time, so only then does a part need a name. */
const nameForTwin = ({ layer, id }: Context, name: string, markup: string) =>
  layer.twin ? `<g id='${id}${name}'>${markup}</g>` : markup;

function defineShapes({ layer, id, use }: Context): string {
  const definePanels = (isWanted: (panel: Panel) => boolean) =>
    layer.panels
      .map((panel, index) =>
        isWanted(panel) ? `<path id='${id}${nameOf(index)}' d='${panel.path}'/>` : '',
      )
      .join('');
  const round = definePanels(panel => !panel.flat);
  const flat = definePanels(panel => !!panel.flat);
  const usePanels = (more?: string) =>
    layer.panels.map((_, index) => use(nameOf(index), more)).join('');
  const shapes = flat ? `<g id='${id}r'>${round}</g>${flat}` : round;
  const mirroredClip = layer.twin ? `<clipPath id='${id}z'>${usePanels(FLIP)}</clipPath>` : '';
  return `<defs><g id='${id}u'>${shapes}</g><clipPath id='${id}y'>${usePanels()}</clipPath>${mirroredClip}</defs>`;
}

/** A wide soft shadow on the ground, and a thin one close to the cloth. */
function drawShadow(context: Context): string {
  const { kit, layer, use } = context;
  const ground = (layer.ground ? `<path d='${layer.ground}'/>` : '') + use('u');
  const shape = nameForTwin(context, 'w', ground) + (layer.twin ? use('w', FLIP) : '');
  const withoutId = shape.replace(/ id='\w+'/, '');
  return `<g filter='url(#${kit.id}s)' fill='#00000057' transform='translate(4 8)'>${shape}</g><g fill='#00000029' transform='translate(1 2)'>${withoutId}</g>`;
}

function drawCloth(context: Context): string {
  const { layer, id } = context;
  const panels = layer.panels.map((panel, index) => drawPanel(context, panel, nameOf(index)));
  const bands = layer.bands ? `<g clip-path='url(#${id}y)'>${UNSEEN_FRAME}${layer.bands}</g>` : '';
  const cloth = (layer.behind ?? '') + panels.join('') + bands + (layer.trim ?? '');
  return nameForTwin(context, 'm', cloth);
}

function drawPanel({ kit, use }: Context, panel: Panel, name: string): string {
  const weaveId = findWeaveId(kit, panel);
  const colour = panel.fill ?? (panel.tone ? kit.tone(panel.tone) : kit.colour);
  const drawThinShadow = (x: number, y: number) =>
    use(name, `fill='#00000021' transform='translate(${x} ${y})'`);
  return [
    panel.under ?? '',
    panel.flat ? drawThinShadow(1, 1.5) + drawThinShadow(2, 4) : '',
    use(name, `fill='${colour}' stroke='${addOpacity(kit.ink, 0.55)}'`),
    panel.turn === false ? '' : use(name, `fill='url(#${weaveId})'`),
  ].join('');
}

/** The weave as it lies on this panel. A new lean or middle is written down, so that a variant is defined for it. */
function findWeaveId(kit: Kit, panel: Panel): string {
  const id = `${kit.id}t`;
  if (!panel.turn && panel.middle === undefined) {
    return id;
  }
  const variant = `${panel.turn || 0}|${panel.middle ?? ''}`;
  if (!kit.weaveTurns.has(variant)) {
    kit.weaveTurns.set(variant, kit.weaveTurns.size.toString(36));
  }
  return id + kit.weaveTurns.get(variant);
}

/** Seams, stitches, shine and buttons, on top of the light. */
function drawDetails(context: Context): string {
  const { kit, layer, id } = context;
  const lines =
    (layer.seams ? drawSeams(context, layer.seams) : '') +
    (layer.stitches ? drawStitches(kit, layer.stitches, layer.thread) : '');
  const inside = lines && `<g clip-path='url(#${id}y)'>${UNSEEN_FRAME}${lines}</g>`;
  return nameForTwin(context, 'v', inside + (layer.shine ?? '') + (layer.over ?? ''));
}

/** A dark line with a lit one just below it. */
function drawSeams({ kit, id, use }: Context, path: string): string {
  const light = addOpacity('#fff', kit.highlight * 0.45);
  const dark = addOpacity(kit.ink, kit.lightness < 0.15 ? 0.9 : 0.55);
  return `<g fill='none'><g stroke='${light}' transform='translate(.9 1.2)'><path id='${id}l' d='${path}'/></g>${use('l', `stroke='${dark}' stroke-width='1.2'`)}</g>`;
}

function drawStitches(kit: Kit, path: string, thread: string | undefined): string {
  const dashes = `stroke-dasharray='3 2'`;
  if (thread) {
    return drawLine(path, thread, 1.1, 0.9, dashes);
  }
  const isDark = kit.lightness < 0.3;
  return drawLine(path, isDark ? kit.tone(0.3) : kit.ink, 1.1, isDark ? 0.5 : 0.42, dashes);
}

const cache = new Map<string, string>();

/** The drawing as a data URI for an <img>. Never throws and never comes back empty: unknown types, textures and colours fall back to something sensible. */
export function drawGarmentArt(art: Partial<Art>): string {
  const key = JSON.stringify(art ?? {});
  const known = cache.get(key);
  if (known) {
    return known;
  }
  const url = `data:image/svg+xml,${drawMarkup(makeKit(art ?? {})).replace(/[%#<>"]/g, encodeURIComponent)}`;
  cache.set(key, url);
  return url;
}

function drawMarkup(kit: Kit): string {
  const layers = [GARMENTS[kit.art.type](kit)].flat();
  const body = layers.map((layer, index) => renderLayer(kit, layer, index)).join('');
  const tile = WEAVES[kit.weave](kit);
  const isAnyMirrored = body.includes(`${kit.id}h)`);
  const definitions = [
    definePattern(`${kit.id}t`, tile),
    defineWeaveTurns(kit, tile),
    defineBlur(kit, 's', 6),
    defineBlur(kit, 'b', 9),
    defineBlur(kit, 'f', 2.4),
    defineRounding(kit, 'g'),
    isAnyMirrored ? defineRounding(kit, 'h') : '',
  ].join('');
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${WIDTH} ${HEIGHT}' width='${WIDTH * 1.5}' height='${HEIGHT * 1.5}' stroke-linejoin='round' color-interpolation-filters='sRGB'><defs>${definitions}</defs>${body}</svg>`;
}

const defineBlur = (kit: Kit, name: Blur, size: number) =>
  `<filter id='${kit.id}${name}' x='0' y='0' width='${WIDTH}' height='${HEIGHT}' filterUnits='userSpaceOnUse'><feGaussianBlur stdDeviation='${size}'/></filter>`;

/** Weave variants: turned to follow a sleeve, and slid sideways so a cable or a check sits on the middle of its panel. */
function defineWeaveTurns(kit: Kit, tile: Tile): string {
  const defineTurn = ([variant, id]: [string, string]) => {
    const [lean, middle] = variant.split('|');
    const slide = middle ? findSlide(+lean, +middle, tile) : 0;
    const transform =
      kit.weave === 'colourblock'
        ? ''
        : ` patternTransform='rotate(${+lean}) translate(${format(slide)} 0)'`;
    return `<pattern id='${kit.id}t${id}' href='#${kit.id}t'${transform}/>`;
  };
  return [...kit.weaveTurns].map(defineTurn).join('');
}

function findSlide(lean: number, middle: number, tile: Tile): number {
  const angle = (lean * Math.PI) / 180;
  const middleOfPanel = middle * Math.cos(angle) + 250 * Math.sin(angle);
  return (middleOfPanel - (tile.middle ?? tile.width / 2)) % tile.width;
}

/** One weave as a standalone pattern, at half size, for the to-scale fit drawing. */
export function drawWeaveTile(art: Partial<Art>, id: string): string {
  const kit = makeKit(art ?? {});
  return definePattern(id, WEAVES[kit.weave](kit), kit.weave === 'colourblock' ? '' : 'scale(.5)');
}
