// Days as people write them: "Sunday", "the 8th of January", "day 2", "tomorrow".
import { DAY, daysBetween } from '../time.ts';
import type { Trip } from '../types.ts';

/** A day somebody named: "day 2" (from 1, -1 is the last one), a day of the week (0 is Sunday; which one depends on the trip), or a date. */
export type Ref = { n: number } | { w: number } | { t: number };

// Pieces of regular expressions, as text, to put together.
export const MON =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b';
const WEEKDAY = '(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\\b';
const NTH = '\\d{1,2}(?:st|nd|rd|th)';
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
export const MONTHS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
];
const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** One date, however it is written. */
export const DATE = `(?:(?:the\\s+)?${NTH}(?:\\s+(?:of\\s+)?${MON})?|\\d{1,2}\\s+(?:of\\s+)?${MON}|${MON}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|(?:next\\s+|this\\s+)?${WEEKDAY}|today|tomorrow)`;
const REF = `(?:days?\\s+\\d{1,2}(?:(?:\\s*,\\s*|\\s*(?:and|&)\\s*)\\d{1,2}\\b)*|the\\s+(?:${ORD.join('|')}|last)\\s+(?:day|evening|night)|${DATE})`;
/** One or more days: "on day 2 and the last evening". */
export const REFS = `(?:on\\s+|in\\s+the\\s+evening\\s+of\\s+|after\\s+)?${REF}(?:(?:\\s*,\\s*|\\s+and\\s+)(?:on\\s+)?${REF})*`;

const HAS_MONTH = new RegExp(MON, 'i');
/** From 0. Undefined when no month is named. */
export const monthIn = (words = '') => {
  const month = HAS_MONTH.exec(words)?.[0];
  return month ? MONTHS.indexOf(month.toLowerCase().slice(0, 3)) : undefined;
};
/** From 0, for Sunday. -1 when no weekday is named. */
const weekdayIn = (words: string) =>
  WEEK.indexOf(new RegExp(WEEKDAY, 'i').exec(words)?.[0].slice(0, 3).toLowerCase() ?? '');

const morningOf = (time: number) => new Date(time).setHours(8, 0, 0, 0);
export const addDays = (time: number, days: number) => {
  const date = new Date(time);
  return date.setDate(date.getDate() + days);
};

/** The first such day that is not before `after`. A month said elsewhere in the sentence helps: "3rd to 7th of January". */
export function dateFrom(words: string, after: number, usualMonth?: number): number | null {
  const first = morningOf(after);
  if (/today/i.test(words)) {
    return first;
  }
  if (/tomorrow/i.test(words)) {
    return addDays(first, 1);
  }
  const day = /\d{1,2}/.exec(words);
  if (day) {
    return nextDate(first, Number(day[0]), monthIn(words) ?? usualMonth);
  }
  const weekday = weekdayIn(words);
  return weekday < 0 ? null : addDays(first, (weekday - new Date(first).getDay() + 7) % 7);
}
/** Without a month the next month that has such a day. */
function nextDate(first: number, day: number, month?: number): number | null {
  if (day < 1 || day > 31) {
    return null;
  }
  const start = new Date(first);
  for (let step = 0; step < 14; step++) {
    const date =
      month === undefined
        ? new Date(start.getFullYear(), start.getMonth() + step, day, 8)
        : new Date(start.getFullYear() + step, month, day, 8);
    // the 31st of a shorter month becomes another day
    if (date.getDate() === day && date.getTime() >= first) {
      return date.getTime();
    }
  }
  return null;
}

/** How many days it is from one to the other, with both of them. */
export const daysInclusive = (from: number, to: number) =>
  Math.round((new Date(to).setHours(12) - new Date(from).setHours(12)) / DAY) + 1;
/** How many days a trip has when it ends then: "Sunday", "the 8th". */
export const endOf = (words: string, from: number) => {
  const end = dateFrom(words, from);
  return end === null ? undefined : Math.min(60, daysInclusive(from, end));
};

export function refsIn(words: string | undefined, now: number): Ref[] | undefined {
  const refs = [...(words ?? '').matchAll(new RegExp(REF, 'gi'))].flatMap(([ref]) =>
    refsOf(ref, now),
  );
  return refs.length ? refs : undefined;
}
function refsOf(words: string, now: number): Ref[] {
  const nth = ORD.findIndex(word => new RegExp(`the\\s+${word}\\s`, 'i').test(words));
  if (nth >= 0) {
    return [{ n: nth + 1 }];
  }
  if (/the\s+last\s/i.test(words)) {
    return [{ n: -1 }];
  }
  if (/^days?\s/i.test(words)) {
    return [...words.matchAll(/\d+/g)].map(([day]) => ({ n: Number(day) }));
  }
  const isDate = /\d|today|tomorrow/i.test(words);
  const weekday = isDate ? -1 : weekdayIn(words);
  if (weekday >= 0) {
    return [{ w: weekday }];
  }
  const date = dateFrom(words, now);
  return date ? [{ t: date }] : [];
}

type Span = Pick<Trip, 'from' | 'days'>;
function dayOf(ref: Ref, { from, days }: Span): number {
  if ('w' in ref) {
    return Array.from({ length: days }, (_, day) => new Date(addDays(from, day)).getDay()).indexOf(
      ref.w,
    );
  }
  if ('n' in ref) {
    return ref.n < 0 ? days - 1 : ref.n - 1;
  }
  return daysBetween(from, ref.t);
}
/** The days of a trip that are meant, from 0. Dates outside it lead nowhere. */
export const daysOf = (refs: Ref[], trip: Span) =>
  [...new Set(refs.map(ref => dayOf(ref, trip)))]
    .filter(day => day >= 0 && day < trip.days)
    .sort((one, other) => one - other);
