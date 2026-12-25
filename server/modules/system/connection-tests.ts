// Trying each connection for real, so that Settings can say in a sentence whether it works.

import { DAY } from '../../../shared/time.ts';
import type { Integration, Settings } from '../../../shared/types.ts';
import type { Dresser, Req } from '../../core/context.ts';
import { safeFetch } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { gmailAddress, hasGmail } from '../imports/gmail.ts';
import { type MailLogin, testMail } from '../imports/mail.ts';
import { connected, googleEvents } from '../session/google.ts';

export const CONNECTIONS = ['mail', 'calendar', 'weather', 'push', 'ntfy'] as const;

type Result = { state: Integration['state']; detail: string };
const on = (detail: string): Result => ({ state: 'on', detail });
const off = (detail: string): Result => ({ state: 'off', detail });
const failed = (detail: string): Result => ({ state: 'error', detail });

export const CONNECTION_TESTS: Record<
  (typeof CONNECTIONS)[number],
  (dresser: Dresser, request: Req) => Promise<Result>
> = {
  mail: testMailbox,
  calendar: testCalendars,
  weather: testWeather,
  push: testPush,
  ntfy: testNtfy,
};

async function testMailbox(dresser: Dresser): Promise<Result> {
  const login = dresser.secrets.json<Omit<MailLogin, 'tls'> & { tls?: boolean }>('mail');
  if (hasGmail(dresser)) {
    try {
      return on(`Reads ${(await gmailAddress(dresser)).emailAddress}.`);
    } catch (error) {
      return failed((error as Fail).message);
    }
  }
  if (!login) {
    return off('Connect a mailbox first.');
  }
  try {
    await testMail({ ...login, tls: login.tls !== false });
    return on(`Signed in as ${login.user}.`);
  } catch (error) {
    return failed((error as Fail).message);
  }
}

async function testCalendars(dresser: Dresser): Promise<Result> {
  const addresses = dresser.store.settings().calendars;
  const hasGoogleCalendar = connected(dresser, 'calendar');
  if (!addresses.length && !hasGoogleCalendar) {
    return off('Connect a calendar first.');
  }
  let events = 0;
  if (hasGoogleCalendar) {
    try {
      events += (await googleEvents(dresser, Date.now(), Date.now() + 21 * DAY)).length;
    } catch (error) {
      return failed((error as Fail).message);
    }
  }
  for (const address of addresses) {
    try {
      events += await countEvents(address);
    } catch (error) {
      return failed(
        error instanceof Fail ? error.message : 'The calendar did not answer. Check the address.',
      );
    }
  }
  return on(events === 1 ? 'Found 1 event.' : `Found ${events} events.`);
}

async function countEvents(address: string): Promise<number> {
  const response = await safeFetch(address.replace(/^webcal:/i, 'https:'), {
    max: 20 * 2 ** 20,
    timeout: 15_000,
  });
  const text = response.body.toString('utf8');
  if (response.status >= 400) {
    throw notACalendar('The calendar address was refused. Copy the private iCal address again.');
  }
  if (!/BEGIN:VCALENDAR/.test(text)) {
    throw notACalendar(
      'That address is a web page, not a calendar. Copy the one that ends in .ics.',
    );
  }
  return text.split('BEGIN:VEVENT').length - 1;
}

const notACalendar = (sentence: string) => new Fail(400, 'bad_calendar', sentence);

async function testWeather({ store }: Dresser): Promise<Result> {
  const { place } = store.settings();
  if (!place) {
    return off('Say where you live first.');
  }
  const temperature = await temperatureNow(place).catch(() => undefined);
  return typeof temperature === 'number'
    ? on(`${Math.round(temperature)}° in ${place.name} now.`)
    : failed('The weather service did not answer. Komoda tries again by itself.');
}

async function temperatureNow({ lat, lon }: NonNullable<Settings['place']>): Promise<unknown> {
  const server = (process.env.OPEN_METEO_BASE_URL || 'https://api.open-meteo.com').replace(
    /\/+$/,
    '',
  );
  const response = await fetch(
    `${server}/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m`,
    { signal: AbortSignal.timeout(12_000) },
  );
  if (!response.ok) {
    return undefined;
  }
  const forecast = (await response.json()) as { current?: { temperature_2m?: unknown } } | null;
  return forecast?.current?.temperature_2m;
}

/** The planner module owns sending; ask it the way a screen would, as the same person. */
async function testPush({ app }: Dresser, request: Req): Promise<Result> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/push/test',
    headers: { 'x-dresser': '1', cookie: request.headers.cookie ?? '' },
  });
  if (response.statusCode < 300) {
    return on('A test alert is on its way.');
  }
  if (response.statusCode < 500) {
    return off(response.json().error);
  }
  return failed('The alert could not be sent. Turn alerts off and on again on this device.');
}

async function testNtfy({ store }: Dresser): Promise<Result> {
  const { ntfy } = store.settings();
  if (!ntfy) {
    return off('Add an ntfy address first.');
  }
  // typed by the owner, and often a server at home, so private addresses are allowed here
  const address = new URL(ntfy);
  const authorization = address.username && basicAuth(address);
  address.username = '';
  address.password = '';
  if (address.pathname.length < 2) {
    return failed('The address must end with a topic, like https://ntfy.sh/my-topic.');
  }
  try {
    const response = await fetch(address, {
      method: 'POST',
      body: 'Alerts from your wardrobe arrive here.',
      headers: { title: 'Komoda', ...(authorization && { authorization }) },
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    await response.body?.cancel();
    return ntfyAnswered(response);
  } catch {
    return failed('That ntfy address did not answer. Check it and try again.');
  }
}

const basicAuth = ({ username, password }: URL) =>
  'Basic ' +
  Buffer.from(`${decodeURIComponent(username)}:${decodeURIComponent(password)}`).toString('base64');

function ntfyAnswered({ ok, status }: Response): Result {
  if (ok) {
    return on('A test alert was sent.');
  }
  if (status === 401 || status === 403) {
    return failed(
      'That ntfy topic needs a sign-in. Put it in the address: https://user:password@server/topic.',
    );
  }
  return failed('ntfy refused the message. Check the address.');
}
