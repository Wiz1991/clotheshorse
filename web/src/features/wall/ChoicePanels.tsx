import { useMemo } from 'react';
import { SLOT_NAMES, slot } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { useApp } from '../../lib/store.tsx';
import { date, wornNote } from '../../lib/words.ts';
import { useHomeChoices } from '../wardrobe/use-home-choices.ts';
import { OPTIONAL_SLOTS, useSlotChoices } from '../wardrobe/use-slot-choices.ts';
import type { Wall } from './use-wall.ts';
import { CenteredMessage, WallPanel } from './WallPanel.tsx';
import { GarmentChoices } from './WallTiles.tsx';
import { SMALL_BUTTON } from './wall-classes.ts';

const TakeOffButton = ({ onClick }: { onClick: () => void }) => (
  <Button variant="outline" className={SMALL_BUTTON} onClick={onClick}>
    Take off
  </Button>
);

/** Another piece for one part of the outfit. */
export function SwapPanel({ wall, place, isFit }: { wall: Wall; place: Slot; isFit: boolean }) {
  const { s: state } = useApp();
  const { suggestion, view, close, pickPiece } = wall;
  const outfit = view.suggested ?? view.outfit;
  const wornFor = view.mode === 'wearing' ? view.outings.current!.occ : undefined;
  const context = useMemo(
    () => (wornFor ? { ...suggestion.context, occ: wornFor, at: undefined } : suggestion.context),
    [suggestion.context, wornFor],
  );
  const { ready } = useSlotChoices(place, outfit, context, suggestion.items);
  const current = outfit[place];
  const choices = ready.filter(item => item.id !== current?.id);
  const describe = (item: Item) => {
    const plan = wornFor ? undefined : suggestion.kept.get(item.id);
    return plan ? `Planned ${date(plan.at)}` : wornNote(item, state);
  };
  const canTakeOff = !!current && OPTIONAL_SLOTS.includes(place);
  return (
    <WallPanel
      title={SLOT_NAMES[place]}
      tools={canTakeOff && <TakeOffButton onClick={() => pickPiece(place, null)} />}
      close={close}
    >
      {choices.length ? (
        <GarmentChoices
          items={choices}
          isFit={isFit}
          describe={describe}
          onPick={item => pickPiece(place, item.id)}
        />
      ) : (
        <CenteredMessage title="Nothing here" drawing="empty" />
      )}
    </WallPanel>
  );
}

interface HomePiecePanelProps {
  /** The one to replace. Without it one more is put on. */
  current?: Item;
  isFit: boolean;
  close: () => void;
}

/** Another piece for at home, or one more. */
export function HomePiecePanel({ current, isFit, close }: HomePiecePanelProps) {
  const { s: state } = useApp();
  const { ready, pick, takeOff } = useHomeChoices(current, close);
  const choices = ready.filter(item => item.id !== current?.id);
  return (
    <WallPanel
      title={current ? SLOT_NAMES[slot(current)] : 'Add'}
      tools={takeOff && <TakeOffButton onClick={takeOff} />}
      close={close}
    >
      {choices.length ? (
        <GarmentChoices
          items={choices}
          isFit={isFit}
          describe={item => wornNote(item, state)}
          onPick={pick}
        />
      ) : (
        <CenteredMessage title="Nothing here" drawing="empty" />
      )}
    </WallPanel>
  );
}
