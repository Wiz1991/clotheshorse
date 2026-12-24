// One zip holds everything of one person: the facts, a spreadsheet, and every picture. Restoring checks the whole zip before it touches anything.
// Pictures go straight from the storage into the zip and back, a few in memory at a time. Next to that, every night a copy of the database with everybody in it.

import { createWriteStream } from 'node:fs';
import { statfs } from 'node:fs/promises';
import { join } from 'node:path';
import { type Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { crc32 } from 'node:zlib';
import { ZipArchive } from 'archiver';
import Database from 'better-sqlite3';
import { and, eq, inArray, like, or } from 'drizzle-orm';
import sharp from 'sharp';
import * as yauzl from 'yauzl';
import { z } from 'zod';
import { asStyle, isKept, OCCASIONS, TYPES } from '../../../shared/logic.ts';
import type { Item, Occasion, Settings } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { FILE_ENDINGS, type MediaRow } from '../../core/media.ts';
import { jobs, seen, spend, undo, wearLog } from '../../core/schema.ts';
import { Fail, id, type Kind } from '../../core/store.ts';
import { as, me, OWNER } from '../../core/user.ts';
import { isCopy } from '../../storage/moving.ts';
import { each, home } from '../../storage/storage.ts';
import { room, temp } from '../../storage/temp.ts';
import {
  LONGEST_MEMORY,
  listMemories,
  MOST_MEMORIES,
  restoreMemories,
} from '../assistant/memory.ts';
import { FORGOTTEN } from '../shop/finds/lessons.ts';
import { STYLE } from '../shop/finds/style-from-pictures.ts';

const DAY = 864e5;
const MB = 2 ** 20;
export const LIMITS = {
  zip: 8192 * MB,
  entries: 60_000,
  json: 128 * MB,
  csv: 64 * MB,
  picture: 48 * MB,
};
/** What describes the wardrobe. Connections, tablets and notices belong to this server and stay out. */
const KINDS = [
  'item',
  'plan',
  'outfit',
  'trip',
  'draft',
  'flatlay',
  'tryon',
  'deal',
  'watch',
  'bodyphoto',
] as const satisfies readonly Kind[];
const stamp = (t = Date.now()) => {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/* ---- making one ---- */
// A leading = + - @ would run as a formula in a spreadsheet; a quote in front keeps it text.
const cell = (v: unknown) => {
  let s = v === undefined || v === null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) {
    s = "'" + s;
  }
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
const COLS: [string, (i: Item) => unknown][] = [
  ['Name', i => i.name],
  ['Type', i => TYPES[i.type]?.label ?? i.type],
  ['Brand', i => i.brand],
  ['Colour', i => i.colour],
  ['Size', i => i.size],
  ['Material', i => i.comp.map(c => `${c.pct}% ${c.fibre}`).join(', ')],
  ['Price', i => i.price],
  ['Currency', i => (i.price === undefined ? '' : i.currency)],
  ['Shop', i => i.store],
  ['Bought', i => i.bought && stamp(i.bought)],
  ['Times worn', i => i.total],
  ['Last worn', i => i.last && stamp(i.last)],
  ['Status', i => i.status],
  ['Tags', i => i.tags.join(', ')],
  ['Product code', i => i.code],
  ['Link', i => i.url],
  ['Notes', i => i.notes],
];
export const csv = (items: Item[]) =>
  '\ufeff' +
  [COLS.map(c => c[0]), ...items.map(i => COLS.map(c => c[1](i)))]
    .map(r => r.map(cell).join(','))
    .join('\r\n') +
  '\r\n';

export async function exportZip(r: Dresser) {
  const { store, media } = r;
  const { db } = store;
  const { files } = media;
  const unfinished = (d: any) => d.state === 'working';
  const making = new Set(
    store
      .all('tryon')
      .filter(unfinished)
      .map(t => t.id),
  ); // a find whose picture is not ready yet gets one after the restore
  // private addresses (calendar, ntfy topic) work like passwords, so they never leave the server
  const { calendars: _c, ntfy: _n, ...settings } = store.kv<Partial<Settings>>('settings') ?? {};
  const there = new Map((await files.list(home(me()) + 'media/')).map(o => [o.key, o.bytes]));
  const rows = media.rows().filter(m => there.get(media.key(m)) === m.bytes);
  const all = rows.map(m => ({
    key: media.key(m),
    bytes: m.bytes,
    name: `pictures/${m.id}.${FILE_ENDINGS[m.mime]}`,
  }));
  const data = {
    format: 'dresser',
    version: 1,
    made: Date.now(),
    settings,
    day: store.kv('day'),
    again: store.kv('again'),
    skips: store.kv('skips'),
    homeAt: store.kv('homeAt'),
    machine: store.kv('machine'),
    dryer: store.kv('dryer'),
    findsStyle: store.kv(STYLE),
    forgotten: store.kv(FORGOTTEN),
    memories: listMemories(r),
    docs: Object.fromEntries(
      KINDS.map(k => [
        k,
        (store.all(k) as object[])
          .filter(d => !unfinished(d))
          .map((d: any) => (k === 'deal' && making.has(d.tryon) ? { ...d, tryon: undefined } : d)),
      ]),
    ),
    log: store.log(0),
    media: rows,
    seen: db
      .select({ k: seen.key, at: seen.at })
      .from(seen)
      .where(eq(seen.userId, me()))
      .all()
      .map(s => [s.k, s.at]),
    spend: db
      .select({ at: spend.at, what: spend.what, usd: spend.usd })
      .from(spend)
      .where(eq(spend.userId, me()))
      .all(),
  };
  // The library takes whatever it is given and keeps it in memory. So the next picture is only fetched when most of what went in has come out at the other end.
  const zip = new ZipArchive({ zlib: { level: 6 } });
  let went = 0;
  let came = 0;
  let wake = () => {};
  const out = new Transform({
    transform(b: Buffer, _, next) {
      came += b.length;
      wake();
      next(null, b);
    },
  });
  const fail = (e: unknown) => {
    out.destroy(e as Error);
  };
  // a picture that vanished half way would make an incomplete backup look complete
  zip.on('warning', fail);
  zip.on('error', fail);
  out.on('close', () => {
    zip.destroy();
    wake();
  });
  zip.pipe(out);
  void (async () => {
    zip.append(JSON.stringify(data), { name: 'dresser.json' });
    zip.append(csv(store.all('item')), { name: 'items.csv' });
    zip.append(
      'This is a Dresser backup. Restore it from Settings, Data.\ndresser.json holds every fact, items.csv opens in a spreadsheet, pictures/ holds the originals.\nKeys, passwords and private addresses are not included.\n',
      { name: 'README.txt' },
    );
    const next: Promise<Buffer | null>[] = [];
    let n = 0;
    const ahead = () => {
      while (next.length < 3 && n < all.length) {
        const p = files.get(all[n++].key);
        p.catch(() => {});
        next.push(p);
      }
    };
    for (const m of all) {
      while (went - came > 8 * MB && !out.destroyed) {
        await new Promise<void>(ok => {
          wake = ok;
        });
      }
      if (out.destroyed) {
        return;
      }
      ahead();
      const b = await next.shift()!;
      if (b?.length !== m.bytes) {
        throw new Error(`${m.name} is gone`);
      }
      went += b.length;
      zip.append(b, { name: m.name, store: true } as any);
    }
    await zip.finalize();
  })().catch(fail);
  return { zip: out as Readable, name: `dresser-${stamp()}.zip` };
}

/* ---- checking one ---- */
const key = z.string().regex(/^[\w-]{1,90}$/);
const mid = z.string().regex(/^m[\w-]{6,40}$/);
const at = z.number().finite();
const text = z.string().max(4000);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const web = z
  .string()
  .max(4000)
  .refine(u => u === '' || /^https?:\/\//i.test(u));
const occ = z.preprocess(
  v => (typeof v === 'string' ? asStyle(v) : v),
  z.enum(OCCASIONS as [Occasion, ...Occasion[]]),
);
const keys = z.array(key).max(500);
const loose = z.record(z.string(), z.unknown());
const DOCS = {
  item: z.looseObject({
    id: key,
    type: z.enum(Object.keys(TYPES) as [keyof typeof TYPES]),
    name: text,
    brand: text,
    colour: text,
    hex,
    pattern: z.string().max(20),
    texture: z.string().max(20),
    size: text,
    comp: z.array(z.looseObject({ fibre: text, pct: z.number() })).max(20),
    tags: z.array(text).max(60),
    status: z.enum(['ready', 'basket', 'washing', 'away', 'packed', 'repair']),
    wears: z.number(),
    total: z.number(),
    created: at,
    updated: at,
    url: web.optional(),
    src: loose,
    photos: z
      .looseObject({
        front: mid,
        back: mid,
        texture: mid,
        label: mid,
        more: z.array(mid).max(20),
        cut: mid,
        flat: mid,
        shop: mid,
        shown: z.enum(['flat', 'cut', 'shop', 'front']),
      })
      .partial(),
    art: z
      .looseObject({
        type: z.string().max(20),
        color: hex,
        color2: hex.optional(),
        accent: hex.optional(),
      })
      .optional(),
  }),
  plan: z.looseObject({
    id: key,
    title: text,
    occ,
    at,
    ids: keys.optional(),
    source: z.enum(['you', 'calendar']),
  }),
  outfit: z.looseObject({ id: key, name: text, ids: keys, created: at }),
  trip: z.looseObject({
    id: key,
    place: text,
    from: at,
    days: z.number().int().min(1).max(400),
    acts: z.array(occ).max(400),
    packed: keys,
  }),
  draft: z.looseObject({
    id: key,
    from: z.enum(['photos', 'code', 'link', 'mail', 'receipt']),
    state: z.enum(['ready', 'failed']),
    item: z.looseObject({ url: web.nullish() }),
    unsure: z.array(text),
    created: at,
  }),
  flatlay: z.looseObject({
    id: key,
    itemId: key,
    state: z.enum(['ready', 'failed']),
    candidates: z.array(z.looseObject({ media: mid })).max(40),
    created: at,
  }),
  tryon: z.looseObject({
    id: key,
    ids: keys,
    photo: text,
    state: z.enum(['ready', 'failed']),
    media: mid.optional(),
    deal: key.optional(),
    created: at,
  }),
  deal: z.looseObject({
    id: key,
    title: text,
    shop: text,
    url: web,
    image: text.optional(),
    price: z.number(),
    currency: z.string().max(3),
    checked: at,
    why: text,
    state: z.enum(['new', 'saved', 'hidden', 'bought']),
    verified: z.boolean(),
    item: loose.optional(),
    reasons: z.array(text).max(10).optional(),
    with: keys.optional(),
    tryon: key.optional(),
    discarded: at.optional(),
    refused: z.enum(['style', 'colour', 'fit', 'price', 'have']).optional(),
    priceConfirmed: z.boolean().optional(),
  }),
  watch: z.looseObject({ id: key, url: web, title: text, state: z.enum(['on', 'off', 'broken']) }),
  bodyphoto: z.looseObject({
    id: key,
    kind: z.enum(['front', 'threequarter', 'side', 'back', 'face']),
    at,
  }),
} satisfies Record<(typeof KINDS)[number], z.ZodType>;
const list = <T extends z.ZodType>(s: T) => z.array(s).max(200_000).default([]);
const MACHINE = z.looseObject({
  brand: text,
  model: text,
  spins: z.array(z.number()).max(30),
  drawer: z.looseObject({}),
  programmes: z
    .array(
      z.looseObject({
        id: text,
        name: text,
        use: z.enum(['wash', 'dry', 'washdry', 'other']),
        fabrics: z.array(z.string().max(20)).max(20),
        action: z.enum(['normal', 'mild', 'verymild']),
        temps: z.array(z.number()).max(20),
        unsure: z.array(z.string().max(20)).max(10),
        level: z.enum(['iron', 'cupboard', 'extra', 'time']).optional(),
        by: z.enum(['manual', 'you', 'example']),
      }),
    )
    .max(80),
  notes: z.array(z.looseObject({ text })).max(20),
  manual: z.looseObject({ title: text, url: web.optional() }).optional(),
  at,
});
const SCHEMA = z.object({
  format: z.literal('dresser'),
  version: z.literal(1),
  made: at,
  settings: z
    .looseObject({
      name: text,
      place: z.object({ name: text, lat: z.number(), lon: z.number() }),
      country: z.string().regex(/^[A-Z]{2}$/),
      currency: z.string().regex(/^[A-Z]{3}$/),
      dept: z.enum(['men', 'women', 'any']),
      dryer: z.boolean(),
      washDay: z
        .number()
        .int()
        .min(0)
        .max(6)
        .nullable() /* before there could be several; settings() takes it over */,
      washDays: z.array(z.number().int().min(0).max(6)).max(7),
      warm: z.number(),
      homeSet: keys,
      body: loose,
      look: loose,
      likes: z.record(z.string(), z.number()),
      sizes: z.record(z.string(), text),
      shops: z.array(text),
      mailShops: z.array(text),
      dealsEvery: z.enum(['never', 'daily', 'weekly']),
      mailEvery: z.enum(['never', 'daily', 'weekly']),
      notifyAt: z.number().int().min(0).max(23),
      morning: z.boolean(),
      onboarded: z.boolean(),
      adultConfirmed: z.boolean(),
      flatAuto: z.boolean(),
      fitAuto: z.boolean(),
      models: z.record(z.string(), text),
    })
    .partial(),
  day: z
    .array(
      z.looseObject({
        id: key,
        at,
        occ,
        ids: keys,
        did: z.record(key, z.enum(['again', 'worn', 'basket', 'washing'])),
      }),
    )
    .max(50)
    .nullish(),
  again: keys.nullish(),
  skips: z.record(z.string().max(200), z.array(at).max(2)).nullish(),
  homeAt: at.nullish(),
  machine: MACHINE.nullish(),
  dryer: MACHINE.nullish(),
  findsStyle: z
    .object({
      at,
      summary: text,
      likes: z.array(text).max(20),
      avoids: z.array(text).max(20),
      pieces: keys,
      corrected: text.optional(),
    })
    .nullish(),
  forgotten: z.record(z.string().max(80), at).nullish(),
  memories: z
    .array(z.object({ id: key, text: z.string().max(LONGEST_MEMORY), at }))
    .max(MOST_MEMORIES)
    .nullish(),
  docs: z.object({
    item: list(DOCS.item),
    plan: list(DOCS.plan),
    outfit: list(DOCS.outfit),
    trip: list(DOCS.trip),
    draft: list(DOCS.draft),
    flatlay: list(DOCS.flatlay),
    tryon: list(DOCS.tryon),
    deal: list(DOCS.deal),
    watch: list(DOCS.watch),
    bodyphoto: list(DOCS.bodyphoto),
  }),
  log: list(z.looseObject({ id: key, at, ids: keys, occ })),
  seen: list(z.tuple([z.string().max(1000), at])),
  spend: list(z.object({ at, what: text, usd: z.number().min(0) })),
  media: list(
    z.object({
      id: mid,
      kind: z.string().max(40),
      mime: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      w: z.number().int().min(1).max(20000),
      h: z.number().int().min(1).max(20000),
      bytes: z.number().int().min(1).max(LIMITS.picture),
      created: at,
    }),
  ),
});
type Backup = z.infer<typeof SCHEMA>;
const bad = (m: string, code = 'bad_backup') => new Fail(400, code, m + ' Nothing was changed.');
const WHAT: Record<string, string> = {
  item: 'clothes',
  plan: 'plans',
  outfit: 'outfits',
  trip: 'trips',
  log: 'wear history',
  media: 'pictures',
  settings: 'settings',
};

/** Reads one entry, stopping as soon as it is larger than it said or its checksum is wrong. */
async function drain(zip: yauzl.ZipFile, e: yauzl.Entry) {
  let n = 0;
  let sum = 0;
  const parts: Buffer[] = [];
  for await (const b of (await zip.openReadStreamPromise(e)) as Readable) {
    n += b.length;
    sum = crc32(b, sum);
    if (n > e.uncompressedSize) {
      throw new Error('longer than declared');
    }
    parts.push(b);
  }
  if (n !== e.uncompressedSize || sum >>> 0 !== e.crc32 >>> 0) {
    throw bad(`${e.fileName} in this backup is damaged.`);
  }
  return Buffer.concat(parts);
}
export interface Restored {
  items: number;
  pictures: number;
  logs: number;
  made: number;
  safety: string;
}

/** All or nothing: check every byte, copy the database, add the pictures, then switch over in one transaction. Only this person's things are replaced. */
export async function restoreZip(r: Dresser, file: string): Promise<Restored> {
  let zip: yauzl.ZipFile;
  try {
    zip = await yauzl.openPromise(file, {
      lazyEntries: true,
      autoClose: false,
      validateEntrySizes: true,
      strictFileNames: true,
    });
  } catch {
    throw bad('That file is not a zip, or it did not arrive whole.');
  }
  try {
    if (zip.entryCount > LIMITS.entries) {
      throw bad('This zip holds far more files than a Dresser backup does.');
    }
    const pics = new Map<string, yauzl.Entry>();
    let json: yauzl.Entry | undefined;
    let total = 0;
    try {
      for await (const e of zip.eachEntry()) {
        const n = e.fileName;
        if (/^__MACOSX\/|(^|\/)\.DS_Store$/.test(n) || n === 'pictures/') {
          continue; // left behind when a Mac packs a zip again
        }
        const m = /^pictures\/(m[\w-]{6,40})\.(jpg|png|webp)$/.exec(n);
        const max =
          n === 'dresser.json'
            ? LIMITS.json
            : n === 'items.csv' || n === 'README.txt'
              ? LIMITS.csv
              : m
                ? LIMITS.picture
                : 0;
        if (!max) {
          throw bad('This zip holds files that Dresser did not put there.');
        }
        if (e.isEncrypted()) {
          throw bad('This zip is locked with a password. Unlock it first.');
        }
        // pictures hardly shrink and our own text stays under 60 to 1; anything beyond is made to fill the disk
        if (
          e.uncompressedSize > max ||
          (e.uncompressedSize > MB && e.uncompressedSize > e.compressedSize * (m ? 10 : 200))
        ) {
          throw bad('A file in this zip is far too large.');
        }
        total += e.uncompressedSize;
        if (total > LIMITS.zip) {
          throw bad('This backup is larger than this server accepts.');
        }
        if (n === 'dresser.json') {
          if (json) {
            throw bad('This zip holds two sets of data.');
          }
          json = e;
        } else if (m) {
          if (pics.has(m[1])) {
            throw bad('This zip holds the same picture twice.');
          }
          pics.set(m[1], e);
        }
      }
    } catch (e) {
      if (e instanceof Fail) {
        throw e;
      }
      throw bad('This zip is damaged or was changed by something else.');
    }
    if (!json) {
      throw bad('There is no dresser.json in this zip, so it is not a Dresser backup.');
    }
    let raw: unknown;
    let b: Backup;
    try {
      raw = JSON.parse((await drain(zip, json)).toString('utf8'));
    } catch (e) {
      if (e instanceof Fail) {
        throw e;
      }
      throw bad('The data in this backup cannot be read.');
    }
    if (typeof (raw as any)?.version === 'number' && (raw as any).version > 1) {
      throw bad(
        'This backup was made by a newer version of Dresser. Update this server first.',
        'newer',
      );
    }
    const d = (raw as any)?.docs;
    if (d && typeof d === 'object') {
      for (const k of ['item', 'draft', 'deal']) {
        if (Array.isArray(d[k])) {
          d[k] = d[k].filter((x: any) => isKept(k === 'item' ? x : x?.item)); // socks and underwear of an earlier version
        }
      }
    }
    const p = SCHEMA.safeParse(raw);
    if (!p.success) {
      const at = p.error.issues[0].path;
      throw bad(
        `The ${WHAT[String(at[0] === 'docs' ? at[1] : at[0])] ?? 'data'} in this backup do not look right.`,
      );
    }
    b = p.data;
    if (r.media.files.kind === 'disk') {
      const { bavail, bsize } = await statfs(r.media.files.root);
      if (bavail * bsize < total * 1.1 + 64 * MB) {
        throw full();
      }
    }

    const known = new Set<string>();
    for (const m of b.media) {
      const e = pics.get(m.id);
      if (
        !e ||
        known.has(m.id) ||
        !e.fileName.endsWith('.' + FILE_ENDINGS[m.mime]) ||
        e.uncompressedSize !== m.bytes
      ) {
        throw bad('A picture is missing from this backup, or is not the one it should be.');
      }
      known.add(m.id);
      try {
        if (
          `image/${(await sharp(await drain(zip, e), { limitInputPixels: 80e6 }).metadata()).format}` !==
          m.mime
        ) {
          throw 0;
        }
      } catch (x) {
        if (x instanceof Fail) {
          throw x;
        }
        throw bad('A picture in this backup is damaged.');
      }
    }
    if (pics.size !== known.size) {
      throw bad('This zip holds pictures that its data does not mention.');
    }

    const safety = await copyDb(
      r,
      `before-restore-${stamp()}-${id().replace(/[-_]/g, 'x').slice(0, 5)}.db`,
    );
    const { store, media } = r;
    const { db } = store;
    const { files } = media;
    const added: string[] = [];
    const mine = me();
    try {
      // names are unique and pictures never change, so adding files is invisible until the rows appear
      const there = new Map((await files.list(home(mine) + 'media/')).map(o => [o.key, o.bytes]));
      await each(
        b.media.filter(m => there.get(media.key(m)) !== m.bytes),
        4,
        async m => {
          const key = media.key(m);
          const buf = await drain(zip, pics.get(m.id)!);
          if (!there.has(key)) {
            added.push(key);
          }
          await files.put(key, buf, m.mime);
        },
      );
      store.change(() => {
        for (const k of KINDS) {
          for (const d of store.all(k)) {
            store.del(k, d.id);
          }
          for (const d of b.docs[k]) {
            store.put(k, d as any);
          }
        }
        const { calendars, ntfy } = store.kv<Partial<Settings>>('settings') ?? {};
        store.setKv('settings', {
          ...b.settings,
          calendars: undefined,
          ntfy: undefined /* never from a file: Dresser sends to these */,
          onboarded: true,
          ...(calendars && { calendars }),
          ...(ntfy && { ntfy }),
        });
        store.setKv('day', b.day ?? null);
        store.setKv('again', b.again ?? null);
        store.setKv('skips', b.skips ?? null);
        store.setKv('homeAt', b.homeAt ?? null);
        // a backup from before they were in it says nothing about them
        if (b.findsStyle !== undefined) {
          store.setKv(STYLE, b.findsStyle);
        }
        if (b.forgotten !== undefined) {
          store.setKv(FORGOTTEN, b.forgotten);
        }
        if (b.memories) {
          restoreMemories(r, b.memories);
        }
        for (const k of ['machine', 'dryer'] as const) {
          const m = b[k];
          store.setKv(
            k,
            m
              ? {
                  ...m,
                  state: 'ready',
                  step: undefined,
                  error: undefined,
                  found: undefined,
                  ...(m.manual && {
                    manual: {
                      ...m.manual,
                      file: undefined /* the PDF itself is not in a backup */,
                    },
                  }),
                }
              : null,
          );
        }
        store.setKv('forecast', null);
        db.delete(wearLog).where(eq(wearLog.userId, mine)).run();
        for (const l of b.log) {
          store.addLog(l as any);
        }
        for (const m of media.rows()) {
          media.forget(m.id);
        }
        for (const m of b.media) {
          media.add(m);
        }
        for (const [key, at] of b.seen) {
          db.insert(seen).values({ userId: mine, key, at }).onConflictDoNothing().run();
        }
        // money already spent here still counts, so restoring never resets the monthly limit
        const had = new Set(
          db
            .select()
            .from(spend)
            .where(eq(spend.userId, mine))
            .all()
            .map(s => `${s.at} ${s.what} ${s.usd}`),
        );
        for (const s of b.spend) {
          if (!had.has(`${s.at} ${s.what} ${s.usd}`)) {
            db.insert(spend)
              .values({ ...s, userId: mine })
              .run();
          }
        }
        db.delete(undo).where(eq(undo.userId, mine)).run();
        db.delete(jobs)
          .where(
            and(
              eq(jobs.userId, mine),
              eq(jobs.state, 'queued'),
              or(like(jobs.kind, 'draft.%'), inArray(jobs.kind, ['flatlay', 'tryon'])),
            ),
          )
          .run();
      });
    } catch (e) {
      if (added.length) {
        await files.remove(added).catch(x => r.log.error(x));
      }
      throw e;
    }
    return {
      items: b.docs.item.length,
      pictures: b.media.length,
      logs: b.log.length,
      made: b.made,
      safety,
    };
  } finally {
    zip.close();
  }
}

/* ---- copies of the database, of everybody together: for the one who runs the server ---- */
const COPIES = 'backups/';
const full = () =>
  new Fail(
    507,
    'no_space',
    'There is not enough free space on the server for this backup. Nothing was changed.',
  );
async function copyDb(r: Dresser, name: string) {
  const c = r.store.db.$client;
  const size =
    (c.pragma('page_count', { simple: true }) as number) *
    (c.pragma('page_size', { simple: true }) as number);
  if ((await room()) < size * 1.1 + 16 * MB) {
    throw full();
  }
  await temp(async d => {
    const f = join(d, name);
    c.prepare('vacuum into ?').run(f);
    await r.media.files.put(COPIES + name, { file: f });
  });
  return name;
}
export async function copies(r: Dresser) {
  return (await r.media.files.list(COPIES))
    .map(o => ({ name: o.key.slice(COPIES.length), bytes: o.bytes, at: o.at }))
    .filter(c => isCopy(c.name))
    .sort((a, b) => b.at - a.at);
}
export const openCopy = (r: Dresser, name: string) =>
  isCopy(name) ? r.media.files.open(COPIES + name) : null;
/** Once a night after three, or straight away when there is no copy yet. Keeps seven, and copies from before a restore for 30 days. */
export async function nightly(r: Dresser, now = Date.now()) {
  const { files } = r.media;
  const all = await copies(r);
  const name = `dresser-${stamp(now)}.db`;
  const mine = all.filter(c => c.name.startsWith('dresser-'));
  if (!mine.some(c => c.name === name) && (new Date(now).getHours() >= 3 || !mine.length)) {
    await copyDb(r, name);
    mine.push({ name, bytes: 0, at: now });
  }
  const old = mine
    .sort((a, b) => b.name.localeCompare(a.name))
    .slice(7)
    .map(c => COPIES + c.name);
  if (old.length) {
    await files.remove(old);
  }
  for (const c of all) {
    if (c.name.startsWith('before-restore-') && now - c.at > 30 * DAY) {
      await temp(async d => {
        // pictures only that copy still knew about go with it
        const from = await openCopy(r, c.name);
        const f = join(d, c.name);
        if (from) {
          await pipeline(from.stream, createWriteStream(f));
          const was = new Database(f, { readonly: true });
          try {
            const many = (was.pragma('table_info(media)') as { name: string }[]).some(
              x => x.name === 'user_id',
            );
            const rows = was
              .prepare(`select ${many ? 'user_id' : `'${OWNER}'`} user, id, mime from media`)
              .all() as (MediaRow & { user: string })[];
            const gone = rows.flatMap(m =>
              as(m.user, () => (r.media.row(m.id) ? [] : [r.media.key(m)])),
            );
            if (gone.length) {
              await files.remove(gone);
            }
          } finally {
            was.close();
          }
        }
        await files.remove([COPIES + c.name]);
      });
    }
  }
}
