// One zip holds everything of one person: the facts, a spreadsheet, and every picture.
// Pictures go straight from the storage into the zip, a few in memory at a time.

import { type Readable, Transform } from 'node:stream';
import { ZipArchive } from 'archiver';
import { eq } from 'drizzle-orm';
import { TYPES } from '../../../../shared/logic.ts';
import { dayKey } from '../../../../shared/time.ts';
import type { Settings } from '../../../../shared/types.ts';
import { type Item } from '../../../../shared/types.ts';
import type { Dresser } from '../../../core/context.ts';
import { FILE_ENDINGS, type MediaRow } from '../../../core/media.ts';
import { seen } from '../../../core/schema.ts';
import { keptBoard } from '../../../core/store/kept-board.ts';
import type { Store } from '../../../core/store.ts';
import { me } from '../../../core/user.ts';
import { home } from '../../../storage/storage.ts';
import { listMemories } from '../../assistant/memory.ts';
import { FORGOTTEN } from '../../shop/finds/lessons.ts';
import { STYLE } from '../../shop/finds/style-from-pictures.ts';
import { CSV_FILE, DATA_FILE, MB, PICTURES_FOLDER, README_FILE } from './common.ts';
import { KINDS } from './records.ts';

// The clothes as a spreadsheet.

const BYTE_ORDER_MARK = '\ufeff';

const COLUMNS: [title: string, value: (item: Item) => unknown][] = [
  ['Name', item => item.name],
  ['Type', item => TYPES[item.type]?.label ?? item.type],
  ['Brand', item => item.brand],
  ['Colour', item => item.colour],
  ['Size', item => item.size],
  ['Material', item => item.comp.map(({ pct, fibre }) => `${pct}% ${fibre}`).join(', ')],
  ['Price', item => item.price],
  ['Currency', item => (item.price === undefined ? '' : item.currency)],
  ['Shop', item => item.store],
  ['Bought', item => item.bought && dayKey(item.bought)],
  ['Times worn', item => item.total],
  ['Last worn', item => item.last && dayKey(item.last)],
  ['Status', item => item.status],
  ['Tags', item => item.tags.join(', ')],
  ['Product code', item => item.code],
  ['Link', item => item.url],
  ['Notes', item => item.notes],
];

function cell(value: unknown): string {
  const text = asPlainText(value === undefined || value === null ? '' : String(value));
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** A leading = + - @ would run as a formula in a spreadsheet; a quote in front keeps it text. */
function asPlainText(text: string): string {
  const isFormula = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text);
  return isFormula ? "'" + text : text;
}

export function csv(items: Item[]): string {
  const titles = COLUMNS.map(([title]) => title);
  const rows = items.map(item => COLUMNS.map(([, value]) => value(item)));
  const lines = [titles, ...rows].map(row => row.map(cell).join(','));
  return BYTE_ORDER_MARK + lines.join('\r\n') + '\r\n';
}

const README = `This is a Komoda backup. Restore it from Settings, Data.
dresser.json holds every fact, items.csv opens in a spreadsheet, pictures/ holds the originals.
Keys, passwords and private addresses are not included.
`;
/** How much may be inside the zip library, and how many pictures are fetched ahead of it. */
const MOST_INSIDE = 8 * MB;
const FETCHED_AHEAD = 3;

type Files = Dresser['media']['files'];
interface PictureFile {
  key: string;
  bytes: number;
  name: string;
}

export async function exportZip(dresser: Dresser): Promise<{ zip: Readable; name: string }> {
  const { store, media } = dresser;
  const stored = await media.files.list(home(me()) + 'media/');
  const bytesOf = new Map(stored.map(file => [file.key, file.bytes]));
  const rows = media.rows().filter(row => bytesOf.get(media.key(row)) === row.bytes);
  const texts: TextFile[] = [
    [DATA_FILE, JSON.stringify(factsOf(dresser, rows))],
    [CSV_FILE, csv(store.all('item'))],
    [README_FILE, README],
  ];
  const pictures = rows.map(row => ({
    key: media.key(row),
    bytes: row.bytes,
    name: `${PICTURES_FOLDER}${row.id}.${FILE_ENDINGS[row.mime]}`,
  }));
  return { zip: streamZip(texts, pictures, media.files), name: `dresser-${dayKey()}.zip` };
}

