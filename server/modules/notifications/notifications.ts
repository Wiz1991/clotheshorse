// Everything that taps the person on the shoulder: notices inside the app, Web Push to phones, and an ntfy topic.
import { createHash } from 'node:crypto';
import { Agent } from 'node:https';
import * as webpush from 'web-push';
import type { Notice } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { publicLookup } from '../../core/safe-fetch.ts';
import { Fail, id } from '../../core/store.ts';

type New = Omit<Notice, 'id' | 'at'>;
const text = (n: Pick<Notice, 'title' | 'body'>) => n.title + '\n' + (n.body ?? '');
/** One notice per key: calling again with the same key updates it quietly. `push` also sends it to phones, once per key.
 *  A notice the person dismissed stays away until its words change or unnotify() has cleared it. */
export async function notify(r: Dresser, n: New, o: { push?: boolean } = {}) {
  if (r.store.kv<Record<string, string>>('dismissed')?.[n.key] === text(n)) {
    return;
  }
  const old = r.store.all('notice').find(x => x.key === n.key);
  const next: Notice = { ...n, id: old?.id ?? id('n'), at: old?.at ?? Date.now() };
  if (!old || JSON.stringify({ ...old, ...n }) !== JSON.stringify(old)) {
    r.store.change(() => r.store.put('notice', next));
  }
  if (o.push) {
    await push(r, next);
  }
}
/** Take a notice back because it is no longer true. */
export function unnotify(r: Dresser, key: string) {
  const o = r.store.all('notice').filter(x => x.key === key);
  const { [key]: gone, ...rest } = r.store.kv<Record<string, string>>('dismissed') ?? {};
  if (gone !== undefined) {
    r.store.setKv('dismissed', rest);
  }
  if (o.length) {
    r.store.change(() => o.forEach(x => r.store.del('notice', x.id)));
  }
}
export const dismiss = (r: Dresser, i: string) =>
  r.store.change(() => {
    const n = r.store.need('notice', i);
    const d = Object.entries(r.store.kv<Record<string, string>>('dismissed') ?? {})
      .filter(([k]) => k !== n.key)
      .slice(-199);
    r.store.setKv('dismissed', Object.fromEntries([...d, [n.key, text(n)]]));
    r.store.del('notice', i);
  }, 'Dismissed');

/* ---------- phones ---------- */
export interface Sub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  added: number;
}
const SUBS = 'push:subs';
const WAIT = 'push:waiting';
const COUNT = 'push:count';
const A_DAY = 3;
export const subs = (r: Dresser) => r.store.kv<Sub[]>(SUBS) ?? [];
const devices = (n: number) => `${n} ${n === 1 ? 'device' : 'devices'}`;
const showPush = (r: Dresser) => {
  const n = subs(r).length;
  mark(r, 'push', n ? 'on' : 'off', n ? devices(n) : undefined);
};
/** Made once and kept: phones are tied to this key, a new one would silence them all. */
export function vapid(r: Dresser) {
  let k = r.secrets.json<{ publicKey: string; privateKey: string }>('vapid');
  if (!k?.publicKey) {
    k = webpush.generateVAPIDKeys();
    r.secrets.set('vapid', JSON.stringify(k));
  }
  return k;
}
export function subscribe(r: Dresser, s: Omit<Sub, 'added'>, origin?: string) {
  const u = new URL(s.endpoint);
  if (
    u.protocol !== 'https:' ||
    !u.hostname.includes('.') ||
    /^[\d.]+$|:/.test(u.hostname) ||
    /\.(local|internal|lan|home|arpa)$/i.test(u.hostname)
  ) {
    throw new Fail(
      400,
      'bad_push',
      'This browser gave an address that notifications cannot be sent to.',
    );
  }
  r.store.setKv(
    SUBS,
    [
      ...subs(r).filter(x => x.endpoint !== s.endpoint),
      { endpoint: s.endpoint, keys: s.keys, added: Date.now() },
    ].slice(-20),
  );
  if (origin && /^https:\/\//.test(origin)) {
    r.store.setKv('push:origin', origin);
  }
  showPush(r);
}
export function unsubscribe(r: Dresser, endpoint: string) {
  r.store.setKv(
    SUBS,
    subs(r).filter(x => x.endpoint !== endpoint),
  );
  showPush(r);
}
/** Public address of this app: DRESSER_URL, or else where notifications were switched on. */
export const home = (r: Dresser) =>
  (process.env.DRESSER_URL || r.store.kv<string>('push:origin') || '').replace(/\/+$/, '');
