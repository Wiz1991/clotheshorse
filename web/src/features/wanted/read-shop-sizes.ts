// Asking the server what a product page or a size chart says.
import type { GarmentFit, GarmentType, ShopPage, State } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { canCheckFit, parseSizes, pickSizes, type Sized } from '../../lib/fitcheck/index.ts';
import { completeLink } from '../../lib/shop-link.ts';
import { type CheckDraft, findUsualSize } from './check-draft.ts';

interface ChartAnswer {
  fit?: GarmentFit;
  note?: string;
  type?: GarmentType;
  name?: string;
  sizes?: string[];
  about?: ShopPage;
}
type Source = { url: string } | { text: string };
type Question = Source & { type?: GarmentType; size?: string };

async function askForSizes(question: Question, signal: AbortSignal): Promise<ChartAnswer> {
  const answer = await api<{ data?: ChartAnswer }>('POST', '/api/fit/sizechart', question, signal);
  return answer.data ?? {};
}

/** What is it? Only then is there a type to read the chart for. */
async function readProductPage(url: string, state: State, signal: AbortSignal) {
  const answer = await askForSizes({ url }, signal);
  const type = answer.type && canCheckFit({ type: answer.type }) ? answer.type : undefined;
  const sizes = answer.sizes ?? [];
  const change = {
    page: { url, type, sizes, note: answer.note, about: answer.about },
    name: answer.name ?? '',
    typedFits: {},
    ...(type && { type, sizes: pickSizes(findUsualSize(state, type), sizes).join(', ') }),
  } satisfies Partial<CheckDraft>;
  return { change, isOtherThing: !!answer.type && !type };
}

/** The measurements of each size, one question at a time. */
async function readSizeFits(
  source: Source,
  { type, sizes }: { type: GarmentType; sizes: string[] },
  { signal, onStart }: { signal: AbortSignal; onStart: (size: string) => void },
): Promise<Sized[]> {
  const read: Sized[] = [];
  for (const size of sizes) {
    onStart(size);
    const answer = await askForSizes({ ...source, type, size }, signal);
    const known = Object.entries(answer.fit ?? {}).filter(([, length]) => length);
    read.push({
      size,
      note: answer.note,
      ...(known.length && { fit: Object.fromEntries(known) as GarmentFit }),
    });
  }
  return read;
}

interface ReadOptions {
  state: State;
  signal: AbortSignal;
  /** What is being read right now. */
  onProgress: (text: string) => void;
  /** What the page says about the product, as soon as it is known. */
  onChange: (changes: Partial<CheckDraft>) => void;
}

/** Reads the page or the chart for every size asked for. Gives back what is missing, as a sentence, when that stops it. */
export async function readDraft(
  begin: CheckDraft,
  { state, signal, onProgress, onChange }: ReadOptions,
): Promise<Sized[] | string> {
  const isLink = begin.mode === 'link';
  const url = completeLink(begin.url);
  let draft = begin;
  if (isLink && draft.page?.url !== url) {
    onProgress('Reading');
    const { change, isOtherThing } = await readProductPage(url, state, signal);
    onChange(change);
    draft = { ...draft, ...change };
    if (isOtherThing) {
      return 'Only clothes can be checked';
    }
  }
  const sizes = parseSizes(draft.sizes);
  const note = isLink ? draft.page?.note : undefined;
  if (note) {
    // the shop does not let itself be read, and says why
    return (sizes.length ? sizes : ['']).map(size => ({ size, note }));
  }
  if (isLink && !draft.page?.type) {
    return 'Choose the type';
  }
  if (!sizes.length) {
    return 'Add a size';
  }
  return readSizeFits(
    isLink ? { url } : { text: draft.chart },
    { type: draft.type, sizes },
    { signal, onStart: size => onProgress(`Reading ${size}`) },
  );
}
