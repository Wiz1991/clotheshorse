// Pictures going out and coming in.

import type { FastifyReply } from 'fastify';
import type { Dresser, Req } from '../../core/context.ts';
import { ALSO_TABLETS } from '../../core/route-options.ts';
import { Fail } from '../../core/store.ts';
import { type Served, serve } from '../../storage/serve.ts';
import { makeTile } from '../pictures/tile-picture.ts';

const TILE_WIDTH = 480;
const NEVER_ON_A_TABLET = ['body', 'tryon', 'receipt'];

export function addPictureRoutes({ app, store, media }: Dresser) {
  const maySee = (request: Req, picture: string) =>
    request.role === 'owner' ||
    (store.onWall(picture) && !NEVER_ON_A_TABLET.includes(media.row(picture)?.kind ?? ''));

  interface Asked {
    Params: { id: string };
    Querystring: { w?: string };
  }
  const send = (request: Req, reply: FastifyReply, id: string, picture: () => Served) => {
    if (!maySee(request, id)) {
      throw new Fail(403, 'owner_only', 'Only you can see this picture.');
    }
    return serve(request, reply, picture(), {
      'cache-control': 'private, max-age=31536000, immutable',
      // what the browser kept for one person is not used for the next
      vary: 'cookie',
    });
  };

  app.get<Asked>('/media/:id', ALSO_TABLETS, async (request, reply) => {
    const { id } = request.params;
    const width = request.query.w ? +request.query.w : undefined;
    return send(request, reply, id, () => media.show(id, width));
  });
  // an address of its own, not a parameter: the service worker takes one size of a picture for another
  app.get<Asked>('/media/:id/tile', ALSO_TABLETS, async (request, reply) => {
    const { id } = request.params;
    return send(request, reply, id, () =>
      media.showTile(id, Number(request.query.w) || TILE_WIDTH, makeTile),
    );
  });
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
