// What a sentence about a trip or an event can say.
import type { Event } from '../clothes/occasions.ts';
import type { Occasion } from '../types.ts';
import type { Ref } from './dates.ts';

export interface Doing {
  event: Event;
  /** the style that asks for */
  occ: Occasion;
  what: string;
  /** on these days */
  on?: Ref[];
  /** or on so many of them */
  n?: number;
  all?: boolean;
}
export interface Said {
  /** it sounds like going away */
  trip: boolean;
  /** words that may be a town */
  place?: string;
  /** the morning it starts */
  from?: number;
  days?: number;
  /** the last day in their words, see endOf() */
  until?: string;
  /** so many days more, or fewer */
  longer?: number;
  doing: Doing[];
  /** no `on`: every day */
  sweat: { much: 0 | 1 | 2; on?: Ref[] }[];
  wash?: Ref[] | 'once' | 'never';
  bag?: 'hand' | 'any';
  /** what stays at home, in their words */
  not: string[];
  temp?: number;
  rain?: boolean;
  drop?: boolean;
  another?: boolean;
  /** the same as an event */
  occ: Occasion | null;
  at: number | null;
  /** a time of the day was said */
  clock: boolean;
  title: string;
  /** what was not understood */
  rest: string[];
}
