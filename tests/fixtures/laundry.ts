// Things in the laundry basket and the machine they go into, for tests of the washing rules.
import type { Item, Machine } from '../../shared/types.ts';
import { selectOf, type Wash } from '../../shared/washing.ts';
import { DRIES, MACHINE } from '../fakes/machine.ts';
import { anItem } from './wardrobe.ts';

export const DARK = '#20242c';
export const WHITE = '#ffffff';

/** All of one fibre. Null: nobody knows what it is made of. */
export const madeOf = (fibre: string | null): Item['comp'] =>
  fibre === null ? [] : [{ fibre, pct: 100 }];
/** A dark cotton tee that is not new, without a label. */
export const inBasket = (details: Partial<Item> = {}): Item =>
  anItem({
    name: details.type ?? 'tee',
    colour: '',
    hex: DARK,
    status: 'basket',
    wears: 1,
    total: 9,
    ...details,
  });
export const several = (count: number, make: () => Item): Item[] =>
  Array.from({ length: count }, make);

export const machineWithout = (name: string): Machine => ({
  ...MACHINE,
  programmes: MACHINE.programmes.filter(programme => programme.name !== name),
});
/** A dryer whose programmes are known. */
export const WITH_DRYER = { dryer: true, dries: DRIES };

/** What to select on the machine, without the time. */
export const settingOf = (wash: Wash) => selectOf(wash).slice(0, 3).join(', ');
export const namedSettings = (washes: Wash[]) =>
  washes.map(wash => `${wash.name}: ${settingOf(wash)}`);
export const idsOf = (items: Item[]) => items.map(item => item.id);
