import { availability, OCC, outfits, pieces, slot } from '../../../../shared/logic.ts';
import type { Item, Slot, State } from '../../../../shared/types.ts';
import type { DrawingName } from '../../components/Drawing.tsx';
import { findLoadMates } from '../laundry/loads.ts';
import type { Suggestion } from './suggestion.ts';

export interface Reason {
  title: string;
  drawing: DrawingName;
  /** What to wash, so that there is something to wear. */
  toWash?: Item[];
  link?: [href: string, label: string];
}

const ADD_CLOTHES: Reason['link'] = ['#add', 'Add clothes'];
const SLOT_WORDS: Partial<Record<Slot, string>> = { top: 'top', bottom: 'bottoms', shoes: 'shoes' };
const joinSlots = (places: Slot[]) => places.map(place => SLOT_WORDS[place]!).join(' or ');

/** Why there is no outfit, and what helps. `describeTime` puts the time when something is clean again into words. */
export function explainNothing(
  state: State,
  suggestion: Pick<Suggestion, 'items' | 'context' | 'answer' | 'locked' | 'trip'>,
  describeTime: (at: number) => string,
): Reason {
  const { items, context, answer, locked, trip } = suggestion;
  if (!items.length) {
    return { title: 'No clothes yet', drawing: 'empty', link: ADD_CLOTHES };
  }
  const tripLink: Reason['link'] = trip ? [`#trip-${trip.id}`, 'Open trip'] : undefined;
  if (trip && !items.some(item => trip.packed.includes(item.id))) {
    return { title: 'Nothing packed', drawing: 'suitcase', link: tripLink };
  }
  // `missing`: nothing for this occasion, clean or not. That is either not owned at all, or owned but not right for it
  const notOwned = answer.missing.filter(
    place => !items.some(item => slot(item) === place && !item.home),
  );
  if (notOwned.length) {
    return { title: `No ${joinSlots(notOwned)} yet`, drawing: 'missing', link: ADD_CLOTHES };
  }
  if (locked.length) {
    return { title: 'No match', drawing: 'searched' };
  }
  if (answer.missing.length) {
    const occasion = OCC[context.occ].label.toLowerCase();
    return {
      title: `No ${joinSlots(answer.missing)} for ${occasion}`,
      drawing: 'searched',
      link: ADD_CLOTHES,
    };
  }
  return (
    explainWaiting(state, suggestion, describeTime) ?? {
      title: 'Nothing clean',
      drawing: 'all-worn',
      link: tripLink ?? ['#wardrobe', 'Wardrobe'],
    }
  );
}

/** The outfit that can be ready first, and when. */
function explainWaiting(
  state: State,
  { items, context }: Pick<Suggestion, 'items' | 'context'>,
  describeTime: (at: number) => string,
): Reason | null {
  const at = context.at ?? state.now;
  const available = new Map(
    items.map(item => [item.id, availability(item, at, state.now, state.settings)]),
  );
  const getAvailability = (item: Item) => available.get(item.id)!;
  const usable = (item: Item) => getAvailability(item).k !== 'no' || !!getAvailability(item).from;
  const [soonest] = outfits(items, context, { n: 1, usable });
  if (!soonest) {
    return null;
  }
  const waiting = pieces(soonest.o).filter(item => getAvailability(item).k !== 'yes');
  const inBasket = waiting.filter(item => item.status === 'basket');
  const readyAt = Math.max(...waiting.map(item => getAvailability(item).from ?? state.now));
  return {
    title: `Nothing clean until ${describeTime(readyAt)}`,
    drawing: 'all-worn',
    toWash: [...inBasket, ...findLoadMates(items, inBasket)],
  };
}
