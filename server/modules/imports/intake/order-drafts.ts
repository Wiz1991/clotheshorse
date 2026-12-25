// One draft for each piece that was bought, from the lines of an order or a receipt.
import { asWritten } from '../../../../shared/logic.ts';
import type { Draft, Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { id } from '../../../core/store.ts';
import { type Line, lineItem, type Order } from '../orders.ts';

const DAY = 864e5;
/** Pieces from one message or receipt: more is a mistake or a prank. */
const MOST_PIECES = 100;
/** Without an order number, the same thing in the same shop within this time is the same purchase. */
const SAME_PURCHASE = 45 * DAY;

const flatten = (text = '') => text.toLowerCase().replace(/[^\p{L}\d]/gu, '');
export const lineKey = (line: Pick<Line, 'name' | 'size'>) =>
  `${flatten(line.name)}|${flatten(line.size)}`;

/** Drafts and garments that are what this line describes. */
export const matching = (dresser: Dresser, line: Line, shop: string) => ({
  drafts: dresser.store.all('draft').filter(draft => isSameThing(draft.item, line, shop)),
  items: dresser.store.all('item').filter(item => isSameThing(item, line, shop)),
});

function isSameThing(item: Partial<Item>, line: Line, shop: string) {
  if (item.store !== shop) {
    return false;
  }
  const isSameCode =
    !!line.code &&
    flatten(item.code) === flatten(line.code) &&
    (!line.size || item.size === line.size);
  const isSameName =
    flatten(asWritten(item, 'name')) === flatten(line.name) &&
    (item.size ?? '') === (line.size ?? '');
  return isSameCode || isSameName;
}

type Purchase = Pick<Order, 'shop' | 'id' | 'at' | 'lines'>;
interface Source {
  from: 'mail' | 'receipt';
  /** lines that went back in the meantime */
  skip?: (line: Line) => boolean;
  /** nothing read from it is certain */
  doubt?: boolean;
  /** media ids of pictures that travelled inside the message */
  pics?: Map<string, string>;
}

/** Never adds the same piece twice. Returns the new drafts. */
export function addLines(dresser: Dresser, purchase: Purchase, source: Source): Draft[] {
  const { store, jobs } = dresser;
  const added: Draft[] = [];
  for (const { line, nth } of eachPiece(purchase.lines)) {
    if (added.length >= MOST_PIECES) {
      break;
    }
    if (source.skip?.(line)) {
      continue;
    }
    if (!purchase.id && nth === 0 && isBoughtAlready(dresser, line, purchase)) {
      continue;
    }
    store.change(() => {
      if (!store.firstTime(pieceKey(purchase, line, nth))) {
        return;
      }
      const draft = draftOf(dresser, line, purchase, source);
      store.put('draft', draft);
      added.push(draft);
      jobs.add('draft.shop', {
        id: draft.id,
        image: line.image && /^https?:/i.test(line.image) ? line.image : undefined,
        url: line.url,
      });
    });
  }
  return added;
}

/** `nth`: how many pieces like it came before. */
function* eachPiece(lines: Line[]) {
  const counts = new Map<string, number>();
  for (const line of lines) {
    for (let i = 0; i < line.qty; i++) {
      const key = lineKey(line);
      const nth = counts.get(key) ?? 0;
      counts.set(key, nth + 1);
      yield { line, nth };
    }
  }
}

const pieceKey = (purchase: Purchase, line: Line, nth: number) =>
  `line:${flatten(purchase.shop)}:${purchase.id ?? Math.floor(purchase.at / DAY)}:${lineKey(line)}:${nth}`;

function isBoughtAlready(dresser: Dresser, line: Line, { shop, at }: Purchase) {
  const isNear = (time?: number) => time !== undefined && Math.abs(time - at) < SAME_PURCHASE;
  const { drafts, items } = matching(dresser, line, shop);
  return drafts.some(draft => isNear(draft.orderedAt)) || items.some(item => isNear(item.bought));
}

function draftOf(dresser: Dresser, line: Line, purchase: Purchase, source: Source): Draft {
  const { shop, at } = purchase;
  const { item, unsure } = lineItem(line, {
    shop,
    at,
    currency: dresser.store.settings().currency,
    from: source.from === 'mail' ? 'order' : 'receipt',
  });
  if (source.doubt) {
    doubtAll(item, unsure);
  }
  const picture = line.image && source.pics?.get(line.image);
  const twin = matching(dresser, line, shop).items.find(
    one => !at || !one.bought || Math.abs(one.bought - at) > DAY,
  );
  const twinName = twin && `${twin.name}${twin.size ? `, ${twin.size}` : ''}`;
  return {
    id: id('d'),
    from: source.from,
    state: 'working',
    step: 'Getting the picture',
    item: { ...item, ...(picture && { photos: { shop: picture } }) },
    unsure,
    orderedAt: at,
    created: Date.now(),
    ...(purchase.id && { orderId: purchase.id }),
    ...(twin && { notes: [`You may already have this: ${twinName}.`] }),
  };
}

/** Changes both: every fact that was read becomes a guess. */
function doubtAll(item: Partial<Item>, unsure: string[]) {
  for (const fact of ['name', 'type', 'size', 'colour', 'price'] as const) {
    if (!unsure.includes(fact)) {
      unsure.push(fact);
    }
    if (item.src?.[fact]) {
      item.src[fact] = 'guess';
    }
  }
}
