// What a model may add to an order or a receipt that the rules could not read well.
// Pictures and links always come from the message itself, and nothing a model returns counts unless its words stand in the text.
import { load } from 'cheerio';
import { z } from 'zod';
import { ask, hasAI, quoted } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { Fail } from '../../core/store.ts';
import { moneyIn, notClothes, tidySize } from '../wardrobe/garment-words.ts';
import { dateIn } from './order-number.ts';
import { type OrderShop, squash, tidy } from './order-tidy.ts';
import type { Line, Message, Order, OrderKind } from './order-types.ts';
import { tidyColour } from './product/names.ts';
import { pageText } from './product/page-text.ts';
import { looksLikePicture } from './product/shop-pictures.ts';
import { shopNamed } from './product/shops.ts';

const LONGEST_TEXT = 40_000;

const Answer = z.object({
  kind: z.enum(['order', 'return', 'cancel', 'other']),
  shop: z.string().max(60).nullable(),
  orderId: z.string().max(40).nullable(),
  date: z.string().max(20).nullable(),
  lines: z
    .array(
      z.object({
        name: z.string().max(200),
        brand: z.string().max(60).nullable(),
        colour: z.string().max(60).nullable(),
        size: z.string().max(20).nullable(),
        price: z.number().nullable(),
        currency: z.string().max(3).nullable(),
        code: z.string().max(40).nullable(),
        quantity: z.number().nullable(),
        wearable: z.boolean(),
        picture: z.number().nullable(),
      }),
    )
    .max(40),
});
export const HOW = `List what was bought. One line per product, in the order written. name: as written, without the size. price: the price paid for one piece, a number exactly as written. date: the purchase date as YYYY-MM-DD. quantity: how many. wearable: true for clothes, shoes, bags, belts, hats, scarves and gloves; false for everything else such as socks, tights and underwear, delivery, gift cards, cosmetics, jewellery and home goods. picture: the number in the [picture N] mark that belongs to the product. Leave out products that are only advertised. kind: return for a return or refund, cancel for a cancellation, other when nothing was bought.`;
export type Said = z.infer<typeof Answer>;
type SaidLine = Said['lines'][number];

const isToWear = (line: SaidLine) => line.wearable && !notClothes(line.name);
const quantityOf = (line: SaidLine) => Math.max(1, Math.min(20, Math.round(line.quantity ?? 1)));

/** Only what really stands in the text is kept from an answer. */
export function believe(
  said: Said,
  text: string,
  shop: OrderShop,
  pictures: string[] = [],
): Line[] {
  const squashed = squash(text);
  const isInText = (words: string) => squashed.includes(squash(words));
  /** What it says about a line, when that is in the text. */
  const inText = (words: string | null) => (words && isInText(words) ? words : undefined);
  const hasName = (name: string) =>
    isInText(name) ||
    name
      .split(/\s+/)
      .filter(word => word.length > 2)
      .every(isInText);
  const amounts = new Set([
    ...moneyIn(text).map(money => money.price),
    ...[...text.matchAll(/\d+(?:[.,]\d{1,2})?/g)].map(([number]) => +number.replace(',', '.')),
  ]);
  return said.lines
    .filter(line => isToWear(line) && hasName(line.name))
    .map(line => {
      const brand = inText(line.brand);
      const colour = inText(line.colour);
      const size = inText(line.size);
      const code = inText(line.code);
      const picture = line.picture ? pictures[line.picture - 1] : undefined;
      const known: Line = {
        name: line.name,
        qty: quantityOf(line),
        ...(brand && { brand }),
        ...(colour && { colour: tidyColour(colour) }),
        ...(size && { size: tidySize(size) }),
        ...(line.price &&
          amounts.has(line.price) && {
            price: line.price,
            ...(line.currency && { currency: line.currency }),
          }),
        ...(code && { code }),
        ...(picture && { image: picture }),
      };
      return tidy(known, shop);
    });
}

