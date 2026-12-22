// Order emails through the Gmail API, with the permission somebody gave on Google's own page. Read-only, and only messages from the shops on their list are ever asked for.
import type { Clotheshorse } from '../context.ts';
import { connected, googleGet, leaveGoogle } from './google.ts';

const base = () => (process.env.GMAIL_BASE_URL || 'https://gmail.googleapis.com').replace(/\/+$/, '') + '/gmail/v1/users/me', ask = <T>(r: Clotheshorse, path: string) => googleGet<T>(r, 'mail', base() + path);
export const hasGmail = (r: Clotheshorse) => connected(r, 'mail'), leaveGmail = (r: Clotheshorse) => leaveGoogle(r, 'mail');
/** The address of the mailbox. */
export const gmailAddress = (r: Clotheshorse) => ask<{ emailAddress: string; messagesTotal?: number }>(r, '/profile');
/** The messages of these shops since a day, newest first, with what is needed to judge them. */
export async function gmailList(r: Clotheshorse, shops: string[], since: number, skip: (id: string) => boolean) {
  const day = new Date(since), q = `from:(${shops.map(s => /\s/.test(s) ? `"${s}"` : s).join(' OR ')}) after:${day.getFullYear()}/${day.getMonth() + 1}/${day.getDate()}`, ids: string[] = []; let page = '';
  do { const x = await ask<{ messages?: { id: string }[]; nextPageToken?: string }>(r, `/messages?${new URLSearchParams({ q, maxResults: '500', ...(page && { pageToken: page }) })}`); ids.push(...(x.messages ?? []).map(m => m.id)); page = x.nextPageToken ?? ''; } while (page && ids.length < 5000);
  const out: { id: string; subject: string; at: number; size: number }[] = [], open = ids.filter(i => !skip(i));
  for (let i = 0; i < open.length; i += 10) out.push(...await Promise.all(open.slice(i, i + 10).map(async id => { const m = await ask<{ internalDate: string; sizeEstimate?: number; payload?: { headers?: { name: string; value: string }[] } }>(r, `/messages/${id}?format=metadata&metadataHeaders=Subject`); return { id, subject: m.payload?.headers?.find(h => /^subject$/i.test(h.name))?.value ?? '', at: +m.internalDate, size: m.sizeEstimate ?? 0 }; })));
  return out;
}
/** One message as it was sent. */
export const gmailRaw = async (r: Clotheshorse, id: string) => Buffer.from((await ask<{ raw: string }>(r, `/messages/${id}?format=raw`)).raw, 'base64url');
