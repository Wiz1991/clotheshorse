import { useState } from 'react';
import type { Place } from '../../lib/place.ts';
import { go } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { currencyOf } from '../../lib/world.ts';
import {
  forgetProgress,
  keepProgress,
  readProgress,
  STEP_COUNT,
  type WelcomeProgress,
} from './welcome-progress.ts';

/** How somebody wants to add the first clothes, or none of them. */
export type Start = 'mail' | 'photo' | 'sample' | 'none';

const FIRST_SCREEN: Record<Start, string> = {
  mail: 'add-email',
  photo: 'add',
  sample: 'today',
  none: 'today',
};
const LOCATION_WAIT = 12_000;
const LOCATION_MAX_AGE = 60 * 60_000;

/** About a kilometre is plenty for the weather, so nothing more exact is kept. */
const blur = (degrees: number) => Math.round(degrees * 100) / 100;

export function useWelcome() {
  const { s: state, act, say } = useApp();
  const [progress, setProgress] = useState(() => readProgress(state.who ?? ''));
  const [busyWith, setBusyWith] = useState<Start | 'place' | 'here' | null>(null);
  const { step } = progress;

  const change = (patch: Partial<WelcomeProgress>) =>
    setProgress(current => {
      const changed = { ...current, ...patch };
      keepProgress(changed);
      return changed;
    });
  const start = async (way: Start) => {
    setBusyWith(way);
    const answer =
      way === 'sample'
        ? await act('POST', '/api/sample', undefined, 'Sample added')
        : await act('PATCH', '/api/settings', { onboarded: true });
    setBusyWith(null);
    if (answer) {
      forgetProgress();
      go(FIRST_SCREEN[way]);
    }
  };
  const goNext = () => (step < STEP_COUNT ? change({ step: step + 1 }) : start('none'));

  const savePlace = async ({ name, lat, lon, code }: Place) => {
    setBusyWith('place');
    const currency = code && currencyOf(code);
    const answer = await act('PATCH', '/api/settings', {
      place: { name, lat, lon },
      ...(currency && { country: code, currency }),
    });
    setBusyWith(null);
    if (answer) {
      change({ step: 5 });
    }
  };
  const locate = () => {
    setBusyWith('here');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        savePlace({ name: 'My area', lat: blur(coords.latitude), lon: blur(coords.longitude) }),
      error => {
        setBusyWith(null);
        const isRefused = error.code === 1;
        const reason = isRefused ? 'Location is off' : 'No location found';
        say(`${reason}. Type a town`, { bad: true });
      },
      { timeout: LOCATION_WAIT, maximumAge: LOCATION_MAX_AGE },
    );
  };
  return {
    step,
    fit: progress.fit,
    isBusy: busyWith !== null,
    isLocating: busyWith === 'here',
    change,
    goNext,
    start,
    savePlace,
    locate,
  };
}

export type Welcome = ReturnType<typeof useWelcome>;
