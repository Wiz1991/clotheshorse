// Which events in a calendar are trips, and where they go.
import { DAY } from '../../../shared/logic.ts';
import type { CalendarEvent } from './calendar-events.ts';

/** Also people, feasts and animals: only taken as a place after "to" or "in". */
const ALSO_NAMES = new Set([
  'Easter',
  'Troll',
  'Center',
  'Victoria',
  'Knox',
  'Thomas',
  'Chad',
  'Jordan',
  'Georgia',
  'Regina',
  'Adelaide',
  'Virgin',
  'Winamac',
  'Petersburg',
  'Turkey',
  'Jersey',
  'Phoenix',
]);
/** Places people go on holiday that the runtime does not know. */
const HOLIDAY_PLACES = [
  'New York',
  'NYC',
  'Kyoto',
  'Osaka',
  'Barcelona',
  'Seville',
  'Valencia',
  'Malaga',
  'Granada',
  'Bilbao',
  'Ibiza',
  'Mallorca',
  'Majorca',
  'Menorca',
  'Tenerife',
  'Lanzarote',
  'Porto',
  'Algarve',
  'Faro',
  'Milan',
  'Florence',
  'Venice',
  'Naples',
  'Turin',
  'Bologna',
  'Verona',
  'Sicily',
  'Sardinia',
  'Puglia',
  'Tuscany',
  'Lake Como',
  'Amalfi',
  'Lyon',
  'Marseille',
  'Bordeaux',
  'Biarritz',
  'Provence',
  'Corsica',
  'Munich',
  'Hamburg',
  'Cologne',
  'Frankfurt',
  'Dresden',
  'Leipzig',
  'Geneva',
  'Basel',
  'Zermatt',
  'Verbier',
  'Salzburg',
  'Innsbruck',
  'Antwerp',
  'Bruges',
  'Ghent',
  'Rotterdam',
  'Utrecht',
  'Gothenburg',
  'Bergen',
  'Krakow',
  'Gdansk',
  'Dubrovnik',
  'Crete',
  'Santorini',
  'Mykonos',
  'Corfu',
  'Rhodes',
  'Cappadocia',
  'Marrakesh',
  'Marrakech',
  'Cape Town',
  'Bali',
  'Phuket',
  'Hanoi',
  'Goa',
  'Mumbai',
  'Delhi',
  'San Francisco',
  'Miami',
  'Boston',
  'Seattle',
  'Washington',
  'Las Vegas',
  'San Diego',
  'Austin',
  'New Orleans',
  'Hawaii',
  'Montreal',
  'Mexico',
  'Cancun',
  'Tulum',
  'Rio',
  'Edinburgh',
  'Glasgow',
  'Manchester',
  'Liverpool',
  'Bristol',
  'Brighton',
  'Cornwall',
  'Devon',
  'Norfolk',
  'Cotswolds',
  'Lake District',
  'Snowdonia',
  'Highlands',
  'Skye',
  'York',
  'Cardiff',
  'Belfast',
  'Galway',
];

const citiesOfTimeZones = () =>
  Intl.supportedValuesOf('timeZone')
    .filter(zone => /^(Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(zone))
    .map(zone => zone.split('/').pop()!.replaceAll('_', ' '));
/** Tries every code of two letters, because the runtime has no list of them. */
function countries() {
  const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
  const nameOf = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });
  return letters
    .flatMap(first => letters.map(second => nameOf.of(first + second) ?? ''))
    .filter(name => name.length > 3);
}
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let placePattern: RegExp | null = null;
/** City and country names that ship with the runtime, plus places people go on holiday, so no title has to be sent anywhere to recognise one. */
function placeIn(text: string): string | undefined {
  placePattern ??= buildPlacePattern();
  return placePattern.exec(text)?.[1];
}
function buildPlacePattern() {
  const fromRuntime = [...citiesOfTimeZones(), ...countries()].filter(
    name => !ALSO_NAMES.has(name),
  );
  const names = [...new Set([...fromRuntime, ...HOLIDAY_PLACES])]
    .map(escapeRegExp)
    .sort((one, other) => other.length - one.length);
  return new RegExp(`(?<![\\p{L}])(${names.join('|')})(?![\\p{L}])`, 'u');
}

const TRAVEL =
  /\b(trip|travel\w*|holidays?|vacation|city ?break|weekend away|getaway|flights?|flying|fly|hotel|airbnb|hostel|stay|skiing|ski)\b/i;
/** Words that say somebody comes here, or that a place name means something else. */
const NOT_LEAVING =
  /\b(visit(s|ing)?|staying with us|over from|birthday|anniversary|nanny|closed)\b/i;
const NO_TRIP = /\b(cancell?ed|birthday|bank holiday|school holidays?)\b/i;
const NAME_AFTER_TO = /\b(?:to|in|at)\s+(\p{Lu}[\p{L}'-]+(?:\s\p{Lu}[\p{L}'-]+){0,2})/u;
const capitalised = (text: string) =>
  text.replace(/(?<!\p{L})\p{Ll}/gu, letter => letter.toUpperCase());

/** Where an all-day event of two days or more takes someone, '' when it is a trip but does not say where, null when it is no trip. */
export function tripTo({
  title,
  at,
  end,
  allDay,
  where,
}: Pick<CalendarEvent, 'title' | 'at' | 'end' | 'allDay' | 'where'>): string | null {
  const length = end - at;
  if (!allDay || Math.round(length / DAY) < 2 || length > 60 * DAY || NO_TRIP.test(title)) {
    return null;
  }
  const saysTravel = TRAVEL.test(title);
  const place = placeIn(title) ?? (saysTravel ? placeIn(capitalised(title)) : undefined);
  if (place && (saysTravel || !NOT_LEAVING.test(title))) {
    return place;
  }
  if (!saysTravel) {
    return null;
  }
  return NAME_AFTER_TO.exec(title)?.[1] ?? placeIn(where ?? '') ?? '';
}
