// Brings a message out of the app: to every phone and to the ntfy topic.
import type { Notice } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { Fail } from '../../core/store.ts';
import { sendToTopic } from './ntfy.ts';
import { appAddress, sendToPhones, subscriptions } from './phones.ts';

export const canReachPerson = (dresser: Dresser) =>
  subscriptions(dresser).length > 0 || !!dresser.store.settings().ntfy;

const absoluteLink = (dresser: Dresser, link = '') => {
  if (/^https?:\/\//.test(link)) {
    return link;
  }
  const address = appAddress(dresser);
  return address ? address + '/' + link.replace(/^\//, '') : undefined;
};

type Message = Pick<Notice, 'key' | 'title' | 'body' | 'link' | 'kind'>;
/** Send to every phone and the ntfy topic. Says how many took it and how many failed for a reason that may pass. */
export async function send(dresser: Dresser, message: Message, ttl = 12 * 3600) {
  const { key, title, body, link = '', kind } = message;
  const url = absoluteLink(dresser, link);
  const payload = JSON.stringify({
    title: title.slice(0, 120),
    body: (body ?? '').slice(0, 400),
    link,
    url: url ?? '/' + link,
    tag: key.slice(0, 120),
    kind,
  });
  const phones = await sendToPhones(dresser, { key, payload, ttl });
  const topicTookIt = await sendToTopic(dresser, { title, body, url });
  return {
    sent: phones.sent + (topicTookIt === true ? 1 : 0),
    failed: phones.failed + (topicTookIt === false ? 1 : 0),
    gone: phones.gone,
  };
}

export async function pushTest(dresser: Dresser) {
  if (!canReachPerson(dresser)) {
    throw new Fail(409, 'no_push', 'No phone is set up for notifications yet. Turn them on first.');
  }
  const { sent, gone } = await send(
    dresser,
    {
      key: 'test',
      kind: 'setup',
      title: 'Notifications work',
      body: 'This is how Dresser will remind you.',
      link: '#today',
    },
    300,
  );
  if (!sent) {
    throw new Fail(502, 'push_failed', reasonNothingWasSent(dresser, gone > 0));
  }
  return { sent };
}
function reasonNothingWasSent({ store }: Dresser, isPhoneGone: boolean) {
  if (isPhoneGone) {
    return 'That phone is no longer registered. Turn notifications off and on again.';
  }
  const push = store.get('integration', 'push');
  if (push?.state === 'error') {
    return push.detail!;
  }
  return store.get('integration', 'ntfy')?.detail ?? 'The notification could not be sent.';
}
