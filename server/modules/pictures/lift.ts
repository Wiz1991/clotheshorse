// Taking a garment off the person who wears it in a shop's picture: a new picture of only that garment, drawn from all the views the shop has, then compared with them.
// It is only made when the shop has no picture of the garment alone (gallery.ts), it is always marked as made by AI, and the shop's pictures stay.
import sharp from 'sharp';
import type { z } from 'zod';
import { kindOf } from '../../../shared/logic.ts';
import type { FlatLay, Item } from '../../../shared/types.ts';
import { ask, hasAI } from '../../ai/language.ts';
import { type Book, hasPictures, make, productModel } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { clothDeltaE, type Lab, lab, rgb } from '../capture/colour-space.ts';
import type { Check, Verdict } from './check.ts';
import { ground } from './ground.ts';
import {
  Judgement,
  judgePrompt,
  type LiftedItem,
  liftPrompt,
  PartsAnswer,
  partsPrompt,
} from './lift/lift.prompt.ts';
import { tile } from './lift/tile.ts';
import { plainText } from './plain-text.ts';
import { withSoftShadow } from './soft-shadow.ts';

// The colour of the cloth in a finished picture, and moving it to the colour in the shop.

const FEWEST_PATCHES = 6;

/** Measured the same way as on the shop's picture: small patches, the middle one of many. Null when too little cloth is seen. */
async function clothOf(picture: Buffer): Promise<Lab | null> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const reach = Math.round(width * 0.015);
  const patches: Lab[] = [];
  for (let y = reach; y < height - reach; y += reach * 3) {
    for (let x = reach; x < width - reach; x += reach * 3) {
      const colour = patchColour(data, width, x, y, reach);
      if (colour) {
        patches.push(colour);
      }
    }
  }
  if (patches.length < FEWEST_PATCHES) {
    return null;
  }
  const middleOf = (channel: number) => {
    const values = patches.map(patch => patch[channel]).sort((a, b) => a - b);
    return values[values.length >> 1];
  };
  return [middleOf(0), middleOf(1), middleOf(2)];
}

/** The mean colour around a pixel. Null when a part of it is no cloth. */
function patchColour(rgba: Buffer, width: number, x: number, y: number, reach: number): Lab | null {
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;
  for (let dy = -reach; dy <= reach; dy += 2) {
    for (let dx = -reach; dx <= reach; dx += 2) {
      const i = ((y + dy) * width + x + dx) * 4;
      if (rgba[i + 3] < 200) {
        return null;
      }
      red += rgba[i];
      green += rgba[i + 1];
      blue += rgba[i + 2];
      count++;
    }
  }
  return lab(Math.round(red / count), Math.round(green / count), Math.round(blue / count));
}

