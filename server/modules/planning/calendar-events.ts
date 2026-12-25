// Reads events, from an iCal file and from Google's calendar, into one shape.

import { createHash } from 'node:crypto';
import ical, { type VEvent } from 'node-ical';
import { dayKey } from '../../../shared/time.ts';
import type { GoogleEvent } from '../session/google.ts';

export interface CalendarEvent {
  uid: string;
  title: string;
  at: number;
  end: number;
  allDay: boolean;
  where?: string;
}

/** One line of text. A value with parameters comes from node-ical as an object with the text in `val`. */
const textOf = (value: unknown): string =>
  String(typeof value === 'object' && value && 'val' in value ? value.val : (value ?? ''))
    .replace(/\s+/g, ' ')
    .trim();
const ONLINE = /^https?:|zoom|teams|meet\.google|webex/i;
/** The first part of an address, unless the event is online. */
const placeOf = (location: unknown): { where?: string } => {
  const where = textOf(location)
    .split(/[,;\n]/)[0]
    .trim();
  return where && !ONLINE.test(where) ? { where: where.slice(0, 80) } : {};
};
const byStart = (one: CalendarEvent, other: CalendarEvent) => one.at - other.at;

/* ---------- iCal ---------- */
/** Nobody dresses for something that happens every minute, and one invitation with such a rule makes tens of thousands of events. */
const TOO_OFTEN = /FREQ=(?:SECONDLY|MINUTELY)|BY(?:SECOND|MINUTE)=[^;\s]*,/i;
type Occurrence = ReturnType<typeof ical.expandRecurringEvent>[number];

/** Every single occurrence between two moments: repeats, exceptions, moved and cancelled ones, all in this server's time zone. */
export function readCalendar(ics: string, from: number, to: number): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const timesSeen = new Map<string, number>();
  for (const component of Object.values(ical.sync.parseICS(ics))) {
    if (component?.type !== 'VEVENT') {
      continue;
    }
    const event = component as VEvent;
    for (const occurrence of occurrencesOf(event, from, to)) {
      const title = textOf(occurrence.summary);
      const start = +occurrence.start;
      if (occurrence.event.status === 'CANCELLED' || !title || !Number.isFinite(start)) {
        continue;
      }
      const key = occurrenceKey(event, occurrence, title);
      const count = (timesSeen.get(key) ?? 0) + 1;
      timesSeen.set(key, count);
      events.push({
        uid: count > 1 ? `${key}#${count}` : key,
        title: title.slice(0, 200),
        at: start,
        end: Math.max(+occurrence.end || 0, start),
        allDay: occurrence.isFullDay,
        ...placeOf(occurrence.event.location),
      });
    }
  }
  return events.sort(byStart);
}
function occurrencesOf(event: VEvent, from: number, to: number): Occurrence[] {
  if (!event.start || event.status === 'CANCELLED' || TOO_OFTEN.test(String(event.rrule ?? ''))) {
    return [];
  }
  try {
    return ical.expandRecurringEvent(event, {
      from: new Date(from),
      to: new Date(to),
      expandOngoing: true,
    });
  } catch {
    return []; // one broken rule does not cost the rest
  }
}
/** An occurrence is known by the day it was meant for, so a moved one keeps what the person changed. */
function occurrenceKey(event: VEvent, occurrence: Occurrence, title: string) {
  const uid = event.uid || createHash('sha256').update(title).digest('hex').slice(0, 16);
  if (!occurrence.isRecurring) {
    return uid;
  }
  const { recurrenceid } = occurrence.event;
  return `${uid}|${dayKey(occurrence.isOverride && recurrenceid ? recurrenceid : occurrence.start)}`;
}

/* ---------- Google ---------- */
const NOT_AN_EVENT = ['workingLocation', 'focusTime', 'outOfOffice', 'birthday'];
const startOfDay = (date: string) => new Date(date + 'T00:00').getTime();

/** The same from Google's own calendar, without what was cancelled or declined. */
export function readGoogle(events: GoogleEvent[]): CalendarEvent[] {
  return events.flatMap(event => readGoogleEvent(event) ?? []).sort(byStart);
}
function readGoogleEvent(event: GoogleEvent): CalendarEvent | null {
  const title = textOf(event.summary);
  const firstDate = event.start?.date;
  const at = firstDate ? startOfDay(firstDate) : Date.parse(event.start?.dateTime ?? '');
  const end = firstDate
    ? startOfDay(event.end?.date ?? firstDate)
    : Date.parse(event.end?.dateTime ?? '');
  const isDeclined = event.attendees?.some(
    guest => guest.self && guest.responseStatus === 'declined',
  );
  if (
    event.status === 'cancelled' ||
    !title ||
    !Number.isFinite(at) ||
    NOT_AN_EVENT.includes(event.eventType ?? '') ||
    isDeclined
  ) {
    return null;
  }
  return {
    uid: 'g:' + googleKey(event, at),
    title: title.slice(0, 200),
    at,
    end: Math.max(Number.isFinite(end) ? end : at, at),
    allDay: !!firstDate,
    ...placeOf(event.location),
  };
}
/** An occurrence is known by the day it was meant for. */
function googleKey({ id, recurringEventId, originalStartTime }: GoogleEvent, at: number) {
  if (!recurringEventId) {
    return id;
  }
  return `${recurringEventId}|${dayKey(meantFor(originalStartTime) ?? at)}`;
}
function meantFor(original: GoogleEvent['originalStartTime']): number | Date | undefined {
  if (original?.date) {
    return startOfDay(original.date);
  }
  return original?.dateTime ? new Date(original.dateTime) : undefined;
}
