// Alerts on this device. Browsers only allow them over https, and iPhones and iPads only for an app that was added to the Home Screen.
import { api } from './api.ts';
import { isIos, standalone } from './pwa.tsx';

/** `off`: can be switched on. */
export type PushState = 'on' | 'off' | 'https' | 'homescreen' | 'old' | 'blocked' | 'unsupported';

const FIRST_IOS_WITH_ALERTS = 16;
const LONGEST_WAIT = 8000;

function decodeKey(key: string) {
  const base64 = key.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(key.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), letter => letter.charCodeAt(0));
}

async function findSubscription() {
  const registration = await navigator.serviceWorker?.getRegistration();
  // Safari has no pushManager outside the Home Screen
  return (await registration?.pushManager?.getSubscription()) ?? null;
}

async function fetchPublicKey() {
  const { key, data } = await api<{ key?: string; data?: { key: string } | string }>(
    'GET',
    '/api/push/key',
  );
  return key ?? (typeof data === 'string' ? data : data?.key) ?? '';
}

/** Why this browser has no alerts at all. */
function explainMissing(): PushState {
  if (!isIos()) {
    return 'unsupported';
  }
  const version = Number(/OS (\d+)[_.]\d+/.exec(navigator.userAgent)?.[1] ?? 99);
  return standalone() || version < FIRST_IOS_WITH_ALERTS ? 'old' : 'homescreen';
}

/** The first thing standing in the way on this device, or whether alerts are on. */
export async function pushState(): Promise<PushState> {
  if (!isSecureContext) {
    return 'https';
  }
  if (!('PushManager' in window) || !('Notification' in window)) {
    return explainMissing();
  }
  if (Notification.permission === 'denied') {
    return 'blocked';
  }
  return Notification.permission === 'granted' && (await findSubscription()) ? 'on' : 'off';
}

const waitForServiceWorker = () =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => {
      const giveUp = () =>
        reject(new Error('This page is not ready for alerts yet. Reload it and try again.'));
      setTimeout(giveUp, LONGEST_WAIT);
    }),
  ]);

/** Made for another server or an older key: it would never receive anything. */
function isForOtherKey(subscription: PushSubscription, key: Uint8Array) {
  const current = subscription.options.applicationServerKey;
  return !!current && String(new Uint8Array(current)) !== String(key);
}

async function subscribe(manager: PushManager, applicationServerKey: Uint8Array<ArrayBuffer>) {
  const known = await manager.getSubscription();
  if (known && !isForOtherKey(known, applicationServerKey)) {
    return known;
  }
  await known?.unsubscribe();
  try {
    return await manager.subscribe({ userVisibleOnly: true, applicationServerKey });
  } catch {
    throw new Error(
      'This browser could not reach its alert service. Check the connection and try again.',
    );
  }
}

/** Must be called straight from a tap, or the browser refuses to ask. */
export async function enablePush(): Promise<PushState> {
  if ((await Notification.requestPermission()) !== 'granted') {
    return pushState();
  }
  const { pushManager } = await waitForServiceWorker();
  const subscription = await subscribe(pushManager, decodeKey(await fetchPublicKey()));
  await api('POST', '/api/push/subscribe', subscription.toJSON());
  return 'on';
}

export async function disablePush() {
  const subscription = await findSubscription();
  if (!subscription) {
    return;
  }
  await api('DELETE', '/api/push/subscribe', { endpoint: subscription.endpoint }).catch(() => {});
  await subscription.unsubscribe();
}
