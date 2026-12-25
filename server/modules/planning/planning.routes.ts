// What the day asks for: weather, calendar, and the reminders that follow from them.
import { z } from 'zod';
import type { Dresser, Module } from '../../core/context.ts';
import { pushTest } from '../notifications/delivery.ts';
import { pushKeys, subscribe, unsubscribe } from '../notifications/phones.ts';
import { leaveGoogle } from '../session/google.ts';
import { places } from './open-meteo.ts';
import { addPlanningJobs, queueOnce } from './planning.jobs.ts';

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
