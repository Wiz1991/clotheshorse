// What a screen loads after every change.
import { DAY, wearingOf, withoutOldStain } from '../../../shared/logic.ts';
import type {
  Advice,
  Forecast,
  Item,
  Machine,
  Outing,
  Rates,
  Settings,
  State,
} from '../../../shared/types.ts';
import { boardOf } from './kept-board.ts';
import type { Store } from './store.ts';
import { isNoticeForTablet, itemForTablet, settingsForTablet } from './tablet-view.ts';

const PLANS_STAY_FOR = 2 * DAY;
const LOG_REACHES_BACK = 60 * DAY;

/** The lists that only the owner's own screens show. A tablet gets them empty. */
type OwnersLists = Pick<
  State,
  | 'outfits'
  | 'drafts'
  | 'deals'
  | 'watches'
  | 'flatlays'
  | 'tryons'
  | 'bodyPhotos'
  | 'integrations'
  | 'tablets'
>;
type ForRole = OwnersLists &
  Pick<State, 'items' | 'settings' | 'notices' | 'rates' | 'advice' | 'board'>;

export function stateOf(store: Store, role: State['role']): State {
  const unkept = new Set(store.unkept().map(item => item.id));
  const keptOnly = (ids: string[]) => withoutThese(ids, unkept);
  const now = Date.now();
  const stored = store.settings();
  const items = store.all('item').map(item => withoutOldStain(item, now, stored));
  const settings = { ...stored, homeSet: keptOnly(stored.homeSet) };
  const day = (store.kv<Outing[]>('day') ?? []).map(outing => ({
    ...outing,
    ids: keptOnly(outing.ids),
  }));
  const machine = store.kv<Machine>('machine');
  const dryer = store.kv<Machine>('dryer');
  return {
    rev: store.rev(),
    now,
    role,
    plans: store.all('plan').filter(plan => plan.at > now - PLANS_STAY_FOR),
    trips: store.all('trip'),
    skips: store.kv<Record<string, number[]>>('skips') ?? {},
    day,
    again: keptOnly(store.kv<string[]>('again') ?? []),
    emptied: store.kv<string[]>('emptied') ?? [],
    wearing: wearingOf(day),
    homeAt: store.kv<number>('homeAt'),
    log: store.log(now - LOG_REACHES_BACK),
    forecast: store.kv<Forecast>('forecast'),
    ...(machine && { machine }),
    ...(dryer && { dryer }),
    ...(role === 'owner'
      ? forOwner(store, items, settings, unkept)
      : forTablet(store, items, settings)),
  };
}

function forOwner(store: Store, items: Item[], settings: Settings, unkept: Set<string>): ForRole {
  const rates = store.kv<Rates>('rates');
  const advice = store.kv<Advice>('advice');
  const board = boardOf(store);
  const outfits = store.all('outfit').map(outfit => ({
    ...outfit,
    ids: withoutThese(outfit.ids, unkept),
  }));
  return {
    items,
    settings,
    notices: newestNotices(store),
    ...(rates && { rates }),
    ...(advice && { advice }),
    ...(board && { board }),
    outfits: outfits.sort(newestFirst),
    drafts: store.all('draft').sort(newestFirst),
    deals: store
      .all('deal')
      .filter(deal => deal.state !== 'hidden')
      .sort((a, b) => b.checked - a.checked),
    watches: store.all('watch'),
    flatlays: store.all('flatlay').filter(flatLay => !unkept.has(flatLay.itemId)),
    tryons: store.all('tryon').sort(newestFirst),
    bodyPhotos: store.all('bodyphoto'),
    integrations: store.all('integration'),
    tablets: store.all('tablet'),
  };
}

const forTablet = (store: Store, items: Item[], settings: Settings): ForRole => ({
  items: items.map(itemForTablet),
  settings: settingsForTablet(settings, items),
  notices: newestNotices(store).filter(isNoticeForTablet),
  outfits: [],
  drafts: [],
  deals: [],
  watches: [],
  flatlays: [],
  tryons: [],
  bodyPhotos: [],
  integrations: [],
  tablets: [],
});

const withoutThese = (ids: string[], left: Set<string>) =>
  left.size > 0 ? ids.filter(id => !left.has(id)) : ids;
const newestNotices = (store: Store) => store.all('notice').sort((a, b) => b.at - a.at);
const newestFirst = (a: { created: number }, b: { created: number }) => b.created - a.created;
