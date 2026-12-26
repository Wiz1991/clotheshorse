// Doing things to garments because somebody said so: which ones are meant, asking when that is not certain, and the change itself in one step that can be undone. Everything the model wants done comes through here, so it cannot guess.

import { namesUnkept } from '../../../shared/clothes/garment-words.ts';
import { itemFrom } from '../../../shared/clothes/item-from.ts';
import { dayOf } from '../../../shared/day/day.ts';
import { find } from '../../../shared/find.ts';
import { dressy, OCC, OCCASIONS, slot, styleIn } from '../../../shared/logic.ts';
import type { ChatPart, Item, State } from '../../../shared/types.ts';
import { type ChatDone, type Occasion } from '../../../shared/types.ts';
import { withStain } from '../../../shared/washing.ts';
import type { Dresser } from '../../core/context.ts';
import { id, type Store } from '../../core/store.ts';
import { type Choice, chooseGarment, type Piece } from './deeds/choose-garment.ts';
import type { Deed } from './deeds/deed.ts';
import { type DeedOf, type Fits } from './deeds/deed.ts';
import { type Look, looksWith } from './deeds/looks-with.ts';
import { nameDeed } from './deeds/name-deed.ts';
import { state, type Turn } from './turn.ts';

// The change itself, in one step that can be undone. Every garment has been chosen by now. Uses the same steps as the buttons on the screens.

type Change = Exclude<Deed, { do: 'with' }>;

const NOT_WASHING = { washAt: undefined, washMin: undefined, load: undefined };

function carryOut({ store }: Dresser, deed: Change, ids: string[]): Omit<ChatDone, 'at'> {
  const text = nameDeed(deed);
  const items = ids.map(itemId => store.need('item', itemId));
  const { undo, data: shown } = store.change(() => change(store, deed, items), text);
  return {
    id: id('e'),
    text,
    undo,
    ...(deed.do === 'delete' ? { was: items.map(drawable) } : { ids: shown }),
  };
}
/** Gives the ids to show under the answer. */
function change(store: Store, deed: Change, items: Item[]): string[] {
  const ids = items.map(item => item.id);
  switch (deed.do) {
    case 'wear':
      return deed.home ? wearAtHome(store, deed, items) : wearOutside(store, deed, items);
    case 'put':
      put(store, deed, ids);
      break;
    case 'away':
      putAway(store, deed, items);
      break;
    case 'delete':
      remove(store, ids);
      break;
    case 'set':
      changeFacts(store, deed, items);
      break;
  }
  return ids;
}

/* ---------- wearing ---------- */
/** Top and bottom, or a dress: they said the whole outfit. Anything less joins what is on. */
function isWholeOutfit(items: Item[]) {
  const slots = new Set(items.map(slot));
  return slots.has('full') || (slots.has('bottom') && (slots.has('top') || slots.has('mid')));
}
function wearAtHome(store: Store, deed: DeedOf<'wear'>, items: Item[]): string[] {
  const day = dayOf(store);
  const ids = items.map(item => item.id);
  if (isWholeOutfit(items) && !deed.more) {
    day.home(ids);
  } else {
    ids.forEach(itemId => day.addHome(itemId));
  }
  return day.today().findLast(outing => outing.home && !outing.end)?.ids ?? ids;
}
const MOST_WORN = 12;
function wearOutside(store: Store, deed: DeedOf<'wear'>, items: Item[]): string[] {
  const day = dayOf(store);
  const now = day.current(day.today());
  const joins = now && (deed.more || !isWholeOutfit(items));
  const worn = joins ? now.ids.flatMap(itemId => store.get('item', itemId) ?? []) : [];
  const ids = [...worn.filter(item => !isReplaced(item, items)), ...items]
    .map(item => item.id)
    .slice(0, MOST_WORN);
  if (now && ids.length > items.length) {
    day.change(ids);
  } else {
    const style = deed.style as Occasion;
    day.wear(ids, OCCASIONS.includes(style) ? style : nearestStyle(items));
  }
  return ids;
}
/** Something new takes the place of the same kind, and a dress that of top and bottom. */
function isReplaced(worn: Item, added: Item[]): boolean {
  const slots = new Set(added.map(slot));
  const place = slot(worn);
  if (place === 'full') {
    return slots.has('full') || slots.has('top') || slots.has('bottom');
  }
  return slots.has(place) || (slots.has('full') && (place === 'top' || place === 'bottom'));
}
/** The style that is nearest to how dressy these are, when nobody said one. */
function nearestStyle(items: Item[]): Occasion {
  if (items.some(item => item.sport)) {
    return OCCASIONS.find(style => OCC[style].f < 1.5) ?? OCCASIONS[0];
  }
  const dressiness = items.reduce((sum, item) => sum + dressy(item), 0) / Math.max(1, items.length);
  const distance = (style: Occasion) => Math.abs(OCC[style].f - dressiness);
  return [...OCCASIONS].sort((one, other) => distance(one) - distance(other))[0];
}

