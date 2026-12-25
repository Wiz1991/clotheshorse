// Finds clothes in shops that look as if they belong to this wardrobe. It looks at pictures of what is worn most, decides what to look for, searches, reads the pages of the shops, and compares the pictures. It runs only when somebody asks for it.

import { DAY } from '../../../../shared/logic.ts';
import { profileInWords } from '../../../../shared/profile.ts';
import { person } from '../../../../shared/stylist.ts';
import { dayKey } from '../../../../shared/time.ts';
import type { Advice, Deal, Forecast, Item, Settings } from '../../../../shared/types.ts';
import { listOf } from '../../../../shared/words.ts';
import { ask, hasSearch, NOT_HERE } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { boardOf } from '../../../core/store/kept-board.ts';
import { Fail } from '../../../core/store.ts';
import { tidyUrl } from '../../imports/product/product-address.ts';
import { notify, unnotify } from '../../notifications/notifications.ts';

import { dropPicture, money } from '../product-page.ts';
import { type Candidate, type Checking, checkOffers } from './check-offers.ts';
import { type Comparison, comparePictures } from './compare-pictures.ts';
import { SEARCH_SHOPS, searchText } from './finds.prompt.ts';
import { SearchReply } from './finds.schema.ts';
import { FORGOTTEN, type Forgotten, lessonsFrom, refusedProducts } from './lessons.ts';
import { mostWorn, readStyle, type SeenStyle, wardrobeSheet } from './style-from-pictures.ts';
import { type Want, whatToLookFor } from './what-to-look-for.ts';

// The few that are worth showing, best first.

const MOST_FINDS = 5;
const MOST_ALIKE = 2;
const MOST_UNCONFIRMED = 2;

export interface Compared extends Candidate {
  /** Undefined when there was no picture to compare. */
  looks?: Comparison;
}

/** Turned down before counts against a piece, unless it looks as if it is theirs already. */
const isWorthShowing = ({ looks, isUnwanted }: Compared) =>
  looks?.verdict !== 'no' && (!isUnwanted || looks?.verdict === 'belongs');

const rank = ({ looks, isUnwanted, deal }: Compared) =>
  (looks?.verdict === 'belongs' ? 4 : 0) +
  (deal.verified ? 2 : 0) +
  (deal.was ? 1 : 0) -
  (isUnwanted ? 3 : 0);

/** At most five, two of a kind and two from one shop. Those without a confirmed price come last, and are two at most. */
export function chooseFinds(candidates: Compared[]): Compared[] {
  const count = new Map<string, number>();
  const hasRoom = (key: string, most: number) => (count.get(key) ?? 0) < most;
  const chosen: Compared[] = [];
  const isConfirmed = (candidate: Compared) => candidate.deal.priceConfirmed === true;
  const inOrder = candidates
    .filter(isWorthShowing)
    .sort((a, b) => +isConfirmed(b) - +isConfirmed(a) || rank(b) - rank(a));
  for (const candidate of inOrder) {
    const { deal } = candidate;
    const limits: [key: string, most: number][] = [
      ['all', MOST_FINDS],
      [`kind ${deal.item?.type}`, MOST_ALIKE],
      [`shop ${deal.shop}`, MOST_ALIKE],
      ...(isConfirmed(candidate) ? [] : [['unconfirmed', MOST_UNCONFIRMED] as [string, number]]),
    ];
    if (limits.every(([key, most]) => hasRoom(key, most))) {
      limits.forEach(([key]) => count.set(key, (count.get(key) ?? 0) + 1));
      chosen.push(candidate);
    }
  }
  return chosen;
}

export const RUNNING = 'deals:running';
const TURN = 'deals:turn';
const LAST_RUN = 'finds:last';
const STOPPED = 'finds:stopped';
const LINK = '#wardrobe-wanted';
const MOST_SEARCHES = 6;

interface LastRun {
  at: number;
  /** Missing when it was stopped or failed. */
  found?: number;
}
export const lastRun = (dresser: Dresser) => dresser.store.kv<LastRun>(LAST_RUN);

