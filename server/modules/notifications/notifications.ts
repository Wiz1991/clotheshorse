// Everything that taps the person on the shoulder: notices inside the app, Web Push to phones, and an ntfy topic.
import type { Notice } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { id } from '../../core/store.ts';
import { canReachPerson, send } from './delivery.ts';

export type NewNotice = Omit<Notice, 'id' | 'at'>;

const DISMISSED = 'dismissed';
/** The words of dismissed notices, by key. */
const dismissedWords = ({ store }: Dresser) => store.kv<Record<string, string>>(DISMISSED) ?? {};
const wordsOf = ({ title, body }: Pick<Notice, 'title' | 'body'>) => title + '\n' + (body ?? '');

/** One notice per key: calling again with the same key updates it quietly. `push` also sends it to phones, once per key.
 *  A notice the person dismissed stays away until its words change or unnotify() has cleared it. */
export async function notify(
  dresser: Dresser,
  notice: NewNotice,
  options: { push?: boolean } = {},
) {
  const { store } = dresser;
  if (dismissedWords(dresser)[notice.key] === wordsOf(notice)) {
    return;
  }
  const old = store.all('notice').find(one => one.key === notice.key);
  const next: Notice = { ...notice, id: old?.id ?? id('n'), at: old?.at ?? Date.now() };
  if (!old || JSON.stringify({ ...old, ...notice }) !== JSON.stringify(old)) {
    store.change(() => store.put('notice', next));
  }
  if (options.push) {
    await push(dresser, next);
  }
}
/** Take a notice back because it is no longer true. */
export function unnotify(dresser: Dresser, key: string) {
  const { store } = dresser;
  const notices = store.all('notice').filter(notice => notice.key === key);
  const { [key]: words, ...others } = dismissedWords(dresser);
  if (words !== undefined) {
    store.setKv(DISMISSED, others);
  }
  if (notices.length) {
    store.change(() => notices.forEach(notice => store.del('notice', notice.id)));
  }
}
export const dismiss = (dresser: Dresser, noticeId: string) => {
  const { store } = dresser;
  return store.change(() => {
    const notice = store.need('notice', noticeId);
    const others = Object.entries(dismissedWords(dresser))
      .filter(([key]) => key !== notice.key)
      .slice(-199);
    store.setKv(DISMISSED, Object.fromEntries([...others, [notice.key, wordsOf(notice)]]));
    store.del('notice', noticeId);
  }, 'Dismissed');
};

/* ---------- not a nag ---------- */
const NIGHT_FROM = 22 * 60;
const NIGHT_UNTIL = 7 * 60 + 30;
export const isNight = (now = Date.now()) => {
  const date = new Date(now);
  const minute = date.getHours() * 60 + date.getMinutes();
  return minute >= NIGHT_FROM || minute < NIGHT_UNTIL;
};

const PUSHES_A_DAY = 3;
const HAS_DEADLINE: Notice['kind'][] = ['wash', 'trip', 'plan'];
const SENT_TODAY = 'push:count';
const today = () => new Date().toDateString();
const setSentToday = ({ store }: Dresser, count: number) =>
  store.setKv(SENT_TODAY, { day: today(), n: count });

const WAITING = 'push:waiting';
/** How often each waiting notice was tried, by key. */
const waiting = ({ store }: Dresser) => store.kv<Record<string, number>>(WAITING) ?? {};
const keepWaiting = (dresser: Dresser, key: string, tries: number) =>
  dresser.store.setKv(WAITING, { ...waiting(dresser), [key]: tries });
const stopWaiting = (dresser: Dresser, key: string) => {
  const all = waiting(dresser);
  if (key in all) {
    const { [key]: _, ...others } = all;
    dresser.store.setKv(WAITING, Object.keys(others).length ? others : null);
  }
};

const pushedKey = (key: string) => 'push:' + key;
/** Once per key, three a day, none at night. What comes up at night waits for the morning and is dropped if it is no longer true by then. */
async function push(dresser: Dresser, notice: Notice) {
  const { store } = dresser;
  const { key } = notice;
  if (!canReachPerson(dresser) || store.known(pushedKey(key))) {
    return;
  }
  if (isNight()) {
    return keepWaiting(dresser, key, waiting(dresser)[key] ?? 0);
  }
  const lastCount = store.kv<{ day: string; n: number }>(SENT_TODAY);
  const sentToday = lastCount?.day === today() ? lastCount.n : 0;
  // the last one is kept for something with a deadline
  const limit = HAS_DEADLINE.includes(notice.kind) ? PUSHES_A_DAY : PUSHES_A_DAY - 1;
  if (sentToday >= limit) {
    return;
  }
  store.firstTime(pushedKey(key));
  setSentToday(dresser, sentToday + 1);
  const { sent, failed } = await send(dresser, notice);
  if (!sent) {
    const tries = waiting(dresser)[key] ?? 0;
    const countNow = store.kv<{ n: number }>(SENT_TODAY)?.n ?? 1;
    setSentToday(dresser, Math.max(0, countNow - 1));
    store.forget(pushedKey(key));
    if (failed && tries < 3) {
      return keepWaiting(dresser, key, tries + 1);
    }
  }
  stopWaiting(dresser, key);
}
/** Send what waited for the morning, or for the network, if it still holds. */
export async function sendWaiting(dresser: Dresser) {
  if (isNight()) {
    return;
  }
  const { store } = dresser;
  for (const key of Object.keys(waiting(dresser))) {
    const notice = store.all('notice').find(one => one.key === key);
    if (notice) {
      await push(dresser, notice);
    }
    if (!notice || store.known(pushedKey(key))) {
      stopWaiting(dresser, key);
    }
  }
}
