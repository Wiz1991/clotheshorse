// Photos of the person, for try-ons.
import type { MultipartFile } from '@fastify/multipart';
import { z } from 'zod';
import type { BodyPhoto } from '../../../shared/types.ts';
import type { Dresser, Req } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { photoFaults, photoProblems } from './try-on/body-photo.ts';
import { needAdult } from './try-on.ts';

const Kind = z.enum(['front', 'threequarter', 'side', 'back', 'face']);

const unreadable = () =>
  new Fail(
    415,
    'bad_image',
    'That file is not a picture this app can read. JPEG, PNG and WebP work.',
  );

export function bodyPhotos(r: Dresser) {
  const { app, store, media } = r;
  /** What the camera screen asks after each picture, while nothing is kept yet. Looks and forgets. */
  app.post('/api/body/check', async req => {
    const { picture, kind } = await receivePhoto(req);
    return {
      data: await photoFaults(picture, kind).catch(() => {
        throw unreadable();
      }),
    };
  });
  app.post('/api/body/photos', async req => {
    needAdult(r);
    const { picture, field, kind } = await receivePhoto(req);
    const problems = await photoProblems(picture, kind).catch(() => {
      throw unreadable();
    });
    if (problems.length && field('anyway') !== '1') {
      throw new Fail(422, 'photo_check', problems.join(' '));
    }
    const { id } = await media.save(picture, 'body', { max: 3000 });
    const saved = store.change(() => {
      for (const old of store.all('bodyphoto')) {
        if (old.kind === kind) {
          store.del('bodyphoto', old.id);
        }
      }
      return store.put('bodyphoto', { id, kind, at: Date.now() } satisfies BodyPhoto);
    }, 'Photo added');
    return { ...saved, notes: problems };
  });
  app.delete<{ Params: { id: string } }>('/api/body/photos/:id', async req => {
    const { id } = store.need('bodyphoto', req.params.id);
    return store.change(() => {
      store.del('bodyphoto', id);
    }, 'Photo deleted');
  });
}

async function receivePhoto(req: Req) {
  const file: MultipartFile | undefined = await req.file();
  if (!file) {
    throw new Fail(400, 'no_file', 'Choose a photo first.');
  }
  const picture = await file.toBuffer();
  const field = (name: string) => (file.fields[name] as { value?: unknown } | undefined)?.value;
  return { picture, field, kind: Kind.parse(field('kind') ?? 'front') };
}
