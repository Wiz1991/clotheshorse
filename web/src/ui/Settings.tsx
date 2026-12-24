// The last part of You. Only what belongs to the person or this device: connections, alerts, tablets, backup. The washing machine is in Laundry, and everything about the server in its .env.
// Every choice is saved as it is made. #you-weather and friends open one sheet straight away.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { renderSVG } from 'uqr';
import type { Integration, Settings as Prefs } from '../../../shared/types.ts';
import { api, whose } from '../lib/api.ts';
import { disablePush, enablePush, pushState, type PushState } from '../lib/push.ts';
import { useInstallButton } from '../lib/install.tsx';
import { forget } from '../lib/pwa.tsx';
import { leaving } from '../lib/who.ts';
import { useApp } from '../lib/store.tsx';
import { useList } from '../lib/list.ts';
import { able, cap, date, n, time } from '../lib/words.ts';
import { countries, currencies, currencyOf } from '../lib/world.ts';
import { CalendarMark, Connect, GmailMark } from '../ui/Google.tsx';
import { Field, Icon, Seg, Sheet, Spinner } from '../ui/kit.tsx';
import { Head } from '../ui/Pieces.tsx';
import { PlaceSearch, type Place } from '../ui/PlaceSearch.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Remembered } from './Remembered.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Input } from '../ui/shadcn/input.tsx';
import { Progress } from '../ui/shadcn/progress.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Switch } from '../ui/shadcn/switch.tsx';

interface Secrets { mail: { set: boolean; user?: string }; google: { /** set up on this server */ ready: boolean; mail: boolean; calendar: boolean; user?: string }; calendar: { set: boolean; hosts: string[] }; ntfy: { set: boolean; host?: string } }
interface System { version: string; url: string | null; pictures: { n: number; bytes: number } }
const SHEETS = ['mail', 'weather', 'here', 'tablet', 'restore'] as const;
type Open = (typeof SHEETS)[number] | null;
/** Small facts that are not part of the shared state. Read again when `when` changes. */
function useGet<T>(url: string, when: unknown): T | null { const [d, set] = useState<T | null>(null); useEffect(() => { let on = true; api<{ data: T }>('GET', url).then(r => on && set(r.data), () => {}); return () => { on = false; }; }, [url, when]); return d; }
const size = (b: number) => b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : b < 1e9 ? `${Math.round(b / 1e6)} MB` : `${(b / 1e9).toFixed(1)} GB`;
const HOURS = Array.from({ length: 18 }, (_, i) => i + 5);
const EVERY: ['never' | 'weekly' | 'daily', string][] = [['never', 'Off'], ['weekly', 'Weekly'], ['daily', 'Daily']];
const stateOf = (all: Integration[], id: Integration['id']) => all.find(i => i.id === id), hostOf = (u: string) => { try { return new URL(u).host; } catch { return u; } };
const touch = 'h-11 pointer-fine:h-9';

