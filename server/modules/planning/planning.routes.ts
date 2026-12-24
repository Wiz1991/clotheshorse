// What the day asks for: weather, calendar, "dinner on Friday", and the reminders that follow from them.
import { z } from 'zod';
import { DAY, eventIn, OCC, OCCASIONS, parseAsk } from '../../../shared/logic.ts';
import type { Occasion } from '../../../shared/types.ts';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Module } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Each } from '../../core/user.ts';
import {
  dismiss,
  pushTest,
  subscribe,
  unsubscribe,
  vapid,
} from '../notifications/notifications.ts';
import { connected, leaveGoogle } from '../session/google.ts';
import { syncCalendar } from './calendar.ts';
import { needsRates, refreshRates } from './rates.ts';
import { tick } from './reminders.ts';
import { fillSky } from './trip-weather.ts';
import { adopt, fillTrips, needsFill, places, refreshWeather, tripWeather } from './weather.ts';

const FEEL = { freezing: -3, cold: 4, cool: 11, mild: 16, warm: 22, hot: 29 } as const;
const Said = z.object({
  occasion: z.enum(OCCASIONS as [Occasion, ...Occasion[]]).nullable(),
  dayOffset: z.number().int().nullable(),
  hour: z.number().int().nullable(),
  feel: z.enum(Object.keys(FEEL) as [keyof typeof FEEL]).nullable(),
});
/** "12 degrees", "-3°": only when it is clearly a temperature. */
const degrees = (t: string) => {
  const m = /(?<![\d:])(-|minus )?(\d{1,2})\s?(?:°\s?c?|degrees|deg\b|celsius)/i.exec(t);
  if (!m) {
    return undefined;
  }
  const n = +m[2] * (m[1] ? -1 : 1);
  return n >= -40 && n <= 50 ? n : undefined;
};

