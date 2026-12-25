// Garments: adding, changing, copying and deleting them, one or many at once.

import { z } from 'zod';
import { type Day, dayOf } from '../../../shared/day/day.ts';
import { withoutEmpty } from '../../../shared/day/patch.ts';
import type { Item } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail, id, type Store } from '../../core/store.ts';
import { blank, type ItemPatch, itemPatch } from './garment-fields.ts';
import { type ById, text } from './input.ts';

const MOST_TAGS = 30;
const bulkChange = z.object({
  ids: z.array(z.string()).min(1).max(500),
  set: itemPatch.pick({ home: true, status: true }).optional(),
  tag: text(40).min(1).optional(),
  untag: text(40).min(1).optional(),
  remove: z.boolean().optional(),
});
type BulkChange = z.infer<typeof bulkChange>;

export function addGarmentRoutes({ app, store }: Dresser) {
  const day = dayOf(store);

  app.post('/api/items', async request => {
    const fields = itemPatch.parse(request.body);
    if (!fields.type || !fields.name) {
      throw new Fail(400, 'invalid', 'Give it a name and a type.');
    }
    return store.change(
      () => day.save({ ...blank(), ...(withoutEmpty(fields) as Partial<Item>) }),
      'Added',
    );
  });
  app.patch<ById>('/api/items/:id', async request => {
    const patch = itemPatch.parse(request.body);
    return store.change(() => {
      const item = day.settle(store.need('item', request.params.id));
      return day.save(withPatch(item, patch));
    }, 'Saved');
  });
  app.delete<ById>('/api/items/:id', async request =>
    store.change(() => {
      const item = store.need('item', request.params.id);
      store.del('item', item.id);
      day.forget(new Set([item.id]));
    }, 'Deleted'),
  );

  /** The same small change to many items at once, undone together. */
  app.post('/api/items/bulk', async request => {
    const change = bulkChange.parse(request.body);
    const count = change.ids.length === 1 ? '' : ` ${change.ids.length}`;
    return store.change(
      () => changeMany(store, day, change),
      (change.remove ? 'Deleted' : 'Saved') + count,
    );
  });
  /** "I have two of these": the same garment again, never worn. Pictures are shared, they are never altered. */
  app.post<ById>('/api/items/:id/copy', async request =>
    store.change(() => {
      const {
        last: _last,
        washAt: _washAt,
        load: _load,
        swing: _swing,
        ...item
      } = store.need('item', request.params.id);
      return day.save({
        ...item,
        id: id('i'),
        status: 'ready',
        wears: 0,
        total: 0,
        created: Date.now(),
      });
    }, 'Added'),
  );
}

/** The garment with the changes, and without what was only true of it before. */
function withPatch(item: Item, patch: ItemPatch): Item {
  const next = {
    ...item,
    ...patch,
    photos: { ...item.photos, ...patch.photos },
    src: { ...item.src, ...patch.src },
  } as Item;
  for (const field of Object.keys(patch) as (keyof ItemPatch)[]) {
    if (patch[field] === null) {
      delete next[field];
    }
  }
  if (patch.photos?.flat === null) {
    delete next.photos.flat;
  }
  const hasNewPicture = (['front', 'shop'] as const).some(
    side => patch.photos?.[side] && patch.photos[side] !== item.photos[side],
  );
  if (hasNewPicture) {
    // another picture, another description
    if (next.src.look !== 'you') {
      delete next.look;
    }
    delete next.labels;
  }
  const isSomethingElse =
    (patch.type && patch.type !== item.type) ||
    (patch.sport !== undefined && patch.sport !== !!item.sport);
  if (isSomethingElse && next.src.styles !== 'you') {
    delete next.styles;
    delete next.src.styles;
  }
  if (patch.status && patch.status !== item.status) {
    delete next.washAt;
    delete next.load;
  }
  return next;
}

/** Those that are gone meanwhile are passed over. */
function changeMany(store: Store, day: Day, { ids, set, tag, untag, remove }: BulkChange) {
  const deleted = new Set<string>();
  for (const itemId of ids) {
    const item = store.get('item', itemId);
    if (!item) {
      continue;
    }
    if (remove) {
      store.del('item', itemId);
      deleted.add(itemId);
      continue;
    }
    const settled = day.settle(item);
    const tags = settled.tags.filter(one => one !== untag && one !== tag);
    const isMoved = set?.status && set.status !== item.status;
    day.save({
      ...settled,
      ...set,
      tags: tag ? [...tags, tag].slice(0, MOST_TAGS) : tags,
      ...(isMoved && { washAt: undefined, load: undefined }),
    });
  }
  if (deleted.size) {
    day.forget(deleted);
  }
}
