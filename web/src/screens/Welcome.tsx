// First run. Five short steps, each can be skipped. #welcome opens it again.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Body, Settings } from '../../../shared/types.ts';
import { BODY_PARTS, type BodyKey } from '../lib/figure.ts';
import { MAIN } from '../lib/pose.ts';
import { Logo } from '../ui/Logo.tsx';
import { useApp } from '../lib/store.tsx';
import { go } from '../lib/route.ts';
import { currencyOf } from '../lib/world.ts';
import { BodyCamera } from '../ui/BodyCamera.tsx';
import { RANGE } from '../ui/BodyForm.tsx';
import { BOX, TALL } from '../ui/ShopBits.tsx';
import { UnitSwitch, useUnit } from '../ui/FitReport.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { Field, Icon, Seg, type IconName } from '../ui/kit.tsx';
import { PlaceSearch, type Place } from '../ui/PlaceSearch.tsx';
import { able } from '../lib/words.ts';
import { LookReading } from '../ui/YourLook.tsx';
import { BodyPhotos } from '../ui/BodyPhotos.tsx';
import { StyleStep } from '../ui/StyleStep.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/shadcn/accordion.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Input } from '../ui/shadcn/input.tsx';
const WAYS: ['mail' | 'photo' | 'sample', IconName, string, string][] = [['photo', 'plus', 'Your own clothes', 'Photos, barcode, shop link or receipt'], ['mail', 'mail', 'Order emails', 'Finds clothes bought online'], ['sample', 'wardrobe', 'Sample wardrobe', 'A made-up wardrobe, removable']];
const STEPS = 5;
/** What a step is good for, under its title. */
const WHY: Record<number, string> = { 1: 'For trying clothes on. They stay on your server until you use them.', 2: 'To tell what will fit you.', 3: 'For outfits and what to buy.', 4: 'For the weather.' };
/** What was typed and not saved yet. The step and this stay in the tab, so a look at something else or a reload loses nothing. */
interface Typed { dept?: Settings['dept']; born?: number | null; body: Partial<Record<BodyKey, number | null>>; sizes: Record<string, string> }
interface Kept { who: string; step: number; fit?: Typed }
const KEY = 'dresser.welcome', keep = (k: Kept | null) => { try { k ? sessionStorage.setItem(KEY, JSON.stringify(k)) : sessionStorage.removeItem(KEY); } catch { /* private window */ } };
const kept = (who: string): Kept => { try { const k = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Kept | null; if (k?.who === who && k.step >= 1 && k.step <= STEPS) return k; } catch { /* starts again */ } return { who, step: 1 }; };

