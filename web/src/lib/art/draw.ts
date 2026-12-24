import type { Art } from '../../../../shared/types.ts';
import { GARMENTS } from './garments/index.ts';
import { makeKit } from './kit.ts';
import type { Kit } from './layer.ts';
import { defineRounding } from './lighting.ts';
import { format, HEIGHT, WIDTH } from './paths.ts';
import { renderLayer } from './render.ts';
import type { Blur } from './strokes.ts';
import { definePattern, type Tile, WEAVES } from './weaves.ts';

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
