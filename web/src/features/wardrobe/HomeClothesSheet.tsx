import { useMemo, useState } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { statusText } from '../../lib/words.ts';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { DIALOG_GRID, GarmentChoice } from './GarmentChoices.tsx';
import { listHomeClothes } from './home-clothes.ts';
import { findNotReady } from './looks.ts';
import { useSave } from './use-save.ts';

const MOST_PIECES = 8;

/** Which pieces are ticked, and how they are saved. */
function useHomeSet(close: () => void) {
  const { s: state, act } = useApp();
  const wornItems = findHomeOutfit(state).items;
  const wornIds = wornItems.map(item => item.id);
  const [chosenIds, setChosenIds] = useState(wornIds);
  // stays part of it, in the laundry, unless somebody taps it on again
  const [wetIds] = useState(() => findNotReady(wornItems, state).map(item => item.id));
  const [touchedIds, setTouchedIds] = useState<string[]>([]);

  const toggle = (id: string) => {
    setTouchedIds(before => [...before, id]);
    setChosenIds(
      chosenIds.includes(id)
        ? chosenIds.filter(other => other !== id)
        : [...chosenIds, id].slice(-MOST_PIECES),
    );
  };
  const { isBusy, run: save } = useSave(() => {
    const ids = chosenIds.filter(id => !wetIds.includes(id) || touchedIds.includes(id));
    return act('POST', '/api/home', { ids, set: chosenIds }, 'At home');
  }, close);
  return { wornIds, chosenIds, isBusy, toggle, save };
}

/** What is worn at home, from now on until it is changed. */
export function HomeClothesSheet({ close }: { close: () => void }) {
  const { s: state } = useApp();
  const { wornIds, chosenIds, isBusy, toggle, save } = useHomeSet(close);
  const all = useMemo(() => listHomeClothes(state.items, wornIds), [state.items]);
  const describe = (item: Item) => statusText(item, state.settings) || item.colour;
  if (!all.length) {
    return (
      <Sheet title="At home" close={close} isWide>
        <EmptyState title="No clothes yet" drawing="empty">
          <Button asChild>
            <a href="#add">
              <Icon name="plus" />
              Add clothes
            </a>
          </Button>
        </EmptyState>
      </Sheet>
    );
  }
  return (
    <Sheet title="At home" close={close} isWide>
      <div className={DIALOG_GRID}>
        {all.map(item => (
          <GarmentChoice
            key={item.id}
            item={item}
            isOn={chosenIds.includes(item.id)}
            line={describe(item)}
            onPick={() => toggle(item.id)}
          />
        ))}
      </div>
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3 max-sm:-bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button disabled={isBusy || !chosenIds.length} onClick={save}>
          <Icon name="wardrobe" />
          Wear
        </Button>
      </div>
    </Sheet>
  );
}
