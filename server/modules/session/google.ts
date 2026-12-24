// What somebody lets Dresser read at Google besides who they are: order emails and their calendar. Each is asked for on Google's own page, read-only, and can be taken back on its own.
import { and, eq } from 'drizzle-orm';
import type { Dresser } from '../../core/context.ts';
import type { Db } from '../../core/db.ts';
import { accounts } from '../../core/schema.ts';
import { Fail } from '../../core/store.ts';
import { me } from '../../core/user.ts';

export type Part = 'mail' | 'calendar';
const SCOPES: Record<Part, string> = {
  mail: 'https://www.googleapis.com/auth/gmail.readonly',
  calendar: 'https://www.googleapis.com/auth/calendar.events.readonly',
};
const PARTS = Object.keys(SCOPES) as Part[];
const NAMES: Record<Part, { service: string; api: string }> = {
  mail: { service: 'Gmail', api: 'Gmail API' },
  calendar: { service: 'Google Calendar', api: 'Google Calendar API' },
};
const MAX_EVENTS = 3000;

export const hasGoogle = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/* ---------- which permissions there are ---------- */
const splitScopes = (scope?: string | null) => (scope ?? '').split(/[\s,]+/).filter(Boolean);

export const partsIn = (scope?: string | null): Part[] => {
  const granted = splitScopes(scope);
  return PARTS.filter(part => granted.includes(SCOPES[part]));
};

/** The Google account of the current person that carries a permission. */
const accountWith = (db: Db, part: Part) =>
  db
    .select({ id: accounts.id, scope: accounts.scope })
    .from(accounts)
    .where(and(eq(accounts.userId, me()), eq(accounts.providerId, 'google')))
    .all()
    .find(account => partsIn(account.scope).includes(part));

export const connected = (dresser: Dresser, part: Part) => !!accountWith(dresser.store.db, part);

/** Everything to ask for when one more is connected, so that the ones in use go on working and one that was taken back does not return. */
export function scopesToAskFor(db: Db, part: Part): string[] {
  const inUse = PARTS.filter(other => accountWith(db, other));
  return [...new Set([...inUse, part])].map(one => SCOPES[one]);
}

/* ---------- asking Google ---------- */
const connectAgain = (part: Part) =>
  new Fail(
    409,
    `${part}_login`,
    `Google no longer lets Dresser read this. Connect ${NAMES[part].service} again.`,
  );

async function fetchWithToken(part: Part, url: string, token?: string): Promise<Response> {
  if (!token) {
    throw connectAgain(part);
  }
  try {
    return await fetch(url, {
      headers: { authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(60_000),
      redirect: 'error',
    });
  } catch {
    throw new Fail(
      502,
      `${part}_down`,
      `${NAMES[part].service} did not answer. It will be tried again.`,
    );
  }
}

/** Google's refusal in words that say what to do about it. */
function refusal(part: Part, status: number, text: string): Fail {
  const { service, api } = NAMES[part];
  if (
    status === 401 ||
    /invalid_grant|ACCESS_TOKEN_SCOPE_INSUFFICIENT|insufficientPermissions/.test(text)
  ) {
    return connectAgain(part);
  }
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used in project/i.test(text)) {
    return new Fail(
      409,
      `${part}_off`,
      `The ${api} is switched off in the Google Cloud project of this server.`,
    );
  }
  if (status === 404) {
    return new Fail(404, 'gone', 'That is not there any more.');
  }
  if (status === 429 || status >= 500 || /rateLimitExceeded/i.test(text)) {
    return new Fail(502, `${part}_down`, `${service} is busy. It will be tried again.`);
  }
  return new Fail(502, `${part}_search`, `${service} did not accept the question.`);
}

/** One question to a Google service with the permission of the current person. */
export async function googleGet<T>(dresser: Dresser, part: Part, url: string): Promise<T> {
  const account = accountWith(dresser.store.db, part);
  if (!account) {
    throw new Fail(409, `no_${part}`, `Connect ${NAMES[part].service} in Settings first.`);
  }
  // Better Auth renews a token that has run out. One that Google refuses before its time is renewed once as well
  const { api } = dresser.auth;
  const body = { accountId: account.id, userId: me() };
  const current = await api.getAccessToken({ body }).catch(() => null);
  let response = await fetchWithToken(part, url, current?.accessToken);
  if (response.status === 401) {
    const renewed = await api.refreshToken({ body }).catch(() => null);
    response = await fetchWithToken(part, url, renewed?.accessToken);
  }
  if (response.ok) {
    return (await response.json()) as T;
  }
  const text = (await response.text().catch(() => '')).slice(0, 2000);
  throw refusal(part, response.status, text);
}

/* ---------- taking it back ---------- */
async function revokeAtGoogle(dresser: Dresser, accountId: string) {
  const token = await dresser.auth.api
    .getAccessToken({ body: { accountId, userId: me() } })
    .catch(() => null);
  if (!token?.accessToken) {
    return;
  }
  const address = process.env.GOOGLE_REVOKE_URL || 'https://oauth2.googleapis.com/revoke';
  await fetch(`${address}?token=${encodeURIComponent(token.accessToken)}`, {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
  }).catch(() => {});
}

/** Stops reading one of them. When it was the last one, the permission is given back at Google as well. Signing in goes on working. */
export async function leaveGoogle(dresser: Dresser, part: Part) {
  const { db } = dresser.store;
  const account = accountWith(db, part);
  if (!account) {
    return;
  }
  const scope = splitScopes(account.scope)
    .filter(one => one !== SCOPES[part])
    .join(',');
  const isLast = partsIn(scope).length === 0;
  if (isLast) {
    await revokeAtGoogle(dresser, account.id);
  }
  const noTokens = {
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
  };
  db.update(accounts)
    .set({ scope, ...(isLast && noTokens) })
    .where(and(eq(accounts.id, account.id), eq(accounts.userId, me())))
    .run();
}

/* ---------- the calendar ---------- */
interface When {
  date?: string;
  dateTime?: string;
}
export interface GoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  location?: string;
  eventType?: string;
  recurringEventId?: string;
  originalStartTime?: When;
  start?: When;
  end?: When;
  attendees?: { self?: boolean; responseStatus?: string }[];
}
interface EventsPage {
  items?: GoogleEvent[];
  nextPageToken?: string;
}

/** The events of the main calendar between two moments, every repeat on its own. */
export async function googleEvents(
  dresser: Dresser,
  from: number,
  to: number,
): Promise<GoogleEvent[]> {
  const base = (process.env.GCAL_BASE_URL || 'https://www.googleapis.com').replace(/\/+$/, '');
  const events: GoogleEvent[] = [];
  let pageToken = '';
  do {
    const query = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin: new Date(from).toISOString(),
      timeMax: new Date(to).toISOString(),
      maxResults: '500',
      fields:
        'nextPageToken,items(id,status,summary,location,eventType,recurringEventId,originalStartTime,start,end,attendees(self,responseStatus))',
      ...(pageToken && { pageToken }),
    });
    const page = await googleGet<EventsPage>(
      dresser,
      'calendar',
      `${base}/calendar/v3/calendars/primary/events?${query}`,
    );
    events.push(...(page.items ?? []));
    pageToken = page.nextPageToken ?? '';
  } while (pageToken && events.length < MAX_EVENTS);
  return events;
}
