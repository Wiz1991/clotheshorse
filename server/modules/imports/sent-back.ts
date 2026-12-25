// What went back to a shop or was cancelled: drafts get a note, things already in the wardrobe get a notice, and orders read later skip those lines.
import { DAY } from '../../../shared/time.ts';
import type { Dresser } from '../../core/context.ts';
import { notify } from '../notifications/notifications.ts';
import { changeDraft } from './intake/drafts.ts';
import { lineKey, matching } from './intake/order-drafts.ts';
import type { Line, Order } from './orders.ts';

const MOST_ORDERS_KEPT = 400;

interface OrderSentBack {
  at: number;
  kind: 'return' | 'cancel';
  /** the keys of the lines that went back. None means that the message did not say which. */
  lines: string[];
}
type SentBackByOrder = Record<string, OrderSentBack>;

export const whatWentBack = (dresser: Dresser, orderId: string): OrderSentBack | undefined =>
  dresser.store.kv<SentBackByOrder>('mail:back')?.[orderId];

/** Marks what a return or a cancellation is about. */
export async function sentBack(dresser: Dresser, order: Order) {
  const day = dayAndMonth(order.at);
  const note = `${order.kind === 'cancel' ? 'Cancelled' : 'Returned'} at ${order.shop} on ${day}.`;
  if (order.id) {
    remember(dresser, order.id, order);
  }
  if (order.lines.length) {
    for (const line of order.lines) {
      await markLine(dresser, order, line, note);
    }
    return;
  }
  const drafts = order.id
    ? dresser.store.all('draft').filter(draft => draft.orderId === order.id)
    : [];
  for (const draft of drafts) {
    addNote(
      dresser,
      draft.id,
      order.kind === 'cancel' ? note : `Part of this order went back to ${order.shop} on ${day}.`,
    );
  }
}

const dayAndMonth = (at: number) =>
  new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

function remember(dresser: Dresser, orderId: string, { at, kind, lines }: Order) {
  const saved = dresser.store.kv<SentBackByOrder>('mail:back') ?? {};
  const others = Object.entries(saved)
    .filter(([id]) => id !== orderId)
    .slice(-MOST_ORDERS_KEPT);
  const known = saved[orderId]?.lines ?? [];
  dresser.store.setKv(
    'mail:back',
    Object.fromEntries([
      ...others,
      [orderId, { at, kind, lines: [...new Set([...known, ...lines.map(lineKey)])] }],
    ]),
  );
}

/** Notes it on the drafts of this line. When there are none, asks about the garments that came from it. */
async function markLine(dresser: Dresser, order: Order, line: Line, note: string) {
  const found = matching(dresser, line, order.shop);
  const drafts = found.drafts.filter(
    draft => !order.id || !draft.orderId || draft.orderId === order.id,
  );
  for (const draft of drafts.slice(0, line.qty)) {
    addNote(dresser, draft.id, note);
  }
  if (drafts.length) {
    return;
  }
  const items = found.items.filter(
    item => item.src.price === 'order' && (!item.bought || item.bought <= order.at + DAY),
  );
  for (const item of items.slice(0, line.qty)) {
    await notify(dresser, {
      key: `back:${item.id}`,
      kind: 'mail',
      title: `${item.name} went back to ${order.shop}`,
      body: 'It is still in your wardrobe. Remove it if you no longer have it.',
      link: `#item-${item.id}`,
    });
  }
}

const addNote = (dresser: Dresser, draftId: string, note: string) =>
  changeDraft(dresser, draftId, draft =>
    draft.notes?.includes(note) ? {} : { notes: [note, ...(draft.notes ?? [])] },
  );
