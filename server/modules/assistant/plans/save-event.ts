// Making and changing an event such as a dinner, and choosing the outfit for it, for a model and by rules.
import {
  answer,
  asStyle,
  availFor,
  ctxOf,
  DAY,
  type Outfit,
  pieces,
  slot,
  upcoming,
  upper,
} from '../../../../shared/logic.ts';
import type { Item, Occasion, Plan, Slot, State } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail, id } from '../../../core/store.ts';
import { withoutUnset } from './without-unset.ts';

/** What is asked for. Without `id` it is a new event, with it only what is given changes. */
export interface EventChange {
  id?: string;
  title?: string;
  occ?: Occasion;
  at?: number;
  place?: string;
  /** The pieces to wear. */
  ids?: string[];
  /** What must not be worn: ids, or kinds of garment. */
  not?: string[];
  /** Take the next best outfit. */
  another?: boolean;
}
export interface SavedEvent {
  plan: Plan;
  /** The outfit. Empty when nothing in the wardrobe is suitable. */
  items: Item[];
  toWash: { item: Item; by: number }[];
  /** What the rules changed about the outfit that was asked for. */
  fixes: string[];
}

export function saveEvent(dresser: Dresser, change: EventChange): SavedEvent {
  const { store } = dresser;
  const before = change.id ? store.need('plan', change.id) : null;
  const plan = planAfter(before, change);
  let fixes: string[] = [];
  if (change.ids?.length || change.not?.length) {
    const chosen = chooseOutfit(store.state('owner'), plan, change);
    plan.ids = chosen.ids ?? plan.ids;
    fixes = chosen.fixes;
  }
  store.change(() => store.put('plan', withoutUnset(plan)));
  return { ...outfitNow(store.state('owner'), plan), fixes };
}

function planAfter(before: Plan | null, change: EventChange): Plan {
  const plan: Plan = {
    ...(before ?? { id: id('p'), source: 'you' as const, title: '', occ: asStyle(null), at: 0 }),
    ...(change.title && { title: change.title.slice(0, 80) }),
    ...(change.occ && { occ: change.occ }),
    ...(change.at && { at: change.at }),
    ...(change.place && { place: change.place.slice(0, 80) }),
  };
  if (!plan.title || !plan.at) {
    throw new Fail(400, 'invalid', 'An event needs a name and a time.');
  }
  const hasNewStyle = change.occ && before && change.occ !== before.occ;
  if (hasNewStyle || change.another) {
    delete plan.ids;
    plan.skip = change.another ? ((before?.skip ?? 0) + 1) % 50 : undefined;
  }
  return plan;
}

/** The outfit as it is now, and what of it has to be washed first. */
function outfitNow(state: State, plan: Plan): Omit<SavedEvent, 'fixes'> {
  const daysAhead = Math.max(14, Math.ceil((plan.at - state.now) / DAY) + 1);
  const planned = upcoming(state, daysAhead).find(one => one.plan.id === plan.id);
  const items = planned?.pick ? pieces(planned.pick.o) : [];
  const availabilityOf = availFor(state, plan.at, plan.id);
  return {
    plan: state.plans.find(one => one.id === plan.id) ?? plan,
    items,
    toWash: items.flatMap(item => {
      const available = availabilityOf(item);
      return available.k === 'wash' ? [{ item, by: available.by! }] : [];
    }),
  };
}

/* ---------- the outfit that was asked for ---------- */
/** Keeps what can be worn of the outfit that was asked for, and fills the rest. No ids when that is not possible. */
function chooseOutfit(
  state: State,
  plan: Plan,
  change: EventChange,
): { ids?: string[]; fixes: string[] } {
  const isLeftOut = (item: Item) =>
    !!change.not?.includes(item.id) || !!change.not?.includes(item.type);
  const availabilityOf = availFor(state, plan.at, plan.id);
  const wanted = wantedOutfit(state, plan, change);
  const refused = pieces(wanted).filter(item => isLeftOut(item) || availabilityOf(item).k === 'no');
  const answered = answer(
    state.items.filter(item => !isLeftOut(item)),
    ctxOf(state, plan.occ, Math.max(plan.at, state.now), plan),
    { lock: lockedPieces(wanted, refused), n: 1, avail: availabilityOf },
  );
  const outfit = answered.ready[0] ?? answered.wash?.outfit;
  if (!change.ids) {
    return { ids: outfit?.ids, fixes: [] };
  }
  if (!outfit) {
    return { fixes: ['That outfit is not possible, the app chose another one'] };
  }
  const replaced = refused.map(item => {
    const reason = isLeftOut(item) ? 'was to stay at home' : 'is not at home or not clean in time';
    const instead = outfit.o[slot(item)];
    return `${item.name} ${reason}${instead ? `, ${instead.name} instead` : ''}`;
  });
  const refusedSlots = new Set(refused.map(slot));
  const added = pieces(outfit.o)
    .filter(item => !change.ids!.includes(item.id) && !refusedSlots.has(slot(item)))
    .map(item => `${item.name} was added`);
  return { ids: outfit.ids, fixes: [...replaced, ...added] };
}

/** What was asked for, or else what is planned already. */
function wantedOutfit(state: State, plan: Plan, change: EventChange): Outfit {
  const planned = () => upcoming(state, 60).find(one => one.plan.id === plan.id)?.pick?.ids;
  const ids = change.ids ?? plan.ids ?? planned() ?? [];
  const outfit: Outfit = {};
  for (const wantedId of ids) {
    const item = state.items.find(one => one.id === wantedId);
    if (item) {
      outfit[slot(item)] = item;
    }
  }
  return outfit;
}

type LockedPieces = Partial<Record<Slot, Item | null>>;
/** What stays as it was asked for. Null keeps a place on the body empty. */
function lockedPieces(wanted: Outfit, refused: Item[]): LockedPieces {
  const locked: LockedPieces = {};
  for (const item of pieces(wanted)) {
    if (!refused.includes(item)) {
      locked[slot(item)] = item;
    }
  }
  for (const layer of ['mid', 'outer', 'extra'] as const) {
    if (upper(wanted) && !wanted[layer]) {
      locked[layer] = null;
    }
  }
  if (wanted.full && locked.full) {
    locked.top = null;
    locked.bottom = null;
  } else if (wanted.top || wanted.bottom) {
    locked.full = null;
  }
  return locked;
}
