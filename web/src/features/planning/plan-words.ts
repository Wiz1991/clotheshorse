// Dates, deadlines and names of garments, in the words that Plan, Trip and Laundry use.
import { type Avail, DAY, dayName, dryClean, dryWhen, loadOf } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { soon } from '../../lib/words.ts';

const PROPER_NAME =
  /^(oxford|breton|chelsea|cuban|harris|aran|harrington|fair isle|bermuda|panama|derby|chesterfield)\b/i;
/** "T-shirt", "UV top", "A1 jacket". */
const STAYS_CAPITAL = /^(T-|[A-Z]{2}|[A-Z]\d)/;

function lowerFirstLetter(text: string) {
  if (!text || PROPER_NAME.test(text) || STAYS_CAPITAL.test(text)) {
    return text;
  }
  return text[0].toLowerCase() + text.slice(1);
}

/** "white Oxford shirt": how a garment is called inside a sentence. */
export function nameInSentence(item: Item) {
  const colour = (item.colour ?? '').trim().toLowerCase();
  const name = item.name || 'item';
  const isColourKnown = !colour || name.toLowerCase().includes(colour);
  return isColourKnown ? lowerFirstLetter(name) : `${colour} ${lowerFirstLetter(name)}`;
}

function formatDay(day: Date, hasMonth: boolean) {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric' };
  if (hasMonth) {
    options.month = 'short';
  }
  return day.toLocaleDateString('en-GB', options).replace(',', '');
}

/** "Thu 31 Dec – Sun 3 Jan", "Mon 4 – Thu 7 Jan". */
export function formatDateSpan(from: number, days: number) {
  const first = new Date(from);
  const last = new Date(from + (days - 1) * DAY);
  if (days === 1) {
    return formatDay(first, true);
  }
  return `${formatDay(first, first.getMonth() !== last.getMonth())} – ${formatDay(last, true)}`;
}

/** "14:05", what a time field takes. */
export function toTimeValue(at: number) {
  const date = new Date(at);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** "12°, rain". */
export const formatWeather = (weather: { temp: number; rain?: boolean }) =>
  `${Math.round(weather.temp)}°${weather.rain ? ', rain' : ''}`;

/** Red from here on. Anything later is only said, not shouted. */
export const isDueSoon = (at: number, now: number) => at < now + DAY;

const CLEANING: Partial<Record<string, string>> = { clean: 'Dry clean', wipe: 'Wipe clean' };
/** "Wash by Thu 16:00", "Dry clean by Thu 16:00". */
export const describeWashBy = (item: Item, by: number) =>
  `${CLEANING[loadOf(item)] ?? 'Wash'} by ${soon(by)}`;

/** Short words for whether a piece can be worn at a time. Empty when it simply can. */
export function describeAvailability(availability: Avail, item: Item) {
  const { k: answer, by, from } = availability;
  if (answer === 'wash') {
    return describeWashBy(item, by!);
  }
  if (answer === 'no') {
    return from ? 'Not ready' : 'Away';
  }
  if (!from) {
    return '';
  }
  return dryClean(item) ? `Back ${dayName(from)}` : `Dry ${dryWhen(from)}`;
}
