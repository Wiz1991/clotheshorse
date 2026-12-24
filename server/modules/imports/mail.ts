// Reading order emails, from Gmail with Google's permission (modules/imports/gmail.ts) or from any other mailbox over IMAP. A mailbox is only ever opened read-only: nothing is marked, moved or deleted.
import { createHash } from 'node:crypto';
import { ImapFlow } from 'imapflow';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Retry } from '../../core/jobs.ts';
import { privateOk } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { notify } from '../notifications/notifications.ts';
import { dayKey } from '../planning/calendar.ts';
import { gmailList, gmailRaw, hasGmail } from './gmail.ts';
import { addLines, inside, lineKey, matching, orderIn, parseMail, patch } from './intake.ts';
import { kindOf, type Order } from './orders.ts';

export interface MailLogin {
  host: string;
  port: number;
  user: string;
  pass: string;
  tls: boolean;
}
/** Mail servers for addresses people have. Outlook and Hotmail only let apps in through their own sign-in, which IMAP passwords cannot do. */
const HOSTS: [RegExp, string][] = [
  [/@(?:gmail|googlemail)\./i, 'imap.gmail.com'],
  [/@(?:icloud|me|mac)\.com$/i, 'imap.mail.me.com'],
  [/@yahoo\./i, 'imap.mail.yahoo.com'],
  [/@(?:fastmail|sent|fastmail\.fm)\./i, 'imap.fastmail.com'],
  [/@gmx\.(?:net|de|at|ch)$/i, 'imap.gmx.net'],
  [/@gmx\./i, 'imap.gmx.com'],
  [/@web\.de$/i, 'imap.web.de'],
  [/@t-online\.de$/i, 'secureimap.t-online.de'],
  [/@aol\./i, 'imap.aol.com'],
  [/@zoho\./i, 'imap.zoho.com'],
  [/@orange\.fr$/i, 'imap.orange.fr'],
  [/@(?:mailbox\.org)$/i, 'imap.mailbox.org'],
  [/@posteo\./i, 'posteo.de'],
];
export const hostFor = (user: string) => HOSTS.find(([re]) => re.test(user))?.[1];
const OUTLOOK = /@(?:outlook|hotmail|live|msn)\./i;

function client(l: MailLogin) {
  const plain = privateOk() && /^(?:127\.|localhost$)/.test(l.host); // the test server speaks no TLS; everywhere else a password never travels in the open
  const c = new ImapFlow({
    host: l.host,
    port: l.port,
    secure: l.tls,
    ...(!l.tls && !plain && { doSTARTTLS: true }),
    auth: { user: l.user, pass: l.pass },
    logger: false,
    disableAutoIdle: true,
    connectionTimeout: 15_000,
    greetingTimeout: 12_000,
    socketTimeout: 180_000,
    tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' },
    clientInfo: { name: 'Dresser' },
  });
  c.on('error', () => {});
  return c; // a dropped connection also rejects the command that was running
}
/** What went wrong, for the person. Never contains the password. */
export function mailFail(e: any, l: MailLogin): Fail {
  if (e instanceof Fail) {
    return e;
  }
  const code = String(e?.code ?? '');
  const text = `${e?.message ?? ''} ${e?.responseText ?? ''} ${e?.response?.text ?? ''}`;
  if (
    e?.authenticationFailed ||
    /AUTHENTICATIONFAILED|invalid credentials|login fail|authenticate fail/i.test(text)
  ) {
    return new Fail(
      409,
      'mail_login',
      OUTLOOK.test(l.user)
        ? 'Outlook and Hotmail no longer accept passwords from apps like this. Forward order emails to another mailbox, or save them as .eml files and add those.'
        : `${l.host} did not accept that address and password. ${/gmail|google|icloud|mail\.me|yahoo|aol/i.test(l.host) ? "It needs an app password, made in your account's security settings, not the usual password." : 'Check both, and whether IMAP is switched on for the mailbox.'}`,
    );
  }
  if (/ENOTFOUND|EAI_AGAIN/.test(code)) {
    return new Fail(
      400,
      'mail_host',
      `There is no mail server called ${l.host}. Check the spelling.`,
    );
  }
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ERR_TLS|ALTNAME/i.test(code + text)) {
    return new Fail(
      502,
      'mail_tls',
      `${l.host} has a security certificate that cannot be trusted, so the password was not sent.`,
    );
  }
  if (/STARTTLS/i.test(text)) {
    return new Fail(
      502,
      'mail_tls',
      `${l.host} offers no encryption on port ${l.port}, so the password was not sent. Use port 993 with TLS.`,
    );
  }
  return new Fail(
    502,
    'mail_down',
    `${l.host} did not answer on port ${l.port}. Check the server name and port.`,
  );
}
async function connected<T>(l: MailLogin, fn: (c: ImapFlow) => Promise<T>): Promise<T> {
  const c = client(l);
  try {
    await c.connect();
    return await fn(c);
  } catch (e) {
    throw mailFail(e, l);
  } finally {
    await Promise.race([
      c.logout().catch(() => {}),
      new Promise(ok => setTimeout(ok, 3000).unref()),
    ]);
    c.close();
  }
}
/** Signs in and opens the inbox, to know the details work before they are saved. */
export const testMail = (l: MailLogin) =>
  connected(l, async c => {
    const b = await c.mailboxOpen('INBOX', { readOnly: true });
    return { messages: b.exists };
  });