/* ---------- the facts ---------- */
function factsOf(dresser: Dresser, media: MediaRow[]) {
  const { store } = dresser;
  // private addresses (calendar, ntfy topic) work like passwords, so they never leave the server
  const {
    calendars: _calendars,
    ntfy: _ntfy,
    ...settings
  } = store.kv<Partial<Settings>>('settings') ?? {};
  return {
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
    board: keptBoard(store),
    memories: listMemories(dresser),
    docs: finishedRecords(store),
    log: store.log(0),
    media,
    seen: seenBy(store),
  };
}

/** Everything but what is still being made. */
function finishedRecords(store: Store) {
  const isUnfinished = (record: object) => 'state' in record && record.state === 'working';
  const unfinishedTryOns = new Set(
    store
      .all('tryon')
      .filter(isUnfinished)
      .map(tryOn => tryOn.id),
  );
  const records: Record<string, object[]> = {};
  for (const kind of KINDS) {
    records[kind] = (store.all(kind) as object[]).filter(record => !isUnfinished(record));
  }
  // a find whose picture is not ready yet gets one after the restore
  records.deal = (records.deal as { tryon?: string }[]).map(find =>
    find.tryon && unfinishedTryOns.has(find.tryon) ? { ...find, tryon: undefined } : find,
  );
  return records;
}

const seenBy = ({ db }: Store) =>
  db
    .select({ key: seen.key, at: seen.at })
    .from(seen)
    .where(eq(seen.userId, me()))
    .all()
    .map(({ key, at }) => [key, at]);

/* ---------- the zip ---------- */
type TextFile = [name: string, content: string];

/** The library takes whatever it is given and keeps it in memory. So the next picture is only fetched when most of what went in has come out at the other end. */
function streamZip(texts: TextFile[], pictures: PictureFile[], files: Files): Readable {
  const zip = new ZipArchive({ zlib: { level: 6 } });
  let bytesIn = 0;
  let bytesOut = 0;
  let wake = () => {};
  const out = new Transform({
    transform(chunk: Buffer, _encoding, next) {
      bytesOut += chunk.length;
      wake();
      next(null, chunk);
    },
  });
  const fail = (error: unknown) => {
    out.destroy(error as Error);
  };
  // a picture that vanished half way would make an incomplete backup look complete
  zip.on('warning', fail);
  zip.on('error', fail);
  out.on('close', () => {
    zip.destroy();
    wake();
  });
  zip.pipe(out);

  const roomInside = async () => {
    while (bytesIn - bytesOut > MOST_INSIDE && !out.destroyed) {
      await new Promise<void>(resolve => {
        wake = resolve;
      });
    }
  };
  const fill = async () => {
    for (const [name, content] of texts) {
      zip.append(content, { name });
    }
    const nextPicture = fetchAhead(pictures, files);
    for (const { name, bytes } of pictures) {
      await roomInside();
      if (out.destroyed) {
        return;
      }
      const picture = await nextPicture();
      if (picture?.length !== bytes) {
        throw new Error(`${name} is gone`);
      }
      bytesIn += picture.length;
      // pictures hardly shrink, so they go in as they are. The types of the library do not know `store`
      const options = { name, store: true };
      zip.append(picture, options);
    }
    await zip.finalize();
  };
  void fill().catch(fail);
  return out;
}

/** Gives one picture after the other, with the next ones already on their way. */
function fetchAhead(pictures: PictureFile[], files: Files) {
  const onTheirWay: Promise<Buffer | null>[] = [];
  let fetched = 0;
  return () => {
    while (onTheirWay.length < FETCHED_AHEAD && fetched < pictures.length) {
      const picture = files.get(pictures[fetched++].key);
      // whoever waits for it hears about the failure
      picture.catch(() => {});
      onTheirWay.push(picture);
    }
    return onTheirWay.shift()!;
  };
}
