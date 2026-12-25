// The change itself, in one step that can be undone. Every garment has been chosen by now. Uses the same steps as the buttons on the screens.

import { dayOf } from '../../../../shared/day/day.ts';
import { dressy, OCC, OCCASIONS, slot, styleIn } from '../../../../shared/logic.ts';
import type { Deed, Fits } from '../../../../shared/orders.ts';
import type { ChatDone, Item, Occasion } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { id, type Store } from '../../../core/store.ts';
import { nameDeed } from './name-deed.ts';

type DeedOf<Kind extends Deed['do']> = Extract<Deed, { do: Kind }>;
export type Change = Exclude<Deed, { do: 'with' }>;

const NOT_WASHING = { washAt: undefined, washMin: undefined, load: undefined };

export function carryOut({ store }: Dresser, deed: Change, ids: string[]): Omit<ChatDone, 'at'> {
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
      day.save({ ...item, status: 'ready', wears: 0, ...NOT_WASHING });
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
const drawable = (item: Item): Item => ({
  id: item.id,
  type: item.type,
  name: item.name,
  brand: item.brand,
  colour: item.colour,
  hex: item.hex,
  pattern: item.pattern,
  texture: item.texture,
  size: item.size,
  photos: item.photos,
  ...(item.art && { art: item.art }),
  comp: [],
  tags: [],
  src: {},
  status: 'ready',
  wears: 0,
  total: 0,
  created: item.created,
  updated: item.updated,
});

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
function tagsAfter(tags: string[], { fits, tag, untag }: DeedOf<'set'>): string[] {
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
