// What happens in the background: weather, rates, calendars and reminders, by the clock and after changes.
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Each } from '../../core/user.ts';
import { connected } from '../session/google.ts';
import { syncCalendar } from './calendar.ts';
import { needsRates, refreshRates } from './rates.ts';
import { updateReminders } from './reminders.ts';
import { adopt, fillTrips, needsFill } from './trip-temperature.ts';
import { fillSky } from './trip-weather.ts';
import { refreshWeather } from './weather.ts';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

type JobName = 'weather' | 'rates' | 'calendar' | 'reminders';
/** Queues a job, unless it is waiting or running already. */
export const queueOnce = ({ jobs }: Dresser, name: JobName) => jobs.add(name, {}, { key: name });

export function addPlanningJobs(dresser: Dresser) {
  handleJobs(dresser);
  repeatJobs(dresser);
  followSettings(dresser);
  followChanges(dresser);
}

function handleJobs(dresser: Dresser) {
  const { jobs } = dresser;
  jobs.on(
    'weather',
    async () => {
      try {
        await refreshWeather(dresser);
      } finally {
        await fillTrips(dresser);
        await fillSky(dresser);
      }
    },
    { lane: 'net' },
  );
  jobs.on(
    'weather.trips',
    async () => {
      await fillTrips(dresser, true);
      await fillSky(dresser, true);
    },
    { lane: 'net', tries: 1 },
  );
  jobs.on('rates', () => refreshRates(dresser), { lane: 'net', tries: 2 });
  jobs.on(
    'calendar',
    async () => {
      await syncCalendar(dresser);
    },
    { lane: 'net', tries: 2 },
  );
  jobs.on('reminders', () => updateReminders(dresser), { tries: 1 });
}

function repeatJobs(dresser: Dresser) {
  const { jobs, store } = dresser;
  const every = (interval: number, first: number, name: JobName, isNeeded: () => boolean) =>
    jobs.every(
      interval,
      () => {
        if (isNeeded()) {
          queueOnce(dresser, name);
        }
      },
      first,
    );
  const needsWeather = () => !!store.settings().place || needsFill(dresser);
  const needsCalendar = () =>
    store.settings().calendars.length > 0 ||
    connected(dresser, 'calendar') ||
    !!store.kv('calendar:kept');
  every(60 * MINUTE, 2 * SECOND, 'weather', needsWeather);
  every(60 * MINUTE, 3 * SECOND, 'rates', () => needsRates(dresser));
  every(30 * MINUTE, 4 * SECOND, 'calendar', needsCalendar);
  every(10 * MINUTE, 8 * SECOND, 'reminders', () => true);
}

function followSettings(dresser: Dresser) {
  const { app, jobs, store } = dresser;
  // Each change gets its own job: one that is already running may have read the old value.
  app.server.on('dresser:settings', (changes: Record<string, unknown>) => {
    if ('place' in changes) {
      jobs.add('weather');
    }
    if ('calendars' in changes) {
      jobs.add('calendar');
    }
    if ('ntfy' in changes) {
      mark(dresser, 'ntfy', store.settings().ntfy ? 'on' : 'off');
    }
  });
  app.server.on('dresser:google', (part: string) => {
    if (part === 'calendar') {
      queueOnce(dresser, 'calendar');
    }
  });
}

/** After any change: give new trips their weather, and take back reminders that were just dealt with. */
function followChanges(dresser: Dresser) {
  const { app, jobs, log, store } = dresser;
  const { after, stopTimers } = startTimers();
  const eachPerson = new Each(() => ({
    checkTimer: undefined as NodeJS.Timeout | undefined,
    askLaterTimer: undefined as NodeJS.Timeout | undefined,
    askedAt: 0,
  }));

  const onChange = () => {
    eachPerson.v.checkTimer ??= after(700, check);
  };
  const check = () => {
    eachPerson.v.checkTimer = undefined;
    adopt(dresser);
    if (needsFill(dresser)) {
      askForTripWeather();
    }
    if (needsRates(dresser)) {
      queueOnce(dresser, 'rates');
    }
    updateReminders(dresser, true).catch(error => log.error(error));
  };
  // asked for at most every 20 seconds; a trip added in between gets its turn when that time is up, not at the next change
  const askForTripWeather = () => {
    const person = eachPerson.v;
    const wait = person.askedAt + 20 * SECOND - Date.now();
    if (wait > 0) {
      person.askLaterTimer ??= after(wait, () => {
        person.askLaterTimer = undefined;
        onChange();
      });
    } else {
      person.askedAt = Date.now();
      jobs.add('weather.trips');
    }
  };

  store.on('change', onChange);
  app.addHook('onClose', async () => {
    store.off('change', onChange);
    stopTimers();
  });
}
/** Timers that can all be stopped at once. */
function startTimers() {
  const timers = new Set<NodeJS.Timeout>();
  return {
    after: (ms: number, run: () => void) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        run();
      }, ms).unref();
      timers.add(timer);
      return timer;
    },
    stopTimers: () => timers.forEach(timer => clearTimeout(timer)),
  };
}
