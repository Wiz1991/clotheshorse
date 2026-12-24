// Putting Dresser on a phone's home screen or in a computer's dock. Chrome and Edge can ask; Safari cannot, so there the two steps are shown.
import { useState, useSyncExternalStore } from 'react';
import { Icon, Sheet, type IconName } from '../ui/kit.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { isIos, standalone, useUpdate } from './pwa.tsx';
type Ask = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
export type How = 'ask' | 'ios' | 'mac' | 'https' | null;
let ask: Ask | null = null, installed = false; const subs = new Set<() => void>(), tell = () => subs.forEach(f => f()), sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Safari on a Mac, which can add to the Dock since version 17. */
const macSafari = () => /Macintosh/.test(navigator.userAgent) && !/Chrom|Edg|Firefox|OPR/.test(navigator.userAgent) && +(/Version\/(\d+).*Safari/.exec(navigator.userAgent)?.[1] ?? 0) >= 17;
/** How it goes on this device. Nothing when Dresser runs as an app already, or this browser has no way: Chrome stays silent when Dresser is installed. */
const how = (): How => installed || standalone() ? null : !isSecureContext ? 'https' : ask ? 'ask' : isIos() ? 'ios' : macSafari() ? 'mac' : null;
export const useInstall = () => useSyncExternalStore(sub, how);
/** Called once at the start: the browser says only once that it can ask. */
export function watchInstall() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e as Ask; tell(); });
  addEventListener('appinstalled', () => { installed = true; ask = null; settle(); });
}
async function run() { const a = ask; if (!a) return; ask = null; await a.prompt(); if ((await a.userChoice).outcome === 'accepted') installed = true; tell(); }

/* ---- the offer after the first sign-in on a phone, once ---- */
const KEY = 'dresser.install', read = () => { try { return localStorage.getItem(KEY); } catch { return 'done'; } }, write = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* private window: no offer */ } tell(); };
const settle = () => write('done'), offered = () => read() === 'offer';
const phone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
/** Someone is signed in here, on their own device. */
export const offerInstall = () => { if (!read() && phone() && !standalone()) write('offer'); };

/** As Safari shows it on iOS 26.3 and 27.3: an iPhone keeps Share in a menu, and since 26 the share sheet hides the rest behind View More. Its version is in "Version/", the one after "OS" no longer counts up. */
function steps(how: 'ios' | 'mac'): [IconName, string][] {
  if (how === 'mac') return [['share', 'Share'], ['dock', 'Add to Dock']];
  const ua = navigator.userAgent, v = +(/Version\/(\d+)/.exec(ua)?.[1] ?? 0), first: [IconName, string][] = !/iPhone|iPod/.test(ua) || v < 26 ? [] : v === 26 ? [['more', 'More']] : [['pagemenu', 'Page menu']];
  return [...first, ['share', 'Share'], ...(v < 26 ? [] : [['chevron', 'View More']] as [IconName, string][]), ['addhome', 'Add to Home Screen']];
}
const Steps = ({ how, close }: { how: 'ios' | 'mac'; close: () => void }) => <Sheet title="Install app" close={close}><ol className="divide-y border-y">{steps(how).map(([icon, text]) => <li key={text} className="flex min-h-14 items-center gap-4 text-sm"><Icon k={icon} size={24} />{text}</li>)}</ol></Sheet>;
/** The button for it, or null. */
export function useInstallButton() {
  const k = useInstall(), [open, set] = useState(false);
  return { how: k, press: () => { if (k === 'ask') run(); else if (k === 'ios' || k === 'mac') set(true); }, sheet: open && (k === 'ios' || k === 'mac') ? <Steps how={k} close={() => set(false)} /> : null };
}
/** Above the tab bar, where the update message also comes; that one goes first. */
export function InstallBar() {
  const on = useSyncExternalStore(sub, offered), update = useUpdate(), { how: k, press, sheet } = useInstallButton();
  return <>{on && !update && (k === 'ask' || k === 'ios') && <div className="fixed bottom-[calc(5rem+var(--dock,0px)+env(safe-area-inset-bottom,0px))] left-1/2 z-40 flex w-max -translate-x-1/2 items-center rounded-md border bg-background p-1 text-sm lg:bottom-[calc(1.5rem+var(--dock,0px))]" role="region" aria-label="Install app"><Button type="button" variant="ghost" size="sm" onClick={() => { press(); settle(); }}><Icon k="addhome" size={18} />Install app</Button><Button type="button" variant="ghost" size="icon" aria-label="Dismiss" title="Dismiss" onClick={settle}><Icon k="close" size={16} /></Button></div>}{sheet}</>;
}
