// Order emails through the Gmail API, with the permission somebody gave on Google's own page. Read-only, and only messages from the shops on their list are ever asked for.
import type { Dresser } from '../../core/context.ts';
import { connected, googleGet, leaveGoogle } from '../session/google.ts';

const MOST_MESSAGES = 5000;
const AT_ONCE = 10;

const apiAddress = () =>
  (process.env.GMAIL_BASE_URL || 'https://gmail.googleapis.com').replace(/\/+$/, '') +
  '/gmail/v1/users/me';
const getFromGmail = <T>(dresser: Dresser, path: string) =>
  googleGet<T>(dresser, 'mail', apiAddress() + path);

export const hasGmail = (dresser: Dresser) => connected(dresser, 'mail');
export const leaveGmail = (dresser: Dresser) => leaveGoogle(dresser, 'mail');

/** The address of the mailbox. */
export const gmailAddress = (dresser: Dresser) =>
  getFromGmail<{ emailAddress: string; messagesTotal?: number }>(dresser, '/profile');

/** What to type into Gmail's own search to see the messages of these shops since a day. */
export function gmailQuery(shops: string[], since: number) {
  const day = new Date(since);
  const senders = shops.map(shop => (/\s/.test(shop) ? `"${shop}"` : shop)).join(' OR ');
  return `from:(${senders}) after:${day.getFullYear()}/${day.getMonth() + 1}/${day.getDate()}`;
}

export interface GmailMessage {
  id: string;
  subject: string;
  at: number;
  size: number;
}
/** The messages of these shops since a day, newest first, with what is needed to judge them. */
export async function gmailList(
  dresser: Dresser,
  shops: string[],
  since: number,
  skip: (id: string) => boolean,
): Promise<GmailMessage[]> {
  const ids = await messageIds(dresser, gmailQuery(shops, since));
  const unread = ids.filter(id => !skip(id));
  const messages: GmailMessage[] = [];
  for (let i = 0; i < unread.length; i += AT_ONCE) {
    const some = unread.slice(i, i + AT_ONCE);
    messages.push(...(await Promise.all(some.map(id => describeMessage(dresser, id)))));
  }
  return messages;
}

async function messageIds(dresser: Dresser, query: string) {
  const ids: string[] = [];
  let pageToken = '';
  do {
    const search = new URLSearchParams({
      q: query,
      maxResults: '500',
      ...(pageToken && { pageToken }),
    });
    const page = await getFromGmail<{ messages?: { id: string }[]; nextPageToken?: string }>(
      dresser,
      `/messages?${search}`,
    );
    ids.push(...(page.messages ?? []).map(message => message.id));
    pageToken = page.nextPageToken ?? '';
  } while (pageToken && ids.length < MOST_MESSAGES);
  return ids;
}

async function describeMessage(dresser: Dresser, id: string): Promise<GmailMessage> {
  const message = await getFromGmail<{
    internalDate: string;
    sizeEstimate?: number;
    payload?: { headers?: { name: string; value: string }[] };
  }>(dresser, `/messages/${id}?format=metadata&metadataHeaders=Subject`);
  const subject = message.payload?.headers?.find(header => /^subject$/i.test(header.name));
  return {
    id,
    subject: subject?.value ?? '',
    at: +message.internalDate,
    size: message.sizeEstimate ?? 0,
  };
}

/** One message as it was sent. */
export async function gmailRaw(dresser: Dresser, id: string) {
  const { raw } = await getFromGmail<{ raw: string }>(dresser, `/messages/${id}?format=raw`);
  return Buffer.from(raw, 'base64url');
}