export const absolute = (r: Dresser, link?: string) => {
  if (link && /^https?:\/\//.test(link)) {
    return link;
  }
  const h = home(r);
  return h ? h + '/' + (link ?? '').replace(/^\//, '') : undefined;
};

/** The address of a phone's push service comes from the browser, so it may only lead to the public internet. */
const agent = new Agent({ lookup: publicLookup as any });
type Msg = Pick<Notice, 'title' | 'body' | 'link' | 'kind'> & { key: string };
/** Send to every phone and the ntfy topic. Says how many took it and how many failed for a reason that may pass. */
async function send(r: Dresser, m: Msg, ttl = 12 * 3600) {
  let ok = 0;
  let failed = 0;
  const h = home(r);
  const url = absolute(r, m.link);
  const payload = JSON.stringify({
    title: m.title.slice(0, 120),
    body: (m.body ?? '').slice(0, 400),
    link: m.link ?? '',
    url: url ?? '/' + (m.link ?? ''),
    tag: m.key.slice(0, 120),
    kind: m.kind,
  });
  const all = subs(r);
  const dead: string[] = [];
  let why = '';
  if (all.length) {
    const vapidDetails = {
      subject: /^https:\/\/(?!localhost)/.test(h) ? h : 'mailto:dresser@example.com',
      ...vapid(r),
    };
    const topic = createHash('sha256').update(m.key).digest('base64url').slice(0, 32);
    await Promise.all(
      all.map(async s => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, {
            vapidDetails,
            TTL: ttl,
            topic,
            urgency: 'normal',
            timeout: 10_000,
            agent,
          });
          ok++;
        } catch (e: any) {
          const c = e?.statusCode;
          if (c === 404 || c === 410) {
            dead.push(s.endpoint);
          } else {
            failed++;
            why = c ? `The push service answered ${c}.` : 'The push service could not be reached.';
          }
        }
      }),
    );
    if (dead.length) {
      r.store.setKv(
        SUBS,
        subs(r).filter(s => !dead.includes(s.endpoint)),
      );
    }
    if (why && !ok) {
      mark(r, 'push', 'error', why);
    } else {
      showPush(r);
    }
  }
  const n = await ntfy(r, m, url);
  if (n === true) {
    ok++;
  } else if (n === false) {
    failed++;
  }
  return { ok, failed, dead: dead.length };
}
/** The topic address may be on the home network, that is where many people run ntfy. It can hold a user and password. Never logged. */
async function ntfy(r: Dresser, m: Msg, url?: string): Promise<boolean | null> {
  const raw = r.store.settings().ntfy;
  if (!raw) {
    return null;
  }
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  const topic = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '');
  if (!/^https?:$/.test(u.protocol) || !topic) {
    mark(r, 'ntfy', 'error', 'The address must end with a topic, like https://ntfy.sh/my-topic.');
    return null;
  }
  const auth = u.username
    ? 'Basic ' +
      Buffer.from(`${decodeURIComponent(u.username)}:${decodeURIComponent(u.password)}`).toString(
        'base64',
      )
    : undefined;
  const root =
    u.origin +
    '/' +
    u.pathname
      .split('/')
      .filter(Boolean)
      .slice(0, -1)
      .map(x => x + '/')
      .join('') +
    u.search;
  try {
    // sent as JSON: titles hold ° and accents, which headers cannot
    const a = await fetch(root, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
      headers: { 'content-type': 'application/json', ...(auth && { authorization: auth }) },
      body: JSON.stringify({
        topic,
        title: m.title.slice(0, 200),
        message: (m.body || m.title).slice(0, 1000),
        ...(url && { click: url }),
      }),
    });
    await a.body?.cancel();
    if (!a.ok) {
      mark(
        r,
        'ntfy',
        'error',
        a.status === 401 || a.status === 403
          ? 'ntfy refused this topic. Check the user and password in the address.'
          : `ntfy answered ${a.status}.`,
      );
      return false;
    }
    mark(r, 'ntfy', 'on');
    return true;
  } catch {
    mark(r, 'ntfy', 'error', 'ntfy could not be reached.');
    return false;
  }
}
export async function pushTest(r: Dresser) {
  if (!subs(r).length && !r.store.settings().ntfy) {
    throw new Fail(409, 'no_push', 'No phone is set up for notifications yet. Turn them on first.');
  }
  const x = await send(
    r,
    {
      key: 'test',
      kind: 'setup',
      title: 'Notifications work',
      body: 'This is how Dresser will remind you.',
      link: '#today',
    },
    300,
  );
  if (!x.ok) {
    throw new Fail(
      502,
      'push_failed',
      x.dead
        ? 'That phone is no longer registered. Turn notifications off and on again.'
        : r.store.get('integration', 'push')?.state === 'error'
          ? r.store.get('integration', 'push')!.detail!
          : (r.store.get('integration', 'ntfy')?.detail ?? 'The notification could not be sent.'),
    );
  }
  return { sent: x.ok };
}

