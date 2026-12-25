// Opening an email: its words, the pictures inside it, and an order in it or in a PDF that is attached.

import { type ParsedMail, simpleParser } from 'mailparser';
import { DAY } from '../../../../shared/time.ts';
import type { Dresser } from '../../../core/context.ts';
import { apart } from '../../../core/isolate.ts';
import { isAway } from '../../../storage/storage.ts';
import { type Line, type Message, type Order, orderId, understand } from '../orders.ts';
import { receiptLines } from './receipt-lines.ts';

const LONGEST_HTML = 3e6;
const LONGEST_TEXT = 200_000;
const LARGEST_PDF = 10e6;
const MOST_PDFS = 3;

export const parseMail = (source: Buffer) =>
  simpleParser(source, { skipImageLinks: true, skipTextToHtml: true });

export function toMessage(mail: ParsedMail): Message {
  const sender = mail.from?.value[0];
  const sent = Number(mail.date ?? 0);
  const isDateBelievable = sent > 0 && sent < Date.now() + DAY;
  return {
    from: sender?.address ?? '',
    name: sender?.name || undefined,
    subject: (mail.subject ?? '').slice(0, 300),
    date: isDateBelievable ? sent : Date.now(),
    html: mail.html ? mail.html.slice(0, LONGEST_HTML) : undefined,
    text: (mail.text ?? '').slice(0, LONGEST_TEXT),
  };
}

/** Pictures that travelled inside the message, saved for the lines that show them. Gives their media ids by what the lines call them. */
export async function picturesInside(
  dresser: Dresser,
  mail: ParsedMail,
  lines: Line[],
): Promise<Map<string, string>> {
  const saved = new Map<string, string>();
  for (const { image = '' } of lines) {
    const contentId = /^cid:(.+)$/i.exec(image)?.[1];
    const attachment =
      contentId &&
      mail.attachments.find(one => one.cid === contentId || one.contentId === `<${contentId}>`);
    if (!attachment || !attachment.contentType.startsWith('image/') || saved.has(image)) {
      continue;
    }
    try {
      saved.set(image, (await dresser.media.save(attachment.content, 'shop', { max: 2000 })).id);
    } catch (error) {
      if (isAway(error)) {
        throw error;
      }
      // else it was not a picture after all
    }
  }
  return saved;
}

/** The words in a PDF. Empty for a scan. */
export const pdfText = (pdf: Buffer): Promise<string> => apart('pdf', new Uint8Array(pdf));

/** An order from a message, looking into an attached PDF when the message itself lists nothing. */
export async function orderIn(dresser: Dresser, mail: ParsedMail): Promise<Order> {
  const order = await understand(dresser, toMessage(mail));
  if (order.kind !== 'order' || order.lines.length) {
    return order;
  }
  const pdfs = mail.attachments
    .filter(({ contentType, size }) => contentType === 'application/pdf' && size < LARGEST_PDF)
    .slice(0, MOST_PDFS);
  for (const pdf of pdfs) {
    const text = await pdfText(pdf.content).catch(() => '');
    const { currency } = dresser.store.settings();
    const lines = text ? receiptLines(text, currency, order.shop) : [];
    if (lines.length) {
      return { ...order, lines, id: order.id ?? orderId(text) };
    }
  }
  return order;
}
