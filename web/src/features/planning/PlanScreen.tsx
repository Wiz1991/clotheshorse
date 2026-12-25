// A week, and what is worn on each day of it. A day can hold several outfits. What was tapped opens beside the week, or in a sheet on a phone.
import { DAY } from '../../../../shared/logic.ts';
import type { State, Trip } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { TopBar } from '../../components/TopBar.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { Passing } from '../../components/ui/Passing.tsx';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { date } from '../../lib/words.ts';
import { openAssistant } from '../assistant/assistant-store.ts';
import { DayPanel } from './DayPanel.tsx';
import { describeWashBy, formatDateSpan, isDueSoon } from './plan-words.ts';
import { fillSuitcase } from './suitcase.ts';
import { useWeek, type Week } from './use-week.ts';
import { formatWeekDate, WeekDays } from './WeekDays.tsx';
import { findChosenOutfit, formatWeek, isToday } from './week.ts';

/** A trip is made by talking: this opens the conversation with the first words written. */
const startTrip = () => openAssistant({ text: 'Trip to ' });

const WeekArrows = ({ week }: { week: Week }) => (
  <>
    <Button
      variant="ghost"
      size="icon"
      className="-ml-3 shrink-0"
      aria-label="Week before"
      title="Week before"
      disabled={!week.canGoBack}
      onClick={() => week.moveBy(-1)}
    >
      <Icon name="back" />
    </Button>
    {/* as wide as the longest one, so that the arrow stays under the finger */}
    <h1
      className="min-w-32 shrink-0 text-center text-base font-medium tabular-nums"
      aria-live="polite"
    >
      {formatWeek(week.days.map(({ day }) => day))}
    </h1>
    <Button
      variant="ghost"
      size="icon"
      className="mr-auto shrink-0"
      aria-label="Next week"
      title="Next week"
      disabled={!week.canGoOn}
      onClick={() => week.moveBy(1)}
    >
      <Icon name="next" />
    </Button>
  </>
);

/** Which week it is, and what can be added to it. */
function WeekHeader({ week, isWide }: { week: Week; isWide: boolean }) {
  if (isWide) {
    return (
      <div className="mb-3 flex min-h-11 items-center gap-2">
        <WeekArrows week={week} />
        <Button variant="outline" onClick={startTrip}>
          <Icon name="luggage" size={18} />
          Trip
        </Button>
        <Button variant="outline" onClick={week.addPlan}>
          <Icon name="plus" size={18} />
          Plan
        </Button>
      </div>
    );
  }
  return (
    <TopBar>
      <WeekArrows week={week} />
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 max-[359px]:hidden"
        aria-label="Trip"
        title="Trip"
        onClick={startTrip}
      >
        <Icon name="luggage" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label="Plan"
        title="Plan"
        onClick={week.addPlan}
      >
        <Icon name="plus" />
      </Button>
    </TopBar>
  );
}

/** How far it is with packing, or what has to be washed for it now. */
function describeProgress(trip: Trip, state: State) {
  if (trip.state === 'done') {
    return '';
  }
  if (trip.state === 'away') {
    return `Until ${date(trip.from + (trip.days - 1) * DAY)}`;
  }
  const { tickedCount, totalCount, loads } = fillSuitcase(state, trip);
  const [next] = loads;
  if (next && isDueSoon(next.by, state.now)) {
    return describeWashBy(next.wash.items[0], next.by);
  }
  return `${tickedCount} of ${totalCount} packed`;
}

/** The trips under the week, each with a link to its page. */
function TripLinks({ trips, state }: { trips: Trip[]; state: State }) {
  return (
    <MovingList aria-label="Trips" className="divide-y border-t">
      {trips.map(trip => (
        <li key={trip.id}>
          <a
            href={'#trip-' + encodeURIComponent(trip.id)}
            className="flex min-h-14 press-row items-center gap-3 text-sm no-underline"
          >
            <span className="font-medium">{trip.place}</span>
            <span className="mr-auto truncate text-muted-foreground">
              {formatDateSpan(trip.from, trip.days)}
            </span>
            <span className="shrink-0 text-muted-foreground">{describeProgress(trip, state)}</span>
            <Icon name="next" size={18} />
          </a>
        </li>
      ))}
    </MovingList>
  );
}

const getEnd = (trip: Trip) => trip.from + trip.days * DAY;
const isOver = (trip: Trip, now: number) =>
  trip.state === 'done' || (trip.state !== 'away' && getEnd(trip) <= now);

/** In a past week the trips of that week, otherwise all that are not over. */
function listTrips(trips: Trip[], { days, state, isPastWeek }: Week) {
  const [monday, sunday] = [days[0].day, days[6].day];
  const isInWeek = (trip: Trip) => trip.from <= sunday && getEnd(trip) > monday;
  return trips
    .filter(trip => (isPastWeek ? isInWeek(trip) : !isOver(trip, state.now)))
    .sort((one, other) => one.from - other.from);
}

/** The day that was tapped. Beside the week there is always one: today, or else the Monday. */
function findShownDay(
  days: Week['days'],
  state: State,
  openDay: number | undefined,
  isWide: boolean,
) {
  const opened = days.find(({ day }) => day === openDay);
  if (opened || !isWide) {
    return opened;
  }
  return days.find(({ day }) => isToday(day, state.now)) ?? days[0];
}

export function PlanScreen({ id }: { id: string }) {
  const { s: saved } = useApp();
  const isWide = useWide();
  const week = useWeek(id);
  const { state, days, open, setOpen } = week;
  const shown = findShownDay(days, state, open?.day, isWide);
  const chosen = shown && findChosenOutfit(shown.outfits, open?.key);
  const trips = listTrips(saved.trips, week);
  return (
    <Page>
      <div className={isWide ? TWO_COLUMNS : ''}>
        <WeekHeader week={week} isWide={isWide} />
        <div className="min-w-0">
          <h2 className="sr-only">Week</h2>
          <div className="overflow-x-clip">
            <Passing position={week.offset}>
              <WeekDays
                days={days}
                state={state}
                isWide={isWide}
                shownDay={shown?.day}
                chosen={chosen}
                onOpen={(day, key) => setOpen({ day, key })}
              />
            </Passing>
          </div>
          {trips.length > 0 && <TripLinks trips={trips} state={state} />}
        </div>
        {shown && (
          <div className={isWide ? SIDE_COLUMN : ''}>
            <DayPanel
              // a new panel, so that it opens with the styles to choose from
              key={shown.day + (open?.isAdding ? '+' : '')}
              day={shown.day}
              title={formatWeekDate(shown.day)}
              outfits={shown.outfits}
              open={chosen}
              onChoose={key => setOpen({ day: shown.day, key, isAdding: open?.isAdding })}
              startsAdding={open?.isAdding}
              close={() => setOpen(null)}
            />
          </div>
        )}
      </div>
    </Page>
  );
}
