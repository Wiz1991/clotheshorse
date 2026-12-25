// Brings a message out of the app: to every phone and to the ntfy topic.
import type { Notice } from '../../../shared/types.ts';
import type { Dresser } from '../../core/context.ts';
import { decodeAddress } from '../../core/decode-address.ts';
import { mark } from '../../core/integrations.ts';
import { Fail } from '../../core/store.ts';
import { appAddress, sendToPhones, subscriptions } from './phones.ts';

// An ntfy topic. Its address may be on the home network, that is where many people run ntfy. It can hold a user and password. Never logged.

/** Whether ntfy took the message, null when there is no topic to send to. */
async function sendToTopic(
  dresser: Dresser,
  message: { title: string; body?: string; url?: string },
): Promise<boolean | null> {
  const address = addressOf(dresser.store.settings().ntfy);
  if (!address) {
    return null;
  }
  const { server, topic } = readAddress(address);
  if (!/^https?:$/.test(address.protocol) || !topic) {
    mark(
      dresser,
      'ntfy',
      'error',
      'The address must end with a topic, like https://ntfy.sh/my-topic.',
    );
    return null;
  }
  const authorization = authorizationOf(address);
  try {
    const response = await fetch(server, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
      headers: { 'content-type': 'application/json', ...(authorization && { authorization }) },
      // sent as JSON: titles hold ° and accents, which headers cannot
      body: JSON.stringify({
        topic,
        title: message.title.slice(0, 200),
        message: (message.body || message.title).slice(0, 1000),
        ...(message.url && { click: message.url }),
      }),
    });
    await response.body?.cancel();
    if (!response.ok) {
      mark(dresser, 'ntfy', 'error', refusal(response.status));
      return false;
    }
    mark(dresser, 'ntfy', 'on');
    return true;
  } catch {
    mark(dresser, 'ntfy', 'error', 'ntfy could not be reached.');
    return false;
  }
}

function addressOf(setting: string | undefined): URL | null {
  if (!setting) {
    return null;
  }
  try {
    return new URL(setting);
  } catch {
    return null;
  }
}
/** The last part of the path is the topic, what comes before it is where the server is. */
function readAddress(address: URL) {
  const path = address.pathname.split('/').filter(Boolean);
  const topic = decodeAddress(path.pop() ?? '');
  const folders = path.map(folder => folder + '/').join('');
  return { topic, server: address.origin + '/' + folders + address.search };
}
function authorizationOf({ username, password }: URL) {
  if (!username) {
    return undefined;
  }
  const login = `${decodeAddress(username)}:${decodeAddress(password)}`;
  return 'Basic ' + Buffer.from(login).toString('base64');
}
const refusal = (status: number) =>
  status === 401 || status === 403
    ? 'ntfy refused this topic. Check the user and password in the address.'
    : `ntfy answered ${status}.`;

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
      body: 'This is how Komoda will remind you.',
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
