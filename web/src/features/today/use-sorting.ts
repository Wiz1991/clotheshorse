import { useState } from 'react';
import { after, wday } from '../../../../shared/logic.ts';
import type { Item, Outing } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';

export type Destination = 'worn' | 'basket';
export type Feeling = 'cold' | 'warm';

/** What of an outfit still has to be put away, by id. A piece that went straight into the next outfit is handled there. */
export function listToPutAway(outing: Outing, day: Outing[]): string[] {
  const isLater = (other: Outing) => other.at > outing.at && wday(other.at) === wday(outing.at);
  const wornLater = new Set(day.filter(isLater).flatMap(other => other.ids));
  return outing.ids.filter(id => !outing.did[id] && !wornLater.has(id));
}

const getUsualDestination = (item: Item): Destination =>
  after(item) === 'laundry' ? 'basket' : 'worn';

/** Where each piece goes. Coats, shoes and accessories are kept: the menu of the piece sends one to the laundry. Nothing is sent before Done, and only what the person changed is named: the rest follows the rule of the piece, and the app learns from the difference. */
export function useSorting(outing: Outing, onSaved: () => void) {
  const { s: state, act, byId } = useApp();
  const [changed, setChanged] = useState<Record<string, Destination>>({});
  const [feeling, setFeeling] = useState<Feeling | ''>('');
  const [isBusy, setIsBusy] = useState(false);

  const choose = (item: Item, destination: Destination) =>
    setChanged(({ [item.id]: _, ...others }) =>
      destination === getUsualDestination(item) ? others : { ...others, [item.id]: destination },
    );
  const save = async () => {
    setIsBusy(true);
    const body = { outing: outing.id, to: changed, ...(feeling && { feel: feeling }) };
    if (await act('POST', '/api/return', body, outing.end ? 'Put away' : 'At home')) {
      onSaved();
    } else {
      setIsBusy(false);
    }
  };
  return {
    items: listToPutAway(outing, state.day)
      .map(byId)
      .filter(item => !!item),
    getDestination: (item: Item) => changed[item.id] ?? getUsualDestination(item),
    choose,
    feeling,
    /** The same one again takes it back. */
    toggleFeeling: (value: Feeling) => setFeeling(feeling === value ? '' : value),
    isBusy,
    save,
  };
}
