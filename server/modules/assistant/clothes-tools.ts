// Garments in the conversation: what is worn, where it goes, what changed about it, new ones and old ones. For a model (tools) and by rules.
import { z } from 'zod';
import { find } from '../../../shared/find.ts';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import {
  answer,
  availFor,
  ctxOf,
  dressy,
  forOcc,
  HOUR,
  isWool,
  kindOf,
  lookOf,
  NOT_KEPT,
  OCC,
  SLOTS,
  slot,
  styleIn,
  stylesOf,
  TYPES,
  warmth,
  wearsAgain,
  where,
} from '../../../shared/logic.ts';
import { type Deed, order, POINTS } from '../../../shared/orders.ts';
import type { Item, State } from '../../../shared/types.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';
import { newDraft } from '../imports/intake/drafts.ts';
import { linkIn } from '../imports/intake/shared-link.ts';
import { looksWith, names, type Outcome, type Piece, propose, wash } from './deeds.ts';
import { describeItem, placeOf, weatherToday, wornNow } from './garment-facts.ts';
import { comesFrom } from './memory-tools.ts';
import {
  at,
  type Kit,
  list,
  make,
  nil,
  quote,
  short,
  state,
  style,
  type Turn,
  text,
  usable,
} from './turn.ts';

/** Something new goes the way every new thing goes: looked up in the background, then shown before it is in the wardrobe. */
export function addNew(t: Turn, words: string) {
  const link = linkIn(words);
  if (link) {
    webUrl(link);
  }
  const d = newDraft(t.r, { from: link || words.length > 300 ? 'link' : 'code', step: 'Starting' });
  t.r.jobs.add('draft.link', { id: d.id, text: words });
  t.card({ kind: 'draft', id: d.id });
  return d;
}

const Pieces = z
  .array(
    z.object({
      words: text(120).describe(
        'Exactly what the person called it: "the green shirt". "it" when they mean the garment being talked about',
      ),
      ids: nil(z.array(text(60)).max(6)).describe(
        'Every garment it could be, best first. One id only when no other fits',
      ),
    }),
  )
  .min(1)
  .max(12);
export const WHICH = (n: number) => (n > 1 ? 'Which one?' : 'This one?');
/** What a model hears about a deed. It never learns that something was done before it was. */
const told = (o: Outcome) =>
  'unkept' in o
    ? UNKEPT
    : 'did' in o
      ? { done: o.did, garments: o.items.map(i => i.name), can_be_undone: true }
      : 'asked' in o
        ? {
            not_done_yet: `The app shows what could be meant as pictures and does it when the person taps one. Answer only: ${WHICH(o.asked)}`,
          }
        : {
            not_done: `Nothing in the wardrobe fits ${list(o.missing.map(m => `"${m.slice(0, 60)}"`))}.`,
          };