/** The message as a model gets it, with a number in the place of each picture. */
export function forModel(message: Message): { text: string; pics: string[] } {
  if (!message.html) {
    return { text: message.text, pics: [] };
  }
  const pics: string[] = [];
  const $ = load(message.html);
  $('img').each((_, picture) => {
    const address = ($(picture).attr('src') ?? '').replaceAll('&amp;', '&');
    if (address.startsWith('cid:') || looksLikePicture(address)) {
      pics.push(address);
      const description = $(picture).attr('alt') ?? '';
      $(picture).replaceWith(`\n[picture ${pics.length}] ${description}\n`);
    }
  });
  return { text: messageText($.html()), pics };
}

/** The words of an HTML message. Shops put products into its header and footer too, which pageText leaves out of a page. */
export const messageText = (html: string) =>
  pageText(html.replace(/<\/?(?:header|footer|nav)\b[^>]*>/gi, '<div>'), LONGEST_TEXT);

/** Rules first, a model only for messages the rules could not read well. */
export async function understand(dresser: Dresser, message: Message): Promise<Order> {
  const order = await apart('order', message);
  if (order.kind === 'other' || !order.thin || !hasAI()) {
    return order;
  }
  const { text, pics } = await apart('letter', message);
  try {
    const said = await ask(dresser, {
      what: 'mail',
      system: `Read an email from a shop. ${HOW}`,
      text: `Subject: ${quoted('subject', message.subject)}\n${quoted('email', text)}`,
      schema: Answer,
    });
    const shop = { name: order.shop, own: order.own };
    const lines = believe(said, `${message.subject}\n${text}`, shop, pics);
    const isIdInText =
      said.orderId && squash(text + message.subject).includes(squash(said.orderId));
    return {
      ...order,
      kind: kindWith(order, said.kind),
      id: isIdInText ? said.orderId!.toUpperCase() : order.id,
      lines: lines.length >= order.lines.length ? lines : order.lines,
      how: 'ai',
      thin: false,
    };
  } catch (error) {
    if (error instanceof Fail && error.code !== 'ai_down') {
      return order;
    }
    throw error;
  }
}

/** A return stays a return. An order may turn out to be something else, but not nothing when the rules found clothes in it. */
function kindWith(order: Order, said: OrderKind): OrderKind {
  if (order.kind !== 'order') {
    return order.kind;
  }
  return said === 'other' && order.lines.length ? 'order' : said;
}

/** Asks a model about receipts: pictures, PDF pages or text. */
export async function askReceipt(
  dresser: Dresser,
  receipt: { images?: Buffer[]; pdfs?: Buffer[]; text?: string },
): Promise<{ said: Said; lines: Line[]; at?: number }> {
  const { text, images, pdfs } = receipt;
  const said = await ask(dresser, {
    what: 'receipt',
    system: `Read a till receipt, invoice or order. Till names are often cut short: write name as printed when it cannot be made out, but expand obvious short forms ("OXF SHIRT" is "Oxford shirt"). ${HOW}`,
    text: text ? quoted('receipt', text.slice(0, LONGEST_TEXT)) : 'Read the receipt.',
    images,
    pdfs,
    schema: Answer,
  });
  const shop = shopSaid(said.shop);
  const lines = text
    ? believe(said, text, shop)
    : said.lines.filter(isToWear).map(line => tidy(lineAsSaid(line), shop));
  return { said, lines, at: said.date ? dateIn(said.date) : undefined };
}

function shopSaid(name: string | null): OrderShop {
  const known = name ? shopNamed(name) : undefined;
  return known ? { name: known.name, own: known.own } : { name: name ?? '', own: false };
}

/** From a picture there is no text to compare an answer with. */
const lineAsSaid = (line: SaidLine): Line => ({
  name: line.name,
  qty: quantityOf(line),
  ...(line.brand && { brand: line.brand }),
  ...(line.colour && { colour: tidyColour(line.colour) }),
  ...(line.size && { size: tidySize(line.size) }),
  ...(line.price && line.price > 0 && { price: line.price }),
  ...(line.currency && { currency: line.currency }),
  ...(line.code && { code: line.code }),
});
