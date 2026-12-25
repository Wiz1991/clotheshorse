// Garments in the conversation, for a model: what is worn, where it goes, what changed about it, new ones and old ones.
import { z } from 'zod';
import { dayOf } from '../../../shared/day/day.ts';
import { find } from '../../../shared/find.ts';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { loadOf, OCC, shortName } from '../../../shared/logic.ts';
import { settingText, type Wash, washes } from '../../../shared/washing.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';
import { newDraft } from '../imports/intake/drafts.ts';
import { linkIn } from '../imports/intake/shared-link.ts';
import { changeClothesTool } from './clothes/change-clothes-tool.ts';
import { carryOutFor, SaidPieces, tellOutcome, toPieces, UNKEPT } from './clothes/said-pieces.ts';
import { wardrobeTool } from './clothes/wardrobe-tool.ts';
import type { Deed } from './deeds/deed.ts';
import { looksWith } from './deeds/looks-with.ts';
import { propose } from './deeds.ts';
import { describeItem, placeOf, weatherToday, wornNow } from './garment-facts.ts';
import { type Kit, make, nil, state, style, type Turn, text } from './turn.ts';

type LoadSaid = 'dark' | 'light' | 'delicate' | 'wool' | 'all';
/** `how`: what to select on the machine. `which`: the names of the loads when it is not plain which one is meant. */
type StartedWash = { wash: Wash; how: string } | { which: string[] };

/** Starts one load out of the basket, sorted the way the laundry page does it. */
function startWash(turn: Turn, said: LoadSaid): StartedWash {
  const { items, machine, settings } = state(turn);
  const basket = items.filter(item => item.status === 'basket');
  const all = washes(basket, machine, settings);
  if (!all.length) {
    throw new Fail(409, 'empty', 'The laundry is empty.');
  }
  const fitting = all.filter(wash => isMeant(wash, said));
  if (!fitting.length || (said === 'all' && fitting.length > 1)) {
    return { which: all.map(wash => wash.name) };
  }
  const largest = fitting.sort((one, other) => other.items.length - one.items.length)[0];
  putInMachine(turn, largest);
  return { wash: largest, how: settingText(largest) };
}

const NOT_IN_MACHINE = ['hand', 'clean', 'wipe'];
function isMeant({ k: kind, shade, items }: Wash, said: LoadSaid): boolean {
  if (said === 'all') {
    return !NOT_IN_MACHINE.includes(kind);
  }
  if (said === 'dark' || said === 'light') {
    return shade === said && ![...NOT_IN_MACHINE, 'wool'].includes(kind);
  }
  return kind === said || items.every(item => loadOf(item) === said);
}

function putInMachine(turn: Turn, wash: Wash) {
  const { store } = turn.r;
  const day = dayOf(store);
  const load = id('l');
  const { undo } = store.change(() => {
    for (const item of wash.items) {
      day.save({
        ...store.need('item', item.id),
        status: 'washing',
        washAt: Date.now(),
        washMin: wash.set?.programme.minutes,
        load,
      });
    }
  }, 'Wash started');
  turn.done({ id: id('e'), text: 'Washing', ids: wash.items.map(item => item.id), undo });
}

/** Something new goes the way every new thing goes: looked up in the background, then shown before it is in the wardrobe. */
function addNew(turn: Turn, words: string) {
  const link = linkIn(words);
  if (link) {
    webUrl(link); // refuses an address that must not be opened
  }
  const from = link || words.length > 300 ? 'link' : 'code';
  const draft = newDraft(turn.r, { from, step: 'Starting' });
  turn.r.jobs.add('draft.link', { id: draft.id, text: words });
  turn.card({ kind: 'draft', id: draft.id });
}

export const clothesKit: Kit = turn => ({
  wardrobe: wardrobeTool(turn),
  find_clothes: findTool(turn),
  show_clothes: showTool(turn),
  worn_now: wornNowTool(turn),
  wear: wearTool(turn),
  put_clothes: putTool(turn),
  start_wash: startWashTool(turn),
  change_clothes: changeClothesTool(turn),
  delete_clothes: deleteTool(turn),
  add_clothes: addTool(turn),
  weather_today: weatherTool(turn),
  outfits_with: outfitsWithTool(turn),
});

/* ---------- looking ---------- */
const findTool = (turn: Turn) =>
  make(
    turn,
    'Find garments by words, home clothes included. Says whether it is certain which one is meant. Use it before changing anything about a garment.',
    z.object({ words: text(120) }),
    ({ words }) => {
      turn.step('Looking for it');
      const now = state(turn);
      const { sure, hits, missed } = find(words, now.items);
      const found = hits.map(hit => hit.item);
      const othersOfThisKind = now.items.filter(
        item => !found.length || (item.type === found[0].type && !found.includes(item)),
      );
      return {
        certain: sure,
        garments: found
          .slice(0, 8)
          .map(item => ({ ...describeItem(item), now: placeOf(now, item) })),
        ...(missed.length && { words_that_fit_nothing: missed }),
        ...(!sure && { all_of_this_kind: othersOfThisKind.slice(0, 60).map(describeItem) }),
      };
    },
  );
const showTool = (turn: Turn) =>
  make(
    turn,
    'Show garments as pictures under the answer.',
    z.object({ ids: z.array(text(60)).min(1).max(24) }),
    ({ ids }) => {
      const owned = ids.filter(itemId => turn.r.store.get('item', itemId));
      if (owned.length) {
        turn.card({ kind: 'items', id: id('l'), ids: owned });
      }
      return { shown: owned.length };
    },
  );
