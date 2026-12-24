// Draws a clean product picture from a photo of the garment, puts its colour right and keeps only what is still the same garment.

import type { FlatLay, Item } from '../../../shared/types.ts';
import { type Book, Gone, type Model, make } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { matchColour } from './cloth-colour.ts';
import type { Known } from './fidelity.ts';
import { tile } from './lift.ts';
import { productPicturePrompt, type References } from './product-picture.prompt.ts';
import { judgeSameGarment } from './same-garment.ts';
import { onGround } from './try-on.ts';

type Candidate = FlatLay['candidates'][number];

/** Below this it is a different garment and is not offered. */
export const SAME_ENOUGH = 0.4;
/** From here on another try is not worth its price. */
const GOOD = 0.8;
const FIRST_ROUND = 2;

export interface ProductPictureOrder {
  item: Item;
  /** The garment cut out of its photo. */
  real: Buffer;
  closeup?: Buffer | null;
  back?: Buffer | null;
  model: Model;
  known: Known;
  book: Book;
  tell: (step: string) => void;
}
interface Checked extends Candidate {
  mistakes: string[];
}

async function checkVersion(
  dresser: Dresser,
  { real, known, model }: ProductPictureOrder,
  made: Buffer,
): Promise<Checked> {
  const cut = await tile(made);
  const matched = await matchColour(real, cut);
  const image = matched?.image ?? cut;
  const { score, checks, mistakes } = await judgeSameGarment(dresser, real, image, known);
  dresser.log.info(
    { model: model.id, score, colourMoved: matched && +matched.moved.toFixed(1), mistakes },
    'product picture checked',
  );
  const isSame = score >= SAME_ENOUGH;
  return {
    media: isSame ? (await dresser.media.save(image, 'flat')).id : '',
    model: model.id,
    score,
    checks: matched
      ? [...checks, { name: 'Colour', ok: true, note: 'Brought back to the colour in your photo.' }]
      : checks,
    mistakes,
  };
}

async function drawRound(
  dresser: Dresser,
  order: ProductPictureOrder,
  round: { key: string; count: number; mistakes?: string[] },
): Promise<Checked[]> {
  const { item, closeup, back, model, book, tell } = order;
  const images = [await onGround(order.real, item.hex)];
  const references: References = { mistakes: round.mistakes };
  if (closeup) {
    references.closeup = images.push(closeup);
  }
  if (back) {
    references.back = images.push(back);
  }
  const made = await make(
    dresser,
    model,
    {
      what: 'flatlay',
      prompt: productPicturePrompt(item, references),
      images,
      n: round.count,
      ratio: 5 / 6,
    },
    book,
    round.key,
  );
  tell('Comparing with your photo');
  const checked: Checked[] = [];
  for (const id of made) {
    try {
      checked.push(await checkVersion(dresser, order, await dresser.media.read(id)));
    } catch (error) {
      dresser.log.warn({ err: String((error as Error)?.message) }, 'a picture was not checked');
    }
  }
  return checked;
}

/** One more, told what was wrong. When it is refused or there is no money left, the first ones still count. */
async function drawBetterOne(dresser: Dresser, order: ProductPictureOrder, mistakes: string[]) {
  order.tell('Making a better one');
  try {
    return await drawRound(dresser, order, { key: 'again', count: 1, mistakes });
  } catch (error) {
    const isOver = (error as { final?: boolean })?.final && !(error instanceof Gone);
    if (!isOver) {
      throw error; // the queue tries again, or the person threw it away
    }
    dresser.log.warn({ err: String((error as Error).message) }, 'no better picture');
    return [];
  }
}

const bestFirst = (versions: Checked[]) => [...versions].sort((a, b) => b.score - a.score);

/** The versions worth offering, best first. When there is none, `problem` says what was wrong with them. */
export async function drawProductPicture(
  dresser: Dresser,
  order: ProductPictureOrder,
): Promise<{ candidates: Candidate[]; problem?: string }> {
  order.tell('Making two versions');
  let versions = await drawRound(dresser, order, { key: 'flat', count: FIRST_ROUND });
  const best = bestFirst(versions)[0];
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
