// One trip: an outfit for each day, and beside them the packing list to tick off with what has to be washed first.
import { type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ctxOf, DAY, skyOn, tripWashes } from '../../../../shared/logic.ts';
import type { Slot, Trip } from '../../../../shared/types.ts';
import { type Item } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { date } from '../../lib/words.ts';
import { PickSheet } from '../wardrobe/PickSheet.tsx';
import { PiecePicker } from '../wardrobe/PiecePicker.tsx';
import { SHEET_FOOTER } from './control-classes.ts';
import { GarmentStrip } from './GarmentStrip.tsx';
import { PackingList } from './PackingList.tsx';
import { describeAvailability, formatDateSpan, isDueSoon } from './plan-words.ts';
import { type Suitcase } from './suitcase.ts';
import { TripDayRow } from './TripDayRow.tsx';
import { TripHeader } from './TripHeader.tsx';
import { describeOutfit, groupSuitcase } from './trip-list.ts';
import { describeTripWeather, nameTripDay } from './trip-words.ts';
import {
  listAddable,
  type TripActions,
  type TripView,
  useTrip,
  useTripActions,
} from './use-trip.ts';

// What opens over the page of a trip: another outfit for a day, more things to pack, and what is not packed yet.

/** Said of a place when nothing is known about its weather. */
const USUAL_WEATHER = { temp: 15 };

interface SheetProps {
  view: TripView;
  actions: TripActions;
  close: () => void;
}

