// One repeat of every cloth.
import { addOpacity, shadeColour } from './colour.ts';
import type { Kit } from './layer.ts';
import { format, HEIGHT, movePath, repeat, WIDTH } from './paths.ts';
import { makeRandom } from './random.ts';
import { drawFill, drawLine, ROUND_ENDS } from './strokes.ts';

export interface Tile {
  width: number;
  height: number;
  markup: string;
  /** the x inside the repeat that should sit on the middle of a panel */
  middle?: number;
}

const drawBar = (
  x: number,
  y: number,
  width: number,
  height: number,
  colour: string,
  opacity: number,
) => `<path d='M${x} ${y}h${width}v${height}h${-width}z' fill='${addOpacity(colour, opacity)}'/>`;

interface Flecks {
  size: number;
  gap: number;
  colour: string;
  width: number;
  opacity: number;
  dashes: string;
  isDown: boolean;
  from?: number;
}
/** Irregular flecks for very few bytes: one line running up and down (or to and fro) the repeat, dashed unevenly. */
function drawFlecks({ size, gap, colour, width, opacity, dashes, isDown, from = 0 }: Flecks) {
  const [along, aside] = isDown ? ['v', 'h'] : ['h', 'v'];
  const count = Math.floor((size - from) / gap);
  const path =
    `M${isDown ? `${from} 0` : `0 ${from}`}` +
    repeat(count, index => `${along}${index % 2 ? -size : size}${aside}${gap}`);
  return drawLine(path, colour, width, opacity, `stroke-dasharray='${dashes}'`);
}

/** Cloth whose stripes run down, not across. */
const UPRIGHT_STRIPES = new Set([
  'shirt',
  'blazer',
  'trousers',
  'chinos',
  'sleepwear',
  'shorts',
  'jeans',
  'jumpsuit',
]);
/** How far down the second colour of a two-coloured garment reaches. */
const BLOCK_HEIGHTS: Record<string, number> = {
  jeans: 270,
  chinos: 270,
  trousers: 270,
  sweats: 270,
  leggings: 270,
  shorts: 160,
  swimwear: 190,
  scarf: 240,
  beanie: 200,
  sneaker: 200,
  loafer: 200,
  boot: 300,
  belt: 250,
  bag: 300,
  cap: 200,
  skirt: 220,
  gloves: 240,
};

export const WEAVES: Record<string, (kit: Kit) => Tile> = {
  jersey: ({ shadow, ink }) => ({
    width: 3,
    height: 3,
    markup: drawBar(0, 0, 1, 3, ink, shadow * 0.1),
  }),
  rib: ({ highlight, shadow, ink }) => ({
    width: 6.5,
    height: 13,
    markup:
      drawBar(0, 0, 2.2, 13, ink, shadow * 0.45) +
      drawBar(3.5, 0, 1.8, 13, '#fff', highlight * 0.45),
  }),
  cable: weaveCable,
  waffle: ({ highlight, shadow, ink }) => ({
    width: 10,
    height: 10,
    markup:
      drawBar(2, 2, 7, 7, ink, shadow * 0.28) +
      drawLine('M2 9L2 2L9 2', ink, 1.3, shadow * 0.5) +
      drawLine('M0 9.6L9.6 9.6L9.6 0', '#fff', 1.4, highlight * 0.55),
  }),
  cord: ({ highlight, shadow, ink }) => ({
    width: 6,
    height: 12,
    markup:
      drawBar(0, 0, 1.5, 12, ink, shadow * 0.62) + drawBar(2.6, 0, 2, 12, '#fff', highlight * 0.5),
  }),
  twill: ({ highlight, shadow, ink }) => ({
    width: 4,
    height: 4,
    markup:
      drawLine('M-1 5L5 -1M-1 1L1 -1M3 5L5 3', ink, 1, shadow * 0.2) +
      drawLine('M1 5L5 1M-1 3L3 -1', '#fff', 0.8, highlight * 0.2),
  }),
  denim: weaveDenim,
  oxford: ({ highlight, shadow, ink }) => ({
    width: 4,
    height: 4,
    markup:
      drawBar(0, 0, 2, 2, ink, shadow * 0.15) +
      drawBar(2, 2, 2, 2, ink, shadow * 0.15) +
      drawBar(0, 2, 2, 2, '#fff', highlight * 0.25),
  }),
  knit: ({ highlight, shadow, ink }) => ({
    width: 7,
    height: 5.5,
    markup:
      drawBar(6.4, 0, 0.6, 5.5, ink, shadow * 0.3) +
      drawBar(0, 0, 0.6, 5.5, ink, shadow * 0.3) +
      drawLine('M1 0L3.5 3.6L6 0', '#fff', 1.4, highlight * 0.42) +
      drawLine('M1 2.6L3.5 6.2L6 2.6M1 -2.9L3.5 .7L6 -2.9', ink, 1, shadow * 0.34),
  }),
  melange: weaveMelange,
  fleece: weaveFleece,
  leather: weaveLeather,
  satin: ({ highlight }) => ({
    width: 3,
    height: 3,
    markup: drawBar(0, 0, 1, 3, '#fff', highlight * 0.1),
  }),
  linen: weaveLinen,
  stripe: ({ art, secondColour }) =>
    UPRIGHT_STRIPES.has(art.type)
      ? { width: 12, height: 12, markup: drawBar(0, 0, 3.6, 12, secondColour, 0.85) }
      : { width: 17, height: 17, markup: drawBar(0, 10, 17, 6, secondColour, 1) },
  check: weaveCheck,
  print: weavePrint,
  colourblock: ({ art, secondColour, ink }) => {
    const height = BLOCK_HEIGHTS[art.type] ?? 190;
    return {
      width: WIDTH,
      height: HEIGHT,
      markup:
        drawBar(0, 0, WIDTH, height, secondColour, 1) + drawBar(0, height, WIDTH, 1.4, ink, 0.5),
    };
  },
};

