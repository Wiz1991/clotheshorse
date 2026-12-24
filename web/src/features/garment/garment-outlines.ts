// The outlines of clothes laid flat, and where the tape goes on each. All in a box of 300 by 300.
import type { GarmentFit, GarmentType } from '../../../../shared/types.ts';

export type Measure = keyof GarmentFit;
/** From one end of the tape to the other: x1, y1, x2, y2. */
export type TapeLine = [number, number, number, number];

export interface GarmentOutline {
  path: string;
  /** In the order in which they are asked. */
  lines: Partial<Record<Measure, TapeLine>>;
}

const OUTLINES = {
  long: {
    path: 'M118 34C128 46 172 46 182 34L222 52L276 202L250 212L210 122V268H90V122L50 212L24 202L78 52Z',
    lines: {
      chest: [91, 128, 209, 128],
      shoulder: [79, 60, 221, 60],
      length: [128, 42, 128, 268],
      sleeve: [229, 48, 284, 200],
    },
  },
  short: {
    path: 'M118 34C128 46 172 46 182 34L226 54L268 118L238 138L210 112V268H90V112L62 138L32 118L74 54Z',
    lines: {
      chest: [91, 124, 209, 124],
      shoulder: [75, 62, 225, 62],
      length: [128, 42, 128, 268],
      sleeve: [234, 49, 276, 113],
    },
  },
  gilet: {
    path: 'M120 34L150 104L180 34L214 48C206 80 208 100 216 118V262H84V118C92 100 94 80 86 48ZM150 104V262',
    lines: {
      chest: [85, 126, 215, 126],
      shoulder: [89, 58, 211, 58],
      length: [112, 38, 112, 262],
    },
  },
  trousers: {
    path: 'M98 26H202L214 110L222 272H170L150 122L130 272H78L86 110Z',
    lines: {
      waist: [98, 34, 202, 34],
      hip: [88, 88, 212, 88],
      rise: [150, 26, 150, 122],
      inseam: [142, 132, 123, 271],
      hem: [170, 284, 222, 284],
    },
  },
  shorts: {
    path: 'M92 50H208L232 224H162L150 148L138 224H68Z',
    lines: {
      waist: [92, 58, 208, 58],
      hip: [83, 114, 217, 114],
      rise: [150, 50, 150, 148],
      inseam: [143, 158, 132, 223],
      hem: [162, 238, 232, 238],
    },
  },
  skirt: {
    path: 'M106 40H194C204 90 222 170 228 258H72C78 170 96 90 106 40Z',
    lines: {
      waist: [106, 48, 194, 48],
      hip: [91, 112, 209, 112],
      length: [150, 40, 150, 258],
    },
  },
  dress: {
    path: 'M122 24C132 38 168 38 178 24L206 36L228 82L204 96L196 84C196 110 188 126 188 138C200 180 220 230 228 282H72C80 230 100 180 112 138C112 126 104 110 104 84L96 96L72 82L94 36Z',
    lines: {
      chest: [105, 94, 195, 94],
      shoulder: [95, 46, 205, 46],
      waist: [112, 138, 188, 138],
      hip: [98, 188, 202, 188],
      length: [132, 34, 132, 282],
      sleeve: [214, 32, 237, 78],
    },
  },
  jumpsuit: {
    path: 'M124 20C134 34 166 34 176 20L204 32V100L196 128L206 170L212 284H166L150 186L134 284H88L94 170L104 128L96 100V32Z',
    lines: {
      chest: [97, 98, 203, 98],
      waist: [104, 130, 196, 130],
      hip: [95, 168, 205, 168],
      inseam: [142, 196, 126, 283],
    },
  },
} satisfies Record<string, GarmentOutline>;

const OUTLINE_BY_TYPE: Partial<Record<GarmentType, keyof typeof OUTLINES>> = {
  tee: 'short',
  polo: 'short',
  gilet: 'gilet',
  shirt: 'long',
  roll: 'long',
  knit: 'long',
  cardigan: 'long',
  hoodie: 'long',
  overshirt: 'long',
  blazer: 'long',
  coat: 'long',
  jacket: 'long',
  shell: 'long',
  jeans: 'trousers',
  chinos: 'trousers',
  trousers: 'trousers',
  sweats: 'trousers',
  leggings: 'trousers',
  shorts: 'shorts',
  skirt: 'skirt',
  dress: 'dress',
  jumpsuit: 'jumpsuit',
};

/** Undefined for what is not measured, such as shoes. */
export function findOutline(type: GarmentType): GarmentOutline | undefined {
  const name = OUTLINE_BY_TYPE[type];
  return name && OUTLINES[name];
}
