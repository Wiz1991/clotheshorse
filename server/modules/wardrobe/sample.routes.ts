// The sample wardrobe, to look around before there is one's own.

import { type Day, dayOf } from '../../../shared/day/day.ts';
import { CARE, MACHINE, sample } from '../../../shared/sample.ts';
import type { Item, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import type { Kinds, Store } from '../../core/store.ts';
import { machine, putMachine } from '../laundry/machine.ts';

type SampleKind = 'plan' | 'trip' | 'outfit';

export function addSampleRoutes(dresser: Dresser) {
  const { app, store } = dresser;
  const day = dayOf(store);

  /** Adds what is missing and leaves everything that is there as it is, so it can be asked for again. */
  app.post('/api/sample', async () =>
    store.change(() => {
      const { items, plans, trips, outfits, settings } = sample();
      const hadSample = store.all('item').some(item => item.sample);
      deleteUnkept(store);
      addItems(store, items);
      addMissing(store, 'plan', plans);
      addMissing(store, 'trip', trips);
      addMissing(store, 'outfit', outfits);
      if (!machine(dresser)) {
        putMachine(dresser, 'machine', { ...MACHINE, at: Date.now() });
      }
      if (!hadSample) {
        settleIn(store, day, settings);
      }
    }, 'Sample wardrobe added'),
  );

  app.delete('/api/sample', async () =>
    store.change(() => {
      const deleted = new Set<string>();
      for (const item of [...store.all('item'), ...store.unkept()]) {
        if (item.sample) {
          store.del('item', item.id);
          deleted.add(item.id);
        }
      }
      for (const kind of ['plan', 'trip', 'outfit'] as const) {
        deleteSamples(store, kind);
      }
      day.forget(deleted);
      if (machine(dresser)?.sample) {
        putMachine(dresser, 'machine', null);
      }
      const { homeSet, body } = store.settings();
      const left = new Set(store.all('item').map(item => item.id));
      store.setSettings({
        homeSet: homeSet.filter(itemId => left.has(itemId)),
        body: ownBody(body, left),
      });
      store.setKv('day', null);
      store.setKv('again', null);
    }, 'Sample removed'),
  );
}

/** Socks and underwear that the sample had in an earlier version. */
function deleteUnkept(store: Store) {
  for (const item of store.unkept()) {
    if (item.sample) {
      store.del('item', item.id);
    }
  }
}

/** One that is there already only gets the care label that an earlier version left out. */
function addItems(store: Store, items: Item[]) {
  for (const item of items) {
    const existing = store.get('item', item.id);
    if (!existing) {
      store.put('item', item);
    } else if (existing.sample && !existing.care && CARE[item.id]) {
      store.put('item', {
        ...existing,
        care: item.care,
        src: { ...existing.src, care: item.src.care },
      });
    }
  }
}

function addMissing<K extends SampleKind>(store: Store, kind: K, things: Kinds[K][]) {
  for (const thing of things) {
    if (!store.get(kind, thing.id)) {
      store.put(kind, thing);
    }
  }
}

function deleteSamples(store: Store, kind: SampleKind) {
  for (const thing of store.all(kind)) {
    if (thing.id.startsWith('sample-')) {
      store.del(kind, thing.id);
    }
  }
}

/** The settings of the sample, but never over measurements that somebody already gave. */
function settleIn(store: Store, day: Day, settings: Partial<Settings>) {
  const { body } = store.settings();
  const { refs: _refs, ...measurements } = body;
  store.setSettings({
    ...settings,
    ...(Object.keys(measurements).length && { body }),
    onboarded: true,
  });
  if (!day.current(day.today())) {
    // what is worn at home is on at once
    day.home();
  }
}

/** Measurements without those of the sample wardrobe, and without garments that are gone. */
function ownBody({ refs, ...body }: Settings['body'], left: Set<string>): Settings['body'] {
  const { refs: _refs, ...ofSample } = sample().settings.body!;
  const keptRefs = Object.fromEntries(
    Object.entries(refs ?? {}).filter(([, itemId]) => left.has(itemId)),
  );
  return {
    ...(sorted(body) !== sorted(ofSample) && body),
    ...(Object.keys(keptRefs).length && { refs: keptRefs }),
  };
}

/** The same text for the same fields, in whatever order they stand. */
const sorted = (fields: object) => JSON.stringify(Object.entries(fields).sort());