/** For socks and underwear, whatever was to be done with them. */
const UNKEPT = { not_done: `${NOT_KEPT} Say only that.` };
export const clothesKit: Kit = t => {
  const does = (deed: Deed, pieces: Piece[]) => {
    t.step(deed.do === 'wear' ? 'Checking the wardrobe' : 'Looking for it');
    return told(propose(t, deed, pieces));
  };
  const list1 = (p: z.output<typeof Pieces>): Piece[] =>
    p.map(x => ({ words: x.words, ids: x.ids ?? undefined }));
  return {
    wardrobe: make(
      t,
      'All clothes of the person that can be worn outside, with what they are made of, how warm and dressy they are, whether they are clean on a date and how long one can be worn before a wash. For planning outfits. With a style and a temperature also outfits that go well together.',
      z.object({
        date: nil(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).describe('When it is worn, YYYY-MM-DD'),
        style: nil(style),
        temperature: nil(z.number()).describe('What a day outside feels like, °C'),
        rain: nil(z.boolean()),
        trip: nil(text(60)).describe('Id of the trip it is for'),
      }),
      i => {
        t.step('Checking the wardrobe');
        const s = state(t);
        const when = i.date ? usable(at(i.date, '10:00'), s.now, 'date') : s.now;
        const trip = i.trip ? s.trips.find(x => x.id === i.trip) : undefined;
        const can = availFor(s, when, trip?.id);
        const own = s.items.filter(x => !x.home && slot(x) !== 'base');
        const line = (x: Item) => {
          const a = can(x);
          const w = where(x, s.now, s.settings);
          return {
            ...describeItem(x),
            ...(x.comp.length && {
              material: x.comp
                .slice(0, 3)
                .map(c => `${c.pct}% ${c.fibre.slice(0, 20)}`)
                .join(', '),
            }),
            warmth: Math.round(warmth(x) * 10),
            dressy: Math.round(dressy(x) * 10) / 10,
            can_be_worn: wearsAgain(x),
            ...(isWool(x) && { wool: true }),
            ...(x.rain && { for_rain: true }),
            ...(x.sport && { for_sport: true }),
            state:
              trip?.state === 'away'
                ? x.status === 'packed'
                  ? 'in the suitcase'
                  : 'at home'
                : a.k === 'yes'
                  ? w.k === 'ready'
                    ? 'ready'
                    : 'clean by then'
                  : a.k === 'wash'
                    ? `needs a wash by ${short(a.by!)}`
                    : w.k === 'away'
                      ? 'not at home'
                      : 'not clean by then',
          };
        };
        const ctx = i.style
          ? ctxOf(
              s,
              i.style,
              when,
              i.temperature != null ? { temp: i.temperature, rain: !!i.rain } : undefined,
            )
          : null;
        const good = ctx ? answer(s.items, ctx, { n: 5, avail: can }) : null;
        return {
          pieces: [...own]
            .sort((a, b) => SLOTS.indexOf(slot(a)) - SLOTS.indexOf(slot(b)))
            .slice(0, 200)
            .map(line),
          ...(i.style && {
            suits_this_style: own
              .filter(x => forOcc(x, i.style!) && Math.abs(dressy(x) - OCC[i.style!].f) <= 1.3)
              .map(x => x.id),
            good_outfits: (good!.ready.length
              ? good!.ready
              : good!.wash
                ? [good!.wash.outfit]
                : []
            ).map(o => o.ids),
          }),
          scale:
            'warmth: 1 is a T-shirt, 6 a winter coat. dressy: 1 is for the sofa, 5 is black tie',
        };
      },
    ),
    find_clothes: make(
      t,
      'Find garments by words, home clothes included. Says whether it is certain which one is meant. Use it before changing anything about a garment.',
      z.object({ words: text(120) }),
      ({ words }) => {
        t.step('Looking for it');
        const s = state(t);
        const f = find(words, s.items);
        return {
          certain: f.sure,
          garments: f.hits
            .slice(0, 8)
            .map(h => ({ ...describeItem(h.item), now: placeOf(s, h.item) })),
          ...(f.missed.length && { words_that_fit_nothing: f.missed }),
          ...(!f.sure && {
            all_of_this_kind: s.items
              .filter(i =>
                f.hits.length
                  ? i.type === f.hits[0].item.type && !f.hits.some(h => h.item.id === i.id)
                  : true,
              )
              .slice(0, 60)
              .map(describeItem),
          }),
        };
      },
    ),
    show_clothes: make(
      t,
      'Show garments as pictures under the answer.',
      z.object({ ids: z.array(text(60)).min(1).max(24) }),
      ({ ids }) => {
        const own = ids.filter(x => t.r.store.get('item', x));
        if (own.length) {
          t.card({ kind: 'items', id: id('l'), ids: own });
        }
        return { shown: own.length };
      },
    ),
    worn_now: make(t, 'What the person has on right now, at home or out.', z.object({}), () => {
      t.step('Checking what is on');
      const s = state(t);
      const w = wornNow(s);
      return w
        ? { at: w.at, garments: w.items.map(describeItem) }
        : {
            at: 'unknown',
            usually_at_home: s.settings.homeSet.flatMap(x => {
              const i = s.items.find(y => y.id === x);
              return i ? [i.name] : [];
            }),
          };
    }),
    wear: make(
      t,
      'The person says what they have on, or want to put on. At home it stays on, day after day, until they say something else.',
      z.object({
        pieces: Pieces,
        at_home: nil(z.boolean()).describe(
          'Leave out when they did not say and it is not plain from the clothes',
        ),
        style: nil(style),
        on_top: nil(z.boolean()).describe('True when it is worn in addition to what is on'),
      }),
      i =>
        does(
          {
            do: 'wear',
            ...(i.at_home != null && { home: i.at_home }),
            ...(i.style && { style: i.style }),
            ...(i.on_top && { more: true }),
          },
          list1(i.pieces),
        ),
    ),
    put_clothes: make(
      t,
      'Where a garment is now: wear_again (kept out for the next days), worn (on the pile, fine to wear again), laundry (in the basket), washing (in the machine now), clean, lent_or_stored, in_repair, back.',
      z.object({
        pieces: Pieces,
        to: z.enum([
          'wear_again',
          'worn',
          'laundry',
          'washing',
          'clean',
          'lent_or_stored',
          'in_repair',
          'back',
        ]),
      }),
      i =>
        does(
          (
            {
              wear_again: { do: 'put', to: 'again' },
              worn: { do: 'put', to: 'worn' },
              laundry: { do: 'put', to: 'basket' },
              washing: { do: 'put', to: 'washing' },
              clean: { do: 'put', to: 'clean' },
              lent_or_stored: { do: 'away', to: 'away' },
              in_repair: { do: 'away', to: 'repair' },
              back: { do: 'away', to: 'ready' },
            } as Record<typeof i.to, Deed>
          )[i.to],
          list1(i.pieces),
        ),
    ),
    start_wash: make(
      t,
      'Start a whole load from the laundry basket. Answers with what to select on the machine.',
      z.object({
        load: z
          .enum(['dark', 'light', 'delicate', 'wool', 'all'])
          .describe('all: they did not say which'),
      }),
      ({ load }) => {
        t.step('Checking the laundry');
        const x = wash(t, load);
        return 'which' in x
          ? { not_done: 'There are several loads, or none like that.', loads: x.which }
          : {
              done: 'Washing',
              load: x.w.name,
              garments: names(x.w.items),
              select_on_the_machine: x.how,
            };
      },
    ),
    change_clothes: make(
      t,
      'Change what is known about a garment. Give only what changes.',
      z.object({
        pieces: Pieces,
        only_at_home: nil(z.boolean()).describe(
          'Ruined, stained or worn out: from now on only for at home. False takes that back',
        ),
        fits_now: nil(z.enum(['good', 'snug', 'small', 'loose', 'big'])),
        name: nil(text(120)),
        size: nil(text(40)),
        note: nil(text(300)),
        add_tag: nil(text(40)),
        remove_tag: nil(text(40)),
        look: nil(text(300)).describe(
          'One plain sentence on what it looks like, only when the person describes it',
        ),
        style: nil(style).describe('Only when the person says what style it belongs to'),
        they_call_it: nil(text(60)).describe(
          'Their own name for this one garment, in their words: "my Berlin shirt". Only when they say in their last message that they call it so',
        ),
        no_longer_called: nil(text(60)),
      }),
      i => {
        if (i.they_call_it && i.pieces.length > 1) {
          throw new Fail(400, 'invalid', 'A name of their own belongs to one garment.');
        }
        if (i.they_call_it && !comesFrom(t.message, i.they_call_it)) {
          throw new Fail(400, 'not_said', 'The person did not call it that in their last message.');
        }
        const deed = {
          do: 'set' as const,
          ...(i.only_at_home != null && { home: i.only_at_home }),
          ...(i.fits_now && { fits: i.fits_now }),
          ...(i.name && { name: i.name }),
          ...(i.size && { size: i.size }),
          ...(i.note && { note: i.note }),
          ...(i.add_tag && { tag: i.add_tag }),
          ...(i.remove_tag && { untag: i.remove_tag }),
          ...(i.look && { look: i.look }),
          ...(i.style && { style: OCC[i.style].label }),
          ...(i.they_call_it && { call: i.they_call_it }),
          ...(i.no_longer_called && { uncall: i.no_longer_called }),
        };
        if (Object.keys(deed).length < 2) {
          throw new Fail(400, 'invalid', 'Nothing to change was given.');
        }
        return does(deed, list1(i.pieces));
      },
    ),
    delete_clothes: make(
      t,
      'Delete garments from the wardrobe: thrown away, sold, given away, lost. Only when the person says so in their last message. They can undo it.',
      z.object({ pieces: Pieces }),
      i => {
        if (t.deleted) {
          throw new Fail(
            409,
            'one',
            'Something was deleted already. Ask the person to say so again for the next one.',
          );
        }
        const x = propose(t, { do: 'delete' }, list1(i.pieces));
        if ('did' in x) {
          t.deleted++;
        }
        return told(x);
      },
    ),
    add_clothes: make(
      t,
      'Add something new: a link to a shop, or what it is in words ("Uniqlo Supima T-shirt, navy, M"). It is looked up in the background, and the person checks it before it is in the wardrobe.',
      z.object({ text: text(600) }),
      i => {
        if (!linkIn(i.text) && namesUnkept(i.text)) {
          return UNKEPT;
        }
        t.step('Looking it up');
        addNew(t, i.text);
        return {
          started: true,
          note: 'It appears under the answer and waits for the person to check it.',
        };
      },
    ),
    weather_today: make(
      t,
      'The weather where the person lives, now and for the rest of the day.',
      z.object({}),
      () => {
        t.step('Checking the weather');
        return weatherToday(state(t)) ?? { error: 'No town is set. It is chosen in the settings.' };
      },
    ),
    outfits_with: make(
      t,
      'Outfits that go with one garment, one for each style it suits, shown as pictures under the answer.',
      z.object({ garment: text(60).describe('Its id'), style: nil(style) }),
      i => {
        t.step('Choosing outfits');
        const s = state(t);
        const x = s.items.find(y => y.id === i.garment);
        if (!x) {
          throw new Fail(404, 'not_found', 'That is not in the wardrobe.');
        }
        const l = looksWith(s, x, i.style);
        if (l.length) {
          t.card({ kind: 'looks', id: id('l'), looks: l });
        }
        return {
          outfits: l.map(y => ({
            style: OCC[y.style].label,
            garments: y.ids.flatMap(z => s.items.find(q => q.id === z)?.name ?? []),
          })),
        };
      },
    ),
  };
};