/* ---------- pieces ---------- */
function Row({ icon, title, note, children }: { icon?: ReactNode; title: ReactNode; note?: ReactNode; children?: ReactNode }) { return <div className="flex min-h-15 items-center gap-4 py-2">{icon && <span className="grid w-6 shrink-0 place-items-center">{icon}</span>}<div className="min-w-0 flex-1"><h3 className="text-sm font-normal">{title}</h3>{note && <p className="text-[13px] text-muted-foreground [overflow-wrap:anywhere]">{note}</p>}</div>{children && <div className="flex shrink-0 items-center gap-2">{children}</div>}</div>; }
const Rows = ({ children }: { children: ReactNode }) => <div className="divide-y border-y empty:hidden">{children}</div>;
const Note = ({ children }: { children: ReactNode }) => <p className="text-[13px] text-muted-foreground">{children}</p>;
const Bad = ({ children }: { children: ReactNode }) => children ? <p className="text-sm text-destructive" role="alert">{children}</p> : null;
const Foot = ({ children }: { children: ReactNode }) => <div className="flex justify-end gap-2">{children}</div>;
const Small = ({ name, children, ...p }: { name?: string } & React.ComponentProps<typeof Button>) => <Button type="button" variant="outline" size="sm" aria-label={name} {...p}>{children}</Button>;
/** The label is part of the target, so a finger does not have to hit the switch itself. */
const Flip = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => <label className={'-my-1 flex cursor-pointer items-center pl-4 ' + touch}><span className="sr-only">{label}</span><Switch checked={on} onCheckedChange={set} /></label>;
const Choose = ({ label, value, set, options, id, full }: { label: string; value: string; set: (v: string) => void; options: [string, string][]; id?: string; full?: boolean }) => <Select value={value} onValueChange={set}><SelectTrigger id={id} aria-label={label} className={'h-11! pointer-fine:h-9! ' + (full ? 'w-full' : 'max-w-[11.5rem] sm:max-w-64')}><SelectValue /></SelectTrigger><SelectContent position="popper" align="end" className="max-h-80">{options.map(([v, t]) => <SelectItem key={v} value={v} className="min-h-11 pointer-fine:min-h-8">{t}</SelectItem>)}</SelectContent></Select>;
/** Text that is saved when the person leaves the field or presses Enter. */
function Saved({ value, save, label, ...p }: { value: string; save: (v: string) => void; label: string } & Omit<React.ComponentProps<'input'>, 'value'>) {
  const [v, set] = useState(value); useEffect(() => set(value), [value]); const done = () => { const t = v.trim(); if (!t && p.required) set(value); else if (t !== value) save(t); };
  return <Input {...p} aria-label={label} className={'w-44 sm:w-56 ' + touch} value={v} onChange={e => set(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') set(value); }} />;
}
/* ---------- appearance ---------- */
type Look = 'system' | 'light' | 'dark';
/** Kept on this device. web/public/theme.js applies it before the first paint. */
function Theme() {
  const [v, set] = useState<Look>(() => { const d = document.documentElement.dataset.theme; return d === 'light' || d === 'dark' ? d : 'system'; });
  const pick = (t: Look) => { set(t); try { t === 'system' ? localStorage.removeItem('dresser.theme') : localStorage.setItem('dresser.theme', t); } catch { /* private window: lasts until it is closed */ } (window as unknown as { dresserTheme?: (t: string) => void }).dresserTheme?.(t); };
  return <Row title="Theme"><Seg label="Theme" value={v} set={pick} options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} /></Row>;
}

/** The list on the left of a laptop. It follows the scrolling, and a press moves there. */
function Nav({ names, ids }: { names: string[]; ids: string }) {
  const [at, setAt] = useState(0), hold = useRef(0);
  useEffect(() => { const look = () => { if (Date.now() < hold.current) return; const all = names.map((_, i) => document.getElementById(ids + i)?.getBoundingClientRect().top ?? 1e6), end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4; setAt(end && scrollY > 0 ? names.length - 1 : Math.max(0, all.filter(y => y < 140).length - 1)); }; addEventListener('scroll', look, { passive: true }); return () => removeEventListener('scroll', look); }, [names, ids]);
  const to = (i: number) => { hold.current = Date.now() + 900; setAt(i); const e = document.getElementById(ids + i); e?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); e?.focus({ preventScroll: true }); };
  return <nav aria-label="Settings" className="sticky top-24 hidden self-start pt-1 lg:block"><ul className="grid">{names.map((t, i) => <li key={t}><button type="button" aria-current={i === at ? 'true' : undefined} onClick={() => to(i)} className="flex min-h-11 w-full pointer-fine:min-h-9 items-center py-1.5 text-left text-sm text-muted-foreground hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground">{t}</button></li>)}</ul></nav>;
}
const NAMES = ['General', 'Connections', 'Alerts', 'Tablet', 'Data', 'Account'];
export function Settings({ id }: { id: string }) {
  const { s, act, say } = useApp(), t = s.settings, asked = id === 'place' ? 'weather' : id, [open, setOpen] = useState<Open>(SHEETS.find(k => k === asked) ?? null), ids = useId();
  const secrets = useGet<Secrets>('/api/secrets', s.rev), google = secrets?.google, sys = useGet<System>('/api/system', s.rev), close = () => setOpen(null), mail = stateOf(s.integrations, 'mail'), cal = stateOf(s.integrations, 'calendar');
  const save = (p: { [K in keyof Prefs]?: Prefs[K] | null }, text = 'Saved') => act('PATCH', '/api/settings', p, text), samples = s.items.filter(i => i.sample).length, url = sys?.url ?? null, short = (i?: Integration) => i?.state === 'error' ? <span className="text-destructive">{i.detail?.split(/(?<=\.) /)[0].replace(/\.$/, '') ?? 'Not working'}</span> : undefined;
  const none = google && !google.ready ? 'Not set up on this server' : null;
  const out = async () => { const stay = leaving(); try { await disablePush().catch(() => {}); await api('POST', '/api/logout'); location.hash = '#today'; dispatchEvent(new Event('dresser:signed-out')); /* App reloads and clears this browser */ } catch (e) { stay(); await forget(); say((e as Error).message, { bad: true }); } };
  const body: ReactNode[] = [
    <Rows>
      <Row title="Name"><Saved label="Name" value={t.name ?? ''} save={v => save({ name: v || null })} autoComplete="given-name" maxLength={60} /></Row>
      <Theme />
      <Row title="Country"><Choose label="Country" value={t.country} set={v => save({ country: v, currency: currencyOf(v) ?? t.currency })} options={countries(t.country)} /></Row>
      <Row title="Currency"><Choose label="Currency" value={t.currency} set={v => save({ currency: v })} options={currencies(t.currency)} /></Row>
      {able(s, 'pictures') && <Row title="Flat lays" note="Redraws new clothes when there is no shop picture"><Flip label="Flat lays" on={t.flatAuto} set={v => save({ flatAuto: v })} /></Row>}
    </Rows>,
    <Rows>
      <Row icon={<GmailMark />} title="Gmail" note={google?.mail ? short(mail) ?? google.user ?? 'Connected' : none ?? 'Finds clothes you bought online'}>{!google?.mail ? <Connect part="mail" ready={!!google?.ready} /> : mail?.state === 'error' ? <Connect part="mail" again /> : <Small name="Gmail options" onClick={() => setOpen('mail')}>Options</Small>}</Row>
      {secrets?.mail.set && <Row icon={<Icon k="mail" />} title={secrets.mail.user ?? 'Mailbox'} note={short(google?.mail ? undefined : mail) ?? 'Connected'}><Small name="Remove mailbox" onClick={() => act('DELETE', '/api/mail', undefined, 'Mailbox removed')}>Remove</Small></Row>}
      <Row icon={<CalendarMark />} title="Google Calendar" note={google?.calendar ? short(cal) ?? 'Connected' : none ?? 'Outfits for your plans'}>{!google?.calendar ? <Connect part="calendar" ready={!!google?.ready} /> : cal?.state === 'error' ? <Connect part="calendar" again /> : <Small name="Disconnect Google Calendar" onClick={() => act('DELETE', '/api/google/calendar', undefined, 'Calendar disconnected')}>Disconnect</Small>}</Row>
      {t.calendars.map((u, k) => <Row key={u} icon={<Icon k="plan" />} title={hostOf(u)} note="Calendar link"><Small name={`Remove calendar ${k + 1}`} onClick={() => act('PATCH', '/api/settings', { calendars: t.calendars.filter((_, j) => j !== k) }, 'Calendar removed')}>Remove</Small></Row>)}
      <Row icon={<Icon k="sun" />} title="Weather" note={short(stateOf(s.integrations, 'weather')) ?? t.place?.name ?? 'Choose your town'}><Small name={t.place ? 'Change town' : 'Choose town'} variant={t.place ? 'outline' : 'default'} onClick={() => setOpen('weather')}>{t.place ? 'Change' : 'Choose'}</Small></Row>
    </Rows>,
    <Rows>
      <ThisDevice url={url} />
      {t.ntfy && <Row title="ntfy" note={short(stateOf(s.integrations, 'ntfy')) ?? hostOf(t.ntfy)}><Small name="Remove ntfy" onClick={() => act('PATCH', '/api/settings', { ntfy: null }, 'Removed')}>Remove</Small></Row>}
      <Row title="Reminders" note="Washes and plans"><Choose label="Reminder time" value={String(t.notifyAt)} set={v => save({ notifyAt: +v })} options={HOURS.map((h): [string, string] => [String(h), `${String(h).padStart(2, '0')}:00`])} /></Row>
      <Row title="Morning outfit"><Flip label="Morning outfit" on={t.morning} set={v => save({ morning: v })} /></Row>
    </Rows>,
    <Rows>
      <Row title="Tablet view" note="Today and laundry in large"><Button asChild variant="outline" size="sm"><a href="#wall" aria-label="Preview the tablet view">Preview</a></Button></Row>
      <Row title="This device" note="Turns it into the tablet"><Small name="Use this device as the tablet" onClick={() => setOpen('here')}>Use</Small></Row>
      <Row title="Another device" note="Scan a code with it"><Small name="Connect another device" onClick={() => setOpen('tablet')}>Connect</Small></Row>
      {s.tablets.map(x => <Row key={x.id} title={x.name} note={x.seen ? s.now - x.seen < 15 * 6e4 ? 'Online' : `Last seen ${date(x.seen)} ${time(x.seen)}` : 'Never used'}><Small name={`Remove ${x.name}`} onClick={() => act('DELETE', '/api/tablets/' + x.id, undefined, 'Tablet removed')}>Remove</Small></Row>)}
    </Rows>,
    <Rows>
      <Row title="Backup" note={`${n(s.items.length, 'item')}${sys?.pictures.n ? `, ${n(sys.pictures.n, 'picture')}, ${size(sys.pictures.bytes)}` : ''}`}><Button asChild variant="outline" size="sm"><a href="/api/export" download aria-label="Download backup"><Icon k="download" />Download</a></Button></Row>
      <Row title="Restore" note="Replaces everything here"><Small name="Restore backup" onClick={() => setOpen('restore')}><Icon k="upload" />Restore</Small></Row>
      <Row title="Sample wardrobe" note={samples ? n(samples, 'item') : undefined}>{samples ? <Small name="Remove sample wardrobe" onClick={() => act('DELETE', '/api/sample', undefined, 'Sample removed')}>Remove</Small> : <Small name="Add sample wardrobe" onClick={() => act('POST', '/api/sample', undefined, 'Sample added')}>Add</Small>}</Row>
    </Rows>,
    <Rows>
      <Row title={s.me?.email ?? 'Signed in'} note={sys?.version && `Version ${sys.version}`}><Small onClick={out}><Icon k="out" />Sign out</Small></Row>
      <InstallApp />
    </Rows>,
  ];
  return <>
    <div className="lg:grid lg:grid-cols-[180px_minmax(0,640px)] lg:gap-16"><Nav names={NAMES} ids={ids} />
      <div className="grid gap-10">{NAMES.map((name, i) => <section key={name} id={ids + i} tabIndex={-1} aria-label={name} className="scroll-mt-16 outline-none lg:scroll-mt-20"><Head title={name} />{body[i]}</section>)}<Remembered /></div></div>
    {open === 'weather' && <Weather i={stateOf(s.integrations, 'weather')} close={close} />}
    {open === 'mail' && google?.mail && <Mail close={close} />}
    {open === 'here' && <Here close={close} />}
    {open === 'tablet' && <NewTablet url={url} close={close} />}
    {open === 'restore' && <Restore close={close} now={{ clothes: s.items.length, pictures: sys?.pictures.n ?? 0 }} />}
  </>;
}

