// Pictures: which model draws what, and one order at a time. Every model runs on OpenRouter, behind generateImage() of the AI SDK.
import { type GenerateImageResult, generateImage, NoImageGeneratedError } from 'ai';
import type { PictureCall } from '../../shared/types.ts';
import type { Dresser } from '../core/context.ts';
import { Retry } from '../core/jobs.ts';
import { Fail } from '../core/store.ts';
import { openRouter } from './connect.ts';
import {
  isInFlight,
  isOutOfCredit,
  isUnknownModel,
  isWrongKey,
  NOT_HERE,
  refusal,
  USED_UP,
} from './failures.ts';
import { env, keyOf } from './providers.ts';

export interface Shot {
  what: 'flatlay' | 'tryon';
  prompt: string;
  /** The main picture first, then references, JPEG or PNG. */
  images: Buffer[];
  /** Width / height wanted. */
  ratio: number;
}
export interface Model {
  /** As OpenRouter calls it. */
  id: string;
  /** Pictures it takes along, the main one included. */
  refs: number;
}

/* ---------- which one ---------- */
/** The product picture: the most faithful in our own test on 15 garments photographed at home, 24 Dec 2026. */
const PRODUCT: Model = { id: 'bytedance-seed/seedream-5-0-flash', refs: 14 };
/** Own clothes on the person. When it lost a colour the next one is asked: the same one tends to repeat a mistake. */
const TRY_ON: Model[] = [
  { id: 'openai/gpt-image-2.5-sunburst', refs: 16 },
  { id: 'google/gemini-nano-banana-3', refs: 14 },
];
/** For a picture that is only looked at once: a cent each, and close to the best in our own test on 24 try-ons. */
const QUICK: Model = { id: 'meta/muse-image-2', refs: 10 };

/** A server that names another service for its pictures gets none: no photo goes where nobody chose. */
export const hasPictures = () =>
  !!keyOf('openrouter') && (env('IMAGE_PROVIDER') ?? 'openrouter').toLowerCase() === 'openrouter';
/** IMAGE_MODEL draws everything when it is set. */
const named = (): Model | undefined => {
  const id = env('IMAGE_MODEL');
  return id ? { id, refs: 10 } : undefined;
};
export const productModel = (): Model => named() ?? PRODUCT;
/** `quick` puts the cheap one first, `avoid` is the one that did it wrong, before 0.9.0 with openrouter: in front. */
export function tryOnModel({ quick, avoid }: { quick?: boolean; avoid?: string } = {}): Model {
  const models = [...(quick ? [QUICK] : []), ...TRY_ON];
  return named() ?? models.find(({ id }) => !avoid?.endsWith(id))!;
}

/* ---------- shape and size ---------- */
const RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'] as const;
const valueOf = (name: string) => {
  const [width, height] = name.split(':').map(Number);
  return width / height;
};
const distance = (name: string, ratio: number) => Math.abs(Math.log(valueOf(name) / ratio));
export const nearest = (ratio: number) =>
  RATIOS.reduce((best, name) => (distance(name, ratio) < distance(best, ratio) ? name : best));

/** The short side of a picture with a person in it: at 1024 the ribs of a jumper and the face got soft. */
const PERSON_SIDE = 1360;
/** The GPT models take pixels in steps of 16, up to 1:3. */
function pixels({ what, ratio }: Shot): `${number}x${number}` {
  const short = what === 'tryon' ? PERSON_SIDE : 1024;
  const wide = Math.min(3, Math.max(1 / 3, ratio));
  const long = Math.round((short * Math.max(wide, 1 / wide)) / 16) * 16;
  return wide > 1 ? `${long}x${short}` : `${short}x${long}`;
}
type Size = Pick<Parameters<typeof generateImage>[0], 'size' | 'aspectRatio' | 'providerOptions'>;
function sizeFor(model: Model, shot: Shot): Size {
  const isPerson = shot.what === 'tryon';
  if (/gpt-image/.test(model.id)) {
    return {
      size: pixels(shot),
      providerOptions: { openrouter: { quality: isPerson ? 'high' : 'medium' } },
    };
  }
  // 1.5K shows more of the cloth than 1K; only these have it
  const flat = /seedream|muse/.test(model.id) ? '1.5K' : '1K';
  return {
    aspectRatio: nearest(shot.ratio),
    providerOptions: { openrouter: { resolution: isPerson ? '2K' : flat } },
  };
}

/* ---------- orders ---------- */
/** Where an order is written down: inside the flat lay or the try-on it belongs to. */
export interface Book {
  calls: () => PictureCall[];
  save: (call: PictureCall) => void;
  /** False once the person has thrown the job away. */
  alive: () => boolean;
}
export const NO_KEY = NOT_HERE;
export const CANCELLED = 'Cancelled';
export class Gone extends Error {
  final = true;
  constructor() {
    super(CANCELLED);
  }
}
const final = (status: number, code: string, text: string) =>
  Object.assign(new Fail(status, code, text), { final: true });