export const planner: Module = r => {
  const { app, store, jobs, log } = r;
  const T = { config: { tablet: true } };
  const ok = () => ({ ok: true as const, rev: store.rev() });

  /* background work */
  jobs.on(
    'weather',
    async () => {
      try {
        await refreshWeather(r);
      } finally {
        await fillTrips(r);
        await fillSky(r);
      }
    },
    { lane: 'net' },
  );
  jobs.on(
    'weather.trips',
    async () => {
      await fillTrips(r, true);
      await fillSky(r, true);
    },
    { lane: 'net', tries: 1 },
  );
  jobs.on(
    'rates',
    async () => {
      await refreshRates(r);
    },
    { lane: 'net', tries: 2 },
  );
  jobs.on(
    'calendar',
    async () => {
      await syncCalendar(r);
    },
    { lane: 'net', tries: 2 },
  );
  jobs.on(
    'reminders',
    async () => {
      await tick(r);
    },
    { tries: 1 },
  );
  jobs.every(
    60 * 6e4,
    () => {
      if (store.settings().place || needsFill(r)) {
        jobs.add('weather', {}, { key: 'weather' });
      }
    },
    2000,
  );
  jobs.every(
    60 * 6e4,
    () => {
      if (needsRates(r)) {
        jobs.add('rates', {}, { key: 'rates' });
      }
    },
    3000,
  );
  jobs.every(
    30 * 6e4,
    () => {
      if (
        store.settings().calendars.length ||
        connected(r, 'calendar') ||
        store.kv('calendar:kept')
      ) {
        jobs.add('calendar', {}, { key: 'calendar' });
      }
    },
    4000,
  );
  jobs.every(
    10 * 6e4,
    () => {
      jobs.add('reminders', {}, { key: 'reminders' });
    },
    8000,
  );
  // Each change gets its own job: one that is already running may have read the old value.
  app.server.on('dresser:settings', (b: Record<string, unknown>) => {
    if ('place' in b) {
      jobs.add('weather');
    }
    if ('calendars' in b) {
      jobs.add('calendar');
    }
    if ('ntfy' in b) {
      mark(r, 'ntfy', store.settings().ntfy ? 'on' : 'off');
    }
  });
  // After any change: give new trips their weather, and take back reminders that were just dealt with.
  const each = new Each(() => ({
    t: undefined as NodeJS.Timeout | undefined,
    late: undefined as NodeJS.Timeout | undefined,
    askedFor: 0,
  }));
  const timers = new Set<NodeJS.Timeout>();
  const after = (ms: number, fn: () => void) => {
    const x = setTimeout(() => {
      timers.delete(x);
      fn();
    }, ms).unref();
    timers.add(x);
    return x;
  };
  // asked for at most every 20 seconds; a trip added in between gets its turn when that time is up, not at the next change
  const fill = () => {
    const e = each.v;
    const wait = e.askedFor + 20_000 - Date.now();
    if (wait > 0) {
      e.late ??= after(wait, () => {
        e.late = undefined;
        changed();
      });
    } else {
      e.askedFor = Date.now();
      jobs.add('weather.trips');
    }
  };
  const look = () => {
    each.v.t = undefined;
    adopt(r);
    if (needsFill(r)) {
      fill();
    }
    if (needsRates(r)) {
      jobs.add('rates', {}, { key: 'rates' });
    }
    tick(r, true).catch(e => log.error(e));
  };
  const changed = () => {
    each.v.t ??= after(700, look);
  };
  store.on('change', changed);
  app.addHook('onClose', async () => {
    store.off('change', changed);
    for (const x of timers) {
      clearTimeout(x);
    }
  });

  /* weather and places */
  const lat = z.coerce.number().min(-90).max(90);
  const lon = z.coerce.number().min(-180).max(180);
  app.get('/api/places', async req => ({
    data: await places(z.object({ q: z.string().trim().max(80).default('') }).parse(req.query).q),
  }));
  app.post('/api/weather/refresh', T, async () => {
    jobs.add('weather', {}, { key: 'weather' });
    return ok();
  });
  app.get('/api/weather/trip', async req => {
    const q = z
      .object({
        lat,
        lon,
        from: z.coerce
          .number()
          .min(Date.now() - 400 * DAY)
          .max(Date.now() + 800 * DAY),
        days: z.coerce.number().int().min(1).max(60).default(1),
      })
      .parse(req.query);
    return { data: await tripWeather(r, q.lat, q.lon, q.from, q.days) };
  });
  app.server.on('dresser:google', (part: string) => {
    if (part === 'calendar') {
      jobs.add('calendar', {}, { key: 'calendar' });
    }
  });
  app.delete('/api/google/calendar', async () => {
    await leaveGoogle(r, 'calendar');
    jobs.add('calendar', {}, { key: 'calendar' });
    return { ok: true, rev: store.rev() };
  });
  app.post('/api/calendar/sync', async () => {
    jobs.add('calendar');
    return ok();
  });

  /* "something for dinner on Friday, it will be cold" */
  app.post(
    '/api/ask',
    { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } },
    async req => {
      const { text } = z
        .object({ text: z.string().trim().min(1, 'Say what it is for.').max(300) })
        .parse(req.body);
      const now = Date.now();
      const p = parseAsk(text, now);
      const temp = degrees(text);
      let { occ, at } = p;
      let feel = temp;
      if (!occ && hasAI()) {
        try {
          const d = new Date(now);
          const a = await ask(r, {
            what: 'ask',
            model: 'read',
            maxTokens: 1500,
            schema: Said,
            system: `Someone asks what to wear. Say which occasion fits best: ${OCCASIONS.map(o => `${o} (${OCC[o].label.toLowerCase()})`).join(', ')}. dayOffset is days from today, hour is 0 to 23. Null for anything they did not say.`,
            text: `Now it is ${d.toLocaleDateString('en-GB', { weekday: 'long' })}, ${d.getHours()}:00.\n${quoted('request', text)}`,
          });
          occ = a.occasion;
          if (a.feel) {
            feel ??= FEEL[a.feel];
          }
          if (
            at === null &&
            (a.dayOffset !== null || a.hour !== null) &&
            (a.dayOffset ?? 0) >= 0 &&
            (a.dayOffset ?? 0) <= 365
          ) {
            d.setDate(d.getDate() + (a.dayOffset ?? 0));
            const h = a.hour !== null && a.hour >= 0 && a.hour <= 23 ? a.hour : null;
            d.setHours(
              h ??
                (['date', 'evening'].includes(eventIn(text) ?? '')
                  ? 19
                  : eventIn(text) === 'work'
                    ? 9
                    : 11),
              0,
              0,
              0,
            );
            at = Math.max(d.getTime(), now);
          }
        } catch (e) {
          log.warn({ err: (e as Error).message }, 'ask');
        } // the rules' answer is still an answer
      }
      return { data: { occ, at, title: p.title, ...(feel !== undefined && { temp: feel }) } };
    },
  );

  /* notices and phones */
  app.post<{ Params: { id: string } }>('/api/notices/:id/dismiss', T, async req =>
    dismiss(r, req.params.id),
  );
  const sub = z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({
      p256dh: z
        .string()
        .min(80)
        .max(120)
        .regex(/^[\w-]+=*$/),
      auth: z
        .string()
        .min(16)
        .max(40)
        .regex(/^[\w-]+=*$/),
    }),
  });
  app.get('/api/push/key', async () => {
    const key = vapid(r).publicKey;
    return { key, data: { key } };
  });
  app.post('/api/push/subscribe', async req => {
    const b = z
      .union([sub, z.object({ subscription: sub }).transform(x => x.subscription)])
      .parse(req.body);
    subscribe(r, b, req.headers.origin);
    return ok();
  });
  app.delete('/api/push/subscribe', async req => {
    const b = z.object({ endpoint: z.string().max(1000) }).parse(req.body ?? req.query);
    unsubscribe(r, b.endpoint);
    return ok();
  });
  app.post(
    '/api/push/test',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async () => ({ ...ok(), data: await pushTest(r) }),
  );
};