/* ---------- where it goes ---------- */
function put(store: Store, { to }: DeedOf<'put'>, ids: string[]) {
  const day = dayOf(store);
  for (const itemId of ids) {
    if (to === 'clean') {
      const item = store.need('item', itemId);
      day.save({ ...item, status: 'ready', wears: 0, tags: withStain(item.tags), ...NOT_WASHING });
    } else {
      day.piece(itemId, to);
    }
  }
}
function putAway(store: Store, { to }: DeedOf<'away'>, items: Item[]) {
  const day = dayOf(store);
  for (const item of items) {
    day.save({ ...day.settle(item), status: to, ...NOT_WASHING });
  }
}
function remove(store: Store, ids: string[]) {
  for (const itemId of ids) {
    store.del('item', itemId);
  }
  dayOf(store).forget(new Set(ids));
}
/** Enough of a garment to draw it after it is gone. */
const drawable = (item: Item): Item => {
  const { id, type, name, brand, colour, hex, pattern, texture, size, photos, art } = item;
  const { created, updated } = item;
  const look = { id, type, name, brand, colour, hex, pattern, texture, size, photos };
  return itemFrom({ ...look, ...(art && { art }), created, updated });
};

/* ---------- what is known about it ---------- */
function changeFacts(store: Store, deed: DeedOf<'set'>, items: Item[]) {
  const day = dayOf(store);
  const style = deed.style && styleIn(deed.style);
  for (const item of items) {
    day.save({
      ...day.settle(item),
      tags: tagsAfter(item.tags, deed),
      ...(deed.home !== undefined && { home: deed.home || undefined }),
      ...(deed.name && { name: deed.name.slice(0, 120) }),
      ...(deed.size && { size: deed.size.slice(0, 40) }),
      // what the person says is not overwritten by the next picture
      src: {
        ...item.src,
        ...(deed.name && { name: 'you' as const }),
        ...(deed.size && { size: 'you' as const }),
        ...(deed.look && { look: 'you' as const }),
        ...(style && { styles: 'you' as const }),
      },
      ...(deed.look && { look: deed.look.slice(0, 300) }),
      ...((deed.call || deed.uncall) && { calls: callsAfter(item.calls, deed) }),
      ...(style && { styles: [style] }),
      ...(deed.note && {
        notes: [item.notes, deed.note].filter(Boolean).join('\n').slice(0, 1000),
      }),
    });
  }
}
const FIT_TAGS: Record<Fits, string | null> = {
  good: null,
  snug: 'snug',
  small: 'too small',
  loose: 'loose',
  big: 'too big',
};
/** How it fits is a tag too, and there is only one of those. */
function tagsAfter(before: string[], { fits, tag, untag, stain }: DeedOf<'set'>): string[] {
  const tags = stain ? withStain(before, stain === 'none' ? null : stain) : before;
  const replaced: (string | null)[] = fits ? Object.values(FIT_TAGS) : [];
  const kept = tags.filter(known => !replaced.includes(known) && known !== untag);
  const fitTag = fits && FIT_TAGS[fits];
  if (fitTag) {
    kept.push(fitTag);
  }
  if (tag && !kept.includes(tag)) {
    kept.push(tag);
  }
  return kept.slice(0, 30);
}
const MOST_CALLS = 12;
/** What they call it from now on, the newest last. The same name is kept once. */
function callsAfter(calls: string[] = [], { call, uncall }: DeedOf<'set'>): string[] {
  const name = call?.replace(/\s+/g, ' ').trim().slice(0, 60);
  const gone = [name, uncall?.trim()].map(word => word?.toLowerCase());
  const others = calls.filter(known => !gone.includes(known.toLowerCase()));
  return [...others, ...(name ? [name] : [])].slice(-MOST_CALLS);
}

