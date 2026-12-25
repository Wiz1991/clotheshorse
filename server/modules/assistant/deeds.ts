// Doing things to garments because somebody said so: which ones are meant, asking when that is not certain, and the change itself in one step that can be undone. The model and the rules both come through here, so neither can guess.

import { dayOf } from '../../../shared/day/day.ts';
import { find } from '../../../shared/find.ts';
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { dressy } from '../../../shared/logic.ts';
import type { Deed } from '../../../shared/orders.ts';
import type { ChatPart, Item, State } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { id } from '../../core/store.ts';
import { carryOut } from './deeds/carry-out.ts';
import { type Choice, chooseGarment, type Piece } from './deeds/choose-garment.ts';
import { type Look, looksWith } from './deeds/looks-with.ts';
import { nameDeed } from './deeds/name-deed.ts';
import { state, type Turn } from './turn.ts';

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
