import type { State } from '../../../../shared/types.ts';
import { time } from '../../lib/words.ts';
import { summariseWeather } from '../weather/forecast.ts';
import { getPixelShift } from './pixel-shift.ts';

/** Black, with the time and the weather. A tap anywhere brings the wall back. */
export function NightScreen({ state, onWake }: { state: State; onWake: () => void }) {
  const weather = state.forecast && summariseWeather(state.forecast, state.now);
  return (
    <button
      type="button"
      aria-label={`${time(state.now)}. Wake the screen`}
      onClick={onWake}
      className="fixed inset-0 z-[70] grid size-full animate-fade [animation-duration:1s]! cursor-default place-items-center bg-black text-neutral-500"
    >
      <span className="grid justify-items-center gap-6" style={getPixelShift(state.now)}>
        <span className="text-[min(26vw,38vh)] leading-none tabular-nums">{time(state.now)}</span>
        {weather && (
          <span className="text-2xl sm:text-[32px]">
            {weather.temperature}, {weather.word.toLowerCase()}
          </span>
        )}
      </span>
    </button>
  );
}
