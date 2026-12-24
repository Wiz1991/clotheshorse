// What is said about clothes, understood by rules alone, for a server without a model.
import { namesUnkept } from '../../../shared/language/garment-words.ts';
import { kindOf, NOT_KEPT, shortName, styleIn } from '../../../shared/logic.ts';
import { type Deed, order, POINTS } from '../../../shared/orders.ts';
import { id } from '../../core/store.ts';
import { linkIn } from '../imports/intake/shared-link.ts';
import { addNew } from './clothes/add-new.ts';
import { whichOne } from './clothes/said-pieces.ts';
import { startWash } from './deeds/start-wash.ts';
import { propose } from './deeds.ts';
import { weatherToday, wornNow } from './garment-facts.ts';
import { list, quote, state, type Turn } from './turn.ts';

const WORDS: Partial<Record<Deed['do'], string>> = {
  wear: 'Noted.',
  delete: 'Deleted.',
  set: 'Changed.',
};
/** What the rules make of a message about clothes, or null when it is about something else. */
export function clothesRules(t: Turn, message: string): { text: string } | null {
  const o = order(message);
  if (!o) {
    return null;
  }
  const s = state(t);
  const kept = o.pieces.filter(p => !namesUnkept(p));
  if ((o.add && !linkIn(o.add) && namesUnkept(o.add)) || (o.pieces.length && !kept.length)) {
    return { text: NOT_KEPT };
  }
  o.pieces = kept;
  if (o.add) {
    t.step('Looking it up');
    addNew(t, o.add);
    return { text: 'Looking it up.' };
  }
  if (o.ask === 'worn') {
    const w = wornNow(s);
    if (!w?.items.length) {
      return { text: 'Nothing is noted for today.' };
    }
    t.card({ kind: 'items', id: id('l'), ids: w.items.map(i => i.id) });
    return { text: w.at === 'home' ? 'At home:' : 'Out:' };
  }
  if (o.ask === 'weather') {
    const w = weatherToday(s);
    return {
      text: w
        ? `${w.place}: ${w.now}° now, ${w.low}° to ${w.high}° today. ${w.rain === 'none' ? 'Dry.' : `Rain ${w.rain}.`}`
        : 'No town is set. Choose one in Settings.',
    };
  }
  if (o.ask === 'with') {
    const x = propose(t, { do: 'with' }, [{ words: o.pieces[0] }]);
    return {
      text:
        'unkept' in x
          ? NOT_KEPT
          : 'missing' in x
            ? quote(x.missing, 'Not found')
            : 'asked' in x
              ? whichOne(x.asked)
              : x.looks!.length
                ? `With the ${shortName(x.items[0])}:`
                : `No outfit with the ${kindOf(x.items[0])} right now.`,
    };
  }
  if (o.load) {
    t.step('Checking the laundry');
    const x = startWash(t, o.load);
    return {
      text:
        'which' in x
          ? `Which load? In the laundry: ${list(x.which)}.`
          : `${x.wash.name}: ${x.how}.`,
    };
  }
  // "remove the boots" about a trip leaves them at home, and "delete it" means whatever is being talked about
  const garment = s.items.some(i => i.id === t.about);
  const other = !garment && [...s.trips, ...s.plans].some(x => x.id === t.about);
  if (
    !o.deed ||
    !o.pieces.length ||
    (other && /^\W*(?:delete|remove)\b/i.test(message)) ||
    (o.pieces.every(p => POINTS.test(p)) && !garment) ||
    (o.deed.do === 'delete' && o.pieces.some(p => /\b(?:trip|event|plan)\b/i.test(p)))
  ) {
    return null;
  }
  t.step('Looking for it');
  const going = o.deed.do === 'wear' && o.deed.home === false && styleIn(message);
  const x = propose(
    t,
    going ? ({ ...o.deed, style: going } as Deed) : o.deed,
    o.pieces.map(words => ({ words })),
  );
  return {
    text:
      'did' in x
        ? (WORDS[o.deed.do] ?? 'Done.')
        : 'asked' in x
          ? whichOne(x.asked)
          : 'unkept' in x
            ? NOT_KEPT
            : quote(x.missing, 'Not found'),
  };
}
