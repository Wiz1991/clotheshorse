// What goes in the suitcase of a trip, what is in it already, and what still has to be washed for it.
import { availFor, basicText, cap, pack } from '../../../../shared/logic.ts';
import type { Item, State, Trip } from '../../../../shared/types.ts';
import { type Wash, washes } from '../../../../shared/washing.ts';

export interface Basic {
  what: string;
  name: string;
  n: number;
}
export interface Suitcase {
  packing: ReturnType<typeof pack>;
  /** what is worn on the days, and after that what was added by hand */
  items: Item[];
  basics: Basic[];
  addedIds: Set<string>;
  /** garments and basics that were ticked */
  tickedIds: Set<string>;
  tickedCount: number;
  totalCount: number;
  /** not clean in time, and not ticked either */
  notReady: Item[];
  /** the first to start stands first */
  loads: { wash: Wash; by: number }[];
}

export const getTripStage = (trip: Trip) => trip.state ?? 'planned';

/** Basics are ticked under their own names, so they never touch the wardrobe. */
export const getBasicId = (what: string) => 'basic:' + what;

function listLoads(state: State, packing: Suitcase['packing']) {
  const deadlines = new Map(packing.wash.map(need => [need.i.id, need.by]));
  const items = packing.wash.map(need => need.i);
  return washes(items, state.machine, state.settings)
    .map(wash => ({ wash, by: Math.min(...wash.items.map(item => deadlines.get(item.id)!)) }))
    .sort((one, other) => one.by - other.by);
}

/** Everything the packing screen and the trip row count. */
export function fillSuitcase(state: State, trip: Trip): Suitcase {
  const packing = pack(state, trip);
  const getAvailability = availFor(state, trip.from, trip.id);
  const listedIds = new Set(packing.list.map(item => item.id));
  const tickedIds = new Set(trip.packed);
  const added = trip.packed
    .filter(id => !listedIds.has(id))
    .flatMap(id => state.items.filter(item => item.id === id));
  const items = [...packing.list, ...added];
  const basics = [
    ...packing.basics.map(basic => ({ ...basic, name: cap(basicText(basic)) })),
    { what: 'Toiletries', name: 'Toiletries', n: 1 },
  ];
  const isPlanned = getTripStage(trip) === 'planned';
  const isMissing = (item: Item) => !tickedIds.has(item.id) && getAvailability(item).k === 'no';
  return {
    packing,
    items,
    basics,
    addedIds: new Set(added.map(item => item.id)),
    tickedIds,
    tickedCount:
      items.filter(item => tickedIds.has(item.id)).length +
      basics.filter(basic => tickedIds.has(getBasicId(basic.what))).length,
    totalCount: items.length + basics.length,
    notReady: isPlanned ? packing.list.filter(isMissing) : [],
    loads: isPlanned ? listLoads(state, packing) : [],
  };
}
