// The question an outfit answers: for which style, when, in what weather, and for whom.

import { OCC } from '../clothes/occasions.ts';
import { type Person } from '../stylist/person.ts';
import type { Occasion, Settings, WearLog, Weather } from '../types.ts';

export interface Ctx extends Weather {
  occ: Occasion;
  now: number;
  at?: number;
  warm?: number;
  likes?: Record<string, number>;
  log?: WearLog[];
  /** what is in the suitcase already */
  packed?: Set<string> | null;
  /** hand luggage: something new has to be worth its place */
  light?: boolean;
  again?: Set<string>;
  dryer?: boolean;
  dries?: Settings['dries'];
  person?: Person;
}

/** Clothing insulation wanted for a mostly outdoor, walking-pace day. `warm` is the personal offset learned from "cold / warm" taps. */
export const cloFor = (temp: number, warm = 0) =>
  Math.max(0.3, Math.min(2.2, 1.62 - temp * 0.056 + warm));

export const styleWanted = (context: Ctx) => OCC[context.occ] ?? OCC.casual;
