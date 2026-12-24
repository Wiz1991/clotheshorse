// From photos to a garment in the wardrobe: checking a photo, reading codes and labels, drafts, and adding or joining them.
import { z } from 'zod';
import { cap } from '../../../shared/logic.ts';
import type { Draft, Item, ItemPhotos, Source } from '../../../shared/types.ts';
import { hasAI } from '../../ai/language.ts';
import { hasPictures } from '../../ai/picture-models.ts';
import type { Dresser, Module } from '../../core/context.ts';
import { Retry } from '../../core/jobs.ts';
import { Fail, id } from '../../core/store.ts';
import { isAway } from '../../storage/storage.ts';
import { blank, itemPatch } from '../wardrobe/wardrobe.routes.ts';
import { hasOcr, type LabelRead, ocrWhole, readLabel } from './care-label.ts';
import { readCode, readCodes } from './codes.ts';
import { garmentColour } from './colour.ts';
import { cutout, EMPTY, hasModel } from './cutout.ts';
import { checkPhoto, type ShotKind } from './photo-checks.ts';

const MINUTE = 6e4;
const DAY = 864e5;
const SHOTS = ['front', 'back', 'texture', 'label'] as const;
const mid = z.string().regex(/^m[\w-]{6,40}$/, 'Picture not found');
/** Who is believed over whom. A better source is never overwritten by a worse one. */
const RANK: Source[] = ['you', 'label', 'shop', 'order', 'receipt', 'photo', 'guess'];
const FACTS = [
  'type',
  'name',
  'brand',
  'colour',
  'comp',
  'care',
  'size',
  'price',
  'fit',
  'code',
] as const;
/** What comes along with a fact, because on its own it would no longer be true. */
const WITH: Partial<Record<(typeof FACTS)[number], (keyof Item)[]>> = {
  colour: ['hex', 'pattern'],
  price: ['currency', 'store'],
  type: ['texture'],
};
const has = (v: unknown) =>
  v !== undefined &&
  v !== null &&
  v !== '' &&
  !(Array.isArray(v) && !v.length) &&
  !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v as object).length);

/** Adds facts to what is known. A value nobody remembers the source of counts as the person's own. */
export function join<T extends Partial<Item>>(had: T, add: Partial<Item>): T {
  const out: any = { ...had, src: { ...had.src } };
  const rank = (s: Source | undefined, or: Source) => RANK.indexOf(s ?? or);
  const taken = new Set<string>([
    'photos',
    'src',
    'id',
    'status',
    'wears',
    'total',
    'last',
    'washAt',
    'load',
    'swing',
    'created',
    'updated',
    'sample',
    'art',
  ]);
  for (const k of FACTS) {
    for (const x of [k, ...(WITH[k] ?? [])]) {
      taken.add(x);
    }
    if (!has(add[k]) || (has(had[k]) && rank(add.src?.[k], 'guess') >= rank(had.src?.[k], 'you'))) {
      continue;
    }
    out[k] = add[k];
    out.src[k] = add.src?.[k] ?? 'guess';
    for (const x of WITH[k] ?? []) {
      if (has(add[x])) {
        out[x] = add[x];
      }
    }
  }
  for (const k of Object.keys(add) as (keyof Item)[]) {
    if (k === 'tags') {
      out.tags = [...new Set([...(had.tags ?? []), ...(add.tags ?? [])])].slice(0, 30);
    } else if (!taken.has(k) && has(add[k]) && !has(had[k])) {
      out[k] = add[k];
    }
  }
  // a second picture of the same side is kept next to the first
  const p: ItemPhotos = { ...had.photos };
  const q = add.photos ?? {};
  const more = [...(p.more ?? []), ...(q.more ?? [])];
  const own = !!p.front;
  for (const k of SHOTS) {
    if (q[k]) {
      if (!p[k]) {
        p[k] = q[k];
      } else if (p[k] !== q[k]) {
        more.push(q[k]!);
      }
    }
  }
  if (q.cut && !p.cut && (!own || !q.front || p.front === q.front)) {
    p.cut = q.cut;
    if (q.shown && !p.shown) {
      p.shown = q.shown;
    }
  }
  if (q.shop && !p.shop) {
    p.shop = q.shop;
    if (q.worn) {
      p.worn = q.worn;
    }
    if (q.flat && !p.flat && !own && !p.cut) {
      p.flat = q.flat;
    }
  }
  if (more.length) {
    p.more = [...new Set(more)].slice(0, 12);
  }
  out.photos = p;
  return out;
}
/** What the person typed: an empty value takes the old one away, and a fact without a source is theirs. */
function edit<T extends Partial<Item>>(had: T, body: unknown): T {
  const b = z.record(z.string(), z.unknown()).parse(body ?? {});
  const gone = Object.keys(b).filter(k => b[k] === null);
  const p = itemPatch.parse(Object.fromEntries(Object.entries(b).filter(([, v]) => v !== null)));
  const src: Item['src'] = { ...had.src, ...p.src };
  for (const k of FACTS) {
    if (p[k] !== undefined && !p.src?.[k]) {
      src[k] = 'you';
    }
  }
  const out: any = { ...had, ...p, src, photos: { ...had.photos, ...p.photos } };
  for (const k of gone) {
    delete out[k];
    delete out.src[k];
  }
  if (out.photos.flat === null) {
    delete out.photos.flat;
  }
  return out;
}

