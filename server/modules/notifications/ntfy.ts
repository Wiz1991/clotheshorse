// An ntfy topic. Its address may be on the home network, that is where many people run ntfy. It can hold a user and password. Never logged.

import type { Dresser } from '../../core/context.ts';
import { decodeAddress } from '../../core/decode-address.ts';
import { mark } from '../../core/integrations.ts';

/** Whether ntfy took the message, null when there is no topic to send to. */
export async function sendToTopic(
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