/* ---------- reading ---------- */
interface Cursor {
  validity: string;
  uid: number;
  since: number;
  shops: string[];
}
type Back = Record<string, { at: number; kind: 'return' | 'cancel'; lines: string[] }>;
const DAY = 864e5;
const FIRST = 18;
const hash = (s: string) => createHash('sha256').update(s).digest('base64url').slice(0, 24);
const saw = (r: Dresser, k: string) => r.store.known(k);
/** Fields of imapflow's search. `or` takes a list of alternatives. */
const from = (shops: string[]) =>
  shops.length > 1 ? { or: shops.map(s => ({ from: s })) } : { from: shops[0] };
const say = (at: number) =>
  new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** Marks what went back: drafts get a note, things already in the wardrobe get a notice, and orders read later skip those lines. */
export async function sentBack(r: Dresser, o: Order) {
  const word = o.kind === 'cancel' ? 'Cancelled' : 'Returned';
  const note = `${word} at ${o.shop} on ${say(o.at)}.`;
  const mine = o.id ? r.store.all('draft').filter(d => d.orderId === o.id) : [];
  if (o.id) {
    const all = r.store.kv<Back>('mail:back') ?? {};
    const was = all[o.id]?.lines ?? [];
    r.store.setKv(
      'mail:back',
      Object.fromEntries([
        ...Object.entries(all)
          .filter(([k]) => k !== o.id)
          .slice(-400),
        [o.id, { at: o.at, kind: o.kind, lines: [...new Set([...was, ...o.lines.map(lineKey)])] }],
      ]),
    );
  }
  const add = (i: string, n: string) =>
    patch(r, i, d => (d.notes?.includes(n) ? {} : { notes: [n, ...(d.notes ?? [])] }));
  if (!o.lines.length) {
    for (const d of mine) {
      add(
        d.id,
        o.kind === 'cancel' ? note : `Part of this order went back to ${o.shop} on ${say(o.at)}.`,
      );
    }
    return;
  }
  for (const l of o.lines) {
    const m = matching(r, l, o.shop);
    const d = m.drafts.filter(x => !o.id || !x.orderId || x.orderId === o.id);
    d.slice(0, l.qty).forEach(x => add(x.id, note));
    if (!d.length) {
      for (const i of m.items
        .filter(i => i.src.price === 'order' && (!i.bought || i.bought <= o.at + DAY))
        .slice(0, l.qty)) {
        await notify(r, {
          key: `back:${i.id}`,
          kind: 'mail',
          title: `${i.name} went back to ${o.shop}`,
          body: 'It is still in your wardrobe. Remove it if you no longer have it.',
          link: `#item-${i.id}`,
        });
      }
    }
  }
}
export interface Scan {
  read: number;
  added: number;
  back: number;
  shops: string[];
}
/** One message that looks like an order, a return or a cancellation. `key` is noted once it has been read. */
interface Found {
  kind: string;
  at: number;
  key: string;
  read: () => Promise<Buffer | null>;
}
type Ask = { months?: number; shops: string[] };
/** Every kind of mailbox lists what is new, hands over single messages, and keeps in mind how far it got. */
async function fromGmail(r: Dresser, o: Ask, each: (list: Found[]) => Promise<void>) {
  const was = r.store.kv<{ since: number; shops: string[] }>('mail:gmail');
  const now = Date.now();
  const first = now - (o.months ?? FIRST) * 30.5 * DAY;
  const key = (i: string) => 'mail:g:' + hash(i);
  const skip = (i: string) => saw(r, key(i));
  const got = new Map<string, Awaited<ReturnType<typeof gmailList>>[number]>();
  // new ones since the last time, with two days to spare; for shops that were added since, everything
  const look = async (shops: string[], since: number) => {
    for (let i = 0; i < shops.length; i += 20) {
      for (const m of await gmailList(r, shops.slice(i, i + 20), since, skip)) {
        got.set(m.id, m);
      }
    }
  };
  if (o.months || !was) {
    await look(o.shops, first);
  } else {
    await look(o.shops, was.since - 2 * DAY);
    const more = o.shops.filter(s => !was.shops.includes(s));
    if (more.length) {
      await look(more, first);
    }
  }
  await each(
    [...got.values()]
      .map(m => ({
        kind: kindOf(m.subject),
        at: m.at,
        key: key(m.id),
        size: m.size,
        read: () =>
          gmailRaw(r, m.id).catch(e => {
            if (e instanceof Fail && e.code === 'gone') {
              return null;
            }
            throw e;
          }),
      }))
      .filter(m => m.kind !== 'other' && m.size < 15e6),
  );
  r.store.setKv('mail:gmail', { since: now, shops: o.shops });
}
const fromImap = (r: Dresser, l: MailLogin, o: Ask, each: (list: Found[]) => Promise<void>) =>
  connected(l, async c => {
    const gmail = c.capabilities.has('X-GM-EXT-1');
    const folders = await c.list();
    const all = folders.find(f => f.specialUse === '\\All')?.path;
    const paths =
      gmail && all
        ? [all]
        : ['INBOX', ...folders.filter(f => f.specialUse === '\\Archive').map(f => f.path)];
    const jobs: Found[] = [];
    const after: Record<string, Cursor> = {};
    const cursors = r.store.kv<Record<string, Cursor>>('mail:cursor') ?? {};
    const box = hash(l.user).slice(0, 8);
    let open = '';
    const read = (path: string, uid: number) => async () => {
      if (open !== path) {
        await c.mailboxOpen(path, { readOnly: true });
        open = path;
      }
      const f = await c.fetchOne(String(uid), { uid: true, source: true }, { uid: true });
      return (f && f.source) || null;
    };
    for (const path of paths) {
      const b = await c.mailboxOpen(path, { readOnly: true });
      const at = `${box}:${path}`;
      const old = cursors[at];
      const fresh = !old || old.validity !== String(b.uidValidity);
      const since = o.months
        ? Date.now() - o.months * 30.5 * DAY
        : fresh
          ? Date.now() - FIRST * 30.5 * DAY
          : old.since;
      const uids = new Set<number>();
      open = path;
      const look = async (list: string[], start: number, min?: number) => {
        for (let i = 0; i < list.length; i += 12) {
          // some servers refuse very long searches
          const some = list.slice(i, i + 12);
          const day = new Date(start);
          const q = gmail
            ? {
                gmraw: `from:(${some.map(s => (/\s/.test(s) ? `"${s}"` : s)).join(' OR ')}) after:${day.getFullYear()}/${day.getMonth() + 1}/${day.getDate()}`,
              }
            : { ...from(some), since: day };
          const got = await c.search(
            { ...q, ...(min && { uid: `${min}:*` }) } as Parameters<ImapFlow['search']>[0],
            { uid: true },
          );
          if (!got) {
            throw new Fail(502, 'mail_search', `${l.host} could not search the mailbox.`);
          }
          for (const u of got) {
            if (!min || u >= min) {
              uids.add(u); // "n:*" always returns the last message, even an old one
            }
          }
        }
      };
      if (o.months || fresh) {
        await look(o.shops, since);
      } else {
        await look(o.shops, since, old.uid + 1);
        const more = o.shops.filter(s => !old.shops.includes(s));
        if (more.length) {
          await look(more, since);
        }
      }
      const list = [...uids].sort((a, b) => b - a);
      for (let i = 0; i < list.length; i += 200) {
        for await (const m of c.fetch(
          list.slice(i, i + 200).join(','),
          { uid: true, envelope: true, size: true },
          { uid: true },
        )) {
          const kind = kindOf(m.envelope?.subject ?? '');
          const key = `mail:${box}:${hash(m.envelope?.messageId || `${path}:${b.uidValidity}:${m.uid}`)}`;
          if (kind !== 'other' && (m.size ?? 0) < 15e6 && !saw(r, key)) {
            jobs.push({ kind, at: +(m.envelope?.date ?? 0), key, read: read(path, m.uid) });
          }
        }
      }
      after[at] = {
        validity: String(b.uidValidity),
        uid: Math.max(o.months && !fresh ? old.uid : 0, (b.uidNext ?? 1) - 1),
        since: Math.min(since, fresh ? since : old.since),
        shops: o.shops,
      };
    }
    await each(jobs);
    r.store.setKv('mail:cursor', { ...cursors, ...after });
  });
