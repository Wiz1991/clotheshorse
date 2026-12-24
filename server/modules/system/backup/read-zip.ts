// Checks a whole backup before anything is touched: which files are in the zip, what the data says, and every byte of every picture.
import type { Readable } from 'node:stream';
import { crc32 } from 'node:zlib';
import sharp from 'sharp';
import * as yauzl from 'yauzl';
import { isKept } from '../../../../shared/logic.ts';
import { FILE_ENDINGS } from '../../../core/media.ts';
import { Fail } from '../../../core/store.ts';
import { CSV_FILE, DATA_FILE, LIMITS, MB, PICTURES_FOLDER, README_FILE } from './common.ts';
import { type Backup, backupFormat } from './format.ts';

const PICTURE_FILE = /^pictures\/(m[\w-]{6,40})\.(jpg|png|webp)$/;
/** Left behind when a Mac packs a zip again. */
const PACKING_LEFTOVERS = /^__MACOSX\/|(^|\/)\.DS_Store$/;
/** How many times smaller a file may get in a zip. Pictures hardly shrink and our own text stays under 60 to 1; anything beyond is made to fill the disk. */
const MOST_SHRINKING = { picture: 10, text: 200 };
const MOST_PIXELS = 80e6;

/** How a part of the data is called in a message. */
const CALLED: Record<string, string> = {
  item: 'clothes',
  plan: 'plans',
  outfit: 'outfits',
  trip: 'trips',
  log: 'wear history',
  media: 'pictures',
  settings: 'settings',
};

const refusal = (reason: string, code = 'bad_backup') =>
  new Fail(400, code, reason + ' Nothing was changed.');

export interface BackupFiles {
  data: yauzl.Entry;
  /** By the id of the picture. */
  pictures: Map<string, yauzl.Entry>;
  /** Of all files, unpacked. */
  bytes: number;
}

export async function openZip(path: string): Promise<yauzl.ZipFile> {
  try {
    return await yauzl.openPromise(path, {
      lazyEntries: true,
      autoClose: false,
      validateEntrySizes: true,
      strictFileNames: true,
    });
  } catch {
    throw refusal('That file is not a zip, or it did not arrive whole.');
  }
}

/** Reads one entry, stopping as soon as it is larger than it said or its checksum is wrong. */
export async function readEntry(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<Buffer> {
  let bytes = 0;
  let checksum = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of (await zip.openReadStreamPromise(entry)) as Readable) {
    bytes += chunk.length;
    checksum = crc32(chunk, checksum);
    if (bytes > entry.uncompressedSize) {
      throw new Error('longer than declared');
    }
    chunks.push(chunk);
  }
  if (bytes !== entry.uncompressedSize || checksum >>> 0 !== entry.crc32 >>> 0) {
    throw refusal(`${entry.fileName} in this backup is damaged.`);
  }
  return Buffer.concat(chunks);
}

/** Does the work, and gives every failure that is not in our own words this reason. */
async function orRefuse<T>(reason: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    throw error instanceof Fail ? error : refusal(reason);
  }
}

/* ---------- which files there are ---------- */
export async function listFiles(zip: yauzl.ZipFile): Promise<BackupFiles> {
  if (zip.entryCount > LIMITS.entries) {
    throw refusal('This zip holds far more files than a Dresser backup does.');
  }
  const pictures = new Map<string, yauzl.Entry>();
  let data: yauzl.Entry | undefined;
  let bytes = 0;
  await orRefuse('This zip is damaged or was changed by something else.', async () => {
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName;
      if (PACKING_LEFTOVERS.test(name) || name === PICTURES_FOLDER) {
        continue;
      }
      const picture = PICTURE_FILE.exec(name)?.[1];
      checkEntry(entry, picture !== undefined);
      bytes += entry.uncompressedSize;
      if (bytes > LIMITS.zip) {
        throw refusal('This backup is larger than this server accepts.');
      }
      if (name === DATA_FILE) {
        if (data) {
          throw refusal('This zip holds two sets of data.');
        }
        data = entry;
      } else if (picture) {
        if (pictures.has(picture)) {
          throw refusal('This zip holds the same picture twice.');
        }
        pictures.set(picture, entry);
      }
    }
  });
  if (!data) {
    throw refusal('There is no dresser.json in this zip, so it is not a Dresser backup.');
  }
  return { data, pictures, bytes };
}

