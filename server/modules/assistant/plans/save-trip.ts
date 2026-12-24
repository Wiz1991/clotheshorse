// Making and changing a trip, for a model and by rules.
import { asStyle, type Fix, mend, type Packing, pack, skyKey } from '../../../../shared/logic.ts';
import type { Occasion, State, Trip, TripHow } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail, id } from '../../../core/store.ts';
import { daily } from '../../planning/trip-weather.ts';
import { adopt, type TripWeather, tripWeather } from '../../planning/weather.ts';
import { withoutUnset } from './without-unset.ts';

type ByDay<T> = Record<number, T>;

/** What is asked for. Without `id` it is a new trip, with it only what is given changes. */
export interface TripChange {
  id?: string;
  place?: string;
  lat?: number;
  lon?: number;
  from?: number;
  days?: number;
  acts?: Occasion[];
  how?: Partial<Omit<TripHow, 'sky'>>;
  temp?: number;
  rain?: boolean;
  /** Outfits by day. Null lets the rules choose that day again. */
  picks?: ByDay<string[] | null>;
  /** Choose every day again. */
  fresh?: boolean;
  /** Keep all outfits as they are answered now. */
  hold?: boolean;
}
export interface SavedTrip {
  trip: Trip;
  packing: Packing;
  /** What the rules changed about the outfits that were asked for. */
  fixes: Fix[];
  state: State;
}

/** Saves a trip with its weather and an outfit for every day that keeps to the rules in shared/logic.ts, whatever was asked for. */
export async function saveTrip(dresser: Dresser, change: TripChange): Promise<SavedTrip> {
  const { store } = dresser;
  const before = change.id ? store.need('trip', change.id) : null;
  if (before?.state === 'done') {
    throw new Fail(409, 'done', 'That trip is over.');
  }
  const stay = stayAfter(before, change);
  const how = howAfter(before, change, stay);
  const swaps = swapsAfter(before, change, stay);
  const weather = await lookUpWeather(dresser, before, change, stay);
  if (weather.byDay.some(Boolean) && change.temp === undefined) {
    how.sky = { key: skyKey(stay), at: Date.now(), days: weather.byDay };
  }
  const wanted: Trip = {
    ...(before ?? { id: id('t'), packed: [], state: 'planned' as const }),
    place: stay.place,
    lat: stay.lat,
    lon: stay.lon,
    from: stay.from,
    days: stay.days,
    acts: Array.from(
      { length: stay.days },
      (_, day) => change.acts?.[day] ?? before?.acts[day] ?? asStyle(null),
    ),
    packed: stillPacked(dresser, before, how.not ?? []),
    how,
    swaps: Object.keys(swaps).length ? swaps : undefined,
    ...temperatureAfter(before, change, stay, weather.whole),
  };

  const state = store.state('owner');
  const others = state.trips.filter(trip => trip.id !== wanted.id);
  const mended = mend({ ...state, trips: others }, wanted);
  const keepsOutfits = change.hold || wanted.swaps;
  store.change(() =>
    store.put('trip', withoutUnset({ ...wanted, swaps: keepsOutfits ? mended.swaps : undefined })),
  );
  adopt(dresser);

  const stateNow = store.state('owner');
  const trip = stateNow.trips.find(one => one.id === wanted.id)!;
  return { trip, packing: pack(stateNow, trip), fixes: mended.fixes, state: stateNow };
}

interface Stay {
  place: string;
  lat?: number;
  lon?: number;
  from: number;
  days: number;
  /** The same place and dates as before. */
  isSame: boolean;
}
function stayAfter(before: Trip | null, change: TripChange): Stay {
  const from = change.from ?? before?.from;
  const wantedDays = change.days ?? before?.days;
  const place = (change.place ?? before?.place ?? '').slice(0, 80);
  if (!place || from === undefined || !wantedDays) {
    throw new Fail(400, 'invalid', 'A trip needs a place and dates.');
  }
  const days = Math.max(1, Math.min(60, wantedDays));
  const hasMoved = change.place !== undefined && change.place !== before?.place;
  const { lat, lon } = (hasMoved ? change : before) ?? {};
  const isSame = !!before && !hasMoved && before.from === from && before.days === days;
  return { place, lat, lon, from, days, isSame };
}

