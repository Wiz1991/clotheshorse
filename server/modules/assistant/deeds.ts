// Doing things to garments because somebody said so: which ones are meant, asking when that is not certain, and the change itself in one step that can be undone. The model and the rules both come through here, so neither can guess.

import { find } from '../../../shared/find.ts';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import {
  answer,
  availFor,
  ctxOf,
  dressy,
  loadOf,
  OCC,
  OCCASIONS,
  shortName,
  slot,
  styleIn,
  stylesOf,
} from '../../../shared/logic.ts';
import { type Deed, type Fits, type Order, POINTS } from '../../../shared/orders.ts';
import type { ChatCard, ChatDone, ChatPart, Item, Occasion, State } from '../../../shared/types.ts';
import { settingText, type Wash, washes } from '../../../shared/washing.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id } from '../../core/store.ts';
import { dayOf } from '../wardrobe/day.ts';
import { state, type Turn } from './turn.ts';

/** A garment as somebody said it, with the ids a model takes it for, best first. */
export interface Piece {
  words: string;
  ids?: string[];
}
export type Outcome =
  | { did: string; items: Item[]; looks?: Look[] }
  | { /** how many pictures there are to choose from */ asked: number }
  | { missing: string[] }
  | { /** nothing but socks and underwear, which are not kept here */ unkept: true };
export type Look = Extract<ChatCard, { kind: 'looks' }>['looks'][number];
/** Undo is one tap, but nobody checks what they believe is done. These are only done when it is certain which piece is meant. */
const heavy = (d: Deed) => d.do === 'delete' || (d.do === 'set' && !!d.home);
const MOST = 6;
const TAGS: Record<Fits, string | null> = {
  good: null,
  snug: 'snug',
  small: 'too small',
  loose: 'loose',
  big: 'too big',
};
/** What a card says under the garment. */
export const nameOf = (d: Deed): string =>
  d.do === 'wear'
    ? d.home
      ? 'At home'
      : 'Wearing'
    : d.do === 'put'
      ? {
          again: 'Wear again',
          worn: 'Worn',
          basket: 'Laundry',
          washing: 'Washing',
          clean: 'Clean',
        }[d.to]
      : d.do === 'away'
        ? { away: 'Lent or stored', repair: 'In repair', ready: 'Back' }[d.to]
        : d.do === 'delete'
          ? 'Deleted'
          : d.do === 'with'
            ? 'Outfits'
            : d.home
              ? 'Only at home'
              : d.fits
                ? {
                    good: 'Fits',
                    snug: 'Snug',
                    small: 'Too small',
                    loose: 'Loose',
                    big: 'Too big',
                  }[d.fits]
                : d.style && styleIn(d.style)
                  ? OCC[styleIn(d.style)!].label
                  : 'Saved';

