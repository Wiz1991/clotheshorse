// Puts one layer together: shapes, shadow, cloth, light, seams. Every shape is defined once and used many times, which keeps drawings small.
//
// Ids of a layer, after its own id: a panel is its number; `u` all panels; `r` all but the flat ones; `y` and `z` clip to the panels and
// their mirror image; `m` cloth, `v` details and `w` shadow of a twin; `l` the seams; `q` the whole layer.
import { addOpacity } from './colour.ts';
import type { Kit, Layer, Panel } from './layer.ts';
import { drawLight, MIRROR, type UseShape } from './lighting.ts';
import { HEIGHT, WIDTH } from './paths.ts';
import { drawLine } from './strokes.ts';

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

export function renderLayer(kit: Kit, layer: Layer, index: number): string {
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
