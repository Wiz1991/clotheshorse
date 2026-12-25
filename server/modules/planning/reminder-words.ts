// How reminders name times and clothes.
import { daysBetween } from '../../../shared/time.ts';
import type { Item } from '../../../shared/types.ts';
import { listOf } from '../../../shared/words.ts';

export const onDay = (time: number, now: number) => {
  const days = daysBetween(now, time);
  if (days <= 0) {
    return 'today';
  }
  if (days === 1) {
    return 'tomorrow';
  }
  const format: Intl.DateTimeFormatOptions =
    days < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' };
  return 'on ' + new Date(time).toLocaleDateString('en-GB', format);
};

const PROPER_NAME =
  /^(Oxford|Chelsea|Breton|Harris|Aran|Fair Isle|Cuban|Hawaiian|Norwegian|Shetland|Panama|Derby|T-)/;
const lowerFirst = (text: string) =>
  PROPER_NAME.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1);
/** "white Oxford shirt" */
export const called = (item: Item) => {
  const name = lowerFirst(item.name);
  const colour = lowerFirst(item.colour ?? '');
  return colour && !name.toLowerCase().includes(colour.toLowerCase()) ? `${colour} ${name}` : name;
};
/** "the white Oxford shirt and the jeans", or how many when that gets long. */
export const theItems = (items: Item[]) =>
  items.length > 2 ? `${items.length} things` : listOf(items.map(item => 'the ' + called(item)));
export const itOrThem = (items: Item[]) =>
  items.length === 1 && !/s$/.test(items[0].name) ? 'it' : 'them';
