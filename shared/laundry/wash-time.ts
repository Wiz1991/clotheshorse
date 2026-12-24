// How long washing and drying take, and when a wash has to start.
import { isSynth, wipes } from '../clothes/cloth.ts';
import { info } from '../clothes/kinds.ts';
import { DAY, daysBetween, HOUR } from '../time.ts';
import type { Item, Settings } from '../types.ts';
import { heatOf, tumbles } from '../washing.ts';
import { dryClean } from './care.ts';

/** Whether there is a dryer to use, and its programmes when they are on file. */
export type Dry = Pick<Settings, 'dryer' | 'dries'>;

const WASH = 2 * HOUR;
const CLEANER = 4 * DAY;

/** When the machine is done: after the time its manual gives, else two hours. */
export function washEnd(item: Item, now = Date.now()) {
  const start = item.washAt ?? now;
  if (dryClean(item)) {
    return start + CLEANER;
  }
  return start + (typeof item.washMin === 'number' ? item.washMin * 6e4 : WASH);
}

/** Hours until it is dry. In the dryer as long as its programme runs, with half an hour to move it over and let it cool; else on a rack. */
export function dryHours(item: Item, dryer?: Dry) {
  if (wipes(item)) {
    return 12;
  }
  const programme = dryer?.dryer && heatOf(item) ? tumbles(item, dryer) : null;
  if (!programme) {
    return Math.round(info(item).dry * (isSynth(item) ? 0.6 : 1));
  }
  return programme === true || !programme.minutes ? 2 : programme.minutes / 60 + 0.5;
}

/** Wash, dry and iron. The cleaner takes days. */
export const turnaround = (item: Item, dryer?: Dry) =>
  dryClean(item) ? CLEANER : WASH + dryHours(item, dryer) * HOUR + HOUR;

/** Nobody starts a wash at 05:00: pull night deadlines back to 21:00 the evening before. */
export function civil(time: number) {
  const date = new Date(time);
  const hour = date.getHours();
  if (hour < 8) {
    date.setDate(date.getDate() - 1);
    date.setHours(21, 0, 0, 0);
  } else if (hour >= 22) {
    date.setHours(21, 0, 0, 0);
  } else {
    date.setMinutes(0, 0, 0);
  }
  return date.getTime();
}

/** When to do a wash that has to start by `by`: at nine on the last wash day that is early enough, and at once when there is none. Undefined while no days are chosen: then any day before is as good. */
export function washOn(by: number, now: number, washDays: number[] = []): number | undefined {
  if (!washDays.length) {
    return;
  }
  const nine = new Date(by);
  nine.setHours(9, 0, 0, 0);
  for (; nine.getTime() > now; nine.setDate(nine.getDate() - 1)) {
    const time = nine.getTime();
    // a deadline in the morning is too early for that day
    const isEarlyEnough = time + 3 * HOUR <= by;
    if (washDays.includes(nine.getDay()) && isEarlyEnough && daysBetween(now, time) > 0) {
      return time;
    }
  }
  return now;
}
