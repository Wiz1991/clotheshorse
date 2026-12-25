// One trip: an outfit for each day, and beside them the packing list to tick off with what has to be washed first.
import { useState } from 'react';
import { DAY, tripWashes } from '../../../../shared/logic.ts';
import type { Slot, Trip } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { date } from '../../lib/words.ts';
import { PackingList } from './PackingList.tsx';
import { PrintedTrip } from './PrintedTrip.tsx';
import { formatDateSpan } from './plan-words.ts';
import { TripDayRow } from './TripDayRow.tsx';
import { TripHeader } from './TripHeader.tsx';
import { AddToListSheet, DayOutfitPicker, NotPackedSheet } from './TripSheets.tsx';
import { describeTripWeather } from './trip-words.ts';
import { type TripView, useTrip, useTripActions } from './use-trip.ts';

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