/** One piece for sure, several that could be meant, or none. */
function which(
  s: State,
  p: Piece,
  d: Deed,
  about?: string,
): { id: string } | { ids: string[] } | null {
  const own = (x?: string) => s.items.some(i => i.id === x);
  const here = own(about) ? about! : null;
  const w = p.words.trim();
  if (here && POINTS.test(w)) {
    return { id: here };
  }
  const f = find(w, s.items, d.do === 'wear' && d.home ? { home: s.settings.homeSet } : {});
  const hits = f.hits.map(h => h.item.id);
  const told = [...new Set((p.ids ?? []).filter(own))];
  const several = (l: string[]) => {
    const ids = [...new Set(l)].slice(0, MOST);
    return ids.length ? { ids } : null;
  };
  const near = here && hits.includes(here) ? [here] : [];
  if (near.length && !heavy(d) && !told.some(x => x !== here)) {
    return { id: here! }; // it was just talked about, and the words fit
  }
  if (f.sure && (!told.length || told[0] === hits[0])) {
    return { id: hits[0] };
  }
  // a model may understand words the finder cannot explain ("the Nirvana one"), but it does not get to choose between pieces that fit the words equally well, nor to delete on a hunch
  if (told.length === 1 && !heavy(d) && !f.sure && (!hits.length || f.missed.length > 0)) {
    return { id: told[0] };
  }
  return several([...near, ...told, ...hits]);
}
/** Does it when every garment is certain. Otherwise nothing happens yet: the candidates are shown as pictures, or it is said which one is not there. */
export function propose(t: Turn, deed: Deed, said: Piece[]): Outcome {
  const kept = said.filter(p => !namesUnkept(p.words));
  if (said.length && !kept.length) {
    return { unkept: true };
  }
  said = kept;
  const s = state(t);
  if (deed.do === 'wear' && deed.home === undefined) {
    deed = { ...deed, home: !dayOf(t.r.store).away() && guessHome(s, said) };
  }
  const got = said.map(p => which(s, p, deed, t.about));
  const missing = said.filter((_, j) => !got[j]).map(p => p.words);
  if (missing.length || !said.length) {
    return { missing };
  }
  if (got.some(g => 'ids' in g!)) {
    t.ask(
      {
        id: id('q'),
        text: nameOf(deed),
        state: 'open',
        groups: got.map((g, j) =>
          'ids' in g!
            ? { words: said[j].words, ids: g.ids }
            : { words: said[j].words, ids: [g!.id], chosen: g!.id },
        ),
      },
      deed,
    );
    return { asked: got.reduce((n, g) => n + ('ids' in g! ? g.ids.length : 0), 0) };
  }
  const ids = [...new Set(got.map(g => (g as { id: string }).id))];
  const items = ids.map(x => s.items.find(i => i.id === x)!);
  if (deed.do === 'with') {
    const l = looksWith(s, items[0], deed.style);
    if (l.length) {
      t.card({ kind: 'looks', id: id('l'), looks: l });
    }
    return { did: 'Shown', items, looks: l };
  }
  t.done(carry(t.r, deed, ids));
  return { did: nameOf(deed), items };
}
/** Nobody said where. At home is the usual thing; somebody who is out, on a trip, or names good clothes is not. What is worn at home stays for good, so in doubt it is not that. */
function guessHome(s: State, said: Piece[]): boolean {
  if (s.wearing) {
    return false;
  }
  const l = said.flatMap(p => {
    const h = find(p.words, s.items).hits[0]?.item;
    return h ? [h] : [];
  });
  return (
    !l.length ||
    l.some(i => i.home || s.settings.homeSet.includes(i.id)) ||
    l.reduce((a, i) => a + dressy(i), 0) / l.length < 3.1
  );
}
/** The style that is nearest to how dressy these are, when nobody said one. */
const styleFor = (l: Item[]): Occasion => {
  if (l.some(i => i.sport)) {
    return OCCASIONS.find(o => OCC[o].f < 1.5) ?? OCCASIONS[0];
  }
  const f = l.reduce((a, i) => a + dressy(i), 0) / Math.max(1, l.length);
  return [...OCCASIONS].sort((a, b) => Math.abs(OCC[a].f - f) - Math.abs(OCC[b].f - f))[0];
};
/** Top and bottom, or a dress: they said the whole outfit. Anything less joins what is on. */
const whole = (l: Item[]) => {
  const k = new Set(l.map(slot));
  return k.has('full') || (k.has('bottom') && (k.has('top') || k.has('mid')));
};
/** What is on outside with this in place of the same kind. */
function together(was: Item[], add: Item[]): string[] {
  const kinds = new Set(add.map(slot));
  const out = (i: Item) =>
    !kinds.has(slot(i)) &&
    !(kinds.has('full') && ['top', 'bottom'].includes(slot(i))) &&
    !((kinds.has('top') || kinds.has('bottom')) && slot(i) === 'full');
  return [...was.filter(out), ...add].map(i => i.id);
}

