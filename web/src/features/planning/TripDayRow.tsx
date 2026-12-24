import { pieces, slot, type TripDay } from '../../../../shared/logic.ts';
import type { Item, Slot, Trip } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { tryOn } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { able, date } from '../../lib/words.ts';
import { nameInSentence } from './plan-words.ts';
import { TripDayWeather } from './TripDayWeather.tsx';
import { nameTripDay } from './trip-words.ts';

const PICTURE_BOX = 'block h-18 min-w-0 max-w-15 flex-1 bg-tile p-1 sm:h-[102px] sm:max-w-21';

/** A picture of the outfit. With `onSwap` it is a button. */
function OutfitPiece({ item, onSwap }: { item: Item; onSwap?: () => void }) {
  const picture = (
    <GarmentPicture
      item={item}
      width={240}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  );
  if (!onSwap) {
    return (
      <span className={PICTURE_BOX} title={item.name}>
        {picture}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={cn(PICTURE_BOX, 'hover:opacity-70')}
      aria-label={`Swap ${item.name}`}
      title={item.name}
      onClick={onSwap}
    >
      {picture}
    </button>
  );
}

const TryOnLink = ({ items, dayDate }: { items: Item[]; dayDate: string }) => (
  <Button
    asChild
    variant="outline"
    className="max-sm:size-11 max-sm:border-0 max-sm:bg-transparent max-sm:p-0"
  >
    <a href={tryOn(items)} aria-label={`Try on, ${dayDate}`}>
      <Icon name="person" size={18} />
      <span className="max-sm:hidden">Try on</span>
    </a>
  </Button>
);

export interface TripDayRowProps {
  trip: Trip;
  day: TripDay;
  isToday: boolean;
  canEdit: boolean;
  /** Worn that day although it should be washed first. */
  staleItems: Item[];
  /** Opens the choice for one kind of garment, or for the whole outfit. */
  onSwap: (kind?: Slot) => void;
}
/** What a day is for and what to wear on it. Each picture opens the choice for that piece. */
export function TripDayRow({ trip, day, isToday, canEdit, staleItems, onSwap }: TripDayRowProps) {
  const { s: state } = useApp();
  const dayDate = date(day.at);
  const items = day.outfit ? pieces(day.outfit.o) : [];
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[172px_minmax(0,1fr)_auto]">
      <div className="col-span-2 flex items-baseline justify-between gap-3 sm:col-span-1 sm:block">
        <h3 className="text-[15px] font-medium">{isToday ? 'Today' : dayDate}</h3>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <TripDayWeather trip={trip} day={day.d} />
          <span className="truncate">{nameTripDay(trip, day)}</span>
        </p>
      </div>
      {items.length ? (
        <div role="group" aria-label={`Outfit, ${dayDate}`} className="flex gap-1">
          {items.map(item => (
            <OutfitPiece
              key={item.id}
              item={item}
              onSwap={canEdit ? () => onSwap(slot(item)) : undefined}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No outfit</p>
      )}
      {items.length > 0 && able(state, 'tryon') && <TryOnLink items={items} dayDate={dayDate} />}
      {staleItems.length > 0 && (
        <p className="col-span-full text-[13px] text-warn sm:col-start-2">
          Not fresh: {staleItems.map(nameInSentence).join(', ')}
        </p>
      )}
      {canEdit && !items.length && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Choose items, ${dayDate}`}
          onClick={() => onSwap()}
        >
          Choose items
        </Button>
      )}
    </li>
  );
}
