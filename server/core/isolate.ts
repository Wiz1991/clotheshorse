// Emails, web pages, PDFs and calendars come from strangers. They are read in a thread of their own with a limit on time and memory, so a crafted one is refused and Dresser itself keeps running.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Fail } from './store.ts';

/** Only plain data goes in and comes out. */
const READERS = {
  order: async (...a: Parameters<typeof import('../modules/imports/orders.ts').readOrder>) =>
    (await import('../modules/imports/orders.ts')).readOrder(...a),
  letter: async (...a: Parameters<typeof import('../modules/imports/orders.ts').forModel>) =>
    (await import('../modules/imports/orders.ts')).forModel(...a),
  page: async (...a: Parameters<typeof import('../modules/imports/product.ts').readPage>) =>
    (await import('../modules/imports/product.ts')).readPage(...a),
  chart: async (...a: Parameters<typeof import('../modules/imports/size-chart.ts').readChart>) =>
    (await import('../modules/imports/size-chart.ts')).readChart(...a),
  calendar: async (
    ...a: Parameters<typeof import('../modules/planning/calendar.ts').readCalendar>
  ) => (await import('../modules/planning/calendar.ts')).readCalendar(...a),
  /** The words of a PDF, page by page. */
  pages: async (b: Uint8Array): Promise<string[]> => {
    const { extractText, getDocumentProxy } = await import('unpdf');
    return ((await extractText(await getDocumentProxy(b), { mergePages: false })).text as string[])
      .slice(0, 600)
      .map(t => t.slice(0, 20_000));
  },
  /** A new PDF with only these pages (counted from 1). */
  cut: async (b: Uint8Array, pages: number[]): Promise<Uint8Array> => {
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const from = await PDFDocument.load(b, { password: '' } as object);
    const to = await PDFDocument.create();
    for (const p of await to.copyPages(
      from,
      pages.map(n => n - 1),
    )) {
      to.addPage(p);
    }
    return to.save();
  },
  pdf: async (b: Uint8Array): Promise<string> => {
    const { extractText } = await import('unpdf');
    return (await extractText(b, { mergePages: true })).text.slice(0, 200_000);
  },
};
type Readers = typeof READERS;
const LIMIT = 20_000;
const LONG = 90_000 /* a manual in ten languages has hundreds of pages */;
const IDLE = 60_000;
const MINE = 'dresser:apart';
let worker: Worker | null = null;
let line: Promise<unknown> = Promise.resolve();
let idle: NodeJS.Timeout | undefined;

/** Runs one reader apart, one at a time. Whatever goes wrong in there becomes an ordinary refusal with the code 'unreadable'. */
export function apart<K extends keyof Readers>(
  what: K,
  ...args: Parameters<Readers[K]>
): Promise<Awaited<ReturnType<Readers[K]>>> {
  const mine = line.then(
    () =>
      new Promise<any>((ok, no) => {
        clearTimeout(idle);
        const w = (worker ??= start());
        const refuse = () => no(new Fail(422, 'unreadable', 'That could not be read.'));
        const drop = () => {
          if (worker === w) {
            worker = null;
          }
          void w.terminate();
        };
        const late = setTimeout(
          () => {
            end();
            drop();
            refuse();
          },
          +(process.env.DRESSER_READ_LIMIT ?? '') ||
            (what === 'pages' || what === 'cut' ? LONG : LIMIT),
        );
        const got = (m: { value?: unknown; failed?: boolean }) => {
          end();
          idle = setTimeout(drop, IDLE).unref();
          m.failed ? refuse() : ok(m.value);
        };
        const broke = () => {
          end();
          drop();
          refuse();
        };
        const end = () => {
          clearTimeout(late);
          w.off('message', got).off('error', broke).off('exit', broke);
        };
        w.on('message', got).on('error', broke).on('exit', broke);
        w.postMessage({ what, args });
      }),
  );
  line = mine.catch(() => {});
  return mine;
}
function start() {
  const w = new Worker(import.meta.filename, {
    workerData: MINE,
    resourceLimits: { maxOldGenerationSizeMb: 768 },
  });
  w.on('error', () => {});
  w.unref();
  return w;
}

if (!isMainThread && workerData === MINE) {
  parentPort!.on('message', async ({ what, args }: { what: keyof Readers; args: unknown[] }) => {
    try {
      parentPort!.postMessage({
        value: await (READERS[what] as (...a: unknown[]) => Promise<unknown>)(...args),
      });
    } catch {
      parentPort!.postMessage({ failed: true });
    }
  });
}
