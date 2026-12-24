// Emails, web pages, PDFs and calendars come from strangers. They are read in a thread of their own with a limit on time and memory, so a crafted one is refused and Dresser itself keeps running.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Fail } from './store.ts';

type Orders = typeof import('../modules/imports/orders.ts');
type Product = typeof import('../modules/imports/product/parse-product.ts');
type SizeChart = typeof import('../modules/imports/size-chart.ts');
type Calendar = typeof import('../modules/planning/calendar.ts');

/** Only plain data goes in and comes out. */
const READERS = {
  order: async (...args: Parameters<Orders['readOrder']>) =>
    (await import('../modules/imports/orders.ts')).readOrder(...args),
  letter: async (...args: Parameters<Orders['forModel']>) =>
    (await import('../modules/imports/orders.ts')).forModel(...args),
  page: async (...args: Parameters<Product['readPage']>) =>
    (await import('../modules/imports/product/parse-product.ts')).readPage(...args),
  chart: async (...args: Parameters<SizeChart['readChart']>) =>
    (await import('../modules/imports/size-chart.ts')).readChart(...args),
  calendar: async (...args: Parameters<Calendar['readCalendar']>) =>
    (await import('../modules/planning/calendar.ts')).readCalendar(...args),
  /** The words of a PDF, page by page. */
  pages: async (pdf: Uint8Array): Promise<string[]> => {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const { text } = await extractText(await getDocumentProxy(pdf), { mergePages: false });
    return text.slice(0, 600).map(page => page.slice(0, 20_000));
  },
  /** A new PDF with only these pages (counted from 1). */
  cut: async (pdf: Uint8Array, pages: number[]): Promise<Uint8Array> => {
    const { PDFDocument } = await import('@cantoo/pdf-lib');
    const from = await PDFDocument.load(pdf, { password: '' } as object);
    const to = await PDFDocument.create();
    const indexes = pages.map(page => page - 1);
    for (const page of await to.copyPages(from, indexes)) {
      to.addPage(page);
    }
    return to.save();
  },
  /** The words of a PDF, all together. */
  pdf: async (pdf: Uint8Array): Promise<string> => {
    const { extractText } = await import('unpdf');
    const { text } = await extractText(pdf, { mergePages: true });
    return text.slice(0, 200_000);
  },
};
type Readers = typeof READERS;
interface Question {
  what: keyof Readers;
  args: unknown[];
}
interface Reply {
  value?: unknown;
  failed?: boolean;
}

const LIMIT = 20_000;
/** A manual in ten languages has hundreds of pages. */
const LIMIT_FOR_MANUALS = 90_000;
const CLOSE_AFTER_IDLE = 60_000;
/** How this file knows, when it runs in a thread, that it is the one started here. */
const MARK = 'dresser:apart';

let worker: Worker | null = null;
let idleTimer: NodeJS.Timeout | undefined;
/** The last question that waits or runs. */
let line: Promise<unknown> = Promise.resolve();

/** Runs one reader apart, one at a time. Whatever goes wrong in there becomes an ordinary refusal with the code 'unreadable'. */
export function apart<K extends keyof Readers>(
  what: K,
  ...args: Parameters<Readers[K]>
): Promise<Awaited<ReturnType<Readers[K]>>> {
  const answer = line.then(() => ask({ what, args }));
  line = answer.catch(() => {});
  return answer as Promise<Awaited<ReturnType<Readers[K]>>>;
}

function ask(question: Question): Promise<unknown> {
  clearTimeout(idleTimer);
  worker ??= startWorker();
  const asked = worker;
  return new Promise((resolve, reject) => {
    const refuse = () => reject(new Fail(422, 'unreadable', 'That could not be read.'));
    const stopListening = () => {
      clearTimeout(tooLate);
      asked.off('message', onReply).off('error', giveUp).off('exit', giveUp);
    };
    const giveUp = () => {
      stopListening();
      close(asked);
      refuse();
    };
    const onReply = (reply: Reply) => {
      stopListening();
      idleTimer = setTimeout(() => close(asked), CLOSE_AFTER_IDLE).unref();
      if (reply.failed) {
        refuse();
      } else {
        resolve(reply.value);
      }
    };
    const tooLate = setTimeout(giveUp, limitFor(question.what));
    asked.on('message', onReply).on('error', giveUp).on('exit', giveUp);
    asked.postMessage(question);
  });
}

function limitFor(what: keyof Readers) {
  const isManual = what === 'pages' || what === 'cut';
  return +(process.env.DRESSER_READ_LIMIT ?? '') || (isManual ? LIMIT_FOR_MANUALS : LIMIT);
}

function startWorker() {
  const started = new Worker(import.meta.filename, {
    workerData: MARK,
    resourceLimits: { maxOldGenerationSizeMb: 768 },
  });
  // without a listener an error in there would end the whole process, also when nothing is being read
  started.on('error', () => {});
  started.unref();
  return started;
}
function close(old: Worker) {
  if (worker === old) {
    worker = null;
  }
  void old.terminate();
}

if (!isMainThread && workerData === MARK) {
  const port = parentPort!;
  port.on('message', async ({ what, args }: Question) => {
    try {
      const read = READERS[what] as (...args: unknown[]) => Promise<unknown>;
      port.postMessage({ value: await read(...args) } satisfies Reply);
    } catch {
      port.postMessage({ failed: true } satisfies Reply);
    }
  });
}