function weaveCable({ ink, shadow, highlight, tone }: Kit): Tile {
  const drawStrand = (path: string) =>
    drawLine(path, ink, 11, shadow * 0.8) +
    drawLine(path, tone(0.07), 8.6) +
    drawLine(movePath(path, -1.6, 0), '#fff', 2.4, highlight * 0.55);
  const drawRidge = (x: number) =>
    drawBar(x, 0, 4, 30, tone(0.07), 1) + drawBar(x + 4, 0, 1.6, 30, ink, shadow * 0.45);
  return {
    width: 42,
    height: 30,
    middle: 14,
    markup:
      drawBar(0, 0, 42, 30, ink, shadow * 0.16) +
      drawStrand('M20 0C20 12 8 18 8 30') +
      drawStrand('M8 0C8 12 20 18 20 30') +
      drawRidge(29) +
      drawRidge(35.5),
  };
}

function weaveDenim({ highlight, shadow, ink }: Kit): Tile {
  const size = 56;
  const diagonals = repeat(27, index =>
    index < 14
      ? `M0 ${index * 4 + 4}L${index * 4 + 4} 0`
      : `M${index * 4 - 52} 56L56 ${index * 4 - 52}`,
  );
  const light = { colour: '#fff', width: 0.8, opacity: highlight * 0.55 };
  const dark = { colour: ink, width: 0.9, opacity: shadow * 0.42 };
  return {
    width: size,
    height: size,
    markup:
      drawLine(diagonals, ink, 1.1, shadow * 0.3) +
      drawFlecks({ size, gap: 3.5, ...light, dashes: '3 21 4.5 13 2 30 5 17', isDown: true }) +
      drawFlecks({ size, gap: 4.3, ...dark, dashes: '4 16 2 25 6 19 3 33', isDown: true }),
  };
}

function weaveMelange({ highlight, shadow, ink }: Kit): Tile {
  const flecks = { size: 58, gap: 2.3, width: 0.9, isDown: true };
  const dark = { colour: ink, opacity: shadow * 0.5, dashes: '1.6 5.3 .9 8.1 2.2 4.7 1.3 11.9' };
  const light = {
    colour: '#fff',
    opacity: highlight * 0.6,
    dashes: '1.2 7.7 2.1 5.9 .8 10.3 1.7 4.1',
    from: 1.1,
  };
  return {
    width: 58,
    height: 58,
    markup: drawFlecks({ ...flecks, ...dark }) + drawFlecks({ ...flecks, ...light }),
  };
}

