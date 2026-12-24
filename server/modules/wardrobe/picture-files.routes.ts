// Pictures going out and coming in.
import type { Dresser, Req } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { serve } from '../../storage/serve.ts';
import { ALSO_TABLETS } from './input.ts';

const NEVER_ON_A_TABLET = ['body', 'tryon', 'receipt'];

export function addPictureRoutes({ app, store, media }: Dresser) {
  const maySee = (request: Req, picture: string) =>
    request.role === 'owner' ||
    (store.onWall(picture) && !NEVER_ON_A_TABLET.includes(media.row(picture)?.kind ?? ''));

  app.get<{ Params: { id: string }; Querystring: { w?: string } }>(
    '/media/:id',
    ALSO_TABLETS,
    async (request, reply) => {
      const { id } = request.params;
      if (!maySee(request, id)) {
        throw new Fail(403, 'owner_only', 'Only you can see this picture.');
      }
      const width = request.query.w ? +request.query.w : undefined;
      return serve(request, reply, media.show(id, width), {
        'cache-control': 'private, max-age=31536000, immutable',
        // what the browser kept for one person is not used for the next
        vary: 'cookie',
      });
    },
  );
  app.post('/api/media', async request => {
    const file = await request.file();
    if (!file) {
      throw new Fail(400, 'no_file', 'Choose a picture first.');
    }
    const picture = await file.toBuffer();
    const kind = file.fields.kind as { value?: unknown } | undefined;
    return { data: await media.save(picture, String(kind?.value ?? 'photo').slice(0, 20)) };
  });
}
