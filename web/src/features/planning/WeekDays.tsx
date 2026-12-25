// The seven days of a week: columns on a laptop, rows on a phone.
import { weatherAt } from '../../../../shared/logic.ts';
import type { State } from '../../../../shared/types.ts';
import { type Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { getOutfitNote } from './outfit-note.ts';
import type { WeekDay } from './use-week.ts';
import { type DayOutfit, isToday } from './week.ts';

// One outfit in the week: in the column of its day on a laptop, in the row of its day on a phone.

const MOST_PICTURES = 5;

const OutfitPicture = ({ item, className }: { item: Item; className: string }) => (
  <span className={cn('block bg-tile p-1', className)}>
    <GarmentPicture
      item={item}
      width={240}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  </span>
);

/** One outfit fills the column, more of them stand under each other with smaller pictures. */
function getPictureLayout(outfitCount: number) {
  if (outfitCount < 2) {
    return { columns: '', height: 'h-[102px]' };
  }
  return outfitCount < 3
    ? { columns: 'grid-cols-2', height: 'h-[76px]' }
    : { columns: 'grid-cols-3', height: 'h-12' };
}

interface ColumnOutfitProps {
  outfit: DayOutfit;
  /** how many the day has */
  outfitCount: number;
  state: State;
  isOpen: boolean;
  onOpen: () => void;
}
function ColumnOutfit({ outfit, outfitCount, state, isOpen, onOpen }: ColumnOutfitProps) {
  const note = getOutfitNote(outfit, state);
  const { columns, height } = getPictureLayout(outfitCount);
  return (
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={onOpen}
      className="group block w-full press-row text-left"
    >
      <span
        className={cn(
          'block truncate text-sm font-medium underline-offset-4 group-hover:underline',
          outfit.kind === 'past' && 'text-muted-foreground',
        )}
      >
        {outfit.title}
      </span>
      <span
        className={cn(
          'mb-1.5 block min-h-5 truncate text-[13px]',
          note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {note.text}
      </span>
      <span className={cn('grid gap-1', columns)}>
        {outfit.items.slice(0, MOST_PICTURES).map(item => (
          <OutfitPicture key={item.id} item={item} className={height} />
        ))}
      </span>
    </button>
  );
}

type RowOutfitProps = Pick<ColumnOutfitProps, 'outfit' | 'state' | 'onOpen'>;
function RowOutfit({ outfit, state, onOpen }: RowOutfitProps) {
  const note = getOutfitNote(outfit, state);
  return (
    <button type="button" onClick={onOpen} className="block w-full press-row text-left">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span
          className={cn('truncate text-[15px]', outfit.kind === 'past' && 'text-muted-foreground')}
        >
          {outfit.title}
        </span>
        <span
          className={cn(
            'shrink-0 text-[13px]',
            note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {note.text}
        </span>
      </span>
      <span className="flex gap-1">
        {outfit.items.slice(0, MOST_PICTURES).map(item => (
          <OutfitPicture key={item.id} item={item} className="h-[50px] w-[42px] p-0.5!" />
        ))}
      </span>
    </button>
  );
}

const formatWeekday = (day: number) =>
  new Date(day).toLocaleDateString('en-GB', { weekday: 'short' });
/** "Thu 24 Dec" */
export const formatWeekDate = (day: number) =>
  new Date(day)
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(',', '');

const Weekday = ({ day, isNow }: { day: number; isNow: boolean }) => (
  <span className={isNow ? '' : 'text-muted-foreground'}>{formatWeekday(day)}</span>
);
const DayNumber = ({ day, isNow }: { day: number; isNow: boolean }) => (
  <span className={cn('tabular-nums', isNow && 'rounded-sm bg-foreground px-1.5 text-background')}>
    {new Date(day).getDate()}
  </span>
);

interface DayProps {
  weekDay: WeekDay;
  state: State;
  /** Opens the outfit with this key; an empty key opens the day. */
  onOpen: (key: string) => void;
}
/** Still to come, or today, with nothing planned. */
function isFreeDay({ day, outfits }: WeekDay, state: State) {
  return !outfits.length && (isToday(day, state.now) || day > state.now);
}

function DayRow({ weekDay, state, onOpen }: DayProps) {
  const { day, outfits } = weekDay;
  const isNow = isToday(day, state.now);
  const isFree = isFreeDay(weekDay, state);
  return (
    <li
      aria-label={formatWeekDate(day)}
      aria-current={isNow ? 'date' : undefined}
      className={cn(
        'grid grid-cols-[52px_minmax(0,1fr)] py-3',
        (outfits.length > 0 || isFree) && 'min-h-23',
      )}
    >
      <span className="grid content-start justify-items-center gap-0.5 pr-3 text-[13px]">
        <Weekday day={day} isNow={isNow} />
        <span className="text-[15px] font-medium">
          <DayNumber day={day} isNow={isNow} />
        </span>
      </span>
      <div className="grid content-start gap-4">
        {outfits.map(outfit => (
          <RowOutfit
            key={outfit.key}
            outfit={outfit}
            state={state}
            onOpen={() => onOpen(outfit.key)}
          />
        ))}
        {isFree && (
          <Button
            variant="ghost"
            className="mt-2 -ml-3 justify-self-start font-normal text-muted-foreground"
            onClick={() => onOpen('')}
          >
            <Icon name="plus" size={18} />
            Plan
          </Button>
        )}
      </div>
    </li>
  );
}

interface DayColumnProps extends DayProps {
  /** Its panel stands beside the week. */
  isShown: boolean;
  chosen?: DayOutfit;
}
function DayColumn({ weekDay, state, onOpen, isShown, chosen }: DayColumnProps) {
  const { day, outfits } = weekDay;
  const isNow = isToday(day, state.now);
  const weather = weatherAt(state, day);
  const hasWeather = weather.known && (isNow || day >= state.now);
  return (
    <li
      aria-label={formatWeekDate(day)}
      aria-current={isNow ? 'date' : undefined}
      className={cn('min-w-0 border-t p-1.5', isShown && 'bg-card')}
    >
      <button
        type="button"
        aria-label={formatWeekDate(day)}
        aria-pressed={isShown}
        onClick={() => onOpen('')}
        className="flex h-9 w-full pointer-coarse:h-11 items-center gap-2 text-sm"
      >
        <Weekday day={day} isNow={isNow} />
        <DayNumber day={day} isNow={isNow} />
        {hasWeather && (
          <span className="ml-auto text-muted-foreground">{Math.round(weather.temp)}°</span>
        )}
      </button>
      <div className="grid gap-3.5">
        {outfits.map(outfit => (
          <ColumnOutfit
            key={outfit.key}
            outfit={outfit}
            outfitCount={outfits.length}
            state={state}
            isOpen={isShown && chosen === outfit}
            onOpen={() => onOpen(outfit.key)}
          />
        ))}
        {isFreeDay(weekDay, state) && (
          <button
            type="button"
            aria-label={`Plan ${formatWeekDate(day)}`}
            onClick={() => onOpen('')}
            className="mt-[46px] grid h-[102px] place-items-center border border-dashed text-muted-foreground hover:text-foreground"
          >
            <Icon name="plus" />
          </button>
        )}
      </div>
    </li>
  );
}

interface WeekDaysProps {
  days: WeekDay[];
  state: State;
  isWide: boolean;
  /** The day in the panel, and its outfit there. */
  shownDay?: number;
  chosen?: DayOutfit;
  onOpen: (day: number, key: string) => void;
}
export function WeekDays({ days, state, isWide, shownDay, chosen, onOpen }: WeekDaysProps) {
  if (!isWide) {
    return (
      <ol aria-label="Week" className="divide-y">
        {days.map(weekDay => (
          <DayRow
            key={weekDay.day}
            weekDay={weekDay}
            state={state}
            onOpen={key => onOpen(weekDay.day, key)}
          />
        ))}
      </ol>
    );
  }
  return (
    <ol aria-label="Week" className="grid grid-cols-7 gap-x-1 min-h-[calc(100dvh-14rem)]">
      {days.map(weekDay => (
        <DayColumn
          key={weekDay.day}
          weekDay={weekDay}
          state={state}
          isShown={weekDay.day === shownDay}
          chosen={chosen}
          onOpen={key => onOpen(weekDay.day, key)}
        />
      ))}
    </ol>
  );
}
