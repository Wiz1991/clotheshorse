// Pictures. Originals are kept as taken (rotated upright, location and camera data removed). Smaller sizes are made on demand and kept. The files are in the storage of storage/storage.ts, what is known about them is in the table.
import { and, eq, inArray, lt } from 'drizzle-orm';
import { LRUCache } from 'lru-cache';
import pLimit from 'p-limit';
import sharp from 'sharp';
import type { Moving } from '../storage/moving.ts';
import type { Served } from '../storage/serve.ts';
import { home, isAway } from '../storage/storage.ts';
import { type PreparedPicture, preparePicture } from './prepare-picture.ts';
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
export const FILE_ENDINGS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const WIDTHS = [160, 320, 480, 640, 960, 1280, 1920];
const TILE = 'tile-';
const MAX_SIDE = 4000;
const TRY_AGAIN_AFTER = 10_000;
const MB = 2 ** 20;

/** Makes a picture this wide from the original. */
type Resize = (original: Buffer, width: number) => Promise<Buffer>;
const makeSmaller: Resize = (original, width) =>
  sharp(original).resize({ width }).webp({ quality: 84 }).toBuffer();

const COLUMNS = {
  id: media.id,
  kind: media.kind,
  mime: media.mime,
  w: media.w,
  h: media.h,
  bytes: media.bytes,
  created: media.created,
};
const gone = () => new Fail(404, 'not_found', 'That picture is gone.');
const ignore = () => {};
/** The pictures shown last, by their whole key. 0 megabytes, or anything that is not a number, keeps nothing in memory. */
function pictureCache() {
  const maxSize = Math.floor((Number(process.env.DRESSER_PICTURE_CACHE_MB || 64) || 0) * MB);
  return new LRUCache<string, Buffer>({
    maxSize: Math.max(1, maxSize),
    // one large picture must not push out all the others
    maxEntrySize: Math.max(1, Math.floor(maxSize / 8)),
    sizeCalculation: picture => picture.length,
  });
}

export class Media {
  store: Store;
  files: Moving;
  #cache = pictureCache();
  /** Sizes that are being made now, and those that are being stored now, by their key. */
  #making = new Map<string, Promise<Buffer>>();
  #storing = new Map<string, Promise<void>>();
  #aFewAtOnce = pLimit(8);
  constructor(store: Store, files: Moving) {
    this.store = store;
    this.files = files;
  }

  /* ---- the table ---- */
  row(id: string): MediaRow | undefined {
    return this.store.db
      .select(COLUMNS)
      .from(media)
      .where(and(eq(media.userId, me()), eq(media.id, id)))
      .get();
  }
  rows(): MediaRow[] {
    return this.store.db.select(COLUMNS).from(media).where(eq(media.userId, me())).all();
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
      .map(row => row.id);
  }
  add(row: MediaRow) {
    this.store.db
      .insert(media)
      .values({ ...row, userId: me() })
      .run();
  }
  forget(id: string) {
    this.store.db
      .delete(media)
      .where(and(eq(media.userId, me()), eq(media.id, id)))
      .run();
  }

