// What somebody lets Dresser read at Google besides who they are: order emails and their calendar. Each is asked for on Google's own page, read-only, and can be taken back on its own.
import { and, eq } from 'drizzle-orm';
import type { Dresser } from '../../core/context.ts';
import type { Db } from '../../core/db.ts';
import { accounts } from '../../core/schema.ts';
import { Fail } from '../../core/store.ts';
import { me } from '../../core/user.ts';

export type Part = 'mail' | 'calendar';
export const SCOPE: Record<Part, string> = {
  mail: 'https://www.googleapis.com/auth/gmail.readonly',
  calendar: 'https://www.googleapis.com/auth/calendar.events.readonly',
};
const NAME: Record<Part, { it: string; api: string; error: string }> = {
  mail: { it: 'Gmail', api: 'Gmail API', error: 'mail' },
  calendar: { it: 'Google Calendar', api: 'Google Calendar API', error: 'calendar' },
};
export const hasGoogle = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
const words = (s: string | null) => (s ?? '').split(/[\s,]+/).filter(Boolean);
/** The Google account that carries a permission. */
const holder = (db: Db, part: Part) =>
  db
    .select({ id: accounts.id, scope: accounts.scope })
    .from(accounts)
    .where(and(eq(accounts.userId, me()), eq(accounts.providerId, 'google')))
    .all()
    .find(a => words(a.scope).includes(SCOPE[part]));
export const connected = (r: Dresser, part: Part) => !!holder(r.store.db, part);
export const partsOf = (scope?: string | null) =>
  (Object.keys(SCOPE) as Part[]).filter(p => words(scope ?? '').includes(SCOPE[p]));
/** Everything to ask for when one more is connected, so that the ones in use go on working and one that was taken back does not return. */
export const wanted = (db: Db, part: Part) =>
  [...new Set([...(Object.keys(SCOPE) as Part[]).filter(p => holder(db, p)), part])].map(
    p => SCOPE[p],
  );

/** One question to a Google service with the permission of the current person. */
export async function googleGet<T>(r: Dresser, part: Part, url: string): Promise<T> {
  const a = holder(r.store.db, part);
  const n = NAME[part];
  const again = () =>
    new Fail(
      409,
      n.error + '_login',
      `Google no longer lets Dresser read this. Connect ${n.it} again.`,
    );
  if (!a) {
    throw new Fail(409, 'no_' + n.error, `Connect ${n.it} in Settings first.`);
  }
  // Better Auth renews a token that has run out. One that Google refuses before its time is renewed once as well
  const body = { accountId: a.id, userId: me() };
  const call = async (token?: string) => {
    if (!token) {
      throw again();
    }
    try {
      return await fetch(url, {
        headers: { authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(60_000),
        redirect: 'error',
      });
    } catch {
      throw new Fail(502, n.error + '_down', `${n.it} did not answer. It will be tried again.`);
    }
  };
  let x = await call((await r.auth.api.getAccessToken({ body }).catch(() => null))?.accessToken);
  if (x.status === 401) {
    x = await call((await r.auth.api.refreshToken({ body }).catch(() => null))?.accessToken);
  }
  if (x.ok) {
    return (await x.json()) as T;
  }
  const text = (await x.text().catch(() => '')).slice(0, 2000);
  if (
    x.status === 401 ||
    /invalid_grant|ACCESS_TOKEN_SCOPE_INSUFFICIENT|insufficientPermissions/.test(text)
  ) {
    throw again();
  }
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used in project/i.test(text)) {
    throw new Fail(
      409,
      n.error + '_off',
      `The ${n.api} is switched off in the Google Cloud project of this server.`,
    );
  }
  if (x.status === 404) {
    throw new Fail(404, 'gone', 'That is not there any more.');
  }
  if (x.status === 429 || x.status >= 500 || /rateLimitExceeded/i.test(text)) {
    throw new Fail(502, n.error + '_down', `${n.it} is busy. It will be tried again.`);
  }
  throw new Fail(502, n.error + '_search', `${n.it} did not accept the question.`);
}
/** Stops reading one of them. When it was the last one, the permission is given back at Google as well. Signing in goes on working. */
export async function leaveGoogle(r: Dresser, part: Part) {
  const a = holder(r.store.db, part);
  if (!a) {
    return;
  }
  const left = words(a.scope).filter(s => s !== SCOPE[part]);
  const more = partsOf(left.join(' ')).length > 0;
  if (!more) {
    const t = await r.auth.api
      .getAccessToken({ body: { accountId: a.id, userId: me() } })
      .catch(() => null);
    if (t?.accessToken) {
      await fetch(
        (process.env.GOOGLE_REVOKE_URL || 'https://oauth2.googleapis.com/revoke') +
          '?token=' +
          encodeURIComponent(t.accessToken),
        { method: 'POST', signal: AbortSignal.timeout(10_000) },
      ).catch(() => {});
    }
  }
  r.store.db
    .update(accounts)
    .set({
      scope: left.join(','),
      ...(!more && {
        accessToken: null,
        refreshToken: null,
        idToken: null,
        accessTokenExpiresAt: null,
      }),
    })
    .where(and(eq(accounts.id, a.id), eq(accounts.userId, me())))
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
/** The events of the main calendar between two moments, every repeat on its own. */
export async function googleEvents(r: Dresser, from: number, to: number): Promise<GoogleEvent[]> {
  const out: GoogleEvent[] = [];
  const base = (process.env.GCAL_BASE_URL || 'https://www.googleapis.com').replace(/\/+$/, '');
  let page = '';
  do {
    const q = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin: new Date(from).toISOString(),
      timeMax: new Date(to).toISOString(),
      maxResults: '500',
      fields:
        'nextPageToken,items(id,status,summary,location,eventType,recurringEventId,originalStartTime,start,end,attendees(self,responseStatus))',
      ...(page && { pageToken: page }),
    });
    const x = await googleGet<{ items?: GoogleEvent[]; nextPageToken?: string }>(
      r,
      'calendar',
      `${base}/calendar/v3/calendars/primary/events?${q}`,
    );
    out.push(...(x.items ?? []));
    page = x.nextPageToken ?? '';
  } while (page && out.length < 3000);
  return out;
}
