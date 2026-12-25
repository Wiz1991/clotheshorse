// Finds the messages in a mailbox that look like orders, returns or cancellations and were not read before.
// Every kind of mailbox lists what is new, hands over single messages, and keeps in mind how far it got.

import { createHash } from 'node:crypto';
import type { ImapFlow } from 'imapflow';
import { DAY } from '../../../shared/time.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { type GmailMessage, gmailList, gmailQuery, gmailRaw } from './gmail.ts';
import { type MailLogin, withMailbox } from './mailbox.ts';
import { kindOf, type OrderKind } from './orders.ts';

/** One message that looks like an order, a return or a cancellation. `key` is noted once it has been read. */
export interface FoundMessage {
  kind: OrderKind;
  at: number;
  key: string;
  read: () => Promise<Buffer | null>;
}
/** `months` looks at everything of that time again. Without it only at what is new. */
interface Search {
  months?: number;
  shops: string[];
}
type ReadAll = (messages: FoundMessage[]) => Promise<void>;

const MONTH = 30.5 * DAY;
const MONTHS_THE_FIRST_TIME = 18;
const LARGEST = 15e6;

const hash = (text: string) => createHash('sha256').update(text).digest('base64url').slice(0, 24);
const monthsAgo = (months: number) => Date.now() - months * MONTH;

/* ---------- Gmail, with Google's permission ---------- */
export async function readNewGmail(dresser: Dresser, search: Search, readAll: ReadAll) {
  const last = dresser.store.kv<{ since: number; shops: string[] }>('mail:gmail');
  const now = Date.now();
  const start = monthsAgo(search.months ?? MONTHS_THE_FIRST_TIME);
  const keyOf = (id: string) => 'mail:g:' + hash(id);
  const wasRead = (id: string) => dresser.store.known(keyOf(id));
  const messages = new Map<string, GmailMessage>();
  const look = async (shops: string[], since: number) => {
    for (const some of inGroups(shops, 20)) {
      for (const message of await gmailList(dresser, some, since, wasRead)) {
        messages.set(message.id, message);
      }
    }
  };
  if (search.months || !last) {
    await look(search.shops, start);
  } else {
    // new ones since the last time, with two days to spare; for shops that were added since, everything
    await look(search.shops, last.since - 2 * DAY);
    await look(addedShops(search.shops, last.shops), start);
  }
  const found = [...messages.values()]
    .filter(message => message.size < LARGEST)
    .map(message => ({
      kind: kindOf(message.subject),
      at: message.at,
      key: keyOf(message.id),
      read: () => gmailRawIfThere(dresser, message.id),
    }))
    .filter(message => message.kind !== 'other');
  await readAll(found);
  dresser.store.setKv('mail:gmail', { since: now, shops: search.shops });
}

const gmailRawIfThere = (dresser: Dresser, id: string) =>
  gmailRaw(dresser, id).catch(error => {
    if (error instanceof Fail && error.code === 'gone') {
      return null;
    }
    throw error;
  });

const addedShops = (shops: string[], before: string[]) =>
  shops.filter(shop => !before.includes(shop));

function inGroups<T>(list: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let i = 0; i < list.length; i += size) {
    groups.push(list.slice(i, i + size));
  }
  return groups;
}

/* ---------- any other mailbox, over IMAP ---------- */
/** How far one folder has been read. */
interface Cursor {
  validity: string;
  uid: number;
  since: number;
  shops: string[];
}