export function Welcome(_: { id: string }) {
  const { s, act, say } = useApp(), [at, setAt] = useState(() => kept(s.who ?? '')), { step } = at, [busy, setBusy] = useState(''), [cam, setCam] = useState<'camera' | 'files' | null>(null), head = useRef<HTMLHeadingElement>(null), first = useRef(true);
  const set = (p: Partial<Kept>) => setAt(o => { const n = { ...o, ...p }; keep(n); return n; }), next = () => step < STEPS ? set({ step: step + 1 }) : start('none');
  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [step]);
  const place = async (p: Place) => { setBusy('place'); const c = p.code && currencyOf(p.code) ? p.code : undefined; const r = await act('PATCH', '/api/settings', { place: { name: p.name, lat: p.lat, lon: p.lon }, ...(c && { country: c, currency: currencyOf(c) }) }); setBusy(''); if (r) set({ step: 5 }); };
  // about a kilometre is plenty for the weather, so nothing more exact is kept
  const here = () => { setBusy('here'); navigator.geolocation.getCurrentPosition(p => place({ name: 'My area', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }), e => { setBusy(''); say(e.code === 1 ? 'Location is off. Type a town' : 'No location found. Type a town', { bad: true }); }, { timeout: 12_000, maximumAge: 36e5 }); };
  const start = async (to: 'mail' | 'photo' | 'sample' | 'none') => { setBusy(to); const r = to === 'sample' ? await act('POST', '/api/sample', undefined, 'Sample added') : await act('PATCH', '/api/settings', { onboarded: true }); setBusy(''); if (r) { keep(null); go(to === 'mail' ? 'add-email' : to === 'photo' ? 'add' : 'today'); } };
  const have = MAIN.filter(k => s.bodyPhotos.some(p => p.kind === k)).length, done = step === 1 ? have > 0 : step === 4 && !!s.settings.place;
  const body: Record<number, [string, ReactNode]> = {
    1: ['Photos of you', <><BodyPhotos kinds={MAIN} className="grid-cols-3" />
      <div className="flex flex-wrap gap-2"><Button type="button" variant={have ? 'outline' : 'default'} onClick={() => setCam('camera')}>{have ? 'Retake' : 'Take photos'}</Button><Button type="button" variant="outline" onClick={() => setCam('files')}>Choose photos</Button></div>{have > 0 && <div className="mt-3"><LookReading /></div>}</>],
    2: ['Fit', <Fit typed={at.fit} type={fit => set({ fit })} next={() => set({ step: 3, fit: undefined })} />],
    3: ['Style', <StyleStep />],
    4: ['Location', <>{s.settings.place && <p className="flex items-center gap-2 text-sm"><Icon k="ok" size={16} />{s.settings.place.name}</p>}<PlaceSearch pick={place} suggest={!s.settings.place} />{isSecureContext && 'geolocation' in navigator && <Button type="button" variant="outline" size="sm" className="justify-self-start" disabled={!!busy} onClick={here}>{busy === 'here' ? 'Locating' : 'Use location'}</Button>}</>],
    5: ['Add clothes', <ul className="divide-y border-y">{WAYS.map(([k, icon, title, note]) => <li key={k}><button type="button" disabled={!!busy} onClick={() => start(k)} className="flex w-full items-center gap-4 py-3 text-left underline-offset-4 disabled:opacity-50 [&:hover_.t]:underline"><Icon k={icon} /><span className="flex-1"><span className="t block text-sm">{title}</span><span className="block text-[13px] text-muted-foreground">{note}</span></span><Icon k="next" size={18} stroke="var(--muted-foreground)" /></button></li>)}</ul>],
  };
  return <div className="relative mx-auto w-full max-w-md px-4 pt-5 pb-16 lg:pt-[12vh]">
    <div className="mb-8 flex min-h-11 items-center justify-between gap-4"><Logo size={32} title="Dresser" /><span className={'text-sm text-muted-foreground' + (s.settings.onboarded ? ' mr-9' : '')}>{step} of {STEPS}</span></div>
    {s.settings.onboarded && <Button asChild variant="ghost" size="icon" title="Close" className="absolute top-3 right-2 lg:top-[calc(12vh-.5rem)]"><a href="#you-settings" aria-label="Close"><Icon k="close" /></a></Button>}
    <div className="mb-5 grid gap-1"><h1 ref={head} tabIndex={-1} className="text-2xl font-medium outline-none">{body[step][0]}</h1>{WHY[step] && <p className="text-[15px] text-muted-foreground">{WHY[step]}</p>}</div>
    <div className="grid gap-3">{body[step][1]}</div>
    <div className="mt-8 flex items-center justify-between">{step > 1 ? <Button type="button" variant="ghost" className="-ml-4 px-4" disabled={!!busy} onClick={() => set({ step: step - 1 })}>Back</Button> : <span />}
      <div className="flex gap-2">{!done && <Button type="button" variant="ghost" className={'px-4' + (step === 2 || step === 3 ? '' : ' -mr-4')} disabled={!!busy} onClick={next}>Skip</Button>}{done && <Button type="button" onClick={next}><Icon k="next" size={18} />Next</Button>}{step === 2 && <Button form="fit-step"><Icon k="next" size={18} />Next</Button>}{step === 3 && <Button type="button" onClick={next}><Icon k="next" size={18} />Next</Button>}</div></div>
    {cam && <BodyCamera files={cam === 'files'} close={() => setCam(null)} done={() => { setCam(null); if (!able(s, 'read')) set({ step: 2 }); /* otherwise the photos can be read first */ }} />}
  </div>;
}

