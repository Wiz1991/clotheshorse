// One lamp, top left, for every garment.
import { addOpacity } from './colour.ts';
import type { Fold, Kit, Layer } from './layer.ts';
import { WIDTH } from './paths.ts';
import { type Blur, drawFill } from './strokes.ts';

export const MIRROR = `matrix(-1 0 0 1 ${WIDTH} 0)`;
/** Folds from this width on are lit as broad shapes, narrower ones as creases. */
const BROAD = 12;
/** Which way is away from the lamp: down and to the right. */
const AWAY_X = 0.8;
const AWAY_Y = 0.6;

export type UseShape = (id: string, more?: string) => string;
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

export function drawLight(lighting: Lighting): string {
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
export const defineRounding = (kit: Kit, name: 'g' | 'h') => {
  const [from, to] = name === 'g' ? [0, 1] : [1, 0];
  return `<linearGradient id='${kit.id}${name}' x1='${from}' x2='${to}' y2='.4'><stop stop-color='${addOpacity(kit.glow, kit.highlight * 0.4)}'/><stop offset='.28' stop-color='${addOpacity(kit.glow, kit.highlight * 0.6)}'/><stop offset='.5' stop-color='${kit.glow}00'/><stop offset='.56' stop-color='${kit.ink}00'/><stop offset='1' stop-color='${addOpacity(kit.ink, kit.shadow * 0.5)}'/></linearGradient>`;
};
