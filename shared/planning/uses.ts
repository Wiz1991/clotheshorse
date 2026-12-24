// What clothes are worn for before something else, and what that leaves in the laundry.
import { after } from '../clothes/cloth.ts';
import type { Answer } from '../outfits/answer.ts';
import { type Outfit, type Scored, wearingOf } from '../outfits/outfit.ts';
import { DAY, dayEnd, daysBetween } from '../time.ts';
import type { Item, Outing, Plan, State, Trip } from '../types.ts';
import { packOnce } from './packing.ts';

export interface Planned {
  plan: Plan;
  answer: Answer;
  pick: Scored | null;
  reserve: string[];
  /** its first choice went to an earlier plan */
  gave?: { item: Item; to: Plan };
  /** worn out by an earlier plan with no time to wash */
  clash?: { item: Item; with: Use };
  /** a plan earlier that day asks for the same thing, so the clothes stay on */
  same?: Plan;
  /** it falls inside a trip, so the outfit comes out of the suitcase */
  away?: { trip: Trip; day: number };
}
/** One time clothes are worn before something else: a plan, a trip, or what was put on today. `ids`: only what goes to the laundry after it, and that is where it is from `end` on. */
export interface Use {
  id: string;
  title: string;
  at: number;
  end: number;
  ids: string[];
}
export interface Timeline {
  state: State;
  days: number;
  planned: Planned[];
  uses: Use[];
  /** Which piece one sees was worn to which plan. */
  shown: { item: Item; plan: Plan }[];
  /** Outfits that were passed over too often. */
  isRefused: (outfit: Outfit) => boolean;
  /** Plans for which somebody is dressed already. */
  started: Set<string | undefined>;
  /** Trips that are not counted in `uses` yet, first one first. */
  tripsAhead: Trip[];
}

export const toLaundry = (items: Item[]) =>
  items.filter(item => after(item) === 'laundry').map(item => item.id);

/** What was put on today and not put away yet. A piece marked to wear again stays usable. */
export function usesToday(state: State): Use[] {
  const { wearing } = state;
  const outings: Pick<Outing, 'id' | 'planId' | 'at' | 'end' | 'ids' | 'did'>[] = [
    ...(state.day ?? []),
  ];
  if (wearing && !wearingOf(state.day ?? [])) {
    const { planId, since, ids } = wearing;
    outings.push({ id: 'now', planId, at: since, ids, did: {} });
  }
  return outings.map(({ id, planId, at, end, ids, did }) => ({
    id: planId ?? id,
    title: state.plans.find(plan => plan.id === planId)?.title ?? '',
    at,
    end: end ?? dayEnd(at),
    ids: toLaundry(
      state.items.filter(
        item => ids.includes(item.id) && !did[item.id] && !state.again?.includes(item.id),
      ),
    ),
  }));
}

/** What is in the laundry by `at` because something wore it, and the last thing that did. `self` does not count. */
export function soiledBy(uses: Use[], at: number, self?: string) {
  const last = new Map<string, Use>();
  for (const use of uses) {
    if (use.id === self || use.end > at) {
      continue;
    }
    for (const id of use.ids) {
      if ((last.get(id)?.end ?? 0) < use.end) {
        last.set(id, use);
      }
    }
  }
  return last;
}

/** Counts the trips that start before `at`. */
export function passTrips({ state, uses, tripsAhead }: Timeline, at: number) {
  while (tripsAhead.length && tripsAhead[0].from < at) {
    const trip = tripsAhead.shift()!;
    const packing = packOnce(state, trip, soiledBy(uses, trip.from, trip.id));
    const taken = new Set([...packing.list.map(item => item.id), ...trip.packed]);
    uses.push({
      id: trip.id,
      title: trip.place,
      at: trip.from,
      end: new Date(trip.from + (trip.days - 1) * DAY).setHours(17, 0, 0, 0),
      ids: toLaundry(state.items.filter(item => taken.has(item.id))),
    });
  }
}

/** The trip a moment falls in. On the last day you are home by the evening. */
export function tripAt(state: State, at: number): { trip: Trip; day: number } | null {
  for (const trip of state.trips) {
    const day = daysBetween(trip.from, at);
    const isAway = day < trip.days - 1 || new Date(at).getHours() < 17;
    if ((trip.state ?? 'planned') !== 'done' && at >= trip.from && day < trip.days && isAway) {
      return { trip, day };
    }
  }
  return null;
}
