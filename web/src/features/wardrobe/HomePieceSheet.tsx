import { SLOT_NAMES, slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { LaundryButton } from '../../components/LaundryButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { statusText } from '../../lib/words.ts';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { CurrentPieceActions, DetailsButton, GarmentChoices } from './GarmentChoices.tsx';
import { useHomeChoices } from './use-home-choices.ts';

export interface HomePieceSheetProps {
  /** The piece to change. Without it one is added. */
  current?: Item;
  close: () => void;
}

/** One piece for at home: a tap is enough. */
export function HomePieceSheet({ current, close }: HomePieceSheetProps) {
  const { s: state } = useApp();
  const { on: outing } = findHomeOutfit(state);
  const { ready, unavailable, pick, takeOff } = useHomeChoices(current, close);
  const isWornNow =
    !!current && !state.wearing && outing?.ids.includes(current.id) && !outing.did[current.id];
  const describe = (item: Item) => statusText(item, state.settings);
  return (
    <Sheet title={current ? SLOT_NAMES[slot(current)] : 'Add'} close={close} isWide>
      {current && (
        <CurrentPieceActions>
          {state.role !== 'tablet' && <DetailsButton item={current} />}
          {isWornNow && (
            <LaundryButton item={current} outing={outing?.id} size="default" onSent={close} />
          )}
          {takeOff && (
            <Button variant="outline" onClick={takeOff}>
              Take off
            </Button>
          )}
        </CurrentPieceActions>
      )}
      <GarmentChoices
        ready={ready}
        unavailable={unavailable}
        currentId={current?.id}
        describe={item => describe(item) || item.colour}
        describeUnavailable={describe}
        onPick={pick}
      />
    </Sheet>
  );
}