type Box = { i?: Integration; close: () => void };
/* ---------- weather ---------- */
function Weather({ i, close }: Box) {
  const { s, act } = useApp(), t = s.settings, p = t.place;
  const place = async (x: Place) => { const c = x.code && currencyOf(x.code) ? x.code : undefined; if (await act('PATCH', '/api/settings', { place: { name: x.name, lat: x.lat, lon: x.lon }, ...(c && c !== t.country && { country: c, currency: currencyOf(c) }) }, 'Saved')) close(); };
  return <Sheet title="Your town" close={close}>
    {p && <Rows><Row title={p.name} note={i?.state === 'error' ? i.detail : undefined}><Small name={`Remove ${p.name}`} onClick={async () => { if (await act('PATCH', '/api/settings', { place: null }, 'Removed')) close(); }}>Remove</Small></Row></Rows>}
    <PlaceSearch pick={place} suggest={!p} auto={!p} /></Sheet>;
}
/* ---------- order emails ---------- */
function Mail({ close }: { close: () => void }) {
  const { s, act } = useApp(), t = s.settings, [shop, setShop] = useState(''), [shops, setShops] = useList(t.mailShops, (mailShops, text) => act('PATCH', '/api/settings', { mailShops }, text));
  const add = (e: React.FormEvent) => { e.preventDefault(); const d = shop.trim().toLowerCase().replace(/^.*@|^https?:\/\/(www\.)?|^www\.|\/.*$/g, ''); if (!d) return; setShop(''); if (!shops.includes(d)) setShops(l => [...l.filter(x => x !== d), d], 'Shop added'); };
  return <Sheet title="Gmail" close={close}><Rows>
      <Row title="New orders"><Seg label="New orders" value={t.mailEvery} set={v => act('PATCH', '/api/settings', { mailEvery: v }, 'Saved')} options={EVERY} /></Row>
      <Row title="Past orders" note="Last 2 years"><Small name="Find past orders" onClick={async () => { if (await act('POST', '/api/mail/scan', { months: 24 }, 'Searching')) close(); }}>Find</Small></Row></Rows>
    <Accordion type="single" collapsible className="border-y"><AccordionItem value="shops"><AccordionTrigger className="font-normal"><span>Shops <span className="text-muted-foreground">{shops.length}</span></span></AccordionTrigger><AccordionContent className="grid gap-3 p-1 pb-4">
      <form className="flex gap-2" onSubmit={add}><Input className={touch} value={shop} onChange={e => setShop(e.target.value)} placeholder="shop.com" aria-label="Shop address" autoCapitalize="none" spellCheck={false} /><Button variant="outline" size="sm" disabled={!shop.trim()}>Add</Button></form>
      <ul className="max-h-72 divide-y overflow-y-auto border-y">{shops.map(d => <li key={d} className="flex items-center justify-between gap-3 py-0.5 text-sm">{d}<Button type="button" variant="ghost" size="icon" title="Remove" aria-label={`Remove ${d}`} onClick={() => setShops(l => l.filter(x => x !== d), 'Shop removed')}><Icon k="close" size={16} /></Button></li>)}</ul></AccordionContent></AccordionItem></Accordion>
    <div className="flex flex-wrap items-center justify-between gap-3"><Note>Only emails from these shops are read.</Note><Small name="Disconnect Gmail" onClick={async () => { if (await act('DELETE', '/api/google/mail', undefined, 'Gmail disconnected')) close(); }}>Disconnect</Small></div>
  </Sheet>;
}

