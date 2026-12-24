// The trip on paper: the packing list with boxes to tick with a pen, and what to wear on each day.
import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Trip } from '../../../../shared/types.ts';
import { date } from '../../lib/words.ts';
import { formatDateSpan } from './plan-words.ts';
import type { Suitcase } from './suitcase.ts';
import { describeOutfit, groupSuitcase } from './trip-list.ts';
import { describeTripWeather, nameTripDay } from './trip-words.ts';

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

export function PrintedTrip({ trip, suitcase }: { trip: Trip; suitcase: Suitcase }) {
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
