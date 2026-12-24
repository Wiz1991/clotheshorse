// Reading order emails, from Gmail with Google's permission (gmail.ts) or from any other mailbox over IMAP (mailbox.ts). What is new is found in new-mail.ts.
import type { ParsedMail } from 'mailparser';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { Retry } from '../../core/jobs.ts';
import { Fail } from '../../core/store.ts';
import { notify } from '../notifications/notifications.ts';
import { dayKey } from '../planning/calendar.ts';
import { hasGmail } from './gmail.ts';
import { orderIn, parseMail, picturesInside } from './intake/mail-message.ts';
import { addLines, lineKey } from './intake/order-drafts.ts';
import type { MailLogin } from './mailbox.ts';
import { type FoundMessage, readNewGmail, readNewImap } from './new-mail.ts';
import type { Order } from './orders.ts';
import { sentBack, whatWentBack } from './sent-back.ts';

export { hostFor, type MailLogin, mailFail, testMail } from './mailbox.ts';
export { sentBack } from './sent-back.ts';

const HOUR = 36e5;
const DAY = 24 * HOUR;

export interface Scan {
  read: number;
  added: number;
  back: number;
  shops: string[];
}

/** Whether there is anything to read. */
export const hasMail = (dresser: Dresser) => hasGmail(dresser) || dresser.secrets.has('mail');

/** Reads new order emails, or everything of the last `months` when given. */
export async function scanMail(
  dresser: Dresser,
  { months }: { months?: number } = {},
): Promise<Scan> {
  const login = dresser.secrets.json<MailLogin>('mail');
  const usesGmail = hasGmail(dresser);
  if (!login && !usesGmail) {
    throw new Fail(409, 'no_mail', 'Connect a mailbox in Settings first.');
  }
  const scan: Scan = { read: 0, added: 0, back: 0, shops: [] };
  const shops = shopsToLookFor(dresser);
  if (!shops.length) {
    mark(dresser, 'mail', 'on', 'No shops to look for. Add some in Settings.');
    return scan;
  }
  mark(dresser, 'mail', 'on', 'Looking for order emails');
  const readAll = messageReader(dresser, scan);
  if (usesGmail) {
    await readNewGmail(dresser, { months, shops }, readAll);
  }
  if (login) {
    await readNewImap(dresser, login, { months, shops }, readAll);
  }
  dresser.store.setKv('mail:last', Date.now());
  mark(dresser, 'mail', 'on', summaryOf(scan));
  return scan;
}

/** The names from Settings, without the characters that mean something in a search. */
function shopsToLookFor(dresser: Dresser) {
  const names = dresser.store.settings().mailShops.map(shop =>
    shop
      .trim()
      .toLowerCase()
      .replace(/^@|["\\()]/g, ''),
  );
  return [...new Set(names.filter(name => name.length > 2))];
}

const thingsWord = (count: number) => (count === 1 ? 'thing' : 'things');
const summaryOf = ({ added, shops }: Scan) =>
  added ? `${added} new ${thingsWord(added)} from ${shops.join(', ')}` : 'No new orders';

/** Reads the messages it is given one after the other, counts them in `scan` and says in Settings how far it is. */
function messageReader(dresser: Dresser, scan: Scan) {
  let lastSaid = Date.now();
  return async (messages: FoundMessage[]) => {
    // returns first, so that what went back is not offered; then the newest orders
    messages.sort((a, b) => +(a.kind === 'order') - +(b.kind === 'order') || b.at - a.at);
    for (const [i, message] of messages.entries()) {
      if (i === 0 || Date.now() - lastSaid > 1200) {
        lastSaid = Date.now();
        mark(dresser, 'mail', 'on', `Reading order email ${i + 1} of ${messages.length}`);
      }
      if (dresser.store.known(message.key)) {
        continue;
      }
      const source = await message.read();
      if (source) {
        await readMessage(dresser, source, scan);
        // only now: a message that failed half-way is read again next time
        dresser.store.firstTime(message.key);
      }
    }
  };
}

async function readMessage(dresser: Dresser, source: Buffer, scan: Scan) {
  let mail: ParsedMail;
  let order: Order;
  try {
    mail = await parseMail(source);
    order = await orderIn(dresser, mail);
  } catch (error) {
    if (error instanceof Fail && error.code !== 'unreadable') {
      throw error;
    }
    // one broken or crafted message must not keep the others from being read
    dresser.log.warn({ err: (error as Error).message }, 'unreadable email');
    return;
  }
  scan.read++;
  if (order.kind === 'return' || order.kind === 'cancel') {
    await sentBack(dresser, order);
    scan.back++;
  } else if (order.kind === 'order' && order.lines.length) {
    await addOrder(dresser, mail, order, scan);
  }
}

/** Makes drafts of an order, without the lines that a return or cancellation read before was about. */
async function addOrder(dresser: Dresser, mail: ParsedMail, order: Order, scan: Scan) {
  const back = order.id ? whatWentBack(dresser, order.id) : undefined;
  const saysWhichLines = !!back?.lines.length;
  if (back?.kind === 'cancel' && !saysWhichLines) {
    return;
  }
  const stillBack = [...(back?.lines ?? [])];
  const drafts = addLines(dresser, order, {
    from: 'mail',
    pics: await picturesInside(dresser, mail, order.lines),
    skip: line => {
      const i = stillBack.indexOf(lineKey(line));
      return i >= 0 && !!stillBack.splice(i, 1);
    },
  });
  scan.added += drafts.length;
  if (drafts.length && !scan.shops.includes(order.shop)) {
    scan.shops.push(order.shop);
  }
  if (back && !saysWhichLines) {
    await sentBack(dresser, { ...order, kind: 'return', at: back.at, lines: [] });
  }
}

/** Job mail.scan. */
export async function runScan(
  dresser: Dresser,
  options: { months?: number; quiet?: boolean } = {},
) {
  try {
    const scan = await scanMail(dresser, options);
    if (scan.added) {
      await tellAbout(dresser, scan, !options.quiet);
    }
  } catch (error) {
    mark(
      dresser,
      'mail',
      'error',
      error instanceof Fail
        ? error.message
        : 'Something went wrong while reading the mailbox. It will be tried again.',
    );
    if (!(error instanceof Fail)) {
      throw error;
    }
    if (['mail_down', 'ai_down'].includes(error.code)) {
      throw new Retry(error.message, 10 * 60_000);
    }
    throw Object.assign(error, { final: true });
  }
}

const tellAbout = (dresser: Dresser, { added, shops }: Scan, push: boolean) =>
  notify(
    dresser,
    {
      key: `mail:${dayKey(Date.now())}`,
      kind: 'mail',
      title: `${added} ${thingsWord(added)} from your order emails`,
      body: `From ${shops.join(', ')}. Have a look and add ${added === 1 ? 'it' : 'them'}.`,
      link: '#add',
    },
    { push },
  );

const SCAN_EVERY: Record<string, number> = { daily: DAY, weekly: 7 * DAY };
/** Whether the schedule in Settings asks for a scan now. */
export function mailDue(dresser: Dresser, now = Date.now()) {
  const gap = SCAN_EVERY[dresser.store.settings().mailEvery] ?? Infinity;
  const last = dresser.store.kv<number>('mail:last') ?? 0;
  return hasMail(dresser) && now - last >= gap - HOUR;
}
