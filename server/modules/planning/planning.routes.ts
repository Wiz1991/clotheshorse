// What the day asks for: weather, calendar, and the reminders that follow from them.
import { z } from 'zod';
import type { Dresser, Module } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Each } from '../../core/user.ts';
import { pushTest } from '../notifications/delivery.ts';
import { pushKeys, subscribe, unsubscribe } from '../notifications/phones.ts';
import { connected, leaveGoogle } from '../session/google.ts';
import { syncCalendar } from './calendar.ts';
import { places } from './open-meteo.ts';
import { needsRates, refreshRates } from './rates.ts';
import { updateReminders } from './reminders.ts';
import { adopt, fillTrips, needsFill } from './trip-temperature.ts';
import { fillSky } from './trip-weather.ts';
import { refreshWeather } from './weather.ts';

// What happens in the background: weather, rates, calendars and reminders, by the clock and after changes.

const SECOND = 1000;
const MINUTE = 60 * SECOND;

type JobName = 'weather' | 'rates' | 'calendar' | 'reminders';
/** Queues a job, unless it is waiting or running already. */
const queueOnce = ({ jobs }: Dresser, name: JobName) => jobs.add(name, {}, { key: name });

function addPlanningJobs(dresser: Dresser) {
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

const FOR_TABLETS = { config: { tablet: true } };
const atMost = (max: number) => ({ config: { rateLimit: { max, timeWindow: '1 minute' } } });
const done = ({ store }: Dresser) => ({ ok: true as const, rev: store.rev() });

export const planner: Module = dresser => {
  addPlanningJobs(dresser);
  addWeatherRoutes(dresser);
  addCalendarRoutes(dresser);
  addNoticeRoutes(dresser);
};

const PlaceQuery = z.object({ q: z.string().trim().max(80).default('') });
function addWeatherRoutes(dresser: Dresser) {
  const { app } = dresser;
  app.get('/api/places', async request => ({
    data: await places(PlaceQuery.parse(request.query).q),
  }));
  app.post('/api/weather/refresh', FOR_TABLETS, async () => {
    queueOnce(dresser, 'weather');
    return done(dresser);
  });
}

function addCalendarRoutes(dresser: Dresser) {
  const { app, jobs } = dresser;
  app.delete('/api/google/calendar', async () => {
    await leaveGoogle(dresser, 'calendar');
    queueOnce(dresser, 'calendar');
    return done(dresser);
  });
  app.post('/api/calendar/sync', async () => {
    jobs.add('calendar');
    return done(dresser);
  });
}

const base64url = (min: number, max: number) =>
  z
    .string()
    .min(min)
    .max(max)
    .regex(/^[\w-]+=*$/);
const Subscription = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: base64url(80, 120), auth: base64url(16, 40) }),
});
const SubscribeBody = z.union([
  Subscription,
  z.object({ subscription: Subscription }).transform(body => body.subscription),
]);
const UnsubscribeBody = z.object({ endpoint: z.string().max(1000) });
/** Notices and phones. */
function addNoticeRoutes(dresser: Dresser) {
  const { app } = dresser;
  app.get('/api/push/key', async () => {
    const key = pushKeys(dresser).publicKey;
    return { key, data: { key } };
  });
  app.post('/api/push/subscribe', async request => {
    subscribe(dresser, SubscribeBody.parse(request.body), request.headers.origin);
    return done(dresser);
  });
  app.delete('/api/push/subscribe', async request => {
    unsubscribe(dresser, UnsubscribeBody.parse(request.body ?? request.query).endpoint);
    return done(dresser);
  });
  app.post('/api/push/test', atMost(10), async () => {
    const before = done(dresser);
    return { ...before, data: await pushTest(dresser) };
  });
}
