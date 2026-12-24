import { after, isWorn, where } from '../../../../shared/logic.ts';
import type { Item, State } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { PickSheet } from '../wardrobe/PickSheet.tsx';

/** What hangs in the wardrobe and is washed at some point: worn pieces first, the last worn on top. */
function listWashable({ items, now, settings }: State) {
  const rankWorn = (item: Item) => Number(isWorn(item, now, settings));
  return items
    .filter(item => where(item, now, settings).k === 'ready' && after(item) !== 'wardrobe')
    .sort((a, b) => rankWorn(b) - rankWorn(a) || (b.last ?? 0) - (a.last ?? 0));
}

export function AddToLaundry({
  state,
  describe,
  close,
}: {
  state: State;
  describe: (item: Item) => string;
  close: () => void;
}) {
  const { act } = useApp();
  return (
    <PickSheet
      title="Add to laundry"
      items={listWashable(state)}
      describe={item => ({ text: describe(item) })}
      close={close}
      onSave={ids => act('POST', '/api/laundry/basket', { ids, on: true }, 'In laundry')}
    />
  );
}
