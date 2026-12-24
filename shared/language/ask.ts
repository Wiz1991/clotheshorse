// Small talk: "dinner on friday at 8" becomes a style, a time and a title.

import { cap } from '../clothes/names.ts';
import { type Event, eventIn, styleIn } from '../clothes/occasions.ts';
import { DAY, HOUR } from '../time.ts';
import type { Occasion } from '../types.ts';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS =
  'jan(?:uary)?\\b|feb(?:ruary)?\\b|mar(?:ch)?\\b|apr(?:il)?\\b|may\\b|june?\\b|july?\\b|aug(?:ust)?\\b|sept?(?:ember)?\\b|oct(?:ober)?\\b|nov(?:ember)?\\b|dec(?:ember)?\\b';
const MONTHS_3 = [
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
/** These happen in the evening, so "at 8" means 20:00. */
const EVENING = /\b(tonight|evening|dinner|drinks|pub|theatre|concert|party)\b/;
const EVENING_OR_DATE = /\b(tonight|evening|dinner|date|drinks|pub|theatre|concert|party)\b/;

const weekdayIn = (text: string) =>
  DAYS.findIndex(day => new RegExp(`\\b${day.slice(0, 3)}(${day.slice(3)})?s?\\b`).test(text));
/** How many days from today a day is that was not said as a date. Null when none was named. */
function daysAheadIn(text: string, today: number, weekday: number): number | null {
  if (/\btomorrow\b/.test(text)) {
    return 1;
  }
  if (/\b(tonight|today|this evening)\b/.test(text)) {
    return 0;
  }
  if (weekday >= 0) {
    return (weekday - today + 7) % 7 || 7;
  }
  const inDays = text.match(/\bin (\d+) days?\b/);
  return inDays ? Number(inDays[1]) : null;
}
/** "9 january", "jan 9th": the next one, or the one of yesterday. */
function dateIn(text: string, now: number): Date | null {
  const dayFirst = text.match(
    new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTHS})`),
  );
  const monthFirst = text.match(new RegExp(`\\b(${MONTHS})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)`));
  const [day, month] = dayFirst
    ? [Number(dayFirst[1]), dayFirst[2]]
    : [Number(monthFirst?.[2] ?? 0), monthFirst?.[1] ?? ''];
  if (day <= 0 || day >= 32) {
    return null;
  }
  const date = new Date(new Date(now).setMonth(MONTHS_3.indexOf(month.slice(0, 3)), day));
  if (date.getTime() < now - DAY) {
    date.setFullYear(date.getFullYear() + 1);
  }
  return date;
}
interface Clock {
  hour: number;
  minute: number;
}
function clockIn(text: string, event: Event | null): Clock | null {
  const said =
    text.match(/\b(?:at |around )?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) ??
    text.match(/\b(?:at|around)\s+(\d{1,2})(?::(\d{2}))?\b/) ??
    text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (!said) {
    return null;
  }
  const hour = Number(said[1]);
  const minute = Number(said[2] ?? 0);
  if (said[3] === 'pm') {
    return { hour: hour < 12 ? hour + 12 : hour, minute };
  }
  if (said[3] === 'am') {
    return { hour: hour === 12 ? 0 : hour, minute };
  }
  const earliest = event === 'work' || event === 'sport' ? 6 : 8;
  const isAfternoon = hour < earliest || (hour < 12 && EVENING.test(text));
  return { hour: isAfternoon ? hour + 12 : hour, minute };
}
/** When nobody said a time. */
function usualClock(text: string, event: Event | null): Clock {
  if (EVENING_OR_DATE.test(text)) {
    return { hour: 19, minute: 30 };
  }
  return { hour: event === 'work' ? 9 : 11, minute: 0 };
}
function momentIn(text: string, now: number): number | null {
  const event = eventIn(text);
  const today = new Date(now);
  const weekday = weekdayIn(text);
  const daysAhead = daysAheadIn(text, today.getDay(), weekday);
  // a date said outright beats a weekday
  const date = dateIn(text, now);
  const clock = clockIn(text, event);
  if (daysAhead === null && !date && !clock) {
    return null;
  }
  today.setDate(today.getDate() + (daysAhead ?? 0));
  const moment = date ?? today;
  const { hour, minute } = clock ?? usualClock(text, event);
  moment.setHours(hour, minute, 0, 0);
  const hasPassed = moment.getTime() < now - HOUR;
  if (!hasPassed) {
    return moment.getTime();
  }
  // "at 8" is tomorrow then, and "today" is now
  if (!clock || weekday >= 0) {
    return now;
  }
  moment.setDate(moment.getDate() + 1);
  return moment.getTime();
}

/** The title keeps what it is and drops when it is: "dinner on friday at 8" becomes "Dinner". */
function titleIn(text: string) {
  const rest = text
    .replace(
      new RegExp(
        `\\b(?:on\\s+)?(?:the\\s+)?(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})|(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!:))`,
        'gi',
      ),
      ' ',
    )
    .replace(
      /\b(?:(?:on|this|next)\s+)?(?:mon|tue|tues|wed|wednes|thu|thurs|fri|sat|satur|sun)(?:day)?s?\b(?:\s+(?:morning|afternoon|evening|night))?/gi,
      ' ',
    )
    .replace(
      /\b(?:tomorrow|today|tonight|this\s+(?:morning|afternoon|evening))\b(?:\s+(?:morning|afternoon|evening|night))?|\bin\s+\d+\s+days?\b/gi,
      ' ',
    )
    .replace(
      /\b(?:at\s+|around\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b|\b(?:at|around)\s+\d{1,2}(?::\d{2})?\b|\b\d{1,2}:\d{2}\b/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .replace(/^[\s,]+|(?:[\s,.!?]|\b(?:on|at|in|for|around)$)+$/gi, '')
    .trim();
  return cap(rest || text.trim().replace(/[.!?]+$/, '')).slice(0, 80);
}

export function parseAsk(
  text: string,
  now = Date.now(),
): { occ: Occasion | null; at: number | null; title: string } {
  const lower = text.toLowerCase();
  return { occ: styleIn(lower), at: momentIn(lower, now), title: titleIn(text) };
}