function weaveFleece({ highlight, shadow, ink }: Kit): Tile {
  const curlsFrom = (top: number) =>
    repeat(
      8,
      index =>
        `M${(index % 2) * -3} ${format(top + index * 5.25)}q2 -4 4 0t4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0 4 0`,
    );
  return {
    width: 40,
    height: 42,
    markup:
      drawLine(curlsFrom(2.6), ink, 2, shadow * 0.4, `stroke-dasharray='5 2 8 3 3 2.5'`) +
      drawLine(curlsFrom(1), '#fff', 2, highlight * 0.6, `stroke-dasharray='4 3 7 2 6 3.5'`),
  };
}

function weaveLeather({ highlight, shadow, ink }: Kit): Tile {
  const random = makeRandom(8);
  const drawCracks = (count: number) =>
    repeat(count, () => {
      const start = `${Math.round(random() * 48)} ${Math.round(random() * 52)}`;
      const bend = `${format(random() * 4)} ${format(random() * 4 - 2)}`;
      return `M${start}q${bend} ${format(2 + random() * 4)} ${format(random() * 6 - 3)}`;
    });
  return {
    width: 56,
    height: 56,
    markup:
      drawLine(drawCracks(22), ink, 0.8, shadow * 0.22) +
      drawLine(drawCracks(10), '#fff', 0.7, highlight * 0.18),
  };
}

function weaveLinen({ highlight, shadow, ink }: Kit): Tile {
  const size = 64;
  const dark = { size, colour: ink, width: 0.8, opacity: shadow * 0.3 };
  const light = { size, colour: '#fff', width: 0.9, opacity: highlight * 0.42 };
  const down = { gap: 2.9, isDown: true };
  const across = { gap: 3.1, isDown: false };
  return {
    width: size,
    height: size,
    markup:
      drawFlecks({ ...dark, ...down, dashes: '14 9 5 17 22 6 9 13' }) +
      drawFlecks({ ...dark, ...across, dashes: '11 14 19 7 6 21' }) +
      drawFlecks({ ...light, ...down, dashes: '9 15 17 8 5 23', from: 1.3 }) +
      drawFlecks({ ...light, ...across, dashes: '16 11 7 19 12 8', from: 1.4 }),
  };
}

function weaveCheck({ lightness, secondColour, ink }: Kit): Tile {
  const thin = lightness > 0.6 ? secondColour : '#fff';
  return {
    width: 46,
    height: 46,
    middle: 8,
    markup:
      drawBar(0, 0, 16, 46, secondColour, 0.5) +
      drawBar(0, 0, 46, 16, secondColour, 0.5) +
      drawBar(30, 0, 1.6, 46, thin, 0.5) +
      drawBar(0, 30, 46, 1.6, thin, 0.5) +
      drawBar(7, 0, 1.6, 46, ink, 0.3) +
      drawBar(0, 7, 46, 1.6, ink, 0.3),
  };
}

function weavePrint({ lightness, secondColour }: Kit): Tile {
  const leaf = shadeColour(secondColour, lightness > 0.5 ? 0.35 : -0.3);
  const leaves =
    'M27 15Q34 5 42 9Q37 18 27 15ZM8 29Q0 36 5 43Q13 38 8 29ZM56 33Q49 24 52 17Q60 23 56 33ZM33 52Q25 59 19 55Q23 47 33 52Z';
  const petalsAt = (x: number, y: number, firstAngle: number) =>
    repeat(5, index => {
      const angle = firstAngle + index * Math.PI * 0.4;
      return `M${format(x + 5.6 * Math.cos(angle))} ${format(y + 5.6 * Math.sin(angle))}h.1`;
    });
  /** a line of almost no length with round ends is a dot */
  const drawDots = (path: string, colour: string, size: number) =>
    drawLine(path, colour, size, 1, ROUND_ENDS);
  return {
    width: 60,
    height: 60,
    markup:
      drawFill(leaves, leaf) +
      drawDots(petalsAt(16, 17, 0.3), secondColour, 8.4) +
      drawDots(petalsAt(44, 46, 1), secondColour, 8.4) +
      drawDots('M16 17h.1M44 46h.1', leaf, 5) +
      drawDots('M46 4h.1M4 52h.1M30 32h.1', secondColour, 3.4),
  };
}

export const definePattern = (id: string, tile: Tile, transform = '') =>
  `<pattern id='${id}' width='${tile.width}' height='${tile.height}' patternUnits='userSpaceOnUse'${transform && ` patternTransform='${transform}'`}>${tile.markup}</pattern>`;
