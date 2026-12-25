import { dayOf } from '../../../../shared/day/day.ts';
import { loadOf } from '../../../../shared/logic.ts';
import type { Order } from '../../../../shared/orders.ts';
import { settingText, type Wash, washes } from '../../../../shared/washing.ts';
import { Fail, id } from '../../../core/store.ts';
import { state, type Turn } from '../turn.ts';

type LoadSaid = NonNullable<Order['load']>;
/** `how`: what to select on the machine. `which`: the names of the loads when it is not plain which one is meant. */
export type StartedWash = { wash: Wash; how: string } | { which: string[] };

/** Starts one load out of the basket, sorted the way the laundry page does it. */
export function startWash(turn: Turn, said: LoadSaid): StartedWash {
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