interface DayOutfitPickerProps extends SheetProps {
  /** Counted from 0. */
  dayIndex: number;
  /** The kind of garment that opens first. */
  kind?: Slot;
}
function DayOutfitPicker({ view, actions, dayIndex, kind, close }: DayOutfitPickerProps) {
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

function AddToListSheet({ view, close }: Omit<SheetProps, 'actions'>) {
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
function NotPackedSheet({ view, actions, close }: SheetProps) {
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

// The trip on paper: the packing list with boxes to tick with a pen, and what to wear on each day.

const HIDE_THE_APP = 'print:[&>*:not([data-paper])]:hidden!';

/** Shown on paper instead of the app. */
function Paper({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.body.classList.add(HIDE_THE_APP);
    return () => document.body.classList.remove(HIDE_THE_APP);
  }, []);
  return createPortal(
    <div
      data-paper
      aria-hidden="true"
      className="hidden bg-white text-[11pt] leading-snug text-black print:block"
    >
      {children}
    </div>,
    document.body,
  );
}

const PenBox = ({ isTicked }: { isTicked: boolean }) => (
  <span className="mt-[2pt] grid size-[10pt] shrink-0 place-items-center border border-black text-[8pt] leading-none">
    {isTicked ? '✓' : ''}
  </span>
);

const PrintedList = ({ suitcase }: { suitcase: Suitcase }) => (
  <div className="mt-5 columns-2 gap-10">
    {groupSuitcase(suitcase).map(({ name, lines }) => (
      <section key={name} className="mb-4 break-inside-avoid">
        <h2 className="mb-1 font-medium">{name}</h2>
        <ul>
          {lines.map(({ id, text }) => (
            <li key={id} className="flex gap-2 py-0.5">
              <PenBox isTicked={suitcase.tickedIds.has(id)} />
              {text}
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);

function PrintedTrip({ trip, suitcase }: { trip: Trip; suitcase: Suitcase }) {
  const weather = describeTripWeather(trip);
  return (
    <Paper>
      <h1 className="text-[20pt] font-medium">{trip.place}</h1>
      <p>
        {formatDateSpan(trip.from, trip.days)}
        {weather && `, ${weather}`}
      </p>
      <PrintedList suitcase={suitcase} />
      <h2 className="mt-4 mb-1 font-medium">Days</h2>
      <table className="w-full">
        <tbody>
          {suitcase.packing.days.map(day => (
            <tr key={day.d} className="break-inside-avoid border-t border-neutral-300 align-top">
              <th className="py-1 pr-4 text-left font-normal whitespace-nowrap">{date(day.at)}</th>
              <td className="py-1 pr-4 whitespace-nowrap">{nameTripDay(trip, day)}</td>
              <td className="py-1">{describeOutfit(day)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Paper>
  );
}

export function TripScreen({ id }: { id: string }) {
  const { s: state } = useApp();
  const trip = state.trips.find(trip => trip.id === id);
  if (trip) {
    return <TripPage saved={trip} />;
  }
  return (
    <Page>
      <EmptyState title="Trip not found" drawing="missing">
        <Button asChild variant="outline">
          <a href="#plan">Plan</a>
        </Button>
      </EmptyState>
    </Page>
  );
}

/** "Thu 31 Dec – Sun 3 Jan. 8° to 14°. Hand luggage. Washing on Sat" */
function describeTrip(trip: Trip) {
  const washDays = tripWashes(trip).map(day => date(trip.from + day * DAY).split(' ')[0]);
  return [
    formatDateSpan(trip.from, trip.days),
    describeTripWeather(trip),
    trip.how?.bag === 'hand' && 'Hand luggage',
    washDays.length > 0 && `Washing on ${washDays.join(', ')}`,
  ]
    .filter(Boolean)
    .join('. ');
}

interface NextStepProps {
  view: TripView;
  onLeave: () => void;
  onFinish: () => void;
}
const NextStep = ({ view, onLeave, onFinish }: NextStepProps) =>
  view.isPlanned ? (
    <Button className="shrink-0" onClick={onLeave}>
      <Icon name="luggage" size={18} />
      Done packing
    </Button>
  ) : (
    <Button className="shrink-0" onClick={onFinish}>
      <Icon name="house" size={18} />
      Finish trip
    </Button>
  );

function TripDays({
  view,
  onSwap,
}: {
  view: TripView;
  onSwap: (day: number, kind?: Slot) => void;
}) {
  const { trip, suitcase, today, isDone } = view;
  const { days, stale } = suitcase.packing;
  return (
    <div className="min-w-0">
      <p className="mb-3 text-sm text-muted-foreground">{describeTrip(trip)}</p>
      <h2 className="sr-only">Days</h2>
      <ul className="divide-y border-t">
        {days.map(day => (
          <TripDayRow
            key={day.d}
            trip={trip}
            day={day}
            isToday={day.d === today}
            canEdit={!isDone}
            staleItems={stale.filter(({ d }) => d === day.d).map(({ item }) => item)}
            onSwap={kind => onSwap(day.d, kind)}
          />
        ))}
      </ul>
    </div>
  );
}

function TripPage({ saved }: { saved: Trip }) {
  const isWide = useWide();
  const view = useTrip(saved);
  const actions = useTripActions(view);
  const [swapping, setSwapping] = useState<{ day: number; kind?: Slot } | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const { trip, suitcase, isDone, unpackedItems, unpackedBasics } = view;
  const swap = (day: number, kind?: Slot) => setSwapping({ day, kind });
  const leave = () => {
    if (unpackedItems.length || unpackedBasics.length) {
      setIsLeaving(true);
    } else {
      actions.leave(true);
    }
  };
  const nextStep = !isDone && <NextStep view={view} onLeave={leave} onFinish={actions.finish} />;
  return (
    <Page>
      <div className={isWide ? TWO_COLUMNS : ''}>
        <TripHeader view={view} actions={actions} isWide={isWide} nextStep={nextStep} />
        <TripDays view={view} onSwap={swap} />
        <PackingList
          view={view}
          actions={actions}
          className={isWide ? SIDE_COLUMN : 'mt-4'}
          onSwap={swap}
          onAdd={() => setIsAdding(true)}
        />
      </div>
      {!isWide && nextStep && (
        <div
          id="dock"
          className="sticky bottom-[calc(54px+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-6 -mb-[calc(4.5rem-54px+4rem)] grid border-t bg-background px-4 py-3"
        >
          {nextStep}
        </div>
      )}
      {swapping && (
        <DayOutfitPicker
          view={view}
          actions={actions}
          dayIndex={swapping.day}
          kind={swapping.kind}
          close={() => setSwapping(null)}
        />
      )}
      {isLeaving && (
        <NotPackedSheet view={view} actions={actions} close={() => setIsLeaving(false)} />
      )}
      {isAdding && <AddToListSheet view={view} close={() => setIsAdding(false)} />}
      <PrintedTrip trip={trip} suitcase={suitcase} />
    </Page>
  );
}