/** One good outfit with a piece for every style it can be worn in. */
export function looksWith(s: State, i: Item, only?: string | null) {
  return (only ? [only as (typeof OCCASIONS)[number]] : stylesOf(i)).flatMap(o => {
    const x = answer(s.items, ctxOf(s, o), {
      n: 1,
      lock: { [slot(i)]: i },
      avail: availFor(s, s.now),
    });
    const y = x.ready[0] ?? x.wash?.outfit;
    return y ? [{ style: o, ids: y.ids }] : [];
  });
}
/** What a tap on the last picture leads to, as a part of the answer. */
export function fulfil(r: Dresser, deed: Deed, ids: string[]): ChatPart {
  if (deed.do === 'with') {
    const s = r.store.state('owner');
    const l = looksWith(s, s.items.find(i => i.id === ids[0])!, deed.style);
    const k = id('l');
    return { type: 'data-card', id: 'data-card' + k, data: { kind: 'looks', id: k, looks: l } };
  }
  const c = carry(r, deed, ids);
  return { type: 'data-done', id: 'data-done' + c.id, data: { ...c, at: Date.now() } };
}
const MOST_CALLS = 12;
/** What they call it from now on, the newest last. The same name is kept once. */
function callsAfter(calls: string[] = [], { call, uncall }: { call?: string; uncall?: string }) {
  const name = call?.replace(/\s+/g, ' ').trim().slice(0, 60);
  const gone = [name, uncall?.trim()].map(word => word?.toLowerCase());
  const others = calls.filter(known => !gone.includes(known.toLowerCase()));
  return [...others, ...(name ? [name] : [])].slice(-MOST_CALLS);
}
/** The change itself. Every garment has been chosen by now. Uses the same steps as the buttons on the screens. */
function carry(
  r: Dresser,
  deed: Exclude<Deed, { do: 'with' }>,
  ids: string[],
): Omit<ChatDone, 'at'> {
  const { store } = r;
  const day = dayOf(store);
  const text = nameOf(deed);
  const items = ids.map(x => store.need('item', x));
  let shown = ids;
  let was: Item[] | undefined;
  const c = store.change(() => {
    if (deed.do === 'wear') {
      const all = store.all('item');
      const pick = (l: string[]) => l.flatMap(x => all.find(i => i.id === x) ?? []);
      const d = day.today();
      if (deed.home) {
        if (whole(items) && !deed.more) {
          day.home(ids);
        } else {
          for (const x of ids) {
            day.addHome(x);
          }
        }
        shown = day.today().findLast(o => o.home && !o.end)?.ids ?? ids;
      } else {
        const now = day.current(d);
        shown = (now && (deed.more || !whole(items)) ? together(pick(now.ids), items) : ids).slice(
          0,
          12,
        );
        if (now && shown.length > items.length) {
          day.change(shown);
        } else {
          day.wear(
            shown,
            OCCASIONS.includes(deed.style as Occasion) ? (deed.style as Occasion) : styleFor(items),
          );
        }
      }
    } else if (deed.do === 'put') {
      for (const x of ids) {
        if (deed.to === 'clean') {
          day.save({
            ...store.need('item', x),
            status: 'ready',
            wears: 0,
            washAt: undefined,
            washMin: undefined,
            load: undefined,
          });
          continue;
        }
        day.piece(x, deed.to);
      }
    } else if (deed.do === 'away') {
      for (const i of items) {
        day.save({
          ...day.settle(i),
          status: deed.to,
          washAt: undefined,
          washMin: undefined,
          load: undefined,
        });
      }
    } else if (deed.do === 'delete') {
      was = items;
      for (const x of ids) {
        store.del('item', x);
      }
      day.forget(new Set(ids));
    } else {
      for (const i of items) {
        const said = deed.style && styleIn(deed.style);
        const fits = deed.fits;
        const own = fits ? Object.values(TAGS) : [];
        const tags = i.tags.filter(x => !own.includes(x) && x !== deed.untag);
        if (fits && TAGS[fits]) {
          tags.push(TAGS[fits]);
        }
        if (deed.tag && !tags.includes(deed.tag)) {
          tags.push(deed.tag);
        }
        day.save({
          ...day.settle(i),
          tags: tags.slice(0, 30),
          ...(deed.home !== undefined && { home: deed.home || undefined }),
          ...(deed.name && { name: deed.name.slice(0, 120) }),
          ...(deed.size && { size: deed.size.slice(0, 40) }),
          /* what the person says is not overwritten by the next picture */ src: {
            ...i.src,
            ...(deed.name && { name: 'you' as const }),
            ...(deed.size && { size: 'you' as const }),
            ...(deed.look && { look: 'you' as const }),
            ...(said && { styles: 'you' as const }),
          },
          ...(deed.look && { look: deed.look.slice(0, 300) }),
          ...((deed.call || deed.uncall) && { calls: callsAfter(i.calls, deed) }),
          ...(said && { styles: [said] }),
          ...(deed.note && {
            notes: [i.notes, deed.note].filter(Boolean).join('\n').slice(0, 1000),
          }),
        });
      }
    }
  }, text);
  return { id: id('e'), text, undo: c.undo, ...(was ? { was: was.map(plain) } : { ids: shown }) };
}
/** Enough of a garment to draw it after it is gone. */
const plain = ({
  id,
  type,
  name,
  brand,
  colour,
  hex,
  pattern,
  texture,
  size,
  photos,
  art,
  created,
  updated,
}: Item): Item => ({
  id,
  type,
  name,
  brand,
  colour,
  hex,
  pattern,
  texture,
  size,
  photos,
  ...(art && { art }),
  comp: [],
  tags: [],
  src: {},
  status: 'ready',
  wears: 0,
  total: 0,
  created,
  updated,
});

/** Starts one load out of the basket, sorted the way the laundry page does it. `which`: the names of the loads when it is not plain which one is meant. */
export function wash(
  t: Turn,
  load: NonNullable<Order['load']>,
): { w: Wash; how: string } | { which: string[] } {
  const s = state(t);
  const all = washes(
    s.items.filter(i => i.status === 'basket'),
    s.machine,
    s.settings,
  );
  const fit = all.filter(w =>
    load === 'all'
      ? !['hand', 'clean', 'wipe'].includes(w.k)
      : load === 'dark' || load === 'light'
        ? w.shade === load && !['hand', 'clean', 'wipe', 'wool'].includes(w.k)
        : w.k === load || w.items.every(i => loadOf(i) === load),
  );
  if (!all.length) {
    throw new Fail(409, 'empty', 'The laundry is empty.');
  }
  if (!fit.length || (load === 'all' && fit.length > 1)) {
    return { which: all.map(w => w.name) };
  }
  const w = fit.sort((a, b) => b.items.length - a.items.length)[0];
  const day = dayOf(t.r.store);
  const l = id('l');
  const c = t.r.store.change(() => {
    for (const i of w.items) {
      day.save({
        ...t.r.store.need('item', i.id),
        status: 'washing',
        washAt: Date.now(),
        washMin: w.set?.programme.minutes,
        load: l,
      });
    }
  }, 'Wash started');
  t.done({ id: id('e'), text: 'Washing', ids: w.items.map(i => i.id), undo: c.undo });
  return { w, how: settingText(w) };
}
export const names = (l: Item[]) => l.map(shortName);
