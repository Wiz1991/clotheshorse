// Web Push: the phones of a person, and sending to them.
import { createHash } from 'node:crypto';
import { Agent } from 'node:https';
import * as webpush from 'web-push';
import type { Dresser } from '../../core/context.ts';
import { mark } from '../../core/integrations.ts';
import { publicLookup } from '../../core/network-address.ts';
import { Fail } from '../../core/store.ts';

export interface PhoneSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  added: number;
}
const SUBSCRIPTIONS = 'push:subs';
export const subscriptions = ({ store }: Dresser) =>
  store.kv<PhoneSubscription[]>(SUBSCRIPTIONS) ?? [];
const showInSettings = (dresser: Dresser) => {
  const count = subscriptions(dresser).length;
  if (count) {
    mark(dresser, 'push', 'on', `${count} ${count === 1 ? 'device' : 'devices'}`);
  } else {
    mark(dresser, 'push', 'off');
  }
};

/** Made once and kept: phones are tied to this key, a new one would silence them all. */
export function pushKeys({ secrets }: Dresser) {
  const kept = secrets.json<{ publicKey: string; privateKey: string }>('vapid');
  if (kept?.publicKey) {
    return kept;
  }
  const made = webpush.generateVAPIDKeys();
  secrets.set('vapid', JSON.stringify(made));
  return made;
}

const isPublicPushAddress = ({ protocol, hostname }: URL) =>
  protocol === 'https:' &&
  hostname.includes('.') &&
  !/^[\d.]+$|:/.test(hostname) &&
  !/\.(local|internal|lan|home|arpa)$/i.test(hostname);
export function subscribe(
  dresser: Dresser,
  { endpoint, keys }: Omit<PhoneSubscription, 'added'>,
  origin?: string,
) {
  if (!isPublicPushAddress(new URL(endpoint))) {
    throw new Fail(
      400,
      'bad_push',
      'This browser gave an address that notifications cannot be sent to.',
    );
  }
  const others = subscriptions(dresser).filter(phone => phone.endpoint !== endpoint);
  dresser.store.setKv(SUBSCRIPTIONS, [...others, { endpoint, keys, added: Date.now() }].slice(-20));
  if (origin && /^https:\/\//.test(origin)) {
    dresser.store.setKv('push:origin', origin);
  }
  showInSettings(dresser);
}
const forgetPhones = (dresser: Dresser, endpoints: string[]) =>
  dresser.store.setKv(
    SUBSCRIPTIONS,
    subscriptions(dresser).filter(phone => !endpoints.includes(phone.endpoint)),
  );
export function unsubscribe(dresser: Dresser, endpoint: string) {
  forgetPhones(dresser, [endpoint]);
  showInSettings(dresser);
}

/** Public address of this app: DRESSER_URL, or else where notifications were switched on. */
export const appAddress = ({ store }: Dresser) =>
  (process.env.DRESSER_URL || store.kv<string>('push:origin') || '').replace(/\/+$/, '');

/** The address of a phone's push service comes from the browser, so it may only lead to the public internet. */
const agent = new Agent({ lookup: publicLookup });
/** Send to every phone. A phone that is no longer registered is forgotten. */
export async function sendToPhones(
  dresser: Dresser,
  message: { key: string; payload: string; ttl: number },
) {
  const phones = subscriptions(dresser);
  let sent = 0;
  let failed = 0;
  let problem = '';
  const gone: string[] = [];
  if (!phones.length) {
    return { sent, failed, gone: 0 };
  }
  const address = appAddress(dresser);
  const options = {
    vapidDetails: {
      subject: /^https:\/\/(?!localhost)/.test(address) ? address : 'mailto:dresser@example.com',
      ...pushKeys(dresser),
    },
    TTL: message.ttl,
    topic: createHash('sha256').update(message.key).digest('base64url').slice(0, 32),
    urgency: 'normal' as const,
    timeout: 10_000,
    agent,
  };
  await Promise.all(
    phones.map(async ({ endpoint, keys }) => {
      try {
        await webpush.sendNotification({ endpoint, keys }, message.payload, options);
        sent++;
      } catch (error) {
        const status = (error as { statusCode?: number } | undefined)?.statusCode;
        if (status === 404 || status === 410) {
          gone.push(endpoint);
          return;
        }
        failed++;
        problem = status
          ? `The push service answered ${status}.`
          : 'The push service could not be reached.';
      }
    }),
  );
  if (gone.length) {
    forgetPhones(dresser, gone);
  }
  if (problem && !sent) {
    mark(dresser, 'push', 'error', problem);
  } else {
    showInSettings(dresser);
  }
  return { sent, failed, gone: gone.length };
}