/** Whether there is anything to read. */
export const hasMail = (r: Dresser) => hasGmail(r) || r.secrets.has('mail');
/** Reads new order emails, or everything of the last `months` when given. */
export async function scanMail(r: Dresser, o: { months?: number } = {}): Promise<Scan> {
  const l = r.secrets.json<MailLogin>('mail');
  const gmail = hasGmail(r);
  const out: Scan = { read: 0, added: 0, back: 0, shops: [] };
  if (!l && !gmail) {
    throw new Fail(409, 'no_mail', 'Connect a mailbox in Settings first.');
  }
  const shops = [
    ...new Set(
      r.store
        .settings()
        .mailShops.map(s =>
          s
            .trim()
            .toLowerCase()
            .replace(/^@|["\\()]/g, ''),
        )
        .filter(s => s.length > 2),
    ),
  ];
  if (!shops.length) {
    mark(r, 'mail', 'on', 'No shops to look for. Add some in Settings.');
    return out;
  }
  mark(r, 'mail', 'on', 'Looking for order emails');
  let told = Date.now();
  const each = async (jobs: Found[]) => {
    // returns first, so that what went back is not offered; then the newest orders
    jobs.sort((a, b) => +(a.kind === 'order') - +(b.kind === 'order') || b.at - a.at);
    for (const [n, j] of jobs.entries()) {
      if (Date.now() - told > 1200 || !n) {
        told = Date.now();
        mark(r, 'mail', 'on', `Reading order email ${n + 1} of ${jobs.length}`);
      }
      if (saw(r, j.key)) {
        continue;
      }
      const source = await j.read();
      if (!source) {
        continue;
      }
      let m;
      let order;
      try {
        m = await parseMail(source);
        order = await orderIn(r, m);
      } catch (e) {
        if (e instanceof Fail && e.code !== 'unreadable') {
          throw e;
        }
        r.log.warn({ err: (e as Error).message }, 'unreadable email');
        r.store.firstTime(j.key);
        continue;
      }
      out.read++; // one broken or crafted message must not keep the others from being read
      if (order.kind === 'return' || order.kind === 'cancel') {
        await sentBack(r, order);
        out.back++;
      } else if (order.kind === 'order' && order.lines.length) {
        const back = order.id ? r.store.kv<Back>('mail:back')?.[order.id] : undefined;
        const gone = [...(back?.lines ?? [])];
        const whole = back?.kind === 'cancel' && !back.lines.length;
        const made = whole
          ? []
          : addLines(r, order, {
              from: 'mail',
              pics: await inside(r, m, order.lines),
              skip: x => {
                const i = gone.indexOf(lineKey(x));
                return i >= 0 && !!gone.splice(i, 1);
              },
            });
        out.added += made.length;
        if (made.length && !out.shops.includes(order.shop)) {
          out.shops.push(order.shop);
        }
        if (back && !back.lines.length && !whole) {
          await sentBack(r, { ...order, kind: 'return', at: back.at, lines: [] });
        }
      }
      r.store.firstTime(j.key); // only now: a message that failed half-way is read again next time
    }
  };
  if (gmail) {
    await fromGmail(r, { ...o, shops }, each);
  }
  if (l) {
    await fromImap(r, l, { ...o, shops }, each);
  }
  r.store.setKv('mail:last', Date.now());
  mark(
    r,
    'mail',
    'on',
    out.added
      ? `${out.added} new ${out.added === 1 ? 'thing' : 'things'} from ${out.shops.join(', ')}`
      : 'No new orders',
  );
  return out;
}
/** Job mail.scan. */
export async function runScan(r: Dresser, o: { months?: number; quiet?: boolean } = {}) {
  try {
    const s = await scanMail(r, o);
    if (s.added) {
      await notify(
        r,
        {
          key: `mail:${dayKey(Date.now())}`,
          kind: 'mail',
          title: `${s.added} ${s.added === 1 ? 'thing' : 'things'} from your order emails`,
          body: `From ${s.shops.join(', ')}. Have a look and add ${s.added === 1 ? 'it' : 'them'}.`,
          link: '#add',
        },
        { push: !o.quiet },
      );
    }
  } catch (e) {
    const f = e as Fail;
    mark(
      r,
      'mail',
      'error',
      e instanceof Fail
        ? f.message
        : 'Something went wrong while reading the mailbox. It will be tried again.',
    );
    if (e instanceof Fail && ['mail_down', 'ai_down'].includes(f.code)) {
      throw new Retry(f.message, 10 * 60_000);
    }
    throw e instanceof Fail ? Object.assign(e, { final: true }) : e;
  }
}
/** Whether the schedule in Settings asks for a scan now. */
export function mailDue(r: Dresser, now = Date.now()) {
  const every = r.store.settings().mailEvery;
  const gap = every === 'daily' ? DAY : every === 'weekly' ? 7 * DAY : Infinity;
  return hasMail(r) && now - (r.store.kv<number>('mail:last') ?? 0) >= gap - 36e5;
}
