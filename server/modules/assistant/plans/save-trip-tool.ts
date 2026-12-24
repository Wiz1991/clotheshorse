// The tool a model makes and changes trips with.
import { z } from 'zod';
import { asStyle, TYPES } from '../../../../shared/logic.ts';
import type { Occasion, Trip } from '../../../../shared/types.ts';
import { Fail } from '../../../core/store.ts';
import {
  at,
  clock,
  day,
  hour,
  iso,
  make,
  nil,
  state,
  style,
  type Turn,
  text,
  usable,
} from '../turn.ts';
import { describeTrip } from './describe-trip.ts';
import { lookUpPlace } from './find-town.ts';
import { saveTrip, type TripChange } from './save-trip.ts';
import { daysBetween } from './trip-dates.ts';

const Days = z
  .array(
    z.object({
      day: z.number().int().min(1).max(60).describe('1 is the first day'),
      what: nil(text(40)).describe('What happens, in one or two words of the person: "Hiking"'),
      style: nil(style),
      sweat: nil(z.enum(['none', 'some', 'a lot'])),
      pieces: nil(z.array(text(60)).max(12)).describe(
        'Ids from the wardrobe: top and bottom (or a dress), shoes, and layers for the weather. Leave out to let the app choose',
      ),
    }),
  )
  .max(60);
const Request = z.object({
  id: nil(text(60)).describe('Only for a trip that exists'),
  place: nil(text(80)).describe('Name of a town, or an id from find_place'),
  country: nil(text(60)),
  from: nil(day),
  to: nil(day).describe('Last day'),
  leave: nil(hour).describe('When they leave on the first day, only if they said so'),
  days: nil(Days).describe('Only the days there is something to say about'),
  wash_days: nil(z.array(z.number().int().min(1).max(60)).max(30)).describe(
    'Days on whose evening they can wash clothes there. Empty when they cannot',
  ),
  hand_luggage: nil(z.boolean()),
  leave_at_home: nil(z.array(text(60)).max(40)).describe(
    'What must not be packed: ids of pieces, or kinds: ' + Object.keys(TYPES).join(', '),
  ),
  temperature: nil(z.number().min(-40).max(50)).describe(
    'Only when the person says what the weather will be',
  ),
  rain: nil(z.boolean()).describe('Only when the person says so'),
});
type Request = z.output<typeof Request>;

export const saveTripTool = (turn: Turn) =>
  make(
    turn,
    'Make a trip, or change one when id is given: then only what is given changes. The app adds the weather, checks every outfit against the rules (what needs a wash, what is clean and at home) and answers with the trip as it is now. For a new trip give place, from and to, and what happens on each day.',
    Request,
    async request => {
      const { now } = state(turn);
      const before = request.id ? turn.r.store.need('trip', request.id) : null;
      const hasNewPlace = request.place && request.place !== before?.place;
      const place = hasNewPlace ? await lookUpPlace(turn, request.place!, request.country) : null;
      turn.step(`Packing for ${place?.name ?? before?.place ?? 'the trip'}`);
      const { from, days } = datesFor(request, before, now, !!place);
      const planned = planDays(turn, request, before, days);
      const leftAtHome = whatStaysHome(turn, request);
      const { hand_luggage: handLuggage, wash_days: washDays, temperature, rain } = request;
      const getsHandLuggage = !!handLuggage && !!before && before.how?.bag !== 'hand';
      const saved = await saveTrip(turn.r, {
        id: before?.id,
        ...(place && { place: place.name, lat: place.lat, lon: place.lon }),
        from,
        days,
        acts: planned.acts,
        how: {
          what: planned.what,
          sweat: planned.sweat,
          ...(washDays && { wash: washDays.map(number => number - 1) }),
          ...(handLuggage != null && { bag: handLuggage ? 'hand' : undefined }),
          ...(leftAtHome && { not: leftAtHome.known }),
        },
        picks: planned.picks,
        hold: true,
        ...(temperature != null && { temp: temperature }),
        ...(rain != null && { rain }),
        fresh: getsHandLuggage && !before.packed.length,
      });
      turn.card({ kind: 'trip', id: saved.trip.id });
      const notDone = [...planned.notDone, ...(leftAtHome?.notDone ?? [])];
      return { ...describeTrip(saved), ...(notDone.length && { not_done: notDone }) };
    },
  );

function datesFor(request: Request, before: Trip | null, now: number, hasPlace: boolean) {
  const from = startOf(request, before, now);
  const to = request.to ? usable(at(request.to), now, 'to') : undefined;
  if (from !== undefined && to !== undefined && daysBetween(from, to) < 0) {
    throw new Fail(400, 'invalid', 'The trip ends before it starts.');
  }
  if (!before && (from === undefined || to === undefined || !hasPlace)) {
    throw new Fail(400, 'invalid', 'A new trip needs place, from and to.');
  }
  const days = from !== undefined && to !== undefined ? daysBetween(from, to) + 1 : before!.days;
  return { from, days };
}
/** The hour stays when only the date changes, and the other way round. */
function startOf(request: Request, before: Trip | null, now: number): number | undefined {
  if (request.from) {
    const leave = request.leave ?? (before ? clock(before.from) : '08:00');
    return usable(at(request.from, leave), now, 'from');
  }
  if (before && request.leave) {
    return usable(at(iso(before.from), request.leave), now, 'leave');
  }
  return before?.from;
}

const SWEAT = { none: 0, some: 1, 'a lot': 2 } as const;
/** Puts what is said about single days on top of what is known about them. */
function planDays(turn: Turn, request: Request, before: Trip | null, days: number) {
  const acts: Occasion[] = [...(before?.acts ?? [])];
  const what = { ...before?.how?.what };
  const sweat = { ...before?.how?.sweat };
  const picks: NonNullable<TripChange['picks']> = {};
  const notDone: string[] = [];
  for (const said of request.days ?? []) {
    const index = said.day - 1;
    if (index >= days) {
      notDone.push(`There is no day ${said.day}`);
      continue;
    }
    while (acts.length < index) {
      acts.push(asStyle(null));
    }
    if (said.style && acts[index] !== said.style) {
      picks[index] = null; // the outfit was chosen for another style
    }
    acts[index] = said.style ?? acts[index] ?? asStyle(null);
    if (said.what) {
      what[index] = said.what.slice(0, 40);
    }
    if (said.sweat) {
      sweat[index] = SWEAT[said.sweat];
    }
    if (said.pieces?.length) {
      const known = said.pieces.filter(id => turn.r.store.get('item', id));
      const unknown = said.pieces.filter(id => !known.includes(id));
      notDone.push(...unknown.map(id => `${id.slice(0, 60)} is not in the wardrobe`));
      if (known.length) {
        picks[index] = known;
      }
    }
  }
  return { acts, what, sweat, picks, notDone };
}

/** Null when nothing was said about it. */
function whatStaysHome(turn: Turn, { leave_at_home: said }: Request) {
  if (!said) {
    return null;
  }
  const isKnown = (word: string) => Object.hasOwn(TYPES, word) || !!turn.r.store.get('item', word);
  return {
    known: said.filter(isKnown),
    notDone: said
      .filter(word => !isKnown(word))
      .map(word => `${word.slice(0, 60)} is neither a kind nor in the wardrobe`),
  };
}
