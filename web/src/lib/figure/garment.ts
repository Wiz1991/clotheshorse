// What every drawn garment hands over to be put on the figure.
import type { Item } from '../../../../shared/types.ts';
import { lightness, shadeColour } from '../art/colour.ts';
import type { FullBody, Landmarks } from './body.ts';
import type { Point } from './paths.ts';
import type { FullFit } from './typical-fit.ts';

type MeasuredPart = 'Chest' | 'Shoulders' | 'Sleeves' | 'Waist' | 'Hips' | 'Leg';

export interface DrawnGarment {
  /** drawn behind the body, such as a hood */
  back?: string;
  /** drawn over all other clothes, such as the toe of a shoe */
  front?: string;
  /** outlines of the pieces of cloth */
  cloth: string[];
  /** collars, pockets, folds: whatever lies on the cloth */
  details: string;
  /** where a note about a measurement points to */
  notes: Partial<Record<MeasuredPart, [number, number]>>;
}

export interface GarmentInput {
  item: Pick<Item, 'type' | 'art'>;
  fit: FullFit;
  body: FullBody;
  marks: Landmarks;
  colour: string;
  /** worn unbuttoned, so what is under it can be seen */
  isOpen: boolean;
}

export interface Shades {
  base: string;
  dark: string;
  light: string;
  button: string;
}
export const makeShades = (colour: string): Shades => ({
  base: colour,
  dark: shadeColour(colour, -0.14),
  light: shadeColour(colour, 0.07),
  button: lightness(colour) > 0.6 ? '#f3efe5' : shadeColour(colour, -0.5),
});

/** Sleeves and legs up to this many centimetres count as short. */
const LONGEST_SHORT = 40;
export const isShortLimb = (length: number) => length <= LONGEST_SHORT;

/** A garment is never drawn narrower than the body that is in it. */
export const stretchTo = (bodyHalf: number, garment: number, body: number) =>
  bodyHalf * Math.max(0.985, garment / body);

export const dropCorners = (points: Point[]): Point[] => points.map(([x, y]) => [x, y]);
