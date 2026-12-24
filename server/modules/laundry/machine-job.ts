// Setting up a machine in the background: its manual is found and read, and its programmes are put on file.
import type { Dresser } from '../../core/context.ts';
import { apart } from '../../core/isolate.ts';
import { Fail } from '../../core/store.ts';
import { machine, manualFile, manualNew, patchMachine, type Which } from './machine.ts';
import { fetchManual, names } from './manual-finder/fetch-manual.ts';
import { findManuals } from './manual-finder/manual-finder.agent.ts';
import { readManual } from './manual-reader/manual-reader.agent.ts';
import { same } from './manual-reader/settle-readings.ts';

export interface Work {
  at: number;
  of?: Which /** find: search the web. url: this address. file: the PDF that was sent. photos: pictures of pages. */;
  from: 'find' | 'url' | 'file' | 'photos';
  url?: string;
  title?: string;
  media?: string[];
}
export async function runMachine(r: Dresser, w: Work) {
  const of = w.of ?? 'machine';
  const m = machine(r, of);
  if (!m || m.at !== w.at) {
    return;
  }
  const step = (t: string) => {
    if (machine(r, of)?.at === w.at) {
      patchMachine(r, of, { step: t });
    }
  };
  let pdf: Buffer | undefined;
  let url: string | undefined;
  let title = w.title ?? `${m.brand} ${m.model}`.trim();
  let other = false;
  let photos: Buffer[] | undefined;
  if (w.from === 'find') {
    step('Looking for the manual');
    const { manuals: found, models } = await findManuals(r, m.brand, m.model, of);
    patchMachine(r, of, {
      found: models.length ? [] : found,
      models: models.length ? models : undefined,
    });
    if (models.length) {
      throw new Fail(409, 'series', `${m.model} is a series. Which one is yours?`);
    }
    let why = '';
    for (const f of found.slice(0, 5)) {
      step('Downloading the manual');
      try {
        const x = await fetchManual(f.url, m.model);
        const n = names(await apart('pages', new Uint8Array(x.pdf)), m.model);
        if (n === 'no' || (n === 'unknown' && !f.exact)) {
          why = 'other';
          continue;
        }
        pdf = x.pdf;
        url = x.url;
        title = f.title;
        break;
      } catch (e) {
        if (!(e instanceof Fail)) {
          throw e;
        }
        why ||= e.code;
      }
    }
    if (!pdf) {
      throw new Fail(
        404,
        'no_manual',
        !found.length
          ? 'No manual found'
          : why === 'other'
            ? 'No manual for exactly this model'
            : 'The manual could not be downloaded',
      );
    }
  } else if (w.from === 'url') {
    step('Downloading the manual');
    const x = await fetchManual(w.url!, m.model);
    pdf = x.pdf;
    url = x.url;
  } else if (w.from === 'file') {
    pdf = (await r.media.files.get(manualNew(r, of))) ?? undefined;
    if (!pdf) {
      throw new Fail(404, 'no_manual', 'The manual is gone. Send it again');
    }
  } else {
    photos = await Promise.all((w.media ?? []).map(i => r.media.read(i)));
  }
  if (pdf && w.from !== 'find') {
    const n = names(await apart('pages', new Uint8Array(pdf)), m.model);
    other = n === 'no';
  }
  step('Reading');
  const { count, ...got } = await readManual(
    r,
    { pdf, photos, brand: m.brand, model: m.model, of },
    step,
  );
  if (machine(r, of)?.at !== w.at) {
    return;
  }
  const kept =
    !!pdf &&
    (await r.media.files.put(manualFile(r, of), pdf).then(
      () => true,
      e => {
        r.log.error(e);
        return false;
      },
    )); // what was read and paid for counts, also when the PDF cannot be kept
  // programmes the person typed in stay
  const mine = (machine(r, of)?.programmes ?? []).filter(
    p => p.by === 'you' && !got.programmes.some(q => same(q.name) === same(p.name)),
  );
  patchMachine(r, of, {
    ...got,
    kg: got.kg ?? m.kg,
    sample: undefined,
    programmes: [...got.programmes, ...mine],
    manual: {
      title,
      ...(url && { url }),
      ...(count && { pages: count }),
      ...(kept && { file: true }),
      ...(other && { other: true }),
      at: Date.now(),
    },
    state: 'ready',
    step: undefined,
    error: undefined,
    found: undefined,
  });
}
