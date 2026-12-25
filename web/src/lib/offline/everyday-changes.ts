// What can be done without a connection: the things people do every day with clothes they own. Everything else needs the server.
import { comeHome } from '../../../../shared/day/come-home.ts';
import { type Day, dayOf } from '../../../../shared/day/day.ts';
import { emptyMachine, markClean, setBasket, startWash } from '../../../../shared/day/laundry.ts';
import { changeOutfit, saveOutfit } from '../../../../shared/day/outfits.ts';
import { withPatch } from '../../../../shared/day/patch.ts';
import { changeTrip } from '../../../../shared/day/trips.ts';
import { wearAtHome, wearOutfit } from '../../../../shared/day/wearing.ts';
import type { State } from '../../../../shared/types.ts';
import { StateStore } from './state-store.ts';

export type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** A change as it goes to the server. */
export interface SentChange {
  /** Sent twice, it still happens once. */
  key: string;
  at: number;
  method: Method;
  url: string;
  body?: unknown;
}

interface Tools {
  store: StateStore;
  day: Day;
  /** The last part of the address. */
  id: string;
}
// the bodies are the ones the screens send, and the routes on the server describe them
type Work = (tools: Tools, body: any) => unknown;

const EVERYDAY: Record<string, Work | undefined> = {
  'POST /api/wear': ({ day }, body) => wearOutfit(day, { occ: 'casual', ...body }),
  'POST /api/wear/cancel': ({ day }) => day.cancel(),
  'POST /api/piece': ({ day }, { id, to, outing }) => day.piece(id, to, outing),
  'POST /api/return': ({ store, day }, body) => comeHome(store, day, body ?? {}),
  'POST /api/home': ({ store, day }, body) => wearAtHome(store, day, body),
  'POST /api/laundry/basket': ({ store, day }, body) => setBasket(store, day, body),
  'POST /api/laundry/start': ({ store, day }, body) => startWash(store, day, body),
  'POST /api/laundry/empty': ({ store, day }, body) => emptyMachine(store, day, body),
  'POST /api/laundry/dry': ({ store, day }, body) => markClean(store, day, body),
  'PATCH /api/trips/:id': ({ store, day, id }, body) => changeTrip(store, day, id, body),
  'POST /api/plans': ({ store }, body) =>
    store.put('plan', withPatch({ ...body, id: store.newId('p'), source: 'you' }, {})),
  'PATCH /api/plans/:id': ({ store, id }, body) =>
    store.put('plan', withPatch(store.need('plan', id), body)),
  'POST /api/outfits': ({ store }, body) => saveOutfit(store, body),
  'PATCH /api/outfits/:id': ({ store, id }, body) => changeOutfit(store, id, body),
  'DELETE /api/outfits/:id': ({ store, id }) => store.del('outfit', id),
};

function findWork(method: Method, url: string): { work: Work; id: string } | undefined {
  const exact = EVERYDAY[`${method} ${url}`];
  if (exact) {
    return { work: exact, id: '' };
  }
  const [, folder, id] = /^(.+)\/([^/]+)$/.exec(url) ?? [];
  const work = EVERYDAY[`${method} ${folder}/:id`];
  return work && { work, id: decodeURIComponent(id) };
}

export const isEveryday = (method: Method, url: string) => !!findWork(method, url);

/** The state after a change, and what the server will answer to it. Throws a Fail when it can't be done. */
export function applyChange(state: State, change: SentChange): { state: State; data: unknown } {
  const { work, id } = findWork(change.method, change.url)!;
  const store = new StateStore(state, change);
  const data = work({ store, day: dayOf(store), id }, change.body);
  return { state: { ...store.state, now: Math.max(state.now, change.at) }, data };
}

/** The state after all of them. One that can't be done any more is left out; the server will say so. */
export function applyChanges(state: State, changes: SentChange[]): State {
  let after = state;
  // taking one back is left to the server
  for (const change of changes.filter(({ method, url }) => isEveryday(method, url))) {
    try {
      after = applyChange(after, change).state;
    } catch {
      // what it was about is gone
    }
  }
  return after;
}
