// From photos to a garment in the wardrobe: checking a photo, reading codes and labels, drafts, and adding or joining them.
import type { MultipartFile } from '@fastify/multipart';
import { z } from 'zod';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { readCode } from './codes.ts';
import { draftJobs } from './draft-jobs.ts';
import { draftRoutes } from './drafts.routes.ts';
import { itemPhotoRoutes } from './item-photos.routes.ts';
import { SHOTS } from './join-facts.ts';
import { missingParts } from './missing-parts.ts';
import { checkPhoto } from './photo-checks.ts';
import { unusedPictures } from './unused-pictures.ts';

export const capture: Module = r => {
  const sayMissing = missingParts(r);
  checkRoutes(r);
  draftRoutes(r);
  draftJobs(r, sayMissing);
  itemPhotoRoutes(r, sayMissing);
  unusedPictures(r);
};

/** Looks at a picture and forgets it. */
function checkRoutes({ app, log }: Dresser) {
  const unreadable = (error: unknown): never => {
    if (error instanceof Fail) {
      throw error;
    }
    const err = String((error as Error)?.message ?? error).slice(0, 160);
    log.info({ err }, 'picture not read');
    throw new Fail(415, 'bad_image', 'Use a JPEG, PNG or WebP picture');
  };
  app.post('/api/capture/check', async req => {
    const { picture, kind } = await receivePicture(req);
    const shot = z.enum(SHOTS).default('front').parse(kind);
    return { data: await checkPhoto(picture, shot).catch(unreadable) };
  });
  app.post('/api/capture/code', async req => {
    const { picture } = await receivePicture(req);
    const code = await readCode(picture, 1300).catch(unreadable);
    return { data: code && { text: code.text, format: code.format } };
  });
}

async function receivePicture(req: Req): Promise<{ picture: Buffer; kind: unknown }> {
  const file: MultipartFile | undefined = await req.file();
  if (!file) {
    throw new Fail(400, 'no_file', 'Choose a picture first');
  }
  const picture = await file.toBuffer();
  const kind = (file.fields.kind as { value?: unknown } | undefined)?.value;
  return { picture, kind };
}
