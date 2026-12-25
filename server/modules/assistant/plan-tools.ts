// Trips and events in the conversation, for a model: looking up places, the weather and what is planned. Outfits always keep to shared/logic.ts, whoever chose them.

import { z } from 'zod';
import {
  DAY,
  type Event,
  eventIn,
  OCC,
  pack,
  pieces,
  styleIn,
  upcoming,
  weatherAt,
} from '../../../shared/logic.ts';
import { clock, dayKey } from '../../../shared/time.ts';
import type { State } from '../../../shared/types.ts';
import { type Plan } from '../../../shared/types.ts';
import { type Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { daily } from '../planning/trip-weather.ts';
import { places, tripWeather } from '../planning/weather.ts';
import { describeTrip } from './plans/describe-trip.ts';
import { lookUpPlace } from './plans/find-town.ts';
import { type SavedEvent, saveEvent } from './plans/save-event.ts';
import { saveTripTool } from './plans/save-trip-tool.ts';
import { plusDays } from './plans/trip-dates.ts';
import {
  at,
  day,
  hour,
  type Kit,
  long,
  make,
  nil,
  short,
  state,
  style,
  type Turn,
  text,
  usable,
} from './turn.ts';

// The tool a model makes and changes events with.

const Request = z.object({
  id: nil(text(60)).describe('Only for an event that exists'),
  title: nil(text(80)).describe('Short, without the date: "Dinner with Anna"'),
  date: nil(day),
  time: nil(hour),
  style: nil(style),
  place: nil(text(80)),
  pieces: nil(z.array(text(60)).max(12)).describe(
    'Ids from the wardrobe. Leave out to let the app choose',
  ),
  leave_at_home: nil(z.array(text(60)).max(40)).describe('Kinds or ids it must not contain'),
  another_outfit: nil(z.boolean()),
});
type Request = z.output<typeof Request>;

const saveEventTool = (turn: Turn) =>
  make(
    turn,
    'Make an event such as a dinner or a meeting, or change one when id is given. The app answers with the outfit for it.',
    Request,
    request => {
      turn.step('Choosing an outfit');
      const { store } = turn.r;
      const before = request.id ? store.need('plan', request.id) : null;
      if (!before && (!request.title || !request.date)) {
        throw new Fail(400, 'invalid', 'A new event needs title and date.');
      }
      const time = timeFor(request, before);
      const unknown = (request.pieces ?? []).filter(id => !store.get('item', id));
      const saved = saveEvent(turn.r, {
        id: before?.id,
        title: request.title ?? undefined,
        occ: request.style ?? styleIn(request.title ?? '') ?? undefined,
        at: time,
        place: request.place ?? undefined,
        ids: request.pieces?.filter(id => !unknown.includes(id)),
        not: request.leave_at_home ?? undefined,
        another: request.another_outfit ?? undefined,
      });
      turn.card({ kind: 'plan', id: saved.plan.id });
      return describeSaved(turn, saved, unknown);
    },
  );

const USUAL_TIME: Record<Event, string> = {
  work: '09:00',
  sport: '10:00',
  day: '11:00',
  formal: '12:00',
  date: '19:30',
  evening: '19:30',
};
/** When only the date or only the time is given, the other half stays as it was. */
function timeFor({ title, date, time }: Request, before: Plan | null): number | undefined {
  if (!date && !time) {
    return undefined;
  }
  const usual = before ? clock(before.at) : USUAL_TIME[eventIn(title ?? '') ?? 'day'];
  return usable(at(date ?? dayKey(before!.at), time ?? usual), Date.now(), 'date');
}

function describeSaved(turn: Turn, { plan, items, toWash, fixes }: SavedEvent, unknown: string[]) {
  const weather = weatherAt(state(turn), Math.max(plan.at, Date.now()), plan);
  const outfit = items.map(item => item.name);
  return {
    id: plan.id,
    title: plan.title,
    when: `${short(plan.at)} ${clock(plan.at)}`,
    style: OCC[plan.occ].label,
    outfit: outfit.length ? outfit : 'nothing suitable in the wardrobe',
    ...(weather.known && {
      weather: `${Math.round(weather.temp)} °C${weather.rain ? ', rain' : ''}`,
    }),
    changed_by_the_rules: [
      ...fixes,
      ...unknown.map(id => `${id.slice(0, 60)} is not in the wardrobe`),
    ],
    wash_before: toWash.map(({ item, by }) => `${item.name} by ${short(by)}`),
  };
}

/** Takes a trip or an event away, with a way back. An event out of a calendar is only hidden. */
function deleteTripOrEvent(turn: Turn, wantedId: string): { title: string } {
  const { store } = turn.r;
  const trip = store.get('trip', wantedId);
  const plan = trip ? undefined : store.need('plan', wantedId);
  const { undo } = store.change(() => {
    if (trip) {
      if (trip.state === 'away') {
        unpack(turn.r, trip.packed);
      }
      store.del('trip', trip.id);
    } else if (plan!.source === 'calendar') {
      store.put('plan', { ...plan!, hidden: true });
    } else {
      store.del('plan', plan!.id);
    }
  }, 'Deleted');
  const title = trip?.place ?? plan!.title;
  turn.done({ id: wantedId, title, text: 'Deleted', undo });
  return { title };
}

function unpack({ store }: Dresser, packed: string[]) {
  for (const itemId of packed) {
    const item = store.get('item', itemId);
    if (item?.status === 'packed') {
      store.put('item', { ...item, status: 'ready', updated: Date.now() });
    }
  }
}

export const planKit: Kit = turn => ({
  find_place: findPlaceTool(turn),
  weather: weatherTool(turn),
  plans: plansTool(turn),
  save_trip: saveTripTool(turn),
  save_event: saveEventTool(turn),
  delete_trip_or_event: deleteTool(turn),
});

const findPlaceTool = (turn: Turn) =>
  make(
    turn,
    'Find towns by name. Only needed when a name could mean several places.',
    z.object({ name: text(80) }),
    async ({ name }) => {
      turn.step(`Looking up ${name.slice(0, 40)}`);
      const found = (await places(name)).slice(0, 6);
      return {
        places: found.map(place => {
          const id = 'place' + (turn.found.size + 1);
          turn.found.set(id, place);
          return { id, name: place.name, region: place.region, country: place.country };
        }),
      };
    },
  );

/* ---------- weather ---------- */
const WeatherQuestion = z.object({
  place: text(80).describe('Name of a town, or an id from find_place'),
  country: nil(text(60)),
  from: day,
  days: z.number().int().min(1).max(60),
});
const weatherTool = (turn: Turn) =>
  make(
    turn,
    'The weather at a place on given dates: day by day where the forecast reaches, else what is usual there at that time of the year.',
    WeatherQuestion,
    async question => {
      const from = usable(at(question.from), Date.now(), 'from');
      const place = await lookUpPlace(turn, question.place, question.country);
      turn.step(`Checking the weather in ${place.name}`);
      const [byDay, whole] = await Promise.all([
        daily(place.lat, place.lon, from, question.days).catch(() => []),
        tripWeather(turn.r, place.lat, place.lon, from, question.days),
      ]);
      return {
        place: place.name,
        country: place.country,
        kind: whole.kind === 'usual' ? 'usual for these dates, not a forecast' : 'forecast',
        unit: '°C',
        all: { min: whole.min, max: whole.max, feels_like_by_day: whole.temp, rain: whole.rain },
        ...(byDay.some(Boolean) && { days: describeDays(from, byDay) }),
      };
    },
  );
/** Days that the forecast does not reach are left out. */
const describeDays = (from: number, byDay: Awaited<ReturnType<typeof daily>>) =>
  byDay.flatMap((weather, index) => {
    if (!weather) {
      return [];
    }
    return [
      {
        day: index + 1,
        date: short(plusDays(from, index)),
        min: weather.min,
        max: weather.max,
        rain: weather.rain,
        chance_of_rain: weather.chance,
        wind: weather.wind,
      },
    ];
  });

/* ---------- what is planned ---------- */
const plansTool = (turn: Turn) =>
  make(
    turn,
    'What is coming up: events, those of the calendar included, and trips with their days.',
    z.object({}),
    () => {
      turn.step('Checking the calendar');
      const now = state(turn);
      return {
        now: `${long(now.now)}, ${clock(now.now)}`,
        events: upcoming(now, 60).slice(0, 40).map(describeEvent),
        trips: describeTrips(now),
        in_the_calendar_without_a_trip: describeSuggestions(now),
      };
    },
  );
const describeEvent = ({ plan, pick }: ReturnType<typeof upcoming>[number]) => ({
  id: plan.id,
  title: plan.title.slice(0, 80),
  when: `${short(plan.at)} ${clock(plan.at)}`,
  date: dayKey(plan.at),
  style: OCC[plan.occ].label,
  ...(plan.place && { place: plan.place.slice(0, 80) }),
  ...(plan.source === 'calendar' && { from_calendar: true }),
  outfit: pick ? pieces(pick.o).map(item => item.name) : 'none',
});
const describeTrips = (now: State) =>
  now.trips
    .filter(trip => trip.state !== 'done' && trip.from + trip.days * DAY > now.now)
    .slice(0, 10)
    .map(trip => ({
      state: trip.state,
      ...describeTrip({ trip, packing: pack(now, trip), fixes: [], state: now }),
    }));
const describeSuggestions = (now: State) =>
  now.notices
    .filter(notice => notice.key.startsWith('trip-suggest:'))
    .slice(0, 5)
    .map(notice => ({
      text: (notice.body ?? '').split('. ')[0].slice(0, 120),
      date: notice.due && dayKey(notice.due),
    }));

/* ---------- deleting ---------- */
const deleteTool = (turn: Turn) =>
  make(
    turn,
    'Delete one trip or event, only when the person asks for it in their last message. They can undo it.',
    z.object({ id: text(60) }),
    ({ id }) => {
      if (turn.deleted) {
        throw new Fail(
          409,
          'one',
          'Only one thing can be deleted at a time. Ask the person to say so again for the next one.',
        );
      }
      const { title } = deleteTripOrEvent(turn, id);
      turn.deleted++;
      return { deleted: title, can_be_undone: true };
    },
  );
