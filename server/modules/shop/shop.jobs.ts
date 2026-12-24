// Work in the background: a search somebody asked for, and the daily look at prices. Nothing here starts a search, because a search costs money.
import { HOUR } from '../../../shared/logic.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { notify, unnotify } from '../notifications/notifications.ts';
import { findClothes, RUNNING } from './finds/finds.agent.ts';
import { checkWatch } from './price-watch.ts';
import { recheckFinds } from './recheck-finds.ts';

const CHECKED = 'deals:checked';
const MINUTE = 60_000;

export interface SearchJob {
  /** Asked for by a person. */
  manual?: boolean;
  askedAt?: number;
  only?: string;
}

/** Only a service that did not answer is worth another try. */
const asFinal = (error: unknown) =>
  error instanceof Fail && error.code !== 'ai_down' ? Object.assign(error, { final: true }) : error;

function onSearch(dresser: Dresser) {
  // Its own lane: a search takes minutes, and a photo that someone is waiting for must not stand behind it.
  dresser.jobs.on(
    'deals.run',
    async ({ manual, only, askedAt }: SearchJob) => {
      if (!manual) {
        return; // queued by a version that searched by itself
      }
      try {
        await findClothes(dresser, { only, askedAt });
      } catch (error) {
        throw asFinal(error);
      }
    },
    {
      tries: 2,
      lane: 'deals',
      dead: (_job: SearchJob, reason) => {
        unnotify(dresser, RUNNING);
        notify(dresser, {
          key: 'deals',
          kind: 'deal',
          title: 'The search did not finish',
          body: reason,
          link: '#wardrobe-wanted',
        }).catch(() => {});
      },
    },
  );
}

function queueDailyChecks({ store, jobs }: Dresser) {
  const now = Date.now();
  if (now - (store.kv<number>(CHECKED) ?? 0) > 22 * HOUR && store.all('deal').length) {
    store.setKv(CHECKED, now);
    jobs.add('deals.check', {}, { key: 'deals.check' });
  }
  for (const watch of store.all('watch')) {
    if (watch.state === 'on' && (watch.next ?? 0) <= now) {
      // at no fixed minute, so that shops are not all asked at once
      const at = now + Math.random() * 20 * MINUTE;
      jobs.add('watch.check', { id: watch.id }, { key: `watch:${watch.id}`, at });
    }
  }
}

export function shopJobs(dresser: Dresser) {
  onSearch(dresser);
  dresser.jobs.on('deals.check', () => recheckFinds(dresser), { tries: 1, lane: 'deals' });
  dresser.jobs.on('watch.check', ({ id }: { id: string }) => checkWatch(dresser, id), {
    tries: 1,
    lane: 'net',
  });
  dresser.jobs.every(HOUR, () => queueDailyChecks(dresser), 15_000);
}
