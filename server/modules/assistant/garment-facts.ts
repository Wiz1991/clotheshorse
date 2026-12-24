// Garments and the weather in the words the assistant works with. Only facts, nothing is changed here.
import type { Described } from '../../../shared/find.ts';
import { HOUR, lookOf, OCC, stylesOf, TYPES, where } from '../../../shared/logic.ts';
import type { Item, State } from '../../../shared/types.ts';

/** What a model needs to tell a garment from the others. */
export const describeItem = (item: Item & Described) => ({
  id: item.id,
  name: item.name.slice(0, 60),
  kind: TYPES[item.type].label,
  colour: item.colour.slice(0, 30),
  ...(item.brand && { brand: item.brand.slice(0, 40) }),
  look: lookOf(item).slice(0, 200),
  ...(item.calls?.length && { they_call_it: item.calls.slice(0, 5) }),
  ...(item.labels?.says?.length && {
    words_on_it: item.labels.says.slice(0, 5).map(({ text }) => text.slice(0, 60)),
  }),
  ...(item.labels?.logos?.length && { logos: item.labels.logos.slice(0, 5) }),
  styles: stylesOf(item).map(style => OCC[style].label),
  ...(item.pattern !== 'plain' && { pattern: item.pattern }),
  ...(item.tags.length && { tags: item.tags.slice(0, 8) }),
  ...(item.notes && { notes: item.notes.slice(0, 120) }),
  ...(item.home && { only_at_home: true }),
});

const AWAY: Partial<Record<Item['status'], string>> = {
  packed: 'in the suitcase',
  repair: 'in repair',
};
/** Where it is now: "clean", "in the laundry", "washing". */
export function placeOf(state: State, item: Item): string {
  const place = where(item, state.now, state.settings).k;
  if (place === 'ready') {
    return item.wears ? 'worn, not in the laundry' : 'clean';
  }
  if (place === 'basket') {
    return 'in the laundry';
  }
  return place === 'away' ? (AWAY[item.status] ?? 'lent or stored') : place;
}

/** What is on, at home or out. */
export function wornNow(state: State) {
  const outing = state.day.findLast(worn => !worn.end);
  if (!outing) {
    return null;
  }
  return {
    at: outing.home ? 'home' : 'out',
    items: outing.ids.flatMap(id => state.items.find(item => item.id === id) ?? []),
  };
}

/** The rest of today where the person lives. */
export function weatherToday(state: State) {
  const { forecast } = state;
  if (!forecast) {
    return null;
  }
  const midnight = new Date(state.now).setHours(23, 0, 0, 0);
  const hours = forecast.hours.filter(hour => hour.at + HOUR > state.now && hour.at <= midnight);
  const wet = hours.filter(hour => hour.rain >= 0.3);
  const temps = [...hours.map(hour => hour.temp), forecast.now.temp];
  const clock = (time: number) => `${new Date(time).getHours()}:00`;
  return {
    place: forecast.place,
    now: Math.round(forecast.now.temp),
    feels: Math.round(forecast.now.feels),
    low: Math.round(Math.min(...temps)),
    high: Math.round(Math.max(...temps)),
    rain: wet.length ? `from ${clock(wet[0].at)} to ${clock(wet.at(-1)!.at + HOUR)}` : 'none',
  };
}
