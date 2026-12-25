// The packing list: what has to be washed first, the garments, and the basics. Once the person has left, what was packed.
import { slot } from '../../../../shared/logic.ts';
import type { Item, Slot } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Checkbox } from '../../components/ui/checkbox.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { cn } from '../../lib/cn.ts';
import { soon, wornNote } from '../../lib/words.ts';
import { getNoteClass, TICK_BOX } from './control-classes.ts';
import { type Note } from './outfit-note.ts';
import { describeAvailability, isDueSoon } from './plan-words.ts';
import { type Basic, getBasicId, type Suitcase } from './suitcase.ts';
import type { TripActions, TripView } from './use-trip.ts';

interface PackedGarmentProps {
  item: Item;
  note: Note;
  isPacked: boolean;
  /** Left out when there is nothing to tick any more. */
  onTick?: (isTicked: boolean) => void;
}

/** One piece of the list, ticked once it is in the suitcase. */
function PackedGarment({ item, note, isPacked, onTick }: PackedGarmentProps) {
  const isDealtWith = !!onTick && isPacked;
  return (
    <li>
      <label
        className={cn(
          'flex min-h-14 items-center gap-3 py-1 text-sm font-normal',
          onTick && 'cursor-pointer',
        )}
      >
        {onTick && (
          <Checkbox
            className={TICK_BOX}
            aria-label={item.name}
            checked={isPacked}
            onCheckedChange={isTicked => onTick(!!isTicked)}
          />
        )}
        <span
          className={cn(
            'block h-[46px] w-[38px] shrink-0 bg-tile p-0.5',
            isDealtWith && 'opacity-40',
          )}
        >
          <GarmentPicture
            item={item}
            width={160}
            alt=""
            className="size-full object-contain [&.photo]:object-cover"
          />
        </span>
        <span className={cn('min-w-0 flex-1 truncate', isDealtWith && 'text-muted-foreground')}>
          {item.name}
        </span>
        <span
          className={cn(
            'shrink-0 text-[13px]',
            note.isUrgent ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {note.text}
        </span>
      </label>
    </li>
  );
}

const BULKY_TYPES = ['coat', 'jacket', 'boot', 'hoodie'];
const KNIT_TYPES = ['knit', 'cardigan'];
const THICK_TEXTURES = ['cable', 'waffle', 'fleece'];

/** Worn on the way instead of packed: it takes a third of a cabin bag by itself. */
const isBulky = ({ type, texture }: Item) =>
  BULKY_TYPES.includes(type) || (KNIT_TYPES.includes(type) && THICK_TEXTURES.includes(texture));

/** Beside a garment on the packing list: what is in the way of packing it, else why it is there. */
function getPackingNote(item: Item, view: TripView): Note {
  const { suitcase, state, now, isPlanned, isPacked, getAvailability } = view;
  if (isPlanned && !isPacked(item)) {
    const availability = getAvailability(item);
    const { k: answer, by } = availability;
    const text = describeAvailability(availability, item);
    if (text) {
      return { text, isUrgent: answer === 'no' || (answer === 'wash' && isDueSoon(by!, now)) };
    }
  }
  const firstOutfit = suitcase.packing.days[0]?.outfit;
  if (isBulky(item) && firstOutfit?.ids.includes(item.id)) {
    return { text: 'Wear to travel' };
  }
  return { text: suitcase.addedIds.has(item.id) ? 'Added' : wornNote(item, state) };
}

const ROW = 'flex min-h-14 items-center justify-between gap-3 py-2 text-sm';

interface WashFirstProps {
  load: Suitcase['loads'][number];
  /** Only the first one says what to do. */
  isFirst: boolean;
  now: number;
}
const WashFirst = ({ load: { wash, by }, isFirst, now }: WashFirstProps) => (
  <li className={ROW}>
    <span className="min-w-0">
      <span className="block">{isFirst ? 'Wash first' : wash.name}</span>
      <span className={getNoteClass(isDueSoon(by, now))}>
        {wash.items.map(item => item.name).join(', ')}, by {soon(by)}
      </span>
    </span>
    {isFirst && (
      <Button asChild variant="outline">
        <a href="#laundry">
          <Icon name="washing" size={18} />
          Laundry
        </a>
      </Button>
    )}
  </li>
);

const NotReady = ({ item, onSwap }: { item: Item; onSwap: () => void }) => (
  <li className={ROW}>
    <span>
      {item.name}
      <span className={getNoteClass(true)}>Not ready</span>
    </span>
    <Button variant="outline" size="sm" aria-label={`Swap ${item.name}`} onClick={onSwap}>
      Swap
    </Button>
  </li>
);

interface BasicsListProps {
  basics: Basic[];
  tickedIds: Set<string>;
  onTick: (ids: string[], isTicked: boolean) => void;
}
const BasicsList = ({ basics, tickedIds, onTick }: BasicsListProps) => (
  <>
    <h3 className="mt-5 mb-1 text-sm font-medium">Basics</h3>
    <MovingList className="divide-y border-t">
      {basics.map(({ what, name }) => (
        <li key={what}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-normal">
            <Checkbox
              className={TICK_BOX}
              checked={tickedIds.has(getBasicId(what))}
              onCheckedChange={isTicked => onTick([getBasicId(what)], !!isTicked)}
            />
            {name}
          </label>
        </li>
      ))}
    </MovingList>
  </>
);

const NothingToPack = ({ hasClothes }: { hasClothes: boolean }) => (
  <EmptyState title="Nothing to pack" drawing="suitcase">
    {!hasClothes && (
      <Button asChild>
        <a href="#add">
          <Icon name="plus" />
          Add clothes
        </a>
      </Button>
    )}
  </EmptyState>
);

function PackingListHeader({ view, onPackAll }: { view: TripView; onPackAll: () => void }) {
  const { tickedCount, totalCount, items } = view.suitcase;
  const canPackAll = view.isPlanned && tickedCount < totalCount && items.length > 0;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <h2 className="font-medium">
        {'Packed '}
        <span className="font-normal text-muted-foreground">
          {view.isPlanned ? `${tickedCount} of ${totalCount}` : view.packedItems.length}
        </span>
      </h2>
      {canPackAll && (
        <Button
          variant="ghost"
          className="-mr-3 font-normal text-muted-foreground"
          onClick={onPackAll}
        >
          Pack all
        </Button>
      )}
    </div>
  );
}

interface PackingListProps {
  view: TripView;
  actions: TripActions;
  className: string;
  onSwap: (day: number, kind: Slot) => void;
  onAdd: () => void;
}
export function PackingList({ view, actions, className, onSwap, onAdd }: PackingListProps) {
  const { suitcase, state, now, isPlanned, isPacked, tickItems } = view;
  const { items, basics, tickedIds, notReady, loads, packing } = suitcase;
  /** On the first day that wears it. */
  const swapItem = (item: Item) => {
    const day = packing.days.find(({ outfit }) => outfit?.ids.includes(item.id));
    if (day) {
      onSwap(day.d, slot(item));
    }
  };
  return (
    <section aria-label={isPlanned ? 'Packing list' : 'Packed'} className={className}>
      <PackingListHeader view={view} onPackAll={actions.packAll} />
      <MovingList className="divide-y border-t">
        {loads.map((load, index) => (
          <WashFirst key={load.wash.id} load={load} isFirst={index === 0} now={now} />
        ))}
        {notReady.map(item => (
          <NotReady key={item.id} item={item} onSwap={() => swapItem(item)} />
        ))}
        {(isPlanned ? items : view.packedItems).map(item => (
          <PackedGarment
            key={item.id}
            item={item}
            note={getPackingNote(item, view)}
            isPacked={isPacked(item)}
            onTick={isPlanned ? isTicked => tickItems([item.id], isTicked) : undefined}
          />
        ))}
      </MovingList>
      {isPlanned && !items.length && <NothingToPack hasClothes={state.items.length > 0} />}
      {isPlanned && (
        <>
          <Button variant="outline" className="mt-2 w-full" onClick={onAdd}>
            <Icon name="plus" size={18} />
            Add
          </Button>
          <BasicsList basics={basics} tickedIds={tickedIds} onTick={tickItems} />
        </>
      )}
    </section>
  );
}