  /* ---- where a file is ---- */
  key(row: Pick<MediaRow, 'id' | 'mime'>) {
    return `${home(me())}media/${row.id}.${FILE_ENDINGS[row.mime]}`;
  }
  /** `look`: what is different about it besides the size. */
  #sizeKey(id: string, width: number, look = '') {
    return `${home(me())}sized/${id}-${look}${width}.webp`;
  }
  /** Anything that is not a picture: the manual of the washing machine, uploads that wait for a job. */
  file(name: string) {
    return `${home(me())}files/${name}`;
  }

  /* ---- keeping one ---- */
  /** `wait`: how long to hold on to it while the bucket is away. */
  async save(
    input: Buffer,
    kind: string,
    options: { max?: number; wait?: number } = {},
  ): Promise<MediaRow> {
    const picture = await preparePicture(input, options.max ?? MAX_SIDE);
    const row: MediaRow = {
      id: id('m').replace(/[-_]/g, 'x'),
      kind,
      mime: picture.mime,
      w: picture.width,
      h: picture.height,
      bytes: picture.data.length,
      created: Date.now(),
    };
    await this.#putPatiently(this.key(row), picture, options.wait ?? 0);
    this.add(row);
    return row;
  }
  async #putPatiently(key: string, picture: PreparedPicture, wait: number) {
    const end = Date.now() + wait;
    while (true) {
      try {
        await this.files.put(key, picture.data, picture.mime);
        return;
      } catch (error) {
        if (!isAway(error) || Date.now() > end) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, TRY_AGAIN_AFTER));
      }
    }
  }

  /* ---- looking at one ---- */
  async read(id: string): Promise<Buffer> {
    const row = this.row(id);
    const picture = row && (await this.files.get(this.key(row)));
    if (!picture) {
      throw gone();
    }
    return picture;
  }
  async exists(id: string) {
    const row = this.row(id);
    return !!row && !!(await this.files.head(this.key(row)));
  }
  /** A picture for the screen, as large as it is or at least this wide. */
  show(id: string, width?: number): Served {
    const row = this.row(id);
    if (!row) {
      throw gone();
    }
    const enough = width && WIDTHS.find(each => each >= width);
    return enough && enough < row.w ? this.#showSmaller(row, enough) : this.#showOriginal(row);
  }
  /** A picture framed for a product box by `frame`, at least this wide. */
  showTile(id: string, width: number, frame: Resize): Served {
    const row = this.row(id);
    if (!row) {
      throw gone();
    }
    const enough = WIDTHS.find(each => each >= width) ?? WIDTHS.at(-1)!;
    return this.#showSmaller(row, enough, TILE, frame);
  }
  #showOriginal(row: MediaRow): Served {
    // worked out now: later nobody may be signed in any more
    const key = this.key(row);
    return {
      type: row.mime,
      etag: row.id,
      load: async () => ({
        bytes: row.bytes,
        open: async span => {
          const file = await this.files.open(key, span);
          if (!file) {
            throw gone();
          }
          return file.stream;
        },
      }),
    };
  }
  #showSmaller(row: MediaRow, width: number, look = '', resize = makeSmaller): Served {
    const key = this.key(row);
    const sizeKey = this.#sizeKey(row.id, width, look);
    return {
      type: 'image/webp',
      etag: `${row.id}-${look}${width}`,
      load: async () => {
        const picture = await this.#sized(key, sizeKey, width, resize);
        return {
          bytes: picture.length,
          open: async span => (span ? picture.subarray(span.from, span.to + 1) : picture),
        };
      },
    };
  }

  /** Made once, however many ask at the same time, and a few at a time: each needs its original in memory. */
  #sized(key: string, sizeKey: string, width: number, resize: Resize): Promise<Buffer> {
    const cached = this.#cache.get(sizeKey);
    if (cached) {
      return Promise.resolve(cached);
    }
    const alreadyMaking = this.#making.get(sizeKey);
    if (alreadyMaking) {
      return alreadyMaking;
    }
    const making = this.#aFewAtOnce(async () => {
      const picture =
        (await this.#storedSize(key, sizeKey)) ??
        (await this.#makeSize(key, sizeKey, width, resize));
      this.#cache.set(sizeKey, picture);
      return picture;
    }).finally(() => this.#making.delete(sizeKey));
    this.#making.set(sizeKey, making);
    return making;
  }
  async #storedSize(key: string, sizeKey: string) {
    // not moved yet: shown without asking a bucket that may be away
    return this.files.isWaiting(key) ? null : this.files.get(sizeKey);
  }
  async #makeSize(key: string, sizeKey: string, width: number, resize: Resize) {
    const original = await this.files.get(key);
    if (!original) {
      throw gone();
    }
    const picture = await resize(original, width);
    // nobody waits for this, and when it fails the size is made again next time
    const storing = this.files
      .put(sizeKey, picture, 'image/webp')
      .then(ignore, ignore)
      .finally(() => this.#storing.delete(sizeKey));
    this.#storing.set(sizeKey, storing);
    return picture;
  }

  /** With all its sizes. The files go first: if the bucket is away, the row stays and the next tidying up tries again. */
  async remove(id: string) {
    const row = this.row(id);
    if (!row) {
      return;
    }
    const sizeKeys = [
      ...WIDTHS.filter(width => width < row.w).map(width => this.#sizeKey(id, width)),
      ...WIDTHS.map(width => this.#sizeKey(id, width, TILE)),
    ];
    // a size that is being made now would otherwise stay behind
    await Promise.allSettled(sizeKeys.map(key => this.#making.get(key)));
    await Promise.all(sizeKeys.map(key => this.#storing.get(key)));
    await this.files.remove([this.key(row), ...sizeKeys]);
    for (const key of sizeKeys) {
      this.#cache.delete(key);
    }
    this.forget(id);
  }
}
