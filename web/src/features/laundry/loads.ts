// The pile, the loads that wait, what is in the machine, and by when something has to be washed. Laundry, Today and the wall show the same.
import {
  availability,
  DAY,
  isWorn,
  type LoadKey,
  loadOf,
  type Planned,
  washOn,
  washTasks,
  where,
} from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { drying, type Wash, washes } from '../../../../shared/washing.ts';
import type { useApp } from '../../lib/store.tsx';
import { findCurrentTrip } from '../planning/current-trip.ts';

const PLAN_DAYS = 10;

export interface Due {
  by: number;
  for: string;
}
export interface Load {
  w: Wash;
  due?: Due;
}
export interface Run {
  id: string;
  items: Item[];
  w: Wash;
  name: string;
  k: 'washing' | 'drying';
  /** The machine is done and nobody has emptied it. */
  full: boolean;
}
export interface WashJob {
  items: Item[];
  /** What is in the basket and belongs in the same load. */
  more: Item[];
  by: number;
  title: string;
  at: number;
  link: string;
  must: boolean;
}

/** Nobody runs a machine for one shirt: the rest of that load in the basket goes with it. */
export function findLoadMates(all: Item[], items: Item[]): Item[] {
  const loads = new Set<LoadKey>(items.map(loadOf));
  const ids = new Set(items.map(item => item.id));
  if (loads.has('clean')) {
    return [];
  }
  return all.filter(
    item => item.status === 'basket' && !ids.has(item.id) && loads.has(loadOf(item)),
  );
}

/** Deadlines from plans and trips, one per machine: a white shirt and black jeans are two jobs. Each piece appears once, for the first thing that needs it. */
export function listWashJobs(state: State, coming: Planned[], within: number): WashJob[] {
  const packed = findCurrentTrip(state)?.packed;
  // away: what hangs at home cannot be washed
  const isHere = (item: Item) => !packed || packed.includes(item.id);
  const here = state.items.filter(isHere);
  const taken = new Set<string>();
  const isFree = (item: Item) => !taken.has(item.id);
  const jobs: WashJob[] = [];
  const tasks = washTasks(state, PLAN_DAYS, coming).filter(task => task.by <= state.now + within);
  for (const task of tasks) {
    for (const load of new Set(task.items.map(loadOf))) {
      const items = task.items.filter(
        item => loadOf(item) === load && item.status === 'basket' && isFree(item) && isHere(item),
      );
      if (!items.length) {
        continue;
      }
      const more = findLoadMates(here, items).filter(isFree);
      for (const item of [...items, ...more]) {
        taken.add(item.id);
      }
      jobs.push({ ...task, items, more });
    }
  }
  return jobs;
}

/** Everything on the worn pile, last worn first. What is being worn right now is not on it. */
export function listWornPile(state: State): Item[] {
  const outings = state.day.filter(outing => !outing.end);
  const wornNow = new Set(outings.flatMap(outing => outing.ids.filter(id => !outing.did[id])));
  return state.items
    .filter(item => isWorn(item, state.now, state.settings) && !wornNow.has(item.id))
    .sort((one, other) => (other.last ?? 0) - (one.last ?? 0));
}

type Act = ReturnType<typeof useApp>['act'];

/** What is wiped clean needs no machine and is done at once. */
export function startLoad(act: Act, load: Pick<Wash, 'k' | 'items' | 'set'>, minutesAgo = 0) {
  const ids = load.items.map(item => item.id);
  if (load.k === 'wipe') {
    return act('POST', '/api/laundry/dry', { ids }, 'Clean');
  }
  const minutes = load.set?.programme.minutes;
  return act(
    'POST',
    '/api/laundry/start',
    { ids, ...(minutesAgo && { minutesAgo }), ...(minutes && { minutes }) },
    load.k === 'clean' ? 'At the cleaner' : 'Washing',
  );
}

/** By when each piece has to be in the machine. The cleaner needs days and the machine hours, so every piece has its own deadline. */
export function findDeadlines(
  state: State,
  coming: Planned[],
  within = PLAN_DAYS * DAY,
): Map<string, Due> {
  const { now, settings } = state;
  const end = now + within;
  const isInTime = (by: number) =>
    by < end || (washOn(by, now, settings.washDays) ?? Infinity) < end;
  const deadlines = new Map<string, Due>();
  for (const task of washTasks(state, PLAN_DAYS, coming)) {
    for (const item of task.items) {
      const by = availability(item, task.at, now, settings).by ?? task.by;
      if (!deadlines.has(item.id) && isInTime(by)) {
        deadlines.set(item.id, { by, for: task.title });
      }
    }
  }
  return deadlines;
}

const compareDeadlines = (one?: Due, other?: Due) => {
  const by = one?.by ?? Infinity;
  const otherBy = other?.by ?? Infinity;
  return by === otherBy ? 0 : by - otherBy;
};

const isInBasket = (item: Item, state: State) =>
  where(item, state.now, state.settings).k === 'basket';

/** What is in the laundry, sorted into washes for this machine, the urgent one first. */
export function sortIntoLoads(
  state: State,
  deadlines: Map<string, Due>,
  items = state.items.filter(item => isInBasket(item, state)),
): Load[] {
  const urgentFirst = [...items].sort((one, other) =>
    compareDeadlines(deadlines.get(one.id), deadlines.get(other.id)),
  );
  const findFirstDeadline = (wash: Wash) =>
    wash.items
      .map(item => deadlines.get(item.id))
      .filter(due => !!due)
      .sort(compareDeadlines)[0];
  return washes(urgentFirst, state.machine, state.settings)
    .map(wash => ({ w: wash, due: findFirstDeadline(wash) }))
    .sort(
      (one, other) =>
        compareDeadlines(one.due, other.due) || other.w.items.length - one.w.items.length,
    );
}

/** What is in the machine and what is drying, one entry for each wash, the oldest first. */
export function listRuns(state: State, now = state.now): Run[] {
  const getPlace = (item: Item) => where(item, now, state.settings).k;
  const wet = state.items.filter(item => ['washing', 'drying'].includes(getPlace(item)));
  const groups = Map.groupBy(wet, item => item.load ?? String(item.washAt));
  return [...groups]
    .sort(([, [one]], [, [other]]) => one.washAt! - other.washAt!)
    .map(([id, items]) => {
      const isWashing = items.some(item => getPlace(item) === 'washing');
      return {
        id,
        items,
        ...describeRun(state, items),
        k: isWashing ? 'washing' : 'drying',
        full: !isWashing && !state.emptied?.includes(id),
      };
    });
}

/** Pieces that would not have been sorted together were washed together all the same. */
function describeRun(state: State, items: Item[]): Pick<Run, 'w' | 'name'> {
  const sorted = washes(items, state.machine, state.settings);
  const [first] = sorted;
  if (sorted.length > 1) {
    return { w: { ...first, items, ...drying(items, state.settings) }, name: 'Mixed' };
  }
  return { w: first, name: first.name.replace(/ \d+$/, '') };
}
