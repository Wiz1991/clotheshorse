import { useState } from 'react';
import type { Forecast } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { TownSheet } from '../you/settings/TownSheet.tsx';
import { summariseWeather } from './forecast.ts';
import { SkyIcon } from './SkyIcon.tsx';
import { WeatherSheet } from './WeatherSheet.tsx';

export interface WeatherNowProps {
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
