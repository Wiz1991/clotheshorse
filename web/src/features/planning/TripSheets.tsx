// What opens over the page of a trip: another outfit for a day, more things to pack, and what is not packed yet.
import { ctxOf, skyOn } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { date } from '../../lib/words.ts';
import { PickSheet } from '../wardrobe/PickSheet.tsx';
import { PiecePicker } from '../wardrobe/PiecePicker.tsx';
import { SHEET_FOOTER } from './control-classes.ts';
import { GarmentStrip } from './GarmentStrip.tsx';
import { describeAvailability, isDueSoon } from './plan-words.ts';
import { listAddable, type TripActions, type TripView } from './use-trip.ts';

/** Said of a place when nothing is known about its weather. */
const USUAL_WEATHER = { temp: 15 };

interface SheetProps {
  view: TripView;
  actions: TripActions;
  close: () => void;
}

export interface DayOutfitPickerProps extends SheetProps {
  /** Counted from 0. */
  dayIndex: number;
  /** The kind of garment that opens first. */
  kind?: Slot;
}
export function DayOutfitPicker({ view, actions, dayIndex, kind, close }: DayOutfitPickerProps) {
  const { trip, state, stage, suitcase, getAvailability } = view;
  const day = suitcase.packing.days[dayIndex];
  const typed = trip.temp === undefined ? null : { temp: trip.temp, rain: !!trip.rain };
  const weather = skyOn(trip, dayIndex) ?? typed ?? USUAL_WEATHER;
  const isInSuitcase = (item: Item) => item.status === 'packed';
  return (
    <PiecePicker
      title={date(day.at)}
      start={day.outfit?.o ?? {}}
      firstKind={kind}
      context={ctxOf(state, day.occ, day.at, weather)}
      checkAvailability={item =>
        stage === 'away' ? { k: isInSuitcase(item) ? 'yes' : 'no' } : getAvailability(item)
      }
      close={close}
      onSave={ids => actions.chooseOutfit(dayIndex, ids)}
    />
  );
}

export function AddToListSheet({ view, close }: Omit<SheetProps, 'actions'>) {
  const describe = (item: Item) => {
    const availability = view.getAvailability(item);
    return {
      text: describeAvailability(availability, item),
      isRed: availability.k === 'wash' && isDueSoon(availability.by!, view.now),
    };
  };
  return (
    <PickSheet
      title="Add to packing list"
      items={listAddable(view)}
      describe={describe}
      close={close}
      onSave={ids => view.tickItems(ids, true)}
    />
  );
}

/** Before leaving: what is not ticked is packed after all, or stays at home. */
export function NotPackedSheet({ view, actions, close }: SheetProps) {
  const { unpackedItems, unpackedBasics, suitcase } = view;
  const leave = async (isAll: boolean) => {
    if (await actions.leave(isAll)) {
      close();
    }
  };
  return (
    <Sheet title={`${unpackedItems.length + unpackedBasics.length} not packed`} close={close}>
      {unpackedItems.length > 0 && <GarmentStrip items={unpackedItems} isBig />}
      {unpackedBasics.length > 0 && (
        <p className="text-sm">{unpackedBasics.map(basic => basic.name).join(', ')}</p>
      )}
      <div className={SHEET_FOOTER}>
        {suitcase.tickedCount > 0 && (
          <Button variant="outline" onClick={() => leave(false)}>
            Leave out
          </Button>
        )}
        <Button onClick={() => leave(true)}>
          <Icon name="all" />
          Pack all
        </Button>
      </div>
    </Sheet>
  );
}
