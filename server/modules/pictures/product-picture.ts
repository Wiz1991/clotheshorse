// Draws a clean product picture from a photo of the garment, puts its colour right and keeps only what is still the same garment.

import type { CheckedVersion, FlatLay, Item } from '../../../shared/types.ts';
import { type Book, Gone, type Model, make } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { Retry } from '../../core/jobs.ts';
import { isAway } from '../../storage/storage.ts';
import { matchColour } from './cloth-colour.ts';
import { onGround } from './ground.ts';
import { tile } from './lift/tile.ts';
import { productPicturePrompt, type References } from './product-picture.prompt.ts';
import { judgeSameGarment } from './same-garment.ts';
import { withSoftShadow } from './soft-shadow.ts';

type Candidate = FlatLay['candidates'][number];

/** Below this it is a different garment and is not offered. */
const SAME_ENOUGH = 0.4;
/** From here on another try is not worth its price. */
export const GOOD = 0.8;

interface ProductPictureOrder {
  item: Item;
  /** The garment cut out of its photo. */
  real: Buffer;
  closeup?: Buffer | null;
  back?: Buffer | null;
  model: Model;
  book: Book;
  tell: (step: string) => void;
}

async function checkVersion(
  dresser: Dresser,
  { real, model }: ProductPictureOrder,
  made: Buffer,
): Promise<CheckedVersion> {
  const cut = await tile(made);
  const matched = await matchColour(real, cut);
  const image = matched?.image ?? cut;
  const { score, checks, mistakes } = await judgeSameGarment(dresser, real, image);
  dresser.log.info(
    {
      model: model.id,
      score,
      colourMoved: matched && +matched.moved.toFixed(1),
      mistakes: mistakes.length,
    },
    'product picture checked',
  );
  const isSame = score >= SAME_ENOUGH;
  const save = async () => dresser.media.save(await withSoftShadow(image), 'flat');
  return {
    media: isSame ? (await save()).id : '',
    model: model.id,
    score,
    checks: matched
      ? [...checks, { name: 'Colour', ok: true, note: 'Brought back to the colour in your photo.' }]
      : checks,
    mistakes,
  };
}

interface Round {
  key: string;
  mistakes?: string[];
}

async function orderRound(
  dresser: Dresser,
  order: ProductPictureOrder,
  round: Round,
): Promise<void> {
  const { item, closeup, back, model, book } = order;
  const images = [await onGround(order.real, item.hex)];
  const references: References = { mistakes: round.mistakes };
  if (closeup) {
    references.closeup = images.push(closeup);
  }
  if (back) {
    references.back = images.push(back);
  }
  await make(
    dresser,
    model,
    {
      what: 'flatlay',
      prompt: productPicturePrompt(item, references),
      images,
      ratio: 5 / 6,
    },
    book,
    round.key,
  );
}

/** Checks a picture, or takes what an earlier run of this job found: looking costs money too. */
async function checkOnce(
  dresser: Dresser,
  order: ProductPictureOrder,
  key: string,
  id: string,
): Promise<CheckedVersion | null> {
  const callOf = () => order.book.calls().find(call => call.key === key && call.state === 'done');
  const known = callOf()?.checked?.[id];
  if (known !== undefined) {
    return known;
  }
  let version: CheckedVersion | null = null;
  try {
    version = await checkVersion(dresser, order, await dresser.media.read(id));
  } catch (error) {
    if (error instanceof Retry || isAway(error)) {
      throw error;
    }
    dresser.log.warn({ err: String((error as Error)?.message) }, 'a picture was not checked');
  }
  dresser.store.change(() => {
    const call = callOf();
    if (call) {
      order.book.save({ ...call, checked: { ...call.checked, [id]: version } });
    }
  });
  return version;
}

async function drawRound(
  dresser: Dresser,
  order: ProductPictureOrder,
  round: Round,
): Promise<CheckedVersion[]> {
  const { book, tell } = order;
  const done = () =>
    book.calls().filter(call => call.state === 'done' && call.key.startsWith(round.key));
  if (!done().some(call => call.closed)) {
    await orderRound(dresser, order, round);
    dresser.store.change(() => {
      for (const call of done()) {
        book.save({ ...call, closed: true });
      }
    });
  }
  tell('Comparing with your photo');
  const versions: CheckedVersion[] = [];
  for (const call of done()) {
    for (const id of call.media ?? []) {
      const version = await checkOnce(dresser, order, call.key, id);
      if (version) {
        versions.push(version);
      }
    }
  }
  return versions;
}

/** One more, told what was wrong. When it is refused or there is no money left, the first ones still count. */
async function drawBetterOne(dresser: Dresser, order: ProductPictureOrder, mistakes: string[]) {
  order.tell('Making a better one');
  try {
    return await drawRound(dresser, order, { key: 'again', mistakes });
  } catch (error) {
    const isOver = (error as { final?: boolean })?.final && !(error instanceof Gone);
    if (!isOver) {
      throw error; // the queue tries again, or the person threw it away
    }
    dresser.log.warn({ err: String((error as Error).message) }, 'no better picture');
    return [];
  }
}

const bestFirst = (versions: CheckedVersion[]) => [...versions].sort((a, b) => b.score - a.score);

/** The versions worth offering, best first. When there is none, `problem` says what was wrong with them. */
export async function drawProductPicture(
  dresser: Dresser,
  order: ProductPictureOrder,
): Promise<{ candidates: Candidate[]; problem?: string }> {
  order.tell('Making the product picture');
  let versions = await drawRound(dresser, order, { key: 'flat' });
  const best = bestFirst(versions)[0];
  // without a named mistake the next one would be no better, and it costs as much
  if (best && best.score < GOOD && best.mistakes.length) {
    versions = [...versions, ...(await drawBetterOne(dresser, order, best.mistakes.slice(0, 5)))];
  }
  const candidates = bestFirst(versions)
    .filter(version => version.media)
    .map(({ mistakes: _mistakes, ...candidate }) => candidate);
  if (candidates.length) {
    return { candidates };
  }
  const notes = versions.flatMap(version => version.checks.filter(check => !check.ok));
  const problem = [...new Set(notes.flatMap(check => check.note ?? []))].slice(0, 2).join(' ');
  return { candidates, problem };
}