/* ---------- not a nag ---------- */
export const quiet = (now = Date.now()) => {
  const d = new Date(now);
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= 22 * 60 || m < 7 * 60 + 30;
};
const today = () => new Date().toDateString();
/** Once per key, three a day, none at night. What comes up at night waits for the morning and is dropped if it is no longer true by then. */
async function push(r: Dresser, n: Notice) {
  if (!subs(r).length && !r.store.settings().ntfy) {
    return;
  }
  const { store } = r;
  const seen = 'push:' + n.key;
  if (store.known(seen)) {
    return;
  }
  const wait = (tries: number) =>
    store.setKv(WAIT, { ...store.kv<Record<string, number>>(WAIT), [n.key]: tries });
  if (quiet()) {
    return wait(store.kv<Record<string, number>>(WAIT)?.[n.key] ?? 0);
  }
  const c = store.kv<{ day: string; n: number }>(COUNT);
  const used = c?.day === today() ? c.n : 0;
  if (used >= (['wash', 'trip', 'plan'].includes(n.kind) ? A_DAY : A_DAY - 1)) {
    return; // the last one is kept for something with a deadline
  }
  store.firstTime(seen);
  store.setKv(COUNT, { day: today(), n: used + 1 });
  const x = await send(r, n);
  const tries = store.kv<Record<string, number>>(WAIT)?.[n.key] ?? 0;
  if (!x.ok) {
    store.setKv(COUNT, {
      day: today(),
      n: Math.max(0, (store.kv<{ n: number }>(COUNT)?.n ?? 1) - 1),
    });
    store.forget(seen);
    if (x.failed && tries < 3) {
      return wait(tries + 1);
    }
  }
  unwait(r, n.key);
}
const unwait = (r: Dresser, key: string) => {
  const w = r.store.kv<Record<string, number>>(WAIT);
  if (w && key in w) {
    const { [key]: _, ...rest } = w;
    r.store.setKv(WAIT, Object.keys(rest).length ? rest : null);
  }
};
/** Send what waited for the morning, or for the network, if it still holds. */
export async function flush(r: Dresser) {
  if (quiet()) {
    return;
  }
  for (const key of Object.keys(r.store.kv<Record<string, number>>(WAIT) ?? {})) {
    const n = r.store.all('notice').find(x => x.key === key);
    if (n) {
      await push(r, n);
    }
    if (!n || r.store.known('push:' + key)) {
      unwait(r, key);
    }
  }
}
