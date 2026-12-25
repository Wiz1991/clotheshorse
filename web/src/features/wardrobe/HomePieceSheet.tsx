import { SLOT_NAMES, slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { LaundryButton } from '../../components/LaundryButton.tsx';
import { useApp } from '../../lib/store.tsx';
import { statusText } from '../../lib/words.ts';
import { findHomeOutfit } from '../today/home-outfit.ts';
import { PieceSheet } from './GarmentChoices.tsx';
import { useHomeChoices } from './use-home-choices.ts';

interface HomePieceSheetProps {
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
    <PieceSheet
      title={current ? SLOT_NAMES[slot(current)] : 'Add'}
      current={current}
      ready={ready}
      unavailable={unavailable}
      describe={describe}
      describeUnavailable={describe}
      onPick={pick}
      onTakeOff={takeOff}
      close={close}
    >
      {isWornNow && (
        <LaundryButton item={current} outing={outing?.id} size="default" onSent={close} />
      )}
    </PieceSheet>
  );
}
