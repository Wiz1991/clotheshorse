// Trips and events in the conversation, for a model: looking up places, the weather and what is planned. Outfits always keep to shared/logic.ts, whoever chose them.
import { z } from 'zod';
import { DAY, OCC, pack, pieces, upcoming } from '../../../shared/logic.ts';
import type { State } from '../../../shared/types.ts';
import { Fail } from '../../core/store.ts';
import { daily } from '../planning/trip-weather.ts';
import { places, tripWeather } from '../planning/weather.ts';
import { deleteTripOrEvent } from './plans/delete-plan.ts';
import { describeTrip } from './plans/describe-trip.ts';
import { lookUpPlace } from './plans/find-town.ts';
import { saveEventTool } from './plans/save-event-tool.ts';
import { saveTripTool } from './plans/save-trip-tool.ts';
import { plusDays } from './plans/trip-dates.ts';
import {
  at,
  clock,
  day,
  iso,
  type Kit,
  long,
  make,
  nil,
  short,
  state,
  type Turn,
  text,
  usable,
} from './turn.ts';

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
  date: iso(plan.at),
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
      date: notice.due && iso(notice.due),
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
