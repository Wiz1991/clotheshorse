// Everything that is coming up, worked out in the order it happens, so each thing knows what the ones before it leave in the laundry.
import { availability } from '../laundry/where.ts';
import { resting } from '../outfits/outfit.ts';
import { DAY, HOUR } from '../time.ts';
import type { Item, State } from '../types.ts';
import { planOutfit } from './plan-outfit.ts';
import { type Planned, passTrips, soiledBy, type Timeline, usesToday } from './uses.ts';

function buildTimeline(state: State, days: number): Timeline {
  const timeline: Timeline = {
    state,
    days,
    planned: [],
    uses: usesToday(state),
    shown: [],
    isRefused: resting(state),
    started: new Set((state.day ?? []).map(outing => outing.planId)),
    tripsAhead: state.trips
      .filter(
        trip =>
          trip.state !== 'done' &&
          (trip.state === 'away' || trip.from + trip.days * DAY > state.now),
      )
      .sort((one, other) => one.from - other.from),
  };
  const plans = state.plans
    .filter(
      plan => !plan.hidden && plan.at > state.now - 3 * HOUR && plan.at < state.now + days * DAY,
    )
    .sort((one, other) => one.at - other.at);
  for (const plan of plans) {
    timeline.planned.push(planOutfit(timeline, plan));
  }
  return timeline;
}

const known = new WeakMap<State, Timeline>();
/** The menu, the screens and the wash list all ask about the same state: once is enough. A shorter span is the start of a longer one. */
function timelineOf(state: State, days = 14): Timeline {
  let timeline = known.get(state);
  if (!timeline || timeline.days < days) {
    timeline = buildTimeline(state, Math.max(14, days));
    known.set(state, timeline);
  }
  return timeline;
}
/** Outfits for upcoming plans, in order, without repeating the visible top, and which items must be kept back for them. */
export const upcoming = (state: State, days = 14): Planned[] =>
  timelineOf(state, days).planned.filter(({ plan }) => plan.at < state.now + days * DAY);

/** What is in the laundry by a given time because something before it wears it. `self`: the plan or trip that asks. */
export function usedBy(state: State, at: number, self?: string) {
  const timeline = timelineOf(state);
  passTrips(timeline, at);
  return soiledBy(timeline.uses, at, self);
}
/** Can a piece be worn then? Counts everything before it, not only where the piece is today. */
export function availFor(state: State, at: number, self?: string) {
  const used = usedBy(state, at, self);
  return (item: Item) => availability(item, at, state.now, state.settings, used.get(item.id)?.end);
}
