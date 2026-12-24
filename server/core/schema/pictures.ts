// Pictures: the files that are kept, and what is made from them.
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { BodyPhoto, FlatLay, TryOn } from '../../../shared/types.ts';
import { flag, json, time, word } from './columns.ts';
import { ownedColumns, ownedKey } from './owned.ts';

/** Pictures. The files themselves are in the bucket (storage/storage.ts). */
export const media = sqliteTable(
  'media',
  {
    ...ownedColumns(),
    kind: text('kind').notNull(),
    mime: text('mime').notNull(),
    w: integer('w').notNull(),
    h: integer('h').notNull(),
    bytes: integer('bytes').notNull(),
    created: time('created').notNull(),
  },
  table => [...ownedKey(table), index('media_created').on(table.created)],
);

export const bodyPhotos = sqliteTable(
  'body_photos',
  { ...ownedColumns(), kind: word<BodyPhoto['kind']>('kind').notNull(), at: time('at').notNull() },
  ownedKey,
);

export const flatLays = sqliteTable(
  'flat_lays',
  {
    ...ownedColumns(),
    itemId: text('item_id').notNull(),
    state: word<FlatLay['state']>('state').notNull(),
    step: text('step'),
    parts: json<string[]>('parts'),
    calls: json<NonNullable<FlatLay['calls']>>('calls'),
    error: text('error'),
    candidates: json<FlatLay['candidates']>('candidates').notNull(),
    created: time('created').notNull(),
    cost: real('cost'),
  },
  ownedKey,
);

export const tryOns = sqliteTable(
  'try_ons',
  {
    ...ownedColumns(),
    ids: json<string[]>('ids').notNull(),
    photo: text('photo').notNull(),
    state: word<TryOn['state']>('state').notNull(),
    error: text('error'),
    media: text('media'),
    model: text('model'),
    created: time('created').notNull(),
    cost: real('cost'),
    keep: flag('keep'),
    step: text('step'),
    checks: json<NonNullable<TryOn['checks']>>('checks'),
    calls: json<NonNullable<TryOn['calls']>>('calls'),
    deal: text('deal'),
  },
  ownedKey,
);
