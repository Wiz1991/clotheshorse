// What somebody looks like, read from their own photos: skin, hair and eyes from the selfie, build from the one of their front. Only when they ask.
// A model finds the places and names the build; the colours are measured in the picture. What the person changed by hand is never replaced.
import { z } from 'zod';
import type { BodyPhoto, Build, Look } from '../../../shared/types.ts';
import { ask } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { readPicture } from '../shop/finds/style-from-pictures.ts';
import { coloursAt, findSpots } from './stylist.ts';

const BUILDS = ['slim', 'average', 'athletic', 'broad', 'full'] as const;
const BuildReply = z.object({ build: z.enum(BUILDS).optional() });
const NAME_BUILD =
  'You help a tailor choose cuts. Name the build of the person in the picture, as clothes have to follow it. Say nothing else about them, and never judge.';

type Colouring = Pick<Look, 'skin' | 'hair' | 'eyes' | 'bald'>;

const photoOf = (dresser: Dresser, kind: BodyPhoto['kind']) =>
  dresser.store.all('bodyphoto').find(photo => photo.kind === kind);

async function openPhoto(dresser: Dresser, photo: BodyPhoto): Promise<Buffer> {
  const picture = await readPicture(dresser, photo.id);
  if (!picture) {
    throw new Fail(422, 'bad_photo', 'One of your photos cannot be opened. Take it again.');
  }
  return picture;
}

async function readColouring(dresser: Dresser, selfie: BodyPhoto): Promise<Colouring> {
  const picture = await openPhoto(dresser, selfie);
  const { at, bald } = await findSpots(dresser, picture);
  return { ...(await coloursAt(picture, at)), ...(bald && { bald }) };
}

async function readBuild(dresser: Dresser, front: BodyPhoto): Promise<Build> {
  const { build } = await ask(dresser, {
    what: 'style:build',
    system: NAME_BUILD,
    images: [await openPhoto(dresser, front)],
    text: 'slim, average, athletic (shoulders clearly wider than the waist), broad (solid all over) or full (rounder at the waist). null when the clothes or the pose hide it.',
    schema: BuildReply,
    maxTokens: 1500,
  });
  if (!build) {
    throw new Fail(
      422,
      'no_build',
      'Your build is hard to see in the front photo. Take one in closer-fitting clothes.',
    );
  }
  return build;
}

/** What was read, on top of what is known. Everything the person set themselves stays. */
function withReading(look: Look, colouring: Colouring | undefined, build?: Build): Look {
  const isOpen = (part: 'skin' | 'hair' | 'eyes' | 'build') =>
    look.src?.[part] === 'photo' ||
    (look[part] === undefined && !(part === 'hair' && look.bald && look.src?.hair !== 'photo'));
  const next: Look = { ...look, src: { ...look.src } };
  for (const part of ['skin', 'hair', 'eyes'] as const) {
    if (colouring?.[part] && isOpen(part)) {
      next[part] = colouring[part];
      next.src![part] = 'photo';
    }
  }
  if (colouring && isOpen('hair')) {
    next.bald = colouring.bald;
    if (colouring.bald) {
      next.hair = undefined;
      next.src!.hair = 'photo';
    }
  }
  if (build && isOpen('build')) {
    next.build = build;
    next.src!.build = 'photo';
  }
  return next;
}

export const isRead = ({ skin, eyes, hair, bald, build }: Look) =>
  !!(skin && eyes && (hair || bald) && build);

/** Reads both photos at once and saves what was found. `problem` says what one of them did not show; when nothing was found at all, it fails. */
export async function readPhotos(dresser: Dresser) {
  const { store } = dresser;
  const selfie = photoOf(dresser, 'face');
  const front = photoOf(dresser, 'front');
  if (!selfie && !front) {
    throw new Fail(409, 'no_photo', 'Take a selfie and a photo of your front first.');
  }
  const [colouring, build] = await Promise.allSettled([
    selfie && readColouring(dresser, selfie),
    front && readBuild(dresser, front),
  ]);
  const found = {
    colouring: colouring.status === 'fulfilled' ? colouring.value : undefined,
    build: build.status === 'fulfilled' ? build.value : undefined,
  };
  const errors = [colouring, build].flatMap(result =>
    result.status === 'rejected' ? [result.reason] : [],
  );
  const unexpected = errors.find(error => !(error instanceof Fail));
  if (unexpected || (errors.length && !found.colouring && !found.build)) {
    throw unexpected ?? errors[0];
  }
  const saved = store.change(() => {
    const { look } = store.settings();
    store.setSettings({ look: withReading(look, found.colouring, found.build) });
  }, 'Read');
  return { ...saved, data: { problem: (errors[0] as Fail | undefined)?.message } };
}