export const readNewImap = (dresser: Dresser, login: MailLogin, search: Search, readAll: ReadAll) =>
  withMailbox(login, async client => {
    const cursors = dresser.store.kv<Record<string, Cursor>>('mail:cursor') ?? {};
    const account = hash(login.user).slice(0, 8);
    const folders = openFolders(client);
    const reached: Record<string, Cursor> = {};
    const found: FoundMessage[] = [];
    for (const path of await foldersToRead(client)) {
      const box = await folders.open(path);
      const validity = String(box.uidValidity);
      const cursorKey = `${account}:${path}`;
      const saved: Cursor | undefined = cursors[cursorKey];
      // another validity means that the numbers of the messages have changed
      const last = saved?.validity === validity ? saved : undefined;
      const since = search.months
        ? monthsAgo(search.months)
        : (last?.since ?? monthsAgo(MONTHS_THE_FIRST_TIME));

      const uids = await newUids(client, login, search, since, last);
      for await (const message of envelopes(client, uids)) {
        const kind = kindOf(message.envelope?.subject ?? '');
        const id = message.envelope?.messageId || `${path}:${validity}:${message.uid}`;
        const key = `mail:${account}:${hash(id)}`;
        if (kind !== 'other' && (message.size ?? 0) < LARGEST && !dresser.store.known(key)) {
          const at = +(message.envelope?.date ?? 0);
          found.push({ kind, at, key, read: () => folders.read(path, message.uid) });
        }
      }
      reached[cursorKey] = {
        validity,
        uid: Math.max((search.months && last?.uid) || 0, (box.uidNext ?? 1) - 1),
        since: Math.min(since, last?.since ?? since),
        shops: search.shops,
      };
    }
    await readAll(found);
    dresser.store.setKv('mail:cursor', { ...cursors, ...reached });
  });

const isGmail = (client: ImapFlow) => client.capabilities.has('X-GM-EXT-1');

async function foldersToRead(client: ImapFlow) {
  const folders = await client.list();
  const allMail = folders.find(folder => folder.specialUse === '\\All')?.path;
  if (isGmail(client) && allMail) {
    return [allMail];
  }
  const archives = folders.filter(folder => folder.specialUse === '\\Archive');
  return ['INBOX', ...archives.map(folder => folder.path)];
}

/** Only one folder is open at a time. A message is read after all folders were listed, so its own may have to be opened again. */
function openFolders(client: ImapFlow) {
  let openPath = '';
  const open = async (path: string) => {
    const box = await client.mailboxOpen(path, { readOnly: true });
    openPath = path;
    return box;
  };
  const read = async (path: string, uid: number) => {
    if (openPath !== path) {
      await open(path);
    }
    const message = await client.fetchOne(String(uid), { uid: true, source: true }, { uid: true });
    return (message && message.source) || null;
  };
  return { open, read };
}

/** The messages in the open folder that were not looked at, newest first. */
async function newUids(
  client: ImapFlow,
  login: MailLogin,
  search: Search,
  since: number,
  last: Cursor | undefined,
) {
  const uids = new Set<number>();
  const look = async (shops: string[], firstUid?: number) => {
    // some servers refuse very long searches
    for (const some of inGroups(shops, 12)) {
      const matches = await client.search(imapQuery(client, some, since, firstUid), { uid: true });
      if (!matches) {
        throw new Fail(502, 'mail_search', `${login.host} could not search the mailbox.`);
      }
      for (const uid of matches) {
        // "n:*" always returns the last message, even an old one
        if (!firstUid || uid >= firstUid) {
          uids.add(uid);
        }
      }
    }
  };
  if (search.months || !last) {
    await look(search.shops);
  } else {
    await look(search.shops, last.uid + 1);
    await look(addedShops(search.shops, last.shops));
  }
  return [...uids].sort((a, b) => b - a);
}

/** Fields of imapflow's search. `or` takes a list of alternatives. */
function imapQuery(client: ImapFlow, shops: string[], since: number, firstUid?: number) {
  const senders = shops.map(shop => ({ from: shop }));
  const fromShops = senders.length > 1 ? { or: senders } : senders[0];
  return {
    ...(isGmail(client)
      ? { gmraw: gmailQuery(shops, since) }
      : { ...fromShops, since: new Date(since) }),
    ...(firstUid && { uid: `${firstUid}:*` }),
  } as Parameters<ImapFlow['search']>[0];
}

async function* envelopes(client: ImapFlow, uids: number[]) {
  for (const some of inGroups(uids, 200)) {
    yield* client.fetch(some.join(','), { uid: true, envelope: true, size: true }, { uid: true });
  }
}
