// Clothes that somebody might buy, and garments on their way into the wardrobe.
import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Deal, Draft, Watch } from '../../../shared/types.ts';
import { flag, json, time, word } from './columns.ts';
import { ownedColumns, ownedKey } from './owned.ts';

export const drafts = sqliteTable(
  'drafts',
  {
    ...ownedColumns(),
    from: word<Draft['from']>('from').notNull(),
    state: word<Draft['state']>('state').notNull(),
    step: text('step'),
    error: text('error'),
    item: json<Draft['item']>('item').notNull(),
    unsure: json<string[]>('unsure').notNull(),
    notes: json<string[]>('notes'),
    candidates: json<NonNullable<Draft['candidates']>>('candidates'),
    sizes: json<string[]>('sizes'),
    /** Not written any more. It stays, so that an older version can still open the database. */
    either: json<unknown>('either'),
    orderId: text('order_id'),
    orderedAt: time('ordered_at'),
    created: time('created').notNull(),
  },
  ownedKey,
);

export const deals = sqliteTable(
  'deals',
  {
    ...ownedColumns(),
    title: text('title').notNull(),
    shop: text('shop').notNull(),
    url: text('url').notNull(),
    image: text('image'),
    price: real('price').notNull(),
    was: real('was'),
    currency: text('currency').notNull(),
    size: text('size'),
    inStock: flag('in_stock'),
    checked: time('checked').notNull(),
    why: text('why').notNull(),
    forGap: text('for_gap'),
    watchId: text('watch_id'),
    state: word<Deal['state']>('state').notNull(),
    verified: flag('verified').notNull(),
    found: time('found'),
    item: json<NonNullable<Deal['item']>>('item'),
    reasons: json<string[]>('reasons'),
    with: json<string[]>('with'),
    tryon: text('tryon'),
    discarded: time('discarded'),
    refused: word<NonNullable<Deal['refused']>>('refused'),
    priceConfirmed: flag('price_confirmed'),
  },
  ownedKey,
);

export const watches = sqliteTable(
  'watches',
  {
    ...ownedColumns(),
    url: text('url').notNull(),
    title: text('title').notNull(),
    image: text('image'),
    size: text('size'),
    target: real('target'),
    price: real('price'),
    currency: text('currency'),
    low: real('low'),
    last: time('last'),
    state: word<Watch['state']>('state').notNull(),
    error: text('error'),
    inStock: flag('in_stock'),
    fails: integer('fails'),
    next: time('next'),
    created: time('created'),
    prices: json<NonNullable<Watch['prices']>>('prices'),
  },
  ownedKey,
);
