import { type Ctx, type Outfit, SLOT_NAMES } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { date, statusText } from '../../lib/words.ts';
import { CurrentPieceActions, DetailsButton, GarmentChoices } from './GarmentChoices.tsx';
import { OPTIONAL_SLOTS, useSlotChoices } from './use-slot-choices.ts';

export interface SwapSheetProps {
  place: Slot;
  outfit: Outfit;
  context: Ctx;
  items: Item[];
  /** Pieces promised to a plan, by id. */
  planned?: Map<string, { title: string; at: number }>;
  /** `null` leaves the slot empty. */
  onPick: (id: string | null) => void;
  close: () => void;
}

/** Another piece for one slot of the outfit. */
export function SwapSheet({
  place,
  outfit,
  context,
  items,
  planned,
  onPick,
  close,
}: SwapSheetProps) {
  const { s: state } = useApp();
  const current = outfit[place];
  const { ready, unavailable, used } = useSlotChoices(place, outfit, context, items);
  const pick = (id: string | null) => {
    if (id !== (current?.id ?? null)) {
      onPick(id);
    }
    close();
  };
  const describe = (item: Item) => {
    const plan = planned?.get(item.id);
    return plan ? `Planned ${date(plan.at)}` : statusText(item, state.settings) || item.colour;
  };
  return (
    <Sheet title={SLOT_NAMES[place]} close={close} isWide>
      {current && (
        <CurrentPieceActions>
          {state.role !== 'tablet' && <DetailsButton item={current} />}
          {OPTIONAL_SLOTS.includes(place) && (
            <Button variant="outline" onClick={() => pick(null)}>
              Take off
            </Button>
          )}
        </CurrentPieceActions>
      )}
      <GarmentChoices
        ready={ready}
        unavailable={unavailable}
        currentId={current?.id}
        describe={describe}
        describeUnavailable={item =>
          used.has(item.id) ? 'Worn' : statusText(item, state.settings)
        }
        onPick={item => pick(item.id)}
      />
    </Sheet>
  );
}
