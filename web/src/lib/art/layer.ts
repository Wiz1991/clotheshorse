import type { Art, GarmentType } from '../../../../shared/types.ts';

/** What a garment is drawn with: its colours, its cloth and the light on them. */
export interface Kit {
  art: Art & { type: GarmentType };
  /** the start of every id in the drawing */
  id: string;
  colour: string;
  secondColour: string;
  lightness: number;
  /** how strong the light is on this cloth */
  highlight: number;
  /** how deep the shade is */
  shadow: number;
  /** a very dark version of the colour, for seams and edges */
  ink: string;
  /** the colour in full light */
  glow: string;
  weave: string;
  sheen: number;
  /** the colour of the cloth, darker below 0 and lighter above */
  tone: (amount: number) => string;
  random: () => number;
  /** weave variants in use: 'lean|middle' to the end of their id */
  weaveTurns: Map<string, string>;
}

/** One piece of cloth. */
export interface Panel {
  path: string;
  /** how far the weave leans, in degrees; false leaves the weave off */
  turn?: number | false;
  /** the x that a repeat should be centred on */
  middle?: number;
  tone?: number;
  fill?: string;
  /** trim that this piece covers */
  under?: string;
  /** a collar or lapel, which lies thin on the cloth below instead of being rounded */
  flat?: boolean;
}

/** A soft ridge from start to end, bending through a point beside it. The side facing the lamp is lit, the other falls into shade. */
export type Fold = [
  startX: number,
  startY: number,
  bendX: number,
  bendY: number,
  endX: number,
  endY: number,
  width: number,
];

/** One lit layer of a drawing: cloth panels, trim, folds and seams. */
export interface Layer {
  behind?: string;
  panels: Panel[];
  folds?: Fold[];
  /** before the light, and kept inside the cloth */
  bands?: string;
  /** before the light; may stick out */
  trim?: string;
  /** paths, inside the cloth */
  seams?: string;
  stitches?: string;
  /** colour of the stitches */
  thread?: string;
  /** buttons and metal */
  over?: string;
  /** gloss on leather */
  shine?: string;
  /** more outline for the shadow, such as a sole */
  ground?: string;
  /** sewn on level with the piece before, such as a waistband: no shadow, no rounding */
  flush?: boolean;
  /** a mirrored second piece */
  twin?: boolean;
  /** the same piece once more at an offset */
  again?: [x: number, y: number];
}