/* ---------- stopping ---------- */
class Stopped extends Error {}
/** Takes effect before the next step. What is already on its way to a service is paid for. */
export function stopFinding(dresser: Dresser) {
  dresser.store.setKv(STOPPED, Date.now());
  dresser.jobs.cancel('deals.run');
  unnotify(dresser, RUNNING);
}
const isStopped = (dresser: Dresser, askedAt: number) =>
  (dresser.store.kv<number>(STOPPED) ?? 0) >= askedAt;
const goOn = (dresser: Dresser, askedAt: number) => {
  if (isStopped(dresser, askedAt)) {
    throw new Stopped();
  }
};

/* ---------- the steps ---------- */
/** How the coming two weeks feel on average, once there is a forecast for more than two days. */
function comingWeather(dresser: Dresser): number | undefined {
  const hours = (dresser.store.kv<Forecast>('forecast')?.hours ?? []).slice(0, 14 * 24);
  return hours.length > 48
    ? hours.reduce((sum, hour) => sum + hour.feels, 0) / hours.length
    : undefined;
}

function decideWhatToLookFor(dresser: Dresser, items: Item[], settings: Settings, only?: string) {
  return whatToLookFor(items, settings, {
    turn: dresser.store.kv<number>(TURN) ?? 0,
    feels: comingWeather(dresser),
    only,
    looks: boardOf(dresser.store)?.looks,
    advice: dresser.store.kv<Advice>('advice') ?? undefined,
  });
}

async function searchShops(dresser: Dresser, text: string, country: string) {
  const listed = new Set<string>();
  const { offers } = await ask(dresser, {
    what: 'finds:search',
    model: 'think',
    system: SEARCH_SHOPS,
    text,
    schema: SearchReply,
    web: {
      maxUses: MOST_SEARCHES,
      country,
      listed: address => {
        if (URL.canParse(address)) {
          listed.add(tidyUrl(address));
        }
      },
    },
    maxTokens: 12_000,
  });
  return { offers, listed };
}

function knownAddresses(dresser: Dresser, items: Item[]): Set<string> {
  const { store } = dresser;
  const owned = items.flatMap(({ url }) => (url && URL.canParse(url) ? [tidyUrl(url)] : []));
  return new Set([
    ...store.all('deal').map(deal => deal.url),
    ...store.all('watch').map(watch => watch.url),
    ...owned,
  ]);
}

async function compareWithWardrobe(
  dresser: Dresser,
  sheet: Buffer | null,
  style: SeenStyle | null,
  candidates: Candidate[],
): Promise<Compared[]> {
  if (!sheet) {
    return candidates;
  }
  const pictures = new Map<Candidate, Buffer>();
  for (const candidate of candidates) {
    const { image } = candidate.deal;
    const picture = image && (await dresser.media.read(image).catch(() => null));
    if (picture) {
      pictures.set(candidate, picture);
    }
  }
  const words = style?.corrected ?? style?.summary;
  const { store } = dresser;
  const profile = profileInWords({
    items: store.all('item'),
    settings: store.settings(),
    advice: store.kv<Advice>('advice') ?? undefined,
  });
  const answers = await comparePictures(dresser, sheet, [...pictures.values()], words, profile);
  const order = [...pictures.keys()];
  return candidates.map(candidate => ({
    ...candidate,
    looks: answers[order.indexOf(candidate)],
  }));
}

/** Saves the chosen ones, the surest on top, and remembers every address so that nothing is shown twice. */
function keepFinds(dresser: Dresser, chosen: Compared[]): Deal[] {
  const { store } = dresser;
  const now = Date.now();
  const deals = chosen.map(({ deal, looks }, index) => ({
    ...deal,
    reasons: [...(looks?.reason ? [looks.reason] : []), ...(deal.reasons ?? [])].slice(0, 3),
    found: now - index,
    checked: now - index * 1000,
  }));
  chosen
    .flatMap(({ addresses }) => addresses)
    .forEach(address => store.firstTime(`deal:${address}`));
  if (deals.length) {
    store.change(() => deals.forEach(deal => store.put('deal', deal)));
  }
  return deals;
}

/* ---------- what the person is told ---------- */
const tell = (dresser: Dresser, title: string, body: string) =>
  notify(dresser, { key: 'deals', kind: 'deal', title, body, link: LINK });

