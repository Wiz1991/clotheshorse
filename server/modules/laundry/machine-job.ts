// Setting up a machine in the background: its manual is found and read, and its programmes are put on file.
import type { Machine } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { Fail } from '../../core/store.ts';
import { machine, manualFile, manualNew, patchMachine, type Which } from './machine.ts';
import { fetchManual, names } from './manual-finder/fetch-manual.ts';
import { findManuals } from './manual-finder/manual-finder.agent.ts';
import { readManual } from './manual-reader/manual-reader.agent.ts';
import { same } from './manual-reader/settle-readings.ts';

export interface ReadingJob {
  /** The same as on the machine for as long as this is the reading it waits for. */
  at: number;
  of?: Which;
  /** find: search the web. url: this address. file: the PDF that was sent. photos: pictures of pages. */
  from: 'find' | 'url' | 'file' | 'photos';
  url?: string;
  title?: string;
  media?: string[];
}
/** Everything the steps of one reading need. */
interface Reading {
  dresser: Dresser;
  job: ReadingJob;
  which: Which;
  machine: Machine;
  /** Says on the screen what is being done. */
  step: (text: string) => void;
}
interface Manual {
  pdf?: Buffer;
  photos?: Buffer[];
  /** Where it was found. */
  url?: string;
  title: string;
  /** It names other models than this one. */
  isOther?: boolean;
}

export async function setUpMachine(dresser: Dresser, job: ReadingJob) {
  const which = job.of ?? 'machine';
  const isCurrent = () => machine(dresser, which)?.at === job.at;
  const before = machine(dresser, which);
  if (!before || !isCurrent()) {
    return;
  }
  const step = (text: string) => {
    if (isCurrent()) {
      patchMachine(dresser, which, { step: text });
    }
  };
  const reading: Reading = { dresser, job, which, machine: before, step };
  const manual = await getManual(reading);
  step('Reading');
  const { pdf, photos } = manual;
  const { brand, model } = before;
  const { count: pages, ...read } = await readManual(
    dresser,
    { pdf, photos, brand, model, of: which },
    step,
  );
  if (!isCurrent()) {
    return;
  }
  const isKept = !!pdf && (await keepManual(dresser, which, pdf));
  patchMachine(dresser, which, {
    ...read,
    kg: read.kg ?? before.kg,
    sample: undefined,
    programmes: [...read.programmes, ...typedIn(machine(dresser, which), read.programmes)],
    manual: {
      title: manual.title,
      ...(manual.url && { url: manual.url }),
      ...(pages && { pages }),
      ...(isKept && { file: true }),
      ...(manual.isOther && { other: true }),
      at: Date.now(),
    },
    state: 'ready',
    step: undefined,
    error: undefined,
    found: undefined,
  });
}
/** What was read and paid for counts, also when the PDF cannot be kept. */
async function keepManual(dresser: Dresser, which: Which, pdf: Buffer): Promise<boolean> {
  try {
    await dresser.media.files.put(manualFile(dresser, which), pdf);
    return true;
  } catch (error) {
    dresser.log.error(error);
    return false;
  }
}
/** Programmes the person typed in stay, unless the manual has them too. */
const typedIn = (now: Machine | null, read: Machine['programmes']) =>
  (now?.programmes ?? []).filter(
    programme =>
      programme.by === 'you' && !read.some(({ name }) => same(name) === same(programme.name)),
  );

/* ---------- getting the manual ---------- */
async function getManual(reading: Reading): Promise<Manual> {
  const { dresser, job, which, machine: known, step } = reading;
  const title = job.title ?? `${known.brand} ${known.model}`.trim();
  if (job.from === 'find') {
    return findManual(reading);
  }
  if (job.from === 'photos') {
    const photos = await Promise.all((job.media ?? []).map(id => dresser.media.read(id)));
    return { photos, title };
  }
  if (job.from === 'url') {
    step('Downloading the manual');
    const { pdf, url } = await fetchManual(job.url!, known.model);
    return { pdf, url, title, isOther: (await namesModel(pdf, known.model)) === 'no' };
  }
  const pdf = await dresser.media.files.get(manualNew(dresser, which));
  if (!pdf) {
    throw new Fail(404, 'no_manual', 'The manual is gone. Send it again');
  }
  return { pdf, title, isOther: (await namesModel(pdf, known.model)) === 'no' };
}
/** Whether the manual is for this model. */
const namesModel = async (pdf: Buffer, model: string) =>
  names(await apart('pages', new Uint8Array(pdf)), model);

async function findManual({ dresser, which, machine: known, step }: Reading): Promise<Manual> {
  step('Looking for the manual');
  const { manuals, models } = await findManuals(dresser, known.brand, known.model, which);
  patchMachine(dresser, which, {
    found: models.length ? [] : manuals,
    models: models.length ? models : undefined,
  });
  if (models.length) {
    throw new Fail(409, 'series', `${known.model} is a series. Which one is yours?`);
  }
  let problem = '';
  for (const found of manuals.slice(0, 5)) {
    step('Downloading the manual');
    try {
      const { pdf, url } = await fetchManual(found.url, known.model);
      const answer = await namesModel(pdf, known.model);
      if (answer === 'no' || (answer === 'unknown' && !found.exact)) {
        problem = 'other';
        continue;
      }
      return { pdf, url, title: found.title };
    } catch (error) {
      if (!(error instanceof Fail)) {
        throw error;
      }
      problem ||= error.code;
    }
  }
  throw new Fail(404, 'no_manual', whyNone(manuals.length, problem));
}
function whyNone(found: number, problem: string): string {
  if (!found) {
    return 'No manual found';
  }
  return problem === 'other'
    ? 'No manual for exactly this model'
    : 'The manual could not be downloaded';
}