export type Outcome =
  | { did: string; items: Item[]; looks?: Look[] }
  | {
      /** How many pictures there are to choose from. */
      asked: number;
    }
  | { missing: string[] }
  | {
      /** Nothing but socks and underwear, which are not kept here. */
      unkept: true;
    };

/** Does it when every garment is certain. Otherwise nothing happens yet: the candidates are shown as pictures, or it is said which one is not there. */
export function propose(turn: Turn, wanted: Deed, said: Piece[]): Outcome {
  const pieces = said.filter(piece => !namesUnkept(piece.words));
  if (said.length && !pieces.length) {
    return { unkept: true };
  }
  const now = state(turn);
  const deed = withPlace(turn, now, wanted, pieces);
  const chosen = pieces.map(piece => ({
    words: piece.words,
    choice: chooseGarment(now, piece, deed, turn.about),
  }));
  const missing = chosen.filter(({ choice }) => !choice).map(({ words }) => words);
  if (missing.length || !pieces.length) {
    return { missing };
  }
  const groups = chosen.map(({ words, choice }) => ({ words, choice: choice! }));
  const certain = groups.flatMap(({ choice }) => ('id' in choice ? [choice.id] : []));
  return certain.length === groups.length
    ? doIt(turn, now, deed, [...new Set(certain)])
    : ask(turn, deed, groups);
}

function doIt(turn: Turn, now: State, deed: Deed, ids: string[]): Outcome {
  const items = ids.map(itemId => now.items.find(item => item.id === itemId)!);
  if (deed.do === 'with') {
    const looks = looksWith(now, items[0], deed.style);
    if (looks.length) {
      turn.card({ kind: 'looks', id: id('l'), looks });
    }
    return { did: 'Shown', items, looks };
  }
  turn.done(carryOut(turn.r, deed, ids));
  return { did: nameDeed(deed), items };
}

function ask(turn: Turn, deed: Deed, groups: { words: string; choice: Choice }[]): Outcome {
  turn.ask(
    {
      id: id('q'),
      text: nameDeed(deed),
      state: 'open',
      groups: groups.map(({ words, choice }) =>
        'ids' in choice
          ? { words, ids: choice.ids }
          : { words, ids: [choice.id], chosen: choice.id },
      ),
    },
    deed,
  );
  const candidates = groups.flatMap(({ choice }) => ('ids' in choice ? choice.ids : []));
  return { asked: candidates.length };
}

/** What a tap on the last picture leads to, as a part of the answer. */
export function fulfil(dresser: Dresser, deed: Deed, ids: string[]): ChatPart {
  if (deed.do === 'with') {
    const now = dresser.store.state('owner');
    const looks = looksWith(now, now.items.find(item => item.id === ids[0])!, deed.style);
    const cardId = id('l');
    return {
      type: 'data-card',
      id: 'data-card' + cardId,
      data: { kind: 'looks', id: cardId, looks },
    };
  }
  const done = carryOut(dresser, deed, ids);
  return { type: 'data-done', id: 'data-done' + done.id, data: { ...done, at: Date.now() } };
}

/* ---------- at home or out ---------- */
/** Nobody said where. At home is the usual thing; somebody who is out, on a trip, or names good clothes is not. */
function withPlace(turn: Turn, now: State, deed: Deed, pieces: Piece[]): Deed {
  if (deed.do !== 'wear' || deed.home !== undefined) {
    return deed;
  }
  const isAway = dayOf(turn.r.store).away();
  return { ...deed, home: !isAway && !now.wearing && looksLikeHome(now, pieces) };
}
const DRESSED_UP = 3.1;
/** What is worn at home stays for good, so in doubt it is not that. */
function looksLikeHome({ items, settings }: State, pieces: Piece[]): boolean {
  const likely = pieces.flatMap(piece => find(piece.words, items).hits[0]?.item ?? []);
  if (!likely.length || likely.some(item => item.home || settings.homeSet.includes(item.id))) {
    return true;
  }
  const dressiness = likely.reduce((sum, item) => sum + dressy(item), 0) / likely.length;
  return dressiness < DRESSED_UP;
}