const wornNowTool = (turn: Turn) =>
  make(turn, 'What the person has on right now, at home or out.', z.object({}), () => {
    turn.step('Checking what is on');
    const now = state(turn);
    const worn = wornNow(now);
    if (worn) {
      return { at: worn.at, garments: worn.items.map(describeItem) };
    }
    return {
      at: 'unknown',
      usually_at_home: now.settings.homeSet.flatMap(
        itemId => now.items.find(item => item.id === itemId)?.name ?? [],
      ),
    };
  });
const weatherTool = (turn: Turn) =>
  make(
    turn,
    'The weather where the person lives, now and for the rest of the day.',
    z.object({}),
    () => {
      turn.step('Checking the weather');
      return (
        weatherToday(state(turn)) ?? { error: 'No town is set. It is chosen in the settings.' }
      );
    },
  );
const outfitsWithTool = (turn: Turn) =>
  make(
    turn,
    'Outfits that go with one garment, one for each style it suits, shown as pictures under the answer.',
    z.object({ garment: text(60).describe('Its id'), style: nil(style) }),
    request => {
      turn.step('Choosing outfits');
      const now = state(turn);
      const garment = now.items.find(item => item.id === request.garment);
      if (!garment) {
        throw new Fail(404, 'not_found', 'That is not in the wardrobe.');
      }
      const looks = looksWith(now, garment, request.style);
      if (looks.length) {
        turn.card({ kind: 'looks', id: id('l'), looks });
      }
      return {
        outfits: looks.map(look => ({
          style: OCC[look.style].label,
          garments: look.ids.flatMap(
            itemId => now.items.find(item => item.id === itemId)?.name ?? [],
          ),
        })),
      };
    },
  );

/* ---------- wearing and washing ---------- */
const wearTool = (turn: Turn) =>
  make(
    turn,
    'The person says what they have on, or want to put on. At home it stays on, day after day, until they say something else.',
    z.object({
      pieces: SaidPieces,
      at_home: nil(z.boolean()).describe(
        'Leave out when they did not say and it is not plain from the clothes',
      ),
      style: nil(style),
      on_top: nil(z.boolean()).describe('True when it is worn in addition to what is on'),
    }),
    ({ pieces, at_home: home, style: occasion, on_top: more }) => {
      const deed: Deed = {
        do: 'wear',
        ...(home != null && { home }),
        ...(occasion && { style: occasion }),
        ...(more && { more }),
      };
      return carryOutFor(turn, deed, pieces);
    },
  );
const PLACES = {
  wear_again: { do: 'put', to: 'again' },
  worn: { do: 'put', to: 'worn' },
  laundry: { do: 'put', to: 'basket' },
  washing: { do: 'put', to: 'washing' },
  clean: { do: 'put', to: 'clean' },
  lent_or_stored: { do: 'away', to: 'away' },
  in_repair: { do: 'away', to: 'repair' },
  back: { do: 'away', to: 'ready' },
} as const satisfies Record<string, Deed>;
const putTool = (turn: Turn) =>
  make(
    turn,
    'Where a garment is now: wear_again (kept out for the next days), worn (on the pile, fine to wear again), laundry (in the basket), washing (in the machine now), clean, lent_or_stored, in_repair, back.',
    z.object({
      pieces: SaidPieces,
      to: z.enum(Object.keys(PLACES) as (keyof typeof PLACES)[]),
    }),
    ({ pieces, to }) => carryOutFor(turn, PLACES[to], pieces),
  );
const startWashTool = (turn: Turn) =>
  make(
    turn,
    'Start a whole load from the laundry basket. Answers with what to select on the machine.',
    z.object({
      load: z
        .enum(['dark', 'light', 'delicate', 'wool', 'all'])
        .describe('all: they did not say which'),
    }),
    ({ load }) => {
      turn.step('Checking the laundry');
      const started = startWash(turn, load);
      if ('which' in started) {
        return { not_done: 'There are several loads, or none like that.', loads: started.which };
      }
      return {
        done: 'Washing',
        load: started.wash.name,
        garments: started.wash.items.map(shortName),
        select_on_the_machine: started.how,
      };
    },
  );

/* ---------- old ones and new ones ---------- */
const deleteTool = (turn: Turn) =>
  make(
    turn,
    'Delete garments from the wardrobe: thrown away, sold, given away, lost. Only when the person says so in their last message. They can undo it.',
    z.object({ pieces: SaidPieces }),
    ({ pieces }) => {
      if (turn.deleted) {
        throw new Fail(
          409,
          'one',
          'Something was deleted already. Ask the person to say so again for the next one.',
        );
      }
      const outcome = propose(turn, { do: 'delete' }, toPieces(pieces));
      if ('did' in outcome) {
        turn.deleted++;
      }
      return tellOutcome(outcome);
    },
  );
const addTool = (turn: Turn) =>
  make(
    turn,
    'Add something new: a link to a shop, or what it is in words ("Uniqlo Supima T-shirt, navy, M"). It is looked up in the background, and the person checks it before it is in the wardrobe.',
    z.object({ text: text(600) }),
    ({ text: words }) => {
      if (!linkIn(words) && namesUnkept(words)) {
        return UNKEPT;
      }
      turn.step('Looking it up');
      addNew(turn, words);
      return {
        started: true,
        note: 'It appears under the answer and waits for the person to check it.',
      };
    },
  );
