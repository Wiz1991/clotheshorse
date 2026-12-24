import { clsx } from 'clsx';
import type { State } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { time } from '../../lib/words.ts';
import { summariseWeather } from '../weather/forecast.ts';
import { SkyIcon } from '../weather/SkyIcon.tsx';
import type { Wall } from './use-wall.ts';
import { MUTED } from './wall-classes.ts';

const formatDate = (at: number) =>
  new Date(at)
    .toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(',', '');

/** Whose wall this is. Nothing when it hangs there for one person, who knows. */
function findOwnerName({ wall: people = [] }: State) {
  return people.length > 1 ? people.find(person => person.on)?.name : undefined;
}

interface HeaderProps {
  wall: Wall;
  isFit: boolean;
  /** It stands in the column beside the outfit, not above it. */
  isBeside: boolean;
}

/** The clock, the date and the weather. */
export function WallHeader({ wall, isFit, isBeside }: HeaderProps) {
  const { state } = wall;
  const ownerName = findOwnerName(state);
  const leave = !wall.isTablet && <LeaveButton />;
  return (
    <header
      className={clsx(
        'flex shrink-0 justify-between gap-4',
        isBeside ? 'flex-col gap-y-4' : 'items-start',
      )}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <Clock now={state.now} onOpen={() => wall.toggle('tablet')} />
          {isBeside && leave}
        </div>
        <p className={clsx('mt-1 text-base sm:text-2xl', MUTED)}>
          {formatDate(state.now)}
          {ownerName && `, ${ownerName}`}
        </p>
      </div>
      <div className="flex gap-3">
        {state.forecast && (
          <Weather
            weather={summariseWeather(state.forecast, state.now)}
            iconSize={isFit ? 40 : 26}
            isBeside={isBeside}
          />
        )}
        {!isBeside && leave}
      </div>
      {wall.isOffline && (
        <p className="text-base sm:text-2xl" role="status">
          Offline since {time(wall.savedAt)}
        </p>
      )}
    </header>
  );
}

/** A tap opens what belongs to the tablet itself. */
const Clock = ({ now, onOpen }: { now: number; onOpen: () => void }) => (
  <button
    type="button"
    className="min-h-11 cursor-default text-5xl leading-none font-medium tracking-tight tabular-nums select-none [-webkit-touch-callout:none] sm:text-[88px] sm:leading-20"
    aria-label={`${time(now)}. This tablet`}
    onClick={onOpen}
  >
    {time(now)}
  </button>
);

/** Only where somebody is signed in: a tablet on the wall has nowhere else to go. */
const LeaveButton = () => (
  <Button
    asChild
    variant="ghost"
    size="icon"
    className="-mr-2 sm:size-14 sm:pointer-fine:size-14 [&_svg]:size-6!"
    title="Close"
  >
    <a href="#today" aria-label="Close">
      <Icon name="close" />
    </a>
  </Button>
);

interface WeatherProps {
  weather: ReturnType<typeof summariseWeather>;
  iconSize: number;
  isBeside: boolean;
}

function Weather({ weather, iconSize, isBeside }: WeatherProps) {
  const range = weather.range && `${weather.range.low} to ${weather.range.high}`;
  return (
    <div className={isBeside ? 'w-full' : 'text-right'}>
      <p
        className={clsx(
          'flex items-center gap-3 text-2xl leading-tight font-medium tabular-nums sm:text-4xl',
          !isBeside && 'justify-end',
        )}
      >
        <SkyIcon sky={weather.sky} size={iconSize} />
        {weather.temperature}
        {isBeside && <span className="ml-auto text-2xl font-normal">{range}</span>}
      </p>
      {!isBeside && <p className="text-2xl max-sm:hidden">{range}</p>}
      <p className={clsx('text-sm sm:text-2xl', MUTED)}>{weather.word}</p>
    </div>
  );
}