const TAPE: BodyKey[] = ['chest', 'waist', 'hip', 'inseam'], SIZES = [['top', 'Top', 'M'], ['bottom', 'Bottoms', '32'], ['shoes', 'Shoes', '43']] as const;
/** Only what the size check and the stylist work with. Nothing is filled in by guessing. */
function Fit({ typed = { body: {}, sizes: {} }, type, next }: { typed?: Typed; type: (t: Typed) => void; next: () => void }) {
  const { s, act } = useApp(), u = useUnit(), t = s.settings, k = u === 'in' ? 2.54 : 1, year = new Date().getFullYear(), born = typed.born === undefined ? t.look.born : typed.born ?? undefined, old = born !== undefined && (born < 1920 || born > year - 13), [tried, setTried] = useState(false);
  const cm = (p: BodyKey) => typed.body[p] === undefined ? t.body[p] : typed.body[p] ?? undefined, odd = (p: BodyKey) => { const v = cm(p); return v !== undefined && (v < RANGE[p][0] || v > RANGE[p][1]); }, wrong = old || (['height', ...TAPE] as const).some(odd);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (wrong) return setTried(true); const body: Body = { ...t.body }; for (const [p, v] of Object.entries(typed.body)) if (v === null) delete body[p as BodyKey]; else body[p as BodyKey] = v;
    const p = { ...(Object.keys(typed.body).length && { body }), ...(Object.keys(typed.sizes).length && { sizes: Object.fromEntries(Object.entries({ ...t.sizes, ...typed.sizes }).map(([a, b]) => [a, b.trim()]).filter(x => x[1])) }), ...(typed.born !== undefined && { look: { born: typed.born } }), ...(typed.dept && { dept: typed.dept }) };
    if (!Object.keys(p).length || await act('PATCH', '/api/settings', p, 'Saved')) next();
  };
  const tape = (p: BodyKey, eg?: number) => { const name = BODY_PARTS.find(x => x[0] === p)![1], v = cm(p); return <label key={p} className="grid content-start gap-1.5 text-sm">{name}<span className="relative"><NumberInput key={u} className={BOX + ' pr-9 aria-invalid:border-destructive'} value={v === undefined ? undefined : u === 'in' ? Math.round(v / k * 4) / 4 : Math.round(v * 10) / 10} set={x => type({ ...typed, body: { ...typed.body, [p]: x ? Math.round(x * k * 10) / 10 : null } })} onBlurCapture={() => setTried(true)} aria-label={`${name}, ${u}`} aria-invalid={tried && odd(p)} placeholder={eg ? String(Math.round(eg / k)) : undefined} /><span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground" aria-hidden="true">{u}</span></span></label>; };
  return <form id="fit-step" noValidate onSubmit={save} className="grid gap-5">
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-5 text-sm"><div className="grid gap-1.5"><span className="font-medium" aria-hidden="true">Department</span><Seg label="Department" value={typed.dept ?? t.dept} set={dept => type({ ...typed, dept })} options={[['women', 'Women'], ['men', 'Men'], ['any', 'Both']]} /></div><div className="grid gap-1.5"><span className="font-medium" aria-hidden="true">Units</span><UnitSwitch /></div></div>
    <div className="grid grid-cols-2 gap-3">{tape('height', 175)}<label className="grid content-start gap-1.5 text-sm">Birth year<NumberInput className={BOX + ' aria-invalid:border-destructive'} inputMode="numeric" value={born} set={v => type({ ...typed, born: v ?? null })} onBlurCapture={() => setTried(true)} aria-invalid={tried && old} placeholder="1999" /></label></div>
    <fieldset><legend className="mb-1.5 text-sm font-medium">Usual sizes</legend><div className="grid grid-cols-3 gap-3">{SIZES.map(([p, name, eg]) => <Field key={p} label={name}><Input className={TALL} value={typed.sizes[p] ?? t.sizes[p] ?? ''} maxLength={40} autoComplete="off" autoCapitalize="characters" placeholder={eg} onChange={e => type({ ...typed, sizes: { ...typed.sizes, [p]: e.target.value } })} /></Field>)}</div></fieldset>
    <Accordion type="single" collapsible defaultValue={TAPE.some(p => cm(p)) ? 'tape' : undefined} className="border-y"><AccordionItem value="tape" className="-mx-1"><AccordionTrigger className="items-center px-1 py-3 font-normal hover:no-underline">Measurements</AccordionTrigger><AccordionContent><div className="grid grid-cols-2 gap-3 px-1">{TAPE.map(p => tape(p))}</div></AccordionContent></AccordionItem></Accordion></form>;
}