export const capture: Module = r => {
  const { app, store, jobs, media } = r;
  const file = async (req: any) => {
    const f = await req.file();
    if (!f) {
      throw new Fail(400, 'no_file', 'Choose a picture first');
    }
    const body: Buffer = await f.toBuffer();
    return { body, kind: (f.fields.kind as any)?.value as unknown };
  };
  const known = (m: string) => {
    if (!media.row(m)) {
      throw new Fail(404, 'not_found', 'Picture gone, take it again');
    }
    return m;
  };
  const broken = (e: unknown): never => {
    if (e instanceof Fail) {
      throw e;
    }
    r.log.info({ err: String((e as Error)?.message ?? e).slice(0, 160) }, 'picture not read');
    throw new Fail(415, 'bad_image', 'Use a JPEG, PNG or WebP picture');
  };

  app.post('/api/capture/check', async req => {
    const { body, kind } = await file(req);
    const k: ShotKind = z.enum(SHOTS).default('front').parse(kind);
    return { data: await checkPhoto(body, k).catch(broken) };
  });
  app.post('/api/capture/code', async req => {
    const c = await readCode((await file(req)).body, 1300).catch(broken);
    return { data: c && { text: c.text, format: c.format } };
  });

  /* ---------- drafts ---------- */
  /** Changes a draft, or does nothing when it has been thrown away or added in the meantime. */
  const patch = (i: string, f: (d: Draft) => Partial<Draft>) =>
    store.change(() => {
      const d = store.get('draft', i);
      return d && store.put('draft', { ...d, ...f(d) });
    }).data;
  const step = (i: string, text: string | undefined) => patch(i, () => ({ step: text }));

  app.post('/api/drafts', async req => {
    const { photos } = z
      .object({
        photos: z
          .object({ front: mid, back: mid, texture: mid, label: mid })
          .partial()
          .refine(p => Object.values(p).some(Boolean), 'Take a photo first'),
      })
      .parse(req.body);
    for (const m of Object.values(photos)) {
      if (m) {
        known(m);
      }
    }
    const d: Draft = {
      id: id('d'),
      from: 'photos',
      state: 'working',
      step: 'Waiting to start',
      item: { photos },
      unsure: [],
      created: Date.now(),
    };
    const done = store.change(() => store.put('draft', d));
    jobs.add('draft.photos', { id: d.id }, { key: 'photos:' + d.id });
    return done;
  });
  app.patch<{ Params: { id: string } }>('/api/drafts/:id', async req => {
    const { item } = z.object({ item: z.unknown().optional() }).parse(req.body);
    const had = store.need('draft', req.params.id);
    const next = edit(had.item, item);
    for (const k of [...SHOTS, 'cut', 'shop'] as const) {
      if (next.photos?.[k] && next.photos[k] !== had.item.photos?.[k]) {
        known(next.photos[k]!);
      }
    }
    const label = next.photos?.label !== had.item.photos?.label ? next.photos?.label : undefined;
    const reads = !!label && had.state !== 'working';
    const done = store.change(() => {
      const d = store.need('draft', req.params.id);
      const n = edit(d.item, item);
      return store.put('draft', {
        ...d,
        item: n,
        unsure: d.unsure.filter(k => !(n.src?.[k as 'name'] === 'you' && has(n[k as 'name']))),
        ...(reads && { step: 'Reading the label' }),
      });
    });
    if (reads) {
      jobs.add('draft.label', { id: had.id, media: label }, { key: `label:${had.id}:${label}` });
    }
    return done;
  });
  app.delete<{ Params: { id: string } }>('/api/drafts/:id', async req => {
    const d = store.need('draft', req.params.id);
    const out = store.change(() => {
      store.del('draft', d.id);
    }, 'Removed');
    later(d.item.photos);
    return out;
  });
  app.post<{ Params: { id: string } }>('/api/drafts/:id/accept', async req => {
    const { item, into } = z
      .object({ item: z.unknown().optional(), into: z.string().max(60).optional() })
      .parse(req.body ?? {});
    const d = store.need('draft', req.params.id);
    if (d.state === 'working') {
      throw new Fail(409, 'still_working', 'Still being read, wait a moment');
    }
    const got = edit(d.item, item);
    if (d.orderedAt && !got.bought) {
      got.bought = d.orderedAt;
    }
    if (into) {
      store.need('item', into);
    } else if (!got.type || !got.name) {
      throw new Fail(400, 'invalid', 'Give it a name and type');
    }
    const out = store.change(
      () => {
        const now = Date.now();
        const old = into ? store.need('item', into) : null;
        const base =
          old ??
          ({
            ...blank(now),
            ...Object.fromEntries(Object.entries(got).filter(([, v]) => v !== undefined)),
          } as Item);
        store.del('draft', d.id);
        return store.put('item', { ...(old ? join(old, got) : base), updated: now });
      },
      into ? 'Joined' : 'Added',
    );
    const i = out.data!;
    const had = into && d.item.photos?.front !== i.photos.front;
    if (
      !had &&
      !i.photos.flat &&
      (i.photos.front || i.photos.cut) &&
      store.settings().flatAuto &&
      hasPictures()
    ) {
      jobs.add('flatlay', { itemId: i.id }, { key: 'flatlay:' + i.id });
    }
    // the shop only shows it on somebody: now that it is kept, the garment by itself is made
    if (i.photos.worn === 'later' && i.photos.shop) {
      const go = hasPictures() && !i.photos.front && !i.photos.flat;
      store.change(() =>
        store.put('item', {
          ...store.need('item', i.id),
          photos: { ...i.photos, worn: go ? 'busy' : 'done' },
        }),
      );
      if (go) {
        jobs.add('draft.lift', { shop: i.photos.shop }, { key: 'lift:' + i.photos.shop });
      }
    }
    return out;
  });

  /* ---------- reading the photos ---------- */
  /** Taking the photo again would not help when a part of the app is missing. The person hears what is missing, the log how to get it. */
  const LACKS = {
    label: 'Label reading is not installed',
    cut: 'Background removal is not installed',
  };
  const told = new Set<string>();
  const missing = (k: keyof typeof LACKS) => {
    if (!told.has(k)) {
      told.add(k);
      r.log.warn(`${LACKS[k]}. Run: npm run models`);
    }
    return LACKS[k];
  };
  const blind = () => !hasOcr() && !hasAI();
  /** The cut-out of a photo with its colour, ready to store. A doubtful cut-out is kept but the photo is shown first. */
  async function cutOf(photo: string): Promise<{ item: Partial<Item>; ok: boolean; why?: string }> {
    let c: Awaited<ReturnType<typeof cutout>>;
    try {
      c = await cutout(await media.read(photo));
    } catch (e) {
      if ((e as Error)?.message !== EMPTY) {
        throw e;
      }
      return { item: {}, ok: false, why: hasModel() ? 'Use a plain background' : missing('cut') };
    } // the rest of the draft is still good
    const m = await media.save(c.image, 'cut');
    const k = await garmentColour(c.image).catch(() => null);
    const two = k?.second && k.second.share > 0.35 && k.second.name !== k.name;
    return {
      item: {
        photos: { cut: m.id, ...(!c.confident && { shown: 'front' as const }) },
        ...(k && {
          hex: k.hex,
          colour: cap(two ? `${k.name} and ${k.second!.name}` : k.name),
          ...(k.pattern && { pattern: k.pattern }),
          src: { colour: c.confident ? ('photo' as const) : ('guess' as const) },
        }),
      },
      ok: c.confident,
      why: c.confident ? undefined : hasModel() ? c.why : missing('cut'),
    };
  }
  const facts = (l: LabelRead): Partial<Item> => ({
    ...l.item,
    src: Object.fromEntries(Object.keys(l.item).map(k => [k, 'label'])),
  });
  /** Facts of a label, and a barcode when it has no number that people can read. */
  async function labelOf(photo: string): Promise<LabelRead> {
    const b = await media.read(photo);
    const l = await readLabel(r, b);
    if (!l.item.code) {
      const c = await readCodes(b, 2500).catch(() => []);
      const n = c.find(x => /^\d{8,14}$/.test(x.text));
      if (n) {
        l.item.code = n.text;
      }
    }
    return l;
  }
  const NOTHING = 'Retake the label, flat and close';
  const nothing = () => (ocrWhole() ? NOTHING : missing('label'));
  const unread = () =>
    ocrWhole()
      ? new Fail(422, 'unreadable', NOTHING)
      : new Fail(409, 'no_reader', missing('label'));
  const withLabel = (d: Draft, l: LabelRead): Partial<Draft> => {
    const item = join(d.item, facts(l));
    const mine = (k: string) => item.src?.[k as 'comp'] === 'label';
    const either = (l.by === 'none' ? (d.either ?? []) : l.either).filter(e => mine(e.k));
    return {
      item,
      either: either.length ? either : undefined,
      unsure: [...new Set([...d.unsure.filter(k => !mine(k)), ...l.unsure.filter(mine)])],
      notes: [
        ...new Set([
          ...(d.notes ?? []).filter(n => n !== NOTHING && n !== LACKS.label),
          ...l.notes,
          ...(l.by === 'none' ? [nothing()] : []),
        ]),
      ],
    };
  };
  const finish = (i: string, note?: string) =>
    patch(i, d => ({
      state: 'ready',
      step: undefined,
      error: undefined,
      unsure: [...new Set([...d.unsure, ...(['type', 'name'] as const).filter(k => !d.item[k])])],
      ...(note && { notes: [...(d.notes ?? []), note] }),
    }));
  const failed = (p: { id: string }) => {
    patch(p.id, d =>
      d.state === 'working'
        ? { state: 'failed', step: undefined, error: 'Photos could not be read' }
        : { step: undefined },
    );
  };

  // every part is stored as soon as it is known, so a restart goes on where it stopped
  jobs.on(
    'draft.photos',
    async (p: { id: string }) => {
      let d = store.get('draft', p.id);
      if (d?.state !== 'working') {
        return;
      }
      const { front, back, label } = d.item.photos ?? {};
      const main = front ?? back;
      if (main && !d.item.photos?.cut) {
        step(p.id, 'Cutting out the garment');
        const { item, why } = await cutOf(main);
        d = patch(p.id, x => {
          const n = join(x.item, item);
          if (item.photos?.shown) {
            n.photos = { ...n.photos, shown: 'front' };
          }
          return {
            item: n,
            unsure: [...x.unsure, ...(n.src?.colour === 'guess' ? ['colour'] : [])],
            ...(why && { notes: [...(x.notes ?? []), why] }),
          };
        });
        if (!d) {
          return void later(item.photos);
        }
      }
      if (label) {
        step(p.id, 'Reading the label');
        const l = await labelOf(label);
        d = patch(p.id, x => withLabel(x, l));
        if (!d) {
          return;
        }
      }
      if (main && hasAI()) {
        step(p.id, 'Working out what it is');
        jobs.add('draft.identify', { id: p.id }, { key: 'identify:' + p.id });
      } else {
        finish(p.id);
      }
    },
    { lane: 'cpu', tries: 2, dead: failed },
  );
  jobs.on(
    'draft.identify',
    async (p: { id: string }, j) => {
      const d = store.get('draft', p.id);
      if (d?.state !== 'working') {
        return;
      }
      let got: Partial<Draft> = {};
      let note: string | undefined;
      try {
        const { identify } = await import('./identify.ts');
        got = await identify(r, d);
      } catch (e) {
        if (isAway(e)) {
          throw e;
        }
        if (e instanceof Fail && e.code === 'not_kept') {
          return void patch(p.id, () => ({ state: 'failed', step: undefined, error: e.message }));
        }
        if (e instanceof Fail && e.code === 'ai_down' && j.tries < 3) {
          throw new Retry(e.message, 5000 * j.tries);
        }
        note = e instanceof Fail ? e.message : 'Add type and name';
        if (!(e instanceof Fail)) {
          r.log.error({ err: String((e as Error)?.message ?? e) }, 'identify failed');
        }
      }
      // the person may have typed something while the model was looking: that stays
      patch(p.id, x => ({
        ...(got.item && {
          item: Object.fromEntries(
            Object.entries({
              ...got.item,
              ...Object.fromEntries(
                (Object.keys(x.item) as (keyof Item)[])
                  .filter(k => JSON.stringify(x.item[k]) !== JSON.stringify(d.item[k]))
                  .map(k => [k, x.item[k]]),
              ),
              src: {
                ...got.item.src,
                ...Object.fromEntries(
                  Object.entries(x.item.src ?? {}).filter(
                    ([k, s]) => s !== d.item.src?.[k as 'name'],
                  ),
                ),
              },
            }),
          ) as Partial<Item>,
        }),
        ...(got.unsure && { unsure: got.unsure.filter(k => x.item.src?.[k as 'name'] !== 'you') }),
        ...(got.notes && { notes: got.notes }),
      }));
      finish(p.id, note);
    },
    {
      lane: 'ai',
      tries: 3,
      dead: p => {
        finish(p.id);
      },
    },
  );
  jobs.on(
    'draft.label',
    async (p: { id: string; media: string }) => {
      if (store.get('draft', p.id)?.item.photos?.label !== p.media) {
        return;
      }
      const l = await labelOf(p.media);
      patch(p.id, d => ({
        ...(d.item.photos?.label === p.media && withLabel(d, l)),
        step: undefined,
      }));
    },
    { lane: 'label', tries: 2, dead: failed },
  );

  /* ---------- the same for something already in the wardrobe ---------- */
  type Read = { undo?: string; rev: number; ok: true; data?: Item };
  const waiting = new Map<string, (x: Read | Fail) => void>();
  /** Keeps a request open while its job runs, because the page shows what is going on. The job goes on when the page is closed. */
  const open = async (key: string, slow: Read | Fail, start: () => void) => {
    let t: NodeJS.Timeout | undefined;
    const x = await new Promise<Read | Fail>(ok => {
      waiting.set(key, ok);
      t = setTimeout(() => ok(slow), 25_000).unref();
      start();
    });
    clearTimeout(t);
    waiting.delete(key);
    if (x instanceof Fail) {
      throw x;
    }
    return x;
  };
  app.post<{ Params: { id: string } }>('/api/items/:id/label', async req => {
    const { media: m } = z.object({ media: mid.optional() }).parse(req.body ?? {});
    const i = store.need('item', req.params.id);
    const photo = m ?? i.photos.label;
    if (!photo) {
      throw new Fail(400, 'no_picture', 'Take a label photo first');
    }
    known(photo);
    if (i.photos.label !== photo) {
      store.change(() => {
        const n = store.need('item', i.id);
        store.put('item', { ...n, photos: { ...n.photos, label: photo }, updated: Date.now() });
      });
    }
    if (blind()) {
      throw new Fail(409, 'no_reader', missing('label'));
    }
    const key = `label:${i.id}:${photo}`;
    return open(key, new Fail(503, 'still_reading', 'Still reading the label'), () =>
      jobs.add('item.label', { id: i.id, media: photo }, { key }),
    );
  });
  jobs.on(
    'item.label',
    async (p: { id: string; media: string }) => {
      const tell = waiting.get(`label:${p.id}:${p.media}`);
      const i = store.get('item', p.id);
      if (!i) {
        return tell?.(new Fail(404, 'not_found', 'That is not here any more.'));
      }
      const l = await labelOf(p.media);
      if (l.by === 'none' && !Object.keys(l.item).length) {
        return tell?.(unread());
      }
      // there is no list of doubts on a finished item, so a doubtful fact is stored as a guess, which is always shown as one
      const add = facts(l);
      for (const k of l.unsure) {
        add.src![k as 'comp'] = 'guess';
      }
      const out = store.change(() => {
        const n = store.get('item', p.id);
        if (!n) {
          return; /* a label scanned now beats the one scanned before, but never what the person typed */
        }
        const old = { ...n, src: { ...n.src } };
        for (const k of FACTS) {
          if (n.src?.[k] === 'label' && add.src?.[k] === 'label') {
            old.src[k] = 'guess';
          }
        }
        return store.put('item', { ...join(old, add), updated: Date.now() });
      }, 'Label read');
      tell?.(out as Read);
    },
    { lane: 'label', tries: 2, dead: p => waiting.get(`label:${p.id}:${p.media}`)?.(unread()) },
  );
  app.post<{ Params: { id: string } }>('/api/items/:id/cutout', async req => {
    const i = store.need('item', req.params.id);
    const photo = i.photos.front ?? i.photos.shop;
    if (!photo) {
      throw new Fail(400, 'no_picture', 'Add a front photo first');
    }
    known(photo);
    const key = 'cutout:' + i.id;
    const same = { ok: true as const, rev: store.rev(), data: i };
    return open(key, same, () => {
      jobs.add('item.cutout', { id: i.id }, { key });
    });
  });
  jobs.on(
    'item.cutout',
    async (p: { id: string }) => {
      for (let n = 0; n < 3; n++) {
        // a newer photo can arrive while this one is being cut out
        const i = store.get('item', p.id);
        const photo = i?.photos.front ?? i?.photos.shop;
        const tell = waiting.get('cutout:' + p.id);
        if (!photo) {
          return tell?.(new Fail(404, 'not_found', 'That is not here any more.'));
        }
        const { item, ok } = await cutOf(photo);
        if (!ok && !hasModel()) {
          later(item.photos);
          return tell?.(new Fail(409, 'no_cutter', missing('cut')));
        }
        if (!item.photos?.cut) {
          return tell?.(new Fail(422, 'no_garment', 'Use a plain background'));
        }
        const done = store.change(() => {
          const x = store.get('item', p.id);
          if (!x || (x.photos.front ?? x.photos.shop) !== photo) {
            return false;
          }
          const m =
            x.src.colour === 'photo' || x.src.colour === 'guess'
              ? { ...x, src: { ...x.src, colour: undefined }, colour: '' }
              : x;
          const y = join(m as Item, item);
          y.photos = {
            ...x.photos,
            cut: item.photos!.cut,
            ...(item.photos!.shown
              ? { shown: 'front' as const }
              : x.photos.shown === 'front'
                ? { shown: undefined }
                : {}),
          };
          store.put('item', { ...y, updated: Date.now() });
          return true;
        }).data;
        if (done) {
          return tell?.({ ok: true, rev: store.rev(), data: store.get('item', p.id) });
        }
        later(item.photos);
      }
    },
    {
      lane: 'cpu',
      tries: 2,
      dead: p =>
        waiting.get('cutout:' + p.id)?.(new Fail(422, 'unreadable', 'Add a sharper photo')),
    },
  );

  /* ---------- pictures nobody uses ---------- */
  const drop = async (ids: string[]) => {
    if (!ids.length) {
      return 0;
    }
    const text = store.mentions(['media.drop']);
    let n = 0;
    for (const m of ids) {
      if (!text.includes(m)) {
        await media.remove(m);
        n++;
      }
    }
    return n;
  };
  /** Undo can still bring a draft back for ten minutes, so its pictures go after that. */
  function later(p?: ItemPhotos) {
    const ids = [
      p?.front,
      p?.back,
      p?.texture,
      p?.label,
      p?.cut,
      p?.shop,
      ...(p?.more ?? []),
    ].filter((x): x is string => !!x);
    if (ids.length) {
      jobs.add('media.drop', { ids }, { at: Date.now() + 12 * MINUTE });
    }
  }
  jobs.on(
    'media.drop',
    async (p: { ids: string[] }) => {
      await drop(p.ids);
    },
    { lane: 'tidy' },
  );
  const tidy = async (now = Date.now()) => drop(media.old(now - 7 * DAY));
  jobs.every(DAY, () => tidy(), 10 * MINUTE);
  (r as Dresser & { tidyMedia?: typeof tidy }).tidyMedia = tidy; // by hand in tests
};