const LONGEST = 290_000;
const LONGEST_SAVE = 10 * 60_000;

/** Makes one picture and returns its media id. It is written down before it is sent: with the same book and key nothing is ordered, and paid for, twice. */
export async function make(
  r: Dresser,
  model: Model,
  shot: Shot,
  book: Book,
  key: string,
): Promise<string> {
  // orders from before 0.9.0 have a 0 behind their key
  const keys = [key, `${key}0`];
  const before = book.calls().find(call => keys.includes(call.key) && call.state !== 'failed');
  if (before?.state === 'done') {
    return before.media![0];
  }
  const call: PictureCall = before ?? { key, model: model.id, at: Date.now(), state: 'sending' };
  const save = (change: Partial<PictureCall>) =>
    r.store.change(() => book.save({ ...call, ...change }));
  if (before) {
    save({ state: 'failed' });
    throw lost('The server stopped just as this picture was ordered.');
  }
  if (!hasPictures()) {
    throw final(409, 'no_images', NO_KEY);
  }
  if (!book.alive()) {
    throw new Gone();
  }
  save({});
  let picture: Buffer;
  try {
    picture = await draw(model, shot);
  } catch (error) {
    save({ state: 'failed' });
    throw explain(r, model, error);
  }
  const kind = shot.what === 'tryon' ? 'tryon' : 'raw';
  const { id } = await r.media.save(picture, kind, { wait: LONGEST_SAVE /* it is paid for */ });
  save({ state: 'done', media: [id] });
  return id;
}

/** One long call. It is never tried again by itself, so nothing is ordered twice. */
async function draw(model: Model, shot: Shot): Promise<Buffer> {
  const { image }: GenerateImageResult = await generateImage({
    model: openRouter().imageModel(model.id),
    prompt: { text: shot.prompt, images: shot.images.slice(0, model.refs) },
    ...sizeFor(model, shot),
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(LONGEST),
  });
  return Buffer.from(image.uint8Array);
}

/* ---------- when there is no picture ---------- */
const lost = (what: string) =>
  final(502, 'images_lost', `${what} It was not ordered again. Try again when you like.`);

/** Only when the connection was never made is it certain that nothing was ordered. */
const wasNeverSent = (error: unknown) => {
  const { cause, code } = error as { cause?: { code?: string }; code?: string };
  return /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|UND_ERR_CONNECT_TIMEOUT|CERT|SSL|TLS/.test(
    cause?.code ?? code ?? '',
  );
};
/** A gateway that gave up says nothing about the order behind it. */
const GAVE_UP = [408, 502, 504, 524];

/** For the person without a name, for the log with everything. */
function explain(r: Dresser, model: Model, error: unknown): Error {
  if (isEmpty(error)) {
    return final(422, 'images_empty', 'No picture came back. Try again, or keep the photo.');
  }
  const refused = refusal(error);
  const about = { model: model.id, status: refused?.status, code: refused?.code };
  if (!refused && wasNeverSent(error)) {
    r.log.warn(about, 'pictures: OpenRouter could not be reached');
    return new Retry('Pictures are not available right now. Trying again soon.', 30_000);
  }
  if (!refused || refused.status < 300 || GAVE_UP.includes(refused.status)) {
    r.log.warn(about, 'a picture was ordered and lost');
    return lost('The line broke while the picture was being made.');
  }
  if (/moderation|safety|content.?policy/i.test(refused.text)) {
    r.log.warn(about, 'picture turned down');
    return final(
      422,
      'images_refused',
      'This picture was turned down. The rules for photos of people are strict. Another photo may work.',
    );
  }
  if (isOutOfCredit(refused)) {
    r.log.error(about, 'no pictures: no credit left, or the key reached its limit');
    return final(402, 'ai_used_up', USED_UP);
  }
  if (isWrongKey(refused) || isUnknownModel(refused)) {
    r.log.error(about, 'no pictures: the key or the model was not accepted');
    return final(409, 'images_off', 'Not available right now.');
  }
  r.log.warn(about, 'picture refused');
  return isInFlight(refused) || refused.status === 429 || refused.status >= 500
    ? new Retry('Busy. Trying again soon.', 30_000)
    : final(422, 'images_input', 'These pictures could not be used. Try a different photo.');
}
const isEmpty = (error: unknown) =>
  NoImageGeneratedError.isInstance(error) ||
  (error as Error)?.name === 'AI_NoContentGeneratedError';
