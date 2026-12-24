// Pictures. Originals are kept as taken (rotated upright, location and camera data removed). Smaller sizes are made on demand and kept. The files are in the storage of storage/storage.ts, what is known about them is in the table.
import { and, eq, inArray, lt } from 'drizzle-orm';
import sharp from 'sharp';
import type { Moving } from '../storage/moving.ts';
import type { Served } from '../storage/serve.ts';
import { gate, home, isAway } from '../storage/storage.ts';
import { media } from './schema.ts';
import { Fail, id, type Store } from './store.ts';
import { me } from './user.ts';

sharp.cache({ memory: 64 });
sharp.concurrency(2);
export interface MediaRow {
  id: string;
  kind: string;
  mime: string;
  w: number;
  h: number;
  bytes: number;
  created: number;
}
export const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const WIDTHS = [160, 320, 480, 640, 960, 1280, 1920];
const gone = () => new Fail(404, 'not_found', 'That picture is gone.');
const cols = {
  id: media.id,
  kind: media.kind,
  mime: media.mime,
  w: media.w,
  h: media.h,
  bytes: media.bytes,
  created: media.created,
};
/** The pictures shown last, in memory. Named by their whole key, so nobody can meet a picture of somebody else. */
export class Near {
  #m = new Map<string, Buffer>();
  #sum = 0;
  max: number;
  constructor(max: number) {
    this.max = max;
  }
  get(k: string) {
    const b = this.#m.get(k);
    if (b) {
      this.#m.delete(k);
      this.#m.set(k, b);
    }
    return b;
  }
  set(k: string, b: Buffer) {
    this.drop(k);
    if (b.length > this.max / 8) {
      return;
    }
    this.#m.set(k, b);
    this.#sum += b.length;
    for (const old of this.#m.keys()) {
      if (this.#sum <= this.max) {
        break;
      }
      this.drop(old);
    }
  }
  drop(k: string) {
    const b = this.#m.get(k);
    if (b) {
      this.#sum -= b.length;
      this.#m.delete(k);
    }
  }
}
export class Media {
  store: Store;
  files: Moving;
  near = new Near((+(process.env.DRESSER_PICTURE_CACHE_MB || 64) || 0) * 2 ** 20);
  #making = new Map<string, Promise<Buffer>>();
  #keeping = new Map<string, Promise<void>>();
  #few = gate(8);
  constructor(store: Store, files: Moving) {
    this.store = store;
    this.files = files;
  }

  /* ---- the table ---- */
  row(id: string) {
    return this.store.db
      .select(cols)
      .from(media)
      .where(and(eq(media.userId, me()), eq(media.id, id)))
      .get() as MediaRow | undefined;
  }
  rows() {
    return this.store.db.select(cols).from(media).where(eq(media.userId, me())).all() as MediaRow[];
  }
  /** Pictures from before a moment, of some kinds or all. */
  old(before: number, kinds?: string[]) {
    return this.store.db
      .select({ id: media.id })
      .from(media)
      .where(
        and(
          eq(media.userId, me()),
          lt(media.created, before),
          kinds ? inArray(media.kind, kinds) : undefined,
        ),
      )
      .all()
      .map(r => r.id);
  }
  add(r: MediaRow) {
    this.store.db
      .insert(media)
      .values({ ...r, userId: me() })
      .run();
  }
  forget(id: string) {
    this.store.db
      .delete(media)
      .where(and(eq(media.userId, me()), eq(media.id, id)))
      .run();
  }

  /* ---- where a file is ---- */
  key(r: Pick<MediaRow, 'id' | 'mime'>) {
    return `${home(me())}media/${r.id}.${EXT[r.mime]}`;
  }
  small(id: string, w: number) {
    return `${home(me())}sized/${id}-${w}.webp`;
  }
  /** Anything that is not a picture: the manual of the washing machine, uploads that wait for a job. */
  file(name: string) {
    return `${home(me())}files/${name}`;
  }

