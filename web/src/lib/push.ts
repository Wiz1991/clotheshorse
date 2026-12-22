// Alerts on this device. Browsers only allow them over https, and iPhones and iPads only for an app that was added to the Home Screen.
import { api } from './api.ts';
import { isIos, standalone } from './pwa.tsx';
export type PushState = 'on' | 'off' /* can be switched on */ | 'https' | 'homescreen' | 'old' | 'blocked' | 'unsupported';
const raw = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));
const current = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription() ?? null; // Safari has no pushManager outside the Home Screen
const publicKey = async () => { const r = await api<{ key?: string; data?: { key: string } | string }>('GET', '/api/push/key'); return r.key ?? (typeof r.data === 'string' ? r.data : r.data?.key) ?? ''; };

/** The first thing standing in the way on this device, or whether alerts are on. */
export async function pushState(): Promise<PushState> {
  if (!isSecureContext) return 'https';
  if (!('PushManager' in window) || !('Notification' in window)) { if (!isIos()) return 'unsupported'; const v = +(/OS (\d+)[_.]\d+/.exec(navigator.userAgent)?.[1] ?? 99); return standalone() || v < 16 ? 'old' : 'homescreen'; }
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && await current() ? 'on' : 'off';
}
/** Must be called straight from a tap, or the browser refuses to ask. */
export async function enablePush(): Promise<PushState> {
  if (await Notification.requestPermission() !== 'granted') return pushState();
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error('This page is not ready for alerts yet. Reload it and try again.')), 8000))]);
  const key = await publicKey(), applicationServerKey = raw(key); let s = await reg.pushManager.getSubscription();
  // made for another server or an older key: it would never receive anything
  if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(applicationServerKey)) { await s.unsubscribe(); s = null; }
  try { s ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }); } catch { throw new Error('This browser could not reach its alert service. Check the connection and try again.'); }
  await api('POST', '/api/push/subscribe', s.toJSON()); return 'on';
}
export async function disablePush() { const s = await current(); if (!s) return; await api('DELETE', '/api/push/subscribe', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); }