/* ---------- notifications ---------- */
/** Only while Dresser is open in a browser that can install it. */
function InstallApp() { const { how, press, sheet } = useInstallButton(); return how && <><Row title="Install app" note={how === 'https' && 'Needs https on the server'}>{how !== 'https' && <Small name="Install app" onClick={press}>Install</Small>}</Row>{sheet}</>; }
function ThisDevice({ url }: { url: string | null }) {
  const { act, say } = useApp(), [st, set] = useState<PushState | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { const look = () => { pushState().then(set, () => set('unsupported')); }; look(); document.addEventListener('visibilitychange', look); return () => document.removeEventListener('visibilitychange', look); }, []);
  const flip = async () => { setBusy(true); try { if (st === 'on') { await disablePush(); set('off'); say('Alerts off'); } else { const r = await enablePush(); set(r); if (r === 'on') await act('POST', '/api/push/test', undefined, 'Alerts on'); } } catch (e) { say((e as Error).message, { bad: true }); } setBusy(false); };
  const why: Partial<Record<PushState, ReactNode>> = {
    https: url?.startsWith('https:') ? <>Needs https. Open <a className="underline underline-offset-4" href={url}>{hostOf(url)}</a></> : 'Needs https on the server', homescreen: 'In Safari: Share, Add to Home Screen, then open Dresser from there',
    old: 'Needs iOS 16.4 or later', blocked: `Blocked. Allow it in the ${/iPhone|iPad/.test(navigator.userAgent) ? 'device settings, Notifications' : 'browser, next to the address'}`, unsupported: 'Not supported by this browser',
  };
  return <Row title="This device" note={st && (why[st] ?? 'At most 3 a day')}>{st === 'on' && <Small name="Send test alert" onClick={() => act('POST', '/api/push/test', undefined, 'Test sent')}>Test</Small>}{(st === 'on' || st === 'off') && <Flip label="Alerts on this device" on={st === 'on'} set={() => { if (!busy) flip(); }} />}</Row>;
}