/** Leaves out the days that the trip does not have any more. */
function insideTrip<T>(byDay: ByDay<T> | undefined, days: number): ByDay<T> | undefined {
  const inside = Object.entries(byDay ?? {}).filter(([day]) => +day < days);
  return inside.length ? (Object.fromEntries(inside) as ByDay<T>) : undefined;
}

function howAfter(before: Trip | null, change: TripChange, { days, isSame }: Stay): TripHow {
  const old = before?.how ?? {};
  const given = change.how ?? {};
  const notPacked = given.not ?? old.not;
  return withoutUnset({
    what: insideTrip(given.what ?? old.what, days),
    sweat: insideTrip(given.sweat ?? old.sweat, days),
    wash: (given.wash ?? old.wash)?.filter(day => day < days),
    // set to undefined it takes the limit away, so it matters whether it was given at all
    bag: 'bag' in given ? given.bag : old.bag,
    not: notPacked?.length ? notPacked : undefined,
    ...(isSame && old.sky && { sky: old.sky }),
  });
}

/** The outfits that were chosen for a day. */
function swapsAfter(before: Trip | null, change: TripChange, { days }: Stay): ByDay<string[]> {
  const swaps = change.fresh ? {} : { ...insideTrip(before?.swaps, days) };
  for (const [day, ids] of Object.entries(change.picks ?? {})) {
    if (+day >= days) {
      continue;
    }
    if (ids?.length) {
      swaps[+day] = ids;
    } else {
      delete swaps[+day];
    }
  }
  return swaps;
}

type DailyWeather = Awaited<ReturnType<typeof daily>>;
/** Comes before the outfits, which depend on it. Without it the trip is made all the same. */
async function lookUpWeather(
  dresser: Dresser,
  before: Trip | null,
  change: TripChange,
  { lat, lon, from, days, isSame }: Stay,
): Promise<{ byDay: DailyWeather; whole: TripWeather | null }> {
  if (lat === undefined || lon === undefined) {
    return { byDay: [], whole: null };
  }
  const isKnown = change.temp !== undefined || (isSame && before?.temp !== undefined);
  const [byDay, whole] = await Promise.all([
    daily(lat, lon, from, days).catch((): DailyWeather => []),
    isKnown
      ? null
      : tripWeather(dresser, lat, lon, from, days).catch((): TripWeather | null => null),
  ]);
  return { byDay, whole };
}
function temperatureAfter(
  before: Trip | null,
  change: TripChange,
  { isSame }: Stay,
  whole: TripWeather | null,
): Partial<Pick<Trip, 'temp' | 'rain' | 'weather'>> {
  if (change.temp !== undefined || change.rain !== undefined) {
    return {
      temp: change.temp ?? whole?.temp ?? before?.temp,
      rain: change.rain ?? whole?.rain ?? before?.rain ?? false,
      weather: before?.weather && { ...before.weather, set: { temp: true, rain: true } },
    };
  }
  if (whole) {
    return { temp: whole.temp, rain: whole.rain, weather: undefined };
  }
  return isSame ? {} : { temp: undefined, rain: undefined, weather: undefined };
}

/** What is in the suitcase, without what is gone from the wardrobe or stays at home now. */
function stillPacked({ store }: Dresser, before: Trip | null, notPacked: string[]): string[] {
  return (before?.packed ?? []).filter(packed => {
    if (packed.startsWith('basic:')) {
      return true;
    }
    const item = store.get('item', packed);
    return !!item && !notPacked.includes(item.id) && !notPacked.includes(item.type);
  });
}
