import { useState } from 'react';
import type { Forecast } from '../../../../shared/types.ts';
import { type Hour } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { time } from '../../lib/words.ts';
import { TownSheet } from '../you/settings/TownSheet.tsx';
import {
  formatDegrees,
  formatHour,
  listHoursAhead,
  summariseWeather,
  toDayKey,
} from './forecast.ts';
import { SkyIcon } from './SkyIcon.tsx';
import { describeSky } from './sky-kinds.ts';

const HOURS_SHOWN = 36;
const DAYS_SHOWN = 10;
/** A smaller chance of rain is not worth a number. */
const CHANCE_SHOWN = 20;

type Day = Forecast['days'][number];
/** The coldest and the warmest of the whole week. */
interface Scale {
  low: number;
  high: number;
}

const mayRain = ({ chance }: { chance?: number }) => (chance ?? 0) >= CHANCE_SHOWN;

interface WeatherSheetProps {
  forecast: Forecast;
  now: number;
  close: () => void;
}

/** Hours to scroll through, then the days with their range against the whole week. */
function WeatherSheet({ forecast, now, close }: WeatherSheetProps) {
  const today = toDayKey(now);
  const days = forecast.days.filter(day => day.date >= today).slice(0, DAYS_SHOWN);
  const scale = {
    low: Math.min(...days.map(day => day.min)),
    high: Math.max(...days.map(day => day.max)),
  };
  return (
    <Sheet title={forecast.place} close={close} isWide>
      <CurrentFacts current={forecast.now} today={days[0]} />
      <HourList hours={listHoursAhead(forecast, now, HOURS_SHOWN)} now={now} />
      <ul className="divide-y" aria-label="Next days">
        {days.map(day => (
          <DayRow key={day.date} day={day} isToday={day.date === today} scale={scale} />
        ))}
      </ul>
    </Sheet>
  );
}

function CurrentFacts({ current, today }: { current: Forecast['now']; today?: Day }) {
  const facts: [name: string, value: string | undefined][] = [
    ['Feels like', formatDegrees(current.feels)],
    ['Wind', current.wind === undefined ? undefined : `${current.wind} km/h`],
    ['Humidity', current.humidity === undefined ? undefined : `${current.humidity}%`],
    ['Sunrise', today?.sunrise ? time(today.sunrise) : undefined],
    ['Sunset', today?.sunset ? time(today.sunset) : undefined],
  ];
  return (
    <dl className="grid grid-cols-3 gap-x-6 gap-y-3 sm:grid-cols-5">
      {facts
        .filter(([, value]) => value)
        .map(([name, value]) => (
          <div key={name}>
            <dt className="text-[13px] text-muted-foreground">{name}</dt>
            <dd className="text-sm tabular-nums">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

function HourList({ hours, now }: { hours: Hour[]; now: number }) {
  // when it may rain somewhere in this row, every column keeps the room for it and the rows line up
  const hasChances = hours.some(mayRain);
  return (
    <ul
      className="-mx-5 flex gap-1 overflow-x-auto border-y px-5 py-3 [scrollbar-width:thin]"
      aria-label="Next hours"
      tabIndex={0}
    >
      {hours.map(hour => (
        <li
          key={hour.at}
          className="grid shrink-0 content-start justify-items-center gap-1.5 text-[13px] leading-none whitespace-nowrap tabular-nums w-13"
        >
          <span className="text-muted-foreground">
            {hour.at <= now ? 'Now' : formatHour(hour.at)}
          </span>
          <SkyIcon sky={hour} size={24} />
          <span className="text-[15px]">{formatDegrees(hour.temp)}</span>
          {hasChances && <span className="h-[1em]">{mayRain(hour) && `${hour.chance}%`}</span>}
        </li>
      ))}
    </ul>
  );
}

/** "Thu". */
const formatWeekday = (date: string) =>
  new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'long' }).slice(0, 3);

function DayRow({ day, isToday, scale }: { day: Day; isToday: boolean; scale: Scale }) {
  return (
    <li className="flex min-h-12 items-center gap-3 text-sm">
      <span className="w-20 shrink-0">
        {isToday ? 'Today' : formatWeekday(day.date)}
        {!isToday && <span className="text-muted-foreground"> {+day.date.slice(8)}</span>}
      </span>
      <span className="flex w-16 shrink-0 items-center gap-1.5" title={describeSky(day)}>
        <SkyIcon sky={day} />
        {mayRain(day) && (
          <span className="text-[13px] text-muted-foreground tabular-nums">{day.chance}%</span>
        )}
        <span className="sr-only">{describeSky(day)}</span>
      </span>
      <span className="w-9 shrink-0 text-right text-muted-foreground tabular-nums">
        {formatDegrees(day.min)}
      </span>
      <RangeBar day={day} scale={scale} />
      <span className="w-9 shrink-0 tabular-nums">{formatDegrees(day.max)}</span>
      <span className="w-18 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums max-sm:hidden">
        {day.wind !== undefined && `${day.wind} km/h`}
      </span>
    </li>
  );
}

function RangeBar({ day, scale: { low, high } }: { day: Day; scale: Scale }) {
  const width = Math.max(1, high - low);
  return (
    <span className="relative h-1 min-w-10 flex-1 rounded-full bg-muted" aria-hidden="true">
      <span
        className="absolute inset-y-0 rounded-full bg-foreground"
        style={{
          left: `${((day.min - low) / width) * 100}%`,
          right: `${((high - day.max) / width) * 100}%`,
        }}
      />
    </span>
  );
}

interface WeatherNowProps {
  forecast: Forecast;
  now: number;
  /** Shorter, for the bar at the top of a phone. */
  isInBar?: boolean;
}

/** In one line: now, what is coming, and the range of the day. Opens the hours and the week. */
export function WeatherNow({ forecast, now, isInBar }: WeatherNowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { sky, temperature, word, range } = summariseWeather(forecast, now);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Weather in ${forecast.place}, ${temperature}, ${word}`}
        onClick={() => setIsOpen(true)}
        className={cn(
          'flex items-center text-left text-sm',
          isInBar
            ? 'min-h-11 min-w-0 gap-2 px-1'
            : 'min-h-12 w-full gap-2.5 border-b hover:bg-muted/50',
        )}
      >
        <SkyIcon sky={sky} />
        <span className="text-base font-medium tabular-nums">{temperature}</span>
        <span className="min-w-0 flex-1 truncate">{word}</span>
        {range && !isInBar && (
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {range.low} to {range.high}
          </span>
        )}
        {!isInBar && <Icon name="next" size={18} />}
      </button>
      {isOpen && <WeatherSheet forecast={forecast} now={now} close={() => setIsOpen(false)} />}
    </>
  );
}

/** Where no town is known yet. It is chosen on the spot. */
export function ChooseTown() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="flex min-h-12 w-full items-center gap-3 border-b text-left text-sm hover:bg-muted/50"
      >
        <Icon name="sun" />
        Choose your town for the weather
      </button>
      {isOpen && <TownSheet close={() => setIsOpen(false)} />}
    </>
  );
}