  /** Check, straighten, strip metadata, store. Transparent pictures stay PNG/WebP, the rest become JPEG. `wait`: how long to hold on to it while the bucket is away. */
  async save(
    buf: Buffer,
    kind: string,
    o: { max?: number; wait?: number } = {},
  ): Promise<MediaRow> {
    let meta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>;
    let out: { data: Buffer; info: { width: number; height: number } };
    try {
      meta = await sharp(buf, { limitInputPixels: 80e6 }).metadata();
    } catch {
      throw new Fail(
        415,
        'bad_image',
        'That file is not a picture this app can read. JPEG, PNG and WebP work.',
      );
    }
    if (!['jpeg', 'png', 'webp', 'avif', 'heif', 'gif', 'tiff'].includes(meta.format ?? '')) {
      throw new Fail(
        415,
        'bad_image',
        'That kind of picture is not supported. JPEG, PNG and WebP work.',
      );
    }
    const alpha = meta.hasAlpha && !(await sharp(buf).stats()).isOpaque;
    const img = sharp(buf, { limitInputPixels: 80e6 })
      .rotate()
      .resize({
        width: o.max ?? 4000,
        height: o.max ?? 4000,
        fit: 'inside',
        withoutEnlargement: true,
      });
    try {
      out = await (alpha
        ? img.webp({ quality: 92, alphaQuality: 100 })
        : img.jpeg({ quality: 92, mozjpeg: false, chromaSubsampling: '4:4:4' })
      ).toBuffer({ resolveWithObject: true });
    } catch {
      throw new Fail(
        415,
        'bad_image',
        'That picture is damaged or in a format this server cannot open. Try a JPEG.',
      );
    }
    const r: MediaRow = {
      id: id('m').replace(/[-_]/g, 'x'),
      kind,
      mime: alpha ? 'image/webp' : 'image/jpeg',
      w: out.info.width,
      h: out.info.height,
      bytes: out.data.length,
      created: Date.now(),
    };
    for (const end = Date.now() + (o.wait ?? 0); ; ) {
      try {
        await this.files.put(this.key(r), out.data, r.mime);
        break;
      } catch (e) {
        if (!isAway(e) || Date.now() > end) {
          throw e;
        }
        await new Promise(ok => setTimeout(ok, 10_000));
      }
    }
    this.add(r);
    return r;
  }
  async read(id: string): Promise<Buffer> {
    const r = this.row(id);
    const b = r && (await this.files.get(this.key(r)));
    if (!b) {
      throw gone();
    }
    return b;
  }
  /** A picture for the screen, as large as it is or at least this wide. */
  show(id: string, width?: number): Served {
    const r = this.row(id);
    if (!r) {
      throw gone();
    }
    const w = width && WIDTHS.find(x => x >= width);
    const key = this.key(r);
    if (!w || w >= r.w) {
      return {
        type: r.mime,
        etag: r.id,
        load: async () => ({
          bytes: r.bytes,
          open: async span => {
            const f = await this.files.open(key, span);
            if (!f) {
              throw gone();
            }
            return f.stream;
          },
        }),
      };
    }
    const small = this.small(id, w);
    return {
      type: 'image/webp',
      etag: `${r.id}-${w}`,
      load: async () => {
        const b = await this.#sized(key, small, w);
        return { bytes: b.length, open: async s => (s ? b.subarray(s.from, s.to + 1) : b) };
      },
    };
  }
  /** Made once, however many ask at the same time, and a few at a time: each needs its original in memory. */
  #sized(key: string, small: string, w: number): Promise<Buffer> {
    const had = this.near.get(small);
    if (had) {
      return Promise.resolve(had);
    }
    const on = this.#making.get(small);
    if (on) {
      return on;
    }
    const p = this.#few(async () => {
      let b = this.files.here(key) ? null : await this.files.get(small); // not moved yet: shown without asking a bucket that may be away
      if (!b) {
        const all = await this.files.get(key);
        if (!all) {
          throw gone();
        }
        b = await sharp(all).resize({ width: w }).webp({ quality: 84 }).toBuffer();
        this.#keeping.set(
          small,
          this.files
            .put(small, b, 'image/webp')
            .then(
              () => {},
              () => {} /* made again next time */,
            )
            .finally(() => this.#keeping.delete(small)),
        );
      }
      this.near.set(small, b);
      return b;
    }).finally(() => this.#making.delete(small));
    this.#making.set(small, p);
    return p;
  }
  /** With all its sizes. The files go first: if the bucket is away, the row stays and the next tidying up tries again. */
  async remove(id: string) {
    const r = this.row(id);
    if (!r) {
      return;
    }
    const small = WIDTHS.filter(w => w < r.w).map(w => this.small(id, w));
    // a size that is being made now would otherwise stay behind
    await Promise.allSettled(small.map(k => this.#making.get(k)));
    await Promise.all(small.map(k => this.#keeping.get(k)));
    await this.files.remove([this.key(r), ...small]);
    small.forEach(k => this.near.drop(k));
    this.forget(id);
  }
  async exists(id: string) {
    const r = this.row(id);
    return !!r && !!(await this.files.head(this.key(r)));
  }
}
