// Looking for clothes that go with what is owned, and what the person says about the finds.
import { z } from 'zod';
import type { FindsInfo } from '../../../shared/types.ts';
import { plainTry } from '../../ai/abilities.ts';
import { hasSearch, NOT_HERE, needBudget } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { tryFind } from '../pictures/try-on.ts';
import { lastRun, stopFinding } from './finds/finds.agent.ts';
import { FORGOTTEN, type Forgotten, lessonsFrom } from './finds/lessons.ts';
import { correctStyle, savedStyle } from './finds/style-from-pictures.ts';

const STATES = ['new', 'saved', 'hidden', 'bought'] as const;
const REFUSALS = ['style', 'colour', 'fit', 'price', 'have'] as const;
const SAID = { new: 'Changed', saved: 'Saved', hidden: 'Discarded', bought: 'Bought' };
const atMost = (max: number) => ({ config: { rateLimit: { max, timeWindow: '10 minutes' } } });

const SearchBody = z.object({ only: z.string().max(60).optional() });
const AnswerBody = z.object({ state: z.enum(STATES), refused: z.enum(REFUSALS).optional() });
const StyleBody = z.object({ words: z.string().trim().max(600).nullable() });

function findsInfo(dresser: Dresser): FindsInfo {
  const { store } = dresser;
  const style = savedStyle(dresser);
  const last = lastRun(dresser);
  const lessons = lessonsFrom(store.all('deal'), store.kv<Forgotten>(FORGOTTEN) ?? {});
  return {
    ...(style && {
      style: {
        words: style.corrected ?? style.summary,
        at: style.at,
        pieces: style.pieces.length,
        isCorrected: !!style.corrected,
      },
    }),
    lessons: lessons.map(({ key, words }) => ({ key, words })),
    ...(last && { last }),
  };
}

export function findsRoutes(dresser: Dresser) {
  const { app, store, jobs } = dresser;
  const done = () => ({ ok: true as const, rev: store.rev() });

  app.get('/api/finds', async () => ({ data: findsInfo(dresser) }));

  app.post('/api/deals/run', atMost(6), async request => {
    const { only } = SearchBody.parse(request.body ?? {});
    if (!hasSearch()) {
      throw new Fail(409, 'no_ai', NOT_HERE);
    }
    needBudget(dresser);
    if (jobs.open('deals.run').length) {
      throw new Fail(409, 'busy', 'Dresser is already looking.');
    }
    const search = { manual: true, askedAt: Date.now(), ...(only && { only }) };
    jobs.add('deals.run', search, { key: 'deals.run' });
    return done();
  });
  app.post('/api/deals/stop', async () => {
    stopFinding(dresser);
    return done();
  });

  /** 'hidden' is discarded. The whole record stays, so that it is never shown again and says something about taste. */
  app.patch<{ Params: { id: string } }>('/api/deals/:id', async request => {
    const { state, refused } = AnswerBody.parse(request.body);
    return store.change(() => {
      const { discarded, refused: refusedBefore, ...deal } = store.need('deal', request.params.id);
      const reason = refused ?? refusedBefore;
      return store.put('deal', {
        ...deal,
        state,
        ...(state === 'hidden' && {
          discarded: discarded ?? Date.now(),
          ...(reason && { refused: reason }),
        }),
      });
    }, SAID[state]);
  });

  /** The person wearing it. Asked for by hand: the first picture, or another one. */
  app.post<{ Params: { id: string } }>('/api/deals/:id/tryon', atMost(30), async request => ({
    data: plainTry(await tryFind(dresser, request.params.id)),
  }));

  app.patch('/api/finds/style', async request =>
    correctStyle(dresser, StyleBody.parse(request.body).words),
  );
  app.delete<{ Params: { key: string } }>('/api/finds/lessons/:key', async request =>
    store.change(() => {
      const forgotten = store.kv<Forgotten>(FORGOTTEN) ?? {};
      store.setKv(FORGOTTEN, { ...forgotten, [request.params.key]: Date.now() });
    }, 'Forgotten'),
  );
}
