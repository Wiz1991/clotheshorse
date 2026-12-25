// A week, and what is worn on each day of it. A day can hold several outfits. What was tapped opens beside the week, or in a sheet on a phone.

import { DAY } from '../../../../shared/logic.ts';
import type { State, Trip } from '../../../../shared/types.ts';
import { Page } from '../../components/Page.tsx';
import { SIDE_COLUMN, TWO_COLUMNS } from '../../components/SidePanel.tsx';
import { useArrival } from '../../lib/motion/use-arrival.ts';
import { useApp } from '../../lib/store.tsx';
import { useWide } from '../../lib/wide.ts';
import { DayPanel } from './DayPanel.tsx';
import { TripLinks } from './TripLinks.tsx';
import { useWeek, type Week } from './use-week.ts';
import { formatWeekDate, WeekDays } from './WeekDays.tsx';
import { WeekHeader } from './WeekHeader.tsx';
import { findChosenOutfit, isToday } from './week.ts';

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
  const row = useArrival<HTMLDivElement>(week.offset);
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
            <div ref={row}>
              <WeekDays
                days={days}
                state={state}
                isWide={isWide}
                shownDay={shown?.day}
                chosen={chosen}
                onOpen={(day, key) => setOpen({ day, key })}
              />
            </div>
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
