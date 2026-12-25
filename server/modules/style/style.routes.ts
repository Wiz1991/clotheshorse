// The style profile: colours measured in a photo, and advice from a model. The profile itself is part of the settings.
import { z } from 'zod';
import { hasAI, NOT_HERE, needBudget } from '../../ai/language.ts';
import type { Module } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { advise } from './advice/advise.ts';
import {
  boardJobs,
  followBoard,
  pictureOfLook,
  readBoardNow,
  unfollowBoard,
} from './board/follow-board.ts';
import { coloursAt, findSpots, type Spots } from './colours-in-photo.ts';
import {
  forgetLikedLooks,
  MOST_PICTURES,
  readLikedLooks,
} from './liked-looks/liked-looks.agent.ts';
import { readPhotos } from './read-photos.ts';

const BUSY = 'style:running';
const KEY = NOT_HERE;
export const style: Module = r => {
  const { app, store, jobs, media } = r;
  const part = z.number().min(0).max(1);
  const spot = z.tuple([part, part]);
  jobs.on(
    'style.advice',
    async (p: { photos?: boolean }) => {
      await notify(r, {
        key: BUSY,
        kind: 'job',
        title: 'Working on your style advice',
        body: 'This takes about a minute.',
        link: '#you-style',
      });
      try {
        await advise(r, p);
        unnotify(r, 'style');
      } catch (e) {
        throw e instanceof Fail && e.code !== 'ai_down' ? Object.assign(e, { final: true }) : e;
      } finally {
        unnotify(r, BUSY);
      }
    },
    {
      tries: 2,
      lane: 'deals',
      dead: (_p: unknown, why) => {
        unnotify(r, BUSY);
        notify(r, {
          key: 'style',
          kind: 'job',
          title: 'No style advice this time',
          body: why,
          link: '#you-style',
        }).catch(() => {});
      },
    },
  );

  /** Colours at the places that were tapped, or at those a model finds. Nothing is saved here: the person sees them first. */
  app.post(
    '/api/style/colours',
    { config: { rateLimit: { max: 60, timeWindow: '10 minutes' } } },
    async req => {
      const b = z
        .object({
          photo: z.string().max(60),
          points: z
            .object({
              skin: spot,
              hair: spot.optional(),
              eyes: spot.optional(),
              white: spot.optional(),
            })
            .optional(),
        })
        .parse(req.body);
      const p = store.need('bodyphoto', b.photo);
      const buf = await media.read(p.id);
      if (!b.points && !hasAI()) {
        throw new Fail(409, 'no_ai', KEY);
      }
      const found = b.points ? { at: b.points as Spots } : await findSpots(r, buf);
      return {
        data: {
          ...(await coloursAt(buf, found.at)),
          points: found.at,
          ...('bald' in found && { bald: true }),
        },
      };
    },
  );
  /** One press: skin, hair, eyes and build, read from the photos of the person and saved. */
  app.post(
    '/api/style/read',
    { config: { rateLimit: { max: 10, timeWindow: '10 minutes' } } },
    async () => {
      if (!hasAI()) {
        throw new Fail(409, 'no_ai', KEY);
      }
      needBudget(r);
      return readPhotos(r);
    },
  );
  app.post(
    '/api/style/advice',
    { config: { rateLimit: { max: 6, timeWindow: '10 minutes' } } },
    async req => {
      const b = z.object({ photos: z.boolean().optional() }).parse(req.body ?? {});
      if (!hasAI()) {
        throw new Fail(409, 'no_ai', KEY);
      }
      needBudget(r);
      if (jobs.open('style.advice').length) {
        throw new Fail(409, 'busy', 'Dresser is already on it.');
      }
      jobs.add('style.advice', { photos: !!b.photos }, { key: 'style.advice' });
      return { ok: true as const, rev: store.rev() };
    },
  );
  /** Pictures of looks somebody likes: read once, never kept. */
  app.post(
    '/api/style/liked',
    { config: { rateLimit: { max: 10, timeWindow: '10 minutes' } } },
    async req => {
      if (!hasAI()) {
        throw new Fail(409, 'no_ai', KEY);
      }
      needBudget(r);
      const pictures: Buffer[] = [];
      for await (const file of req.files()) {
        pictures.push(await file.toBuffer());
      }
      if (!pictures.length) {
        throw new Fail(400, 'no_file', 'Choose a picture first.');
      }
      if (pictures.length > MOST_PICTURES) {
        throw new Fail(400, 'too_many', `Choose up to ${MOST_PICTURES} pictures at a time.`);
      }
      return readLikedLooks(r, pictures);
    },
  );
  app.delete('/api/style/liked', async () => forgetLikedLooks(r));

  /* ---- a Pinterest board ---- */
  boardJobs(r);
  const needReader = () => {
    if (!hasAI()) {
      throw new Fail(409, 'no_ai', KEY);
    }
    needBudget(r);
  };
  app.post(
    '/api/style/board',
    { config: { rateLimit: { max: 10, timeWindow: '10 minutes' } } },
    async req => {
      const { link } = z.object({ link: z.string().trim().min(1).max(600) }).parse(req.body);
      needReader();
      return followBoard(r, link);
    },
  );
  app.post(
    '/api/style/board/read',
    { config: { rateLimit: { max: 6, timeWindow: '10 minutes' } } },
    async () => {
      needReader();
      return readBoardNow(r);
    },
  );
  app.delete('/api/style/board', async () => unfollowBoard(r));
  /** Straight from Pinterest: this app keeps no copy, only the browser does for a day. Not under /api, where nothing may be kept. */
  app.get<{ Params: { id: string } }>('/looks/:id', async (req, reply) => {
    const { type, body } = await pictureOfLook(r, req.params.id);
    return reply
      .headers({
        'content-type': type,
        'cache-control': 'private, max-age=86400',
        vary: 'cookie',
      })
      .send(body);
  });
  app.delete('/api/style/advice', async () =>
    store.change(() => {
      store.setKv('advice', null);
    }, 'Advice deleted'),
  );
};