async function tellResult(dresser: Dresser, deals: Deal[]) {
  if (!deals.length) {
    return tell(
      dresser,
      'No finds this time',
      'Nothing new in your size that goes with your clothes.',
    );
  }
  const now = Date.now();
  const names = deals.slice(0, 3).map(deal => `${deal.title}, ${money(deal.price, deal.currency)}`);
  await notify(
    dresser,
    {
      key: `deals:${dayKey(now)}`,
      kind: 'deal',
      title: deals.length === 1 ? 'One new find' : `${deals.length} new finds`,
      body: `${listOf(names)}.`,
      link: LINK,
      due: now + 7 * DAY,
    },
    { push: deals.some(deal => deal.verified) },
  );
  unnotify(dresser, 'deals');
}

/* ---------- a run ---------- */
/** The search is paid for by now, so whatever goes wrong from here on must not start it again. */
async function withoutPayingTwice<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw error instanceof Error ? Object.assign(error, { final: true }) : error;
  }
}

async function lookThroughShops(
  dresser: Dresser,
  wants: Want[],
  items: Item[],
  askedAt: number,
): Promise<Deal[]> {
  const { store } = dresser;
  const settings = store.settings();
  const earlier = store.all('deal');
  const lessons = lessonsFrom(earlier, store.kv<Forgotten>(FORGOTTEN) ?? {});
  const worn = mostWorn(items);
  const sheet = await wardrobeSheet(dresser, worn);
  const style = await readStyle(dresser, worn, sheet);
  goOn(dresser, askedAt);
  const text = searchText(wants, { settings, items, style, lessons });
  const { offers, listed } = await searchShops(dresser, text, settings.country);
  goOn(dresser, askedAt);
  const checking: Checking = {
    dresser,
    settings,
    items,
    who: person(items, settings),
    wants,
    lessons,
    refused: refusedProducts(earlier),
    listed,
    known: knownAddresses(dresser, items),
  };
  return withoutPayingTwice(async () => {
    const candidates = await checkOffers(checking, offers);
    let chosen: Compared[] = [];
    try {
      goOn(dresser, askedAt);
      const compared = await compareWithWardrobe(dresser, sheet, style, candidates);
      goOn(dresser, askedAt);
      chosen = chooseFinds(compared);
    } finally {
      const kept = new Set(chosen.map(({ deal }) => deal.id));
      candidates
        .filter(({ deal }) => !kept.has(deal.id))
        .forEach(({ deal }) => dropPicture(dresser, deal));
    }
    return keepFinds(dresser, chosen);
  });
}

interface FindOptions {
  /** The key of one idea, again-<item id>, or look-<look id>-<type>. */
  only?: string;
  /** When the person pressed Find. A second try keeps this moment, so a Stop after it still counts. */
  askedAt?: number;
}
/** Answers with how many finds there are. */
export async function findClothes(
  dresser: Dresser,
  { only, askedAt = Date.now() }: FindOptions = {},
) {
  const { store } = dresser;
  if (!hasSearch()) {
    throw new Fail(409, 'no_ai', NOT_HERE);
  }
  if (isStopped(dresser, askedAt)) {
    return 0;
  }
  const items = store.all('item').filter(item => item.status !== 'away');
  const wants = decideWhatToLookFor(dresser, items, store.settings(), only);
  if (!wants.length) {
    await tell(
      dresser,
      'Nothing to look for yet',
      'Add a few tops, bottoms and shoes first, so Komoda can see what is missing.',
    );
    return 0;
  }
  await notify(dresser, {
    key: RUNNING,
    kind: 'job',
    title: 'Looking through the shops',
    body: 'This takes a few minutes. You can leave this page.',
    link: LINK,
  });
  let found: number | undefined;
  try {
    const deals = await lookThroughShops(dresser, wants, items, askedAt);
    found = deals.length;
    store.setKv(TURN, (store.kv<number>(TURN) ?? 0) + 1);
    await tellResult(dresser, deals);
  } catch (error) {
    if (!isStopped(dresser, askedAt)) {
      throw error;
    }
  } finally {
    store.setKv(LAST_RUN, { at: askedAt, found } satisfies LastRun);
    unnotify(dresser, RUNNING);
  }
  return found ?? 0;
}