/* ---------- tablet, backup ---------- */
/** This browser stops being somebody's own and only shows the tablet view. The way back is signing in again. */
function Here({ close }: { close: () => void }) {
  const { say } = useApp(), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); const stay = leaving(); try { await disablePush().catch(() => {}); const { code } = await api<{ code: string }>('POST', '/api/tablets/code'); await api('POST', '/api/tablets/pair', { code, name: name.trim() || 'Tablet' }); await api('POST', '/api/logout'); location.hash = '#wall'; dispatchEvent(new Event('dresser:signed-out')); } catch (x) { stay(); say((x as Error).message, { bad: true }); setBusy(false); } };
  return <Sheet title="Use as tablet" close={close}><form className="grid gap-5" onSubmit={go}><p className="text-sm">This device will only show today's outfit and the laundry. To leave, hold the clock.</p><Field label="Name"><Input className="h-11" value={name} onChange={e => setName(e.target.value)} placeholder="Bathroom" maxLength={40} autoComplete="off" /></Field><Foot><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button disabled={busy}>Use as tablet</Button></Foot></form></Sheet>;
}
function NewTablet({ url, close }: { url: string | null; close: () => void }) {
  const { s } = useApp(), [code, setCode] = useState(''), [err, setErr] = useState(''), [ends, setEnds] = useState(0), [, tick] = useState(0), had = useRef(new Set(s.tablets.map(t => t.id))), added = s.tablets.find(t => !had.current.has(t.id));
  const make = () => { setErr(''); api<{ code: string; minutes: number }>('POST', '/api/tablets/code').then(r => { setCode(r.code); setEnds(Date.now() + r.minutes * 6e4); }, e => setErr(e.message)); };
  useEffect(make, []); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.round((ends - Date.now()) / 1000)), here = /^(localhost|127\.|\[?::1)/.test(location.hostname), at = url?.replace(/\/+$/, '') ?? (here ? null : location.origin), qr = useMemo(() => at && code ? renderSVG(`${at}/#tablet-${code}`, { border: 2 }) : '', [at, code]);
  if (added) return <Sheet title={added.name} close={close}><p className="flex items-center gap-2 text-sm" role="status"><Icon k="ok" size={18} stroke="var(--good)" />Connected</p><Foot><Button type="button" onClick={close}>Done</Button></Foot></Sheet>;
  return <Sheet title="Connect a tablet" close={close}>
    {!at && <p className="text-sm">Other devices cannot open localhost. Set DRESSER_URL on the server to the address they use.</p>}
    {left > 0 && <>{qr && <><p className="text-sm">Scan this with the tablet's camera.</p><div className="mx-auto w-52 bg-white [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="Code to scan" dangerouslySetInnerHTML={{ __html: qr }} /></>}
      <p className="text-sm text-muted-foreground">{at ? 'Or open ' : 'On the tablet, open Dresser, '}{at && <span className="[overflow-wrap:anywhere] text-foreground">{at.replace(/^https?:\/\//, '')}</span>}{at ? ' there, choose Use as tablet and enter' : 'choose Use as tablet and enter'} <span className="font-medium whitespace-nowrap text-foreground tabular-nums" aria-label={`Code ${code.split('').join(' ')}`}>{code.slice(0, 3)} {code.slice(3)}</span></p></>}
    <Bad>{err}</Bad>{!err && code && !left && <Foot><Button type="button" onClick={make}>New code</Button></Foot>}
  </Sheet>;
}
function Restore({ close, now }: { close: () => void; now: { clothes: number; pictures: number } }) {
  const { refresh, say } = useApp(), [f, setF] = useState<File | null>(null), [part, setPart] = useState<number | null>(null), [err, setErr] = useState(''), req = useRef<XMLHttpRequest | null>(null); useEffect(() => () => req.current?.abort(), []);
  // fetch cannot say how much has been sent
  const send = () => { if (!f) return; setErr(''); setPart(0); const x = new XMLHttpRequest(), b = new FormData(); req.current = x; b.append('file', f); x.open('POST', '/api/restore'); x.setRequestHeader('x-dresser', '1'); x.setRequestHeader('x-dresser-who', whose()); x.upload.onprogress = e => setPart(e.lengthComputable ? e.loaded / e.total : 0);
    x.onload = () => { let j: any = {}; try { j = JSON.parse(x.responseText); } catch { /* a proxy answered */ } setPart(null); if (x.status !== 200) return setErr(j.error ?? (x.status === 413 ? 'File too large for the proxy. Raise its upload limit' : 'No answer from the server. Nothing was changed')); say('Restored'); refresh(); close(); }; x.onerror = () => { setPart(null); setErr('Connection lost. Nothing was changed'); }; x.send(b); };
  const busy = part !== null;
  return <Sheet title="Restore" close={() => { if (!busy || part < 1) close(); }}>
    <p className="text-sm">Replaces {n(now.clothes, 'item')}, {now.pictures > 0 && `${n(now.pictures, 'picture')}, `}plans and history.</p>
    {/* stays in the page while sending, or the browser forgets which file was chosen */}
    <div hidden={busy}><Field label="Backup file"><Input type="file" accept=".zip,application/zip" className="h-11 cursor-pointer py-1.5 text-sm file:mr-3" onChange={e => { setF(e.target.files?.[0] ?? null); setErr(''); }} /></Field></div>
    {busy ? <div className="grid gap-2" role="status"><Progress value={part * 100} aria-label="Upload" /><Note>{part < 1 ? `Uploading ${Math.round(part * 100)}%` : 'Checking pictures'}</Note></div>
      : <><Bad>{err}</Bad><Note>Connections and tablets stay.</Note><Foot><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button type="button" variant="destructive" disabled={!f} onClick={send}>Replace</Button></Foot></>}
  </Sheet>;
}