/** Moves the whole picture by an even step in colour, which takes out the usual warm or cool cast. */
async function shiftColour(picture: Buffer, [byL, byA, byB]: Lab): Promise<Buffer> {
  const { data, info } = await sharp(picture)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) {
      const [L, a, b] = lab(data[i], data[i + 1], data[i + 2]);
      const moved = rgb([Math.max(0, Math.min(100, L + byL)), a + byA, b + byB]);
      data[i] = moved[0];
      data[i + 1] = moved[1];
      data[i + 2] = moved[2];
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

type Judged = z.infer<typeof Judgement>;

/** Below this it is another garment. */
const SAME_GARMENT = 0.4;
/** From here on it is good enough: a second one costs as much again. */
const GOOD = 0.6;
const MOST_TRIES = 2;
const MOST_PICTURES = 4;

interface LiftOptions {
  book: Book;
  key: string;
  /** its cloth as measured on the shop's picture */
  tint?: Lab | null;
  tell?: (step: string) => void;
}
interface Subject {
  item: LiftedItem;
  name: string;
  /** the shop's pictures */
  pictures: Buffer[];
  parts: string[];
  /** there is a model that can look at pictures */
  canJudge: boolean;
}
/** A failed check caps the score at `most`. */
interface Finding {
  check: Check;
  most: number;
}
interface Try {
  image: Buffer;
  verdict: Verdict;
  /** what the next try should do better, when it could be judged */
  wrong?: string[];
}

/** One picture of the garment alone, or null when no try came close enough. */
export async function lift(
  r: Dresser,
  item: LiftedItem,
  shots: Buffer[],
  { book, key, tint, tell }: LiftOptions,
): Promise<FlatLay['candidates'][number] | null> {
  if (!hasPictures() || !shots.length) {
    return null;
  }
  const model = productModel();
  const pictures = await Promise.all(
    shots.slice(0, MOST_PICTURES).map((shot, i) => asJpeg(shot, i ? 1024 : 1536)),
  );
  const name = plainText(item.name ?? kindOf(item as Item), 60);
  const canJudge = hasAI();
  const parts = canJudge ? await listParts(r, name, pictures) : [];
  const subject: Subject = { item, name, pictures, parts, canJudge };
  let best: Try | null = null;
  let wrong: string[] = [];
  for (let round = 0; round < MOST_TRIES; round++) {
    tell?.(round ? 'Extracting the clothing again' : 'Extracting the clothing');
    const drawn = await make(
      r,
      model,
      {
        what: 'flatlay',
        prompt: liftPrompt(item, { views: pictures.length - 1, parts, wrong }),
        images: pictures,
        ratio: 5 / 6,
      },
      book,
      `${key}:${round}:`,
    );
    const made = await checkTry(r, subject, await tile(await r.media.read(drawn)), tint);
    // when nobody could judge this one, what was wrong before still stands
    wrong = made.wrong ?? wrong;
    const { score, checks } = made.verdict;
    const failed = checks.filter(check => !check.ok).map(check => check.name);
    r.log.info({ model: model.id, score, failed }, 'extracted garment checked');
    if (!best || score > best.verdict.score) {
      best = made;
    }
    if (score >= GOOD) {
      break;
    }
  }
  if (!best || best.verdict.score < SAME_GARMENT) {
    return null;
  }
  const { id } = await r.media.save(await withSoftShadow(best.image), 'flat');
  return { media: id, model: model.id, score: best.verdict.score, checks: best.verdict.checks };
}

const asJpeg = (picture: Buffer, longest: number) =>
  sharp(picture)
    .rotate()
    .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#fff' })
    .jpeg({ quality: 93 })
    .toBuffer();

async function listParts(r: Dresser, name: string, pictures: Buffer[]): Promise<string[]> {
  try {
    const { parts } = await ask(r, {
      what: 'judge',
      images: pictures,
      schema: PartsAnswer,
      text: partsPrompt(name),
    });
    return parts.map(part => part.replace(/[^\p{L}\p{N} .,'"()°%/-]/gu, '').trim()).filter(Boolean);
  } catch {
    return []; // the pictures alone have to do
  }
}

async function checkTry(
  r: Dresser,
  subject: Subject,
  drawn: Buffer,
  tint: Lab | null | undefined,
): Promise<Try> {
  const { image, finding } = await matchTint(drawn, tint);
  const judged = subject.canJudge ? await judge(r, subject, image) : null;
  const findings = [...(finding ? [finding] : []), ...(judged ? judgedFindings(judged) : [])];
  let score = 1;
  for (const { check, most } of findings) {
    if (!check.ok) {
      score = Math.min(score, most);
    }
  }
  const verdict = { score, checks: findings.map(({ check }) => check) };
  return { image, verdict, wrong: judged ? mistakesIn(judged) : undefined };
}

/** Up to this far from the shop's colour it is a cast, which can be taken out. */
const MOST_CAST = 12;
const LEAST_CAST = 2;

async function matchTint(
  image: Buffer,
  tint: Lab | null | undefined,
): Promise<{ image: Buffer; finding?: Finding }> {
  const cloth = tint && (await clothOf(image));
  if (!tint || !cloth) {
    return { image };
  }
  const distance = clothDeltaE(tint, cloth);
  if (distance > MOST_CAST) {
    const note = 'The colour is not the one in the shop.';
    return { image, finding: { check: { name: 'Colour', ok: false, note }, most: 0.3 } };
  }
  if (distance <= LEAST_CAST) {
    return { image, finding: { check: { name: 'Colour', ok: true }, most: 0.3 } };
  }
  const step: Lab = [tint[0] - cloth[0], tint[1] - cloth[1], tint[2] - cloth[2]];
  const note = 'Brought to the colour in the shop.';
  return {
    image: await shiftColour(image, step),
    finding: { check: { name: 'Colour', ok: true, note }, most: 0.3 },
  };
}

/** Null when it cannot be asked: the measured checks still count. */
async function judge(
  r: Dresser,
  { item, name, pictures, parts }: Subject,
  image: Buffer,
): Promise<Judged | null> {
  try {
    const onPlainGround = await sharp(image)
      .flatten({ background: ground(item.hex ?? '#808080') })
      .jpeg({ quality: 92 })
      .toBuffer();
    return await ask(r, {
      what: 'judge',
      images: [...pictures, onPlainGround],
      schema: Judgement,
      text: judgePrompt(name, pictures.length, parts),
    });
  } catch {
    return null;
  }
}

function judgedFindings(judged: Judged): Finding[] {
  const { overall } = judged;
  const differing = judged.parts.filter(part => !part.same);
  return [
    { check: onlyTheGarment(judged), most: 0.2 },
    {
      check: {
        name: 'Second look',
        ok: !differing.length && overall === 'same',
        note: secondLookNote(judged, differing),
      },
      most: mostFor(overall, differing.length),
    },
  ];
}

function mostFor(overall: Judged['overall'], differing: number) {
  if (overall !== 'different') {
    return 0.65;
  }
  return differing > 2 ? 0.3 : 0.5;
}

function onlyTheGarment({ person, others }: Judged): Check {
  const name = 'Only the garment';
  if (person) {
    return { name, ok: false, note: 'Part of the person is still there.' };
  }
  return others ? { name, ok: false, note: 'Other clothes are still there.' } : { name, ok: true };
}

function secondLookNote({ overall }: Judged, differing: Judged['parts']) {
  if (differing.length) {
    return differing
      .slice(0, 3)
      .map(({ part, note }) => (note ? `${part}: ${note}` : `The ${part.toLowerCase()} differs`))
      .map(sentence => sentence.replace(/[.\s]*$/, '.'))
      .join(' ');
  }
  return overall === 'same' ? 'Every part matches.' : 'Something small is different.';
}

/** For the next try. */
function mistakesIn({ person, others, parts }: Judged): string[] {
  return [
    ...(person ? ['a part of the person was still visible'] : []),
    ...(others ? ['other clothes were still visible'] : []),
    ...parts
      .filter(part => !part.same)
      .map(({ part, note }) => `${part}: ${note ?? 'was different'}`),
  ].slice(0, 6);
}
