// Fetches the calendars of a person: private iCal addresses and Google. The address is as good as a password, so it never reaches a log or an error message.
import { createHash } from 'node:crypto';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { safeFetch } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { connected, type GoogleEvent, googleEvents } from '../session/google.ts';
import { type CalendarEvent, readGoogle } from './calendar-events.ts';

export interface FetchedCalendar {
  key: string;
  /** null when it could not be read */
  events: CalendarEvent[] | null;
  error: string;
}
export const shortHash = (text: string) =>
  createHash('sha256').update(text).digest('hex').slice(0, 12);

/** The calendars somebody has set up now. */
export const calendarsOf = (dresser: Dresser) => ({
  addresses: dresser.store.settings().calendars,
  google: connected(dresser, 'calendar'),
});

export async function fetchCalendars(
  dresser: Dresser,
  { addresses, google }: ReturnType<typeof calendarsOf>,
  from: number,
  to: number,
): Promise<FetchedCalendar[]> {
  const fetched = await Promise.all(addresses.map(address => fetchAddress(address, from, to)));
  if (google) {
    fetched.push(await fetchGoogle(dresser, from, to));
  }
  return fetched;
}

async function fetchAddress(address: string, from: number, to: number): Promise<FetchedCalendar> {
  const key = shortHash(address);
  try {
    return { key, events: await readAddress(address, from, to), error: '' };
  } catch (error) {
    return { key, events: null, error: sentenceFor(error) };
  }
}
function sentenceFor(error: unknown) {
  if (!(error instanceof Fail)) {
    return 'A calendar could not be read.';
  }
  const isAway = error.code === 'unreachable' || error.code === 'timeout';
  return isAway ? 'A calendar could not be reached.' : error.message;
}
async function readAddress(address: string, from: number, to: number) {
  const { status, body } = await safeFetch(address.trim().replace(/^webcals?:/i, 'https:'), {
    max: 20 * 1024 * 1024,
    timeout: 25_000,
    accept: 'text/calendar, text/plain;q=0.8, */*;q=0.5',
  });
  if ([401, 403, 404, 410].includes(status)) {
    throw new Fail(
      422,
      'calendar_gone',
      'A calendar address no longer works. Copy its private address again.',
    );
  }
  if (status >= 400) {
    throw new Fail(502, 'calendar_down', `The calendar service answered ${status}.`);
  }
  const text = body.toString('utf8');
  if (!/^\uFEFF?\s*BEGIN:VCALENDAR/i.test(text)) {
    throw new Fail(
      422,
      'not_calendar',
      'That address is a web page, not a calendar. Use the private address in iCal format.',
    );
  }
  return apart('calendar', text, from, to);
}

async function fetchGoogle(dresser: Dresser, from: number, to: number): Promise<FetchedCalendar> {
  let events: GoogleEvent[];
  try {
    events = await googleEvents(dresser, from, to);
  } catch (error) {
    return {
      key: 'google',
      events: null,
      error: error instanceof Fail ? error.message : 'The calendar could not be read.',
    };
  }
  return { key: 'google', events: readGoogle(events), error: '' };
}