function checkEntry(entry: yauzl.Entry, isPicture: boolean) {
  const most = isPicture ? LIMITS.picture : mostBytesOf(entry.fileName);
  if (!most) {
    throw refusal('This zip holds files that Dresser did not put there.');
  }
  if (entry.isEncrypted()) {
    throw refusal('This zip is locked with a password. Unlock it first.');
  }
  const { uncompressedSize, compressedSize } = entry;
  const shrinking = isPicture ? MOST_SHRINKING.picture : MOST_SHRINKING.text;
  const isMadeToGrow = uncompressedSize > MB && uncompressedSize > compressedSize * shrinking;
  if (uncompressedSize > most || isMadeToGrow) {
    throw refusal('A file in this zip is far too large.');
  }
}

/** 0 for a file that does not belong here. */
function mostBytesOf(name: string): number {
  if (name === DATA_FILE) {
    return LIMITS.json;
  }
  return name === CSV_FILE || name === README_FILE ? LIMITS.csv : 0;
}

/* ---------- what the data says ---------- */
interface RawBackup {
  version?: unknown;
  docs?: Record<string, unknown>;
}

export async function readData(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<Backup> {
  const raw = await orRefuse(
    'The data in this backup cannot be read.',
    async (): Promise<RawBackup | null> =>
      JSON.parse((await readEntry(zip, entry)).toString('utf8')),
  );
  if (typeof raw?.version === 'number' && raw.version > 1) {
    throw refusal(
      'This backup was made by a newer version of Dresser. Update this server first.',
      'newer',
    );
  }
  leaveOutUnkept(raw?.docs);
  const checked = backupFormat.safeParse(raw);
  if (!checked.success) {
    const [first, second] = checked.error.issues[0].path;
    const part = CALLED[String(first === 'docs' ? second : first)] ?? 'data';
    throw refusal(`The ${part} in this backup do not look right.`);
  }
  return checked.data;
}

/** Socks and underwear of an earlier version. */
function leaveOutUnkept(records: RawBackup['docs']) {
  if (!records || typeof records !== 'object') {
    return;
  }
  for (const kind of ['item', 'draft', 'deal']) {
    const list = records[kind];
    if (Array.isArray(list)) {
      records[kind] = list.filter(record => isKept(kind === 'item' ? record : record?.item));
    }
  }
}

/* ---------- the pictures ---------- */
/** Every picture that the data mentions is there and whole, and there are no others. */
export async function checkPictures(
  zip: yauzl.ZipFile,
  media: Backup['media'],
  pictures: BackupFiles['pictures'],
) {
  const checked = new Set<string>();
  for (const row of media) {
    const entry = pictures.get(row.id);
    const isTheRightOne =
      entry &&
      !checked.has(row.id) &&
      entry.fileName.endsWith('.' + FILE_ENDINGS[row.mime]) &&
      entry.uncompressedSize === row.bytes;
    if (!isTheRightOne) {
      throw refusal('A picture is missing from this backup, or is not the one it should be.');
    }
    checked.add(row.id);
    const reason = 'A picture in this backup is damaged.';
    const mime = await orRefuse(reason, async () => mimeOf(await readEntry(zip, entry)));
    if (mime !== row.mime) {
      throw refusal(reason);
    }
  }
  if (pictures.size !== checked.size) {
    throw refusal('This zip holds pictures that its data does not mention.');
  }
}

const mimeOf = async (picture: Buffer) => {
  const { format } = await sharp(picture, { limitInputPixels: MOST_PIXELS }).metadata();
  return `image/${format}`;
};
