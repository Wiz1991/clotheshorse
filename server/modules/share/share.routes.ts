// What the Shortcut on an iPhone sends from the share menu: a link or a photo. It has no sign-in, only the key in its address, and that key opens nothing but this.
// The answers are plain sentences, because the Shortcut shows them as they are.
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Dresser, Module, Req } from '../../core/context.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { me } from '../../core/user.ts';
import { startDraft } from '../capture/drafts.routes.ts';
import { linkIn } from '../imports/intake/shared-link.ts';
import { lookUp } from '../imports/lookup.routes.ts';
import { LIMITED } from '../imports/request-limits.ts';
import { followPrice } from '../shop/watches.routes.ts';

const SharedText = z.object({
  text: z.string().trim().max(60_000).default(''),
  /** `own`: into the wardrobe. `want`: its price is followed. */
  to: z.enum(['own', 'want'], 'Choose Mine or Wanted.').default('own'),
});

export const share: Module = dresser => {
  const { app, store, people } = dresser;

  app.get('/api/share-key', async () => ({ data: people.shareKeys.view(me()) }));
  app.post('/api/share-key', async () => {
    const key = people.shareKeys.create(me());
    store.nudge();
    return { data: { key } };
  });
  app.delete('/api/share-key', async () => {
    people.shareKeys.remove(me());
    store.nudge();
    return { ok: true };
  });

  app.post(
    '/api/share/:key',
    { config: { ...LIMITED.config, byKey: true }, errorHandler: answerInWords },
    async (request, reply) => {
      const answer = request.isMultipart()
        ? await addPhoto(dresser, request)
        : addLink(dresser, SharedText.parse(request.body ?? {}));
      people.shareKeys.markUsed(me());
      return reply.type('text/plain; charset=utf-8').send(answer);
    },
  );
};

function addLink(dresser: Dresser, { text, to }: z.infer<typeof SharedText>) {
  const link = linkIn(text);
  if (!link) {
    throw new Fail(422, 'no_link', 'There is no link to a product in this.');
  }
  if (to === 'want') {
    webUrl(link);
    followPrice(dresser, { url: link });
    return 'Added to Wanted';
  }
  lookUp(dresser, text);
  return 'Added. Check it in Komoda under Add';
}

async function addPhoto(dresser: Dresser, request: Req) {
  const file = await request.file({ limits: { files: 1 } });
  const picture = await file?.toBuffer();
  if (!picture?.length) {
    throw new Fail(400, 'no_file', 'There is no photo in this.');
  }
  const { id } = await dresser.media.save(picture, 'front');
  startDraft(dresser, { front: id });
  return 'Photo added. Check it in Komoda under Add';
}

/** The sentence of an error, without the JSON that the app gets. */
function answerInWords(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  reply.type('text/plain; charset=utf-8').serializer((body: { error: string }) => body.error);
  request.server.errorHandler(error, request, reply);
}
