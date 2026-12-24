// The washing machine and the dryer: which one, its manual, and every programme read from it. Whatever could not be read for certain is marked "Check".
import { useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Action, Dryness, Fabric, Machine, Programme } from '../../../shared/types.ts';
import { degrees } from '../../../shared/washing.ts';
import { api } from '../lib/api.ts';
import { forUpload } from '../lib/photo.ts';
import { useApp } from '../lib/store.tsx';
import { able } from '../lib/words.ts';
import { Chip, Field, Icon, InPlace, Seg, Sheet, Spinner } from './kit.tsx';
import { NumberInput } from './ItemForm.tsx';
import { FOOT } from './PlanBits.tsx';
import { manualPage } from './WashBits.tsx';
import { Choose } from './add/Choose.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './shadcn/select.tsx';

const FABRIC: Record<Fabric, string> = { cotton: 'Cotton', synthetic: 'Synthetics', mixed: 'Mixed', delicate: 'Delicates', wool: 'Wool', silk: 'Silk', hand: 'Hand wash', denim: 'Jeans', dark: 'Darks', shirts: 'Shirts', sport: 'Sportswear', outdoor: 'Rainwear', down: 'Down', towels: 'Towels' };
const TEMPS = [0, 20, 30, 40, 60, 90], SPINS = [0, 400, 600, 800, 1000, 1200, 1400, 1600], TALL = 'h-11 md:text-base pointer-fine:h-9 md:pointer-fine:text-sm', PDF = 'application/pdf,.pdf', KIND: [Action, string][] = [['normal', 'Normal'], ['mild', 'Gentle'], ['verymild', 'Very gentle']];
type U = Programme['unsure'][number];
const LEVEL: Record<Dryness, string> = { iron: 'Iron dry', cupboard: 'Cupboard dry', extra: 'Extra dry', time: 'Timed' }, DOES: Record<Programme['use'], string> = { wash: 'Wash', dry: 'Dry', washdry: 'Wash and dry', other: 'Other' };
/** The washing machine, which may dry as well, or a dryer that stands beside it. */
export type Which = 'machine' | 'dryer';
export const NAMES: Record<Which, string> = { machine: 'Washing machine', dryer: 'Tumble dryer' };
/** The address of everything about one of the two. */
export const machineUrl = (of: Which, path = '') => `/api/machine${path}${of === 'dryer' ? '?of=dryer' : ''}`;
export const calledMachine = (m: Machine) => `${m.brand} ${m.model}`.trim();

/** The buttons at the end: a bar that stays in sight in a dialog, a plain row on the page. */
const Row = ({ children }: { children: ReactNode }) => <div className={useContext(InPlace) ? 'flex justify-end gap-2' : FOOT}>{children}</div>;

/** Brand and model, typed or read from a photo of the plate. */
export function Find({ of, m, done }: { of: Which; m?: Machine; done: () => void }) {
  const { s, act } = useApp(), eyes = able(s, 'read'), finds = able(s, 'search'), [brand, setBrand] = useState(m?.brand ?? ''), [model, setModel] = useState(m?.model ?? ''), [kg, setKg] = useState(m?.kg), [busy, setBusy] = useState(''), [err, setErr] = useState('');
  // somebody else in this home may have added it already
  const [home, setHome] = useState<{ brand: string; model: string }[]>([]); useEffect(() => { if (!m) api<{ data: typeof home }>('GET', machineUrl(of, '/home')).then(r => setHome(r.data), () => {}); }, []);
  const photo = async (f: File[]) => { setBusy('photo'); setErr(''); try { const d = new FormData(); for (const x of f.slice(0, 4)) d.append('file', await forUpload(x), 'photo.jpg'); const r = await api<{ data: { brand: string; model: string; kg?: number } }>('POST', machineUrl(of, '/photo'), d); setBrand(r.data.brand); setModel(r.data.model); if (r.data.kg) setKg(r.data.kg); } catch (e) { setErr((e as Error).message.replace(/\.$/, '')); } setBusy(''); };
  const save = async (e: FormEvent) => { e.preventDefault(); setBusy('save'); const r = await act('POST', machineUrl(of), { brand: brand.trim(), model: model.trim(), ...(kg && { kg }) }, finds ? undefined : 'Saved'); setBusy(''); if (r) done(); };
  const example = !m && of === 'machine' && s.items.some(i => i.sample); // the sample wardrobe has a machine of its own to look at
  return <form className="grid gap-5" onSubmit={save}>
    {example && <div className="flex items-center gap-4 border-y py-3 text-sm"><Icon k="washing" /><span className="flex-1">Example machine</span><Button type="button" size="sm" variant="outline" disabled={!!busy} aria-label="Use example machine" onClick={async () => { setBusy('home'); const r = await act('POST', '/api/sample', undefined, 'Added'); setBusy(''); if (r) done(); }}>Use</Button></div>}
    {home.length > 0 && <ul className="divide-y border-y">{home.map(h => <li key={h.brand + h.model} className="flex items-center gap-4 py-3 text-sm"><Icon k="washing" /><span className="flex-1">{`${h.brand} ${h.model}`.trim()}</span><Button type="button" size="sm" variant="outline" disabled={!!busy} aria-label={`Use ${h.brand} ${h.model}`} onClick={async () => { setBusy('home'); const r = await act('POST', machineUrl(of, '/home'), h, 'Added'); setBusy(''); if (r) done(); }}>Use</Button></li>)}</ul>}
    {eyes && <div className="flex min-h-11 items-center gap-4">{busy === 'photo' ? <Spinner label="Reading photo" /> : <><Choose on={photo} camera variant="outline"><Icon k="camera" size={18} />Take photo</Choose><Choose on={photo} many variant="outline">Choose photo</Choose></>}</div>}
    {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Brand"><Input className={TALL} value={brand} onChange={e => setBrand(e.target.value)} maxLength={60} placeholder={of === 'dryer' ? 'Miele' : 'Bosch'} autoComplete="off" /></Field><Field label="Model" hint="On the inside of the door"><Input className={TALL} value={model} onChange={e => setModel(e.target.value)} maxLength={80} required minLength={2} placeholder={of === 'dryer' ? 'TWC220WP' : 'WAN28282GB'} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></Field></div>
    <Row><Button disabled={!!busy || model.trim().length < 2}>{finds ? 'Find manual' : 'Save'}</Button></Row>
  </form>;
}
export function Working({ of, m }: { of: Which; m: Machine }) { const { act } = useApp(); return <div className="grid gap-5"><div className="grid min-h-28 place-items-center"><Spinner label={m.step ?? 'Reading'} /></div><Row><Button variant="outline" onClick={() => act('POST', machineUrl(of, '/stop'), undefined, 'Stopped')}>Stop</Button></Row></div>; }

/** Which manual: one that was found, a link, a PDF or photos of its pages. */
export function Manual({ of, m, done, other }: { of: Which; m: Machine; done: () => void; other: () => void }) {
  const { act } = useApp(), [url, setUrl] = useState(''), [busy, setBusy] = useState(false), send = async (b: unknown) => { setBusy(true); const r = await act('POST', machineUrl(of, '/manual'), b); setBusy(false); if (r) done(); };
  const choose = async (model: string) => { setBusy(true); await act('POST', machineUrl(of), { brand: m.brand, model }); setBusy(false); };
  const files = async (f: File[]) => { const d = new FormData(); for (const x of f.slice(0, 12)) d.append('file', x.type === 'application/pdf' || /\.pdf$/i.test(x.name) ? x : await forUpload(x), x.name); return send(d); };
  return <div className="grid gap-5">
    {m.state === 'failed' && <p className="flex items-center gap-3 text-sm" role="alert"><Icon k="warn" size={18} stroke="var(--warn)" />{m.error}</p>}
    {!!m.models?.length && <div className="grid gap-3"><div className="flex flex-wrap gap-2" role="group" aria-label="Model">{m.models.map(model => <Button key={model} variant="outline" disabled={busy} onClick={() => choose(model)}>{model}</Button>)}</div><p className="text-[13px] text-muted-foreground">The number is on a sticker inside the door</p><Button className="justify-self-start" variant="outline" onClick={other}><Icon k="camera" size={18} />Photo of the sticker</Button></div>}
    {!!m.found?.length && <ul className="divide-y border-y">{m.found.map(f => <li key={f.url} className="flex items-center gap-4 py-3"><p className="min-w-0 flex-1 text-sm"><a href={f.url} target="_blank" rel="noreferrer" className="line-clamp-2">{f.title}</a><span className="block truncate text-[13px] text-muted-foreground">{hostOf(f.url)}{!f.exact && ', other model'}</span></p><Button variant="outline" size="sm" disabled={busy} aria-label={`Use ${f.title}`} onClick={() => send({ url: f.url, title: f.title })}>Use</Button></li>)}</ul>}
    <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); void send({ url: url.trim() }); }}><div className="flex-1"><Field label="Link"><Input className={TALL} type="url" inputMode="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://" required /></Field></div><Button variant="outline" disabled={busy || !url.trim()}>Read</Button></form>
    <div className="flex flex-wrap gap-2"><Choose on={files} accept={PDF} variant="outline">Choose PDF</Choose><Choose on={files} many variant="outline"><Icon k="camera" size={18} />Photos of pages</Choose></div>
    <Row>{m.state === 'failed' ? <><Button variant="outline" onClick={other}>Change model</Button><Button variant="outline" onClick={() => act('PATCH', machineUrl(of), {})}>Enter by hand</Button></> : <Button variant="outline" onClick={done}>Cancel</Button>}</Row>
  </div>;
}
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const temps = (p: Programme) => !p.temps.length ? '' : p.temps.length === 1 ? degrees(p.temps[0]) : p.temps[0] ? `${p.temps[0]} to ${degrees(p.temps.at(-1)!)}` : `Up to ${degrees(p.temps.at(-1)!)}`;

/** "30 to 60°, 1200 rpm, 4 kg", "Low heat, 3 kg" */
export const facts = (p: Programme) => p.use === 'other' ? 'Not a wash' : (p.use === 'dry'
  ? [p.level && LEVEL[p.level].toLowerCase() !== p.name.toLowerCase() && LEVEL[p.level], p.action === 'normal' ? 'Normal heat' : 'Low heat', p.kg && `${p.kg} kg`]
  : [temps(p), p.spin && `${p.spin} rpm`, p.kg && `${p.kg} kg`]).filter((fact): fact is string => !!fact).map((fact, index) => index ? fact[0].toLowerCase() + fact.slice(1) : fact).join(', ');
const Group = ({ label, check, children }: { label: string; check: boolean; children: ReactNode }) => <div className="grid gap-2" role="group" aria-label={label}><p className="flex justify-between text-sm font-medium">{label}{check && <span className="font-normal text-warn">Check</span>}</p>{children}</div>;
/** One programme, as it is on the machine. Saving says that the figures are right. */
export function Edit({ of, m, p, close }: { of: Which; m: Machine; p: Programme | null; close: () => void }) {
  const { act } = useApp(), [v, setV] = useState<Programme>(p ?? { id: 'p' + Date.now().toString(36), name: '', use: of === 'dryer' ? 'dry' : 'wash', fabrics: [], action: 'normal', temps: [], unsure: [], by: 'you' }), [busy, setBusy] = useState(false), put = (x: Partial<Programme>) => setV({ ...v, ...x }), bad = (k: U) => v.unsure.includes(k), page = p?.page ? manualPage(m, p.page, of) : undefined, wets = v.use !== 'dry', heats = v.use === 'dry' || v.use === 'washdry';
  const save = async (programmes: Programme[], word: string) => { setBusy(true); const r = await act('PATCH', machineUrl(of), { programmes }, word); setBusy(false); if (r) close(); }, done = () => { const x: Programme = { ...v, name: v.name.trim(), temps: wets ? [...v.temps].sort((a, b) => a - b) : [], spin: wets ? v.spin : undefined, level: heats ? v.level : undefined, unsure: [] }; return save(p ? m.programmes.map(o => o.id === p.id ? x : o) : [...m.programmes, x], 'Saved'); };
  const flip = <T,>(a: T[], x: T) => a.includes(x) ? a.filter(y => y !== x) : [...a, x], spins = [...new Set([...(m.spins.length ? m.spins : SPINS), ...(v.spin !== undefined ? [v.spin] : [])])].sort((a, b) => a - b);
  return <Sheet title={p?.name ?? 'Programme'} close={close}><form className="grid gap-5" onSubmit={e => { e.preventDefault(); void done(); }}>
    {page && <a href={page} target="_blank" rel="noreferrer" className="-mt-3 justify-self-start text-sm">Manual, page {p!.page}</a>}
    <Field label="Name" unsure={bad('name')}><Input className={TALL} value={v.name} onChange={e => put({ name: e.target.value })} required maxLength={60} placeholder={wets ? 'Cottons' : 'Cupboard dry'} autoComplete="off" /></Field>
    {of === 'machine' && <Field label="Does"><Select value={v.use} onValueChange={x => put({ use: x as Programme['use'] })}><SelectTrigger className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(DOES) as Programme['use'][]).map(k => <SelectItem key={k} value={k}>{DOES[k]}</SelectItem>)}</SelectContent></Select></Field>}
    <Group label="For" check={bad('fabrics')}><div className="flex flex-wrap gap-2">{(Object.keys(FABRIC) as Fabric[]).map(f => <Chip key={f} on={v.fabrics.includes(f)} onClick={() => put({ fabrics: flip(v.fabrics, f), special: undefined })}>{FABRIC[f]}</Chip>)}</div></Group>
    {wets ? <div className="grid justify-items-start gap-2"><p className="text-sm font-medium">Movement</p><Seg label="Movement" value={v.action} set={x => put({ action: x })} options={KIND} /></div>
      : <div className="grid justify-items-start gap-2"><p className="text-sm font-medium">Heat</p><Seg label="Heat" value={v.action === 'normal' ? 'normal' : 'mild'} set={x => put({ action: x })} options={[['mild', 'Low'], ['normal', 'Normal']]} /></div>}
    {heats && <Field label="Dryness" unsure={bad('level')}><Select value={v.level ?? ''} onValueChange={x => put({ level: x as Dryness })}><SelectTrigger className="h-11! w-full pointer-fine:h-9!"><SelectValue placeholder="Cupboard dry" /></SelectTrigger><SelectContent>{(Object.keys(LEVEL) as Dryness[]).map(k => <SelectItem key={k} value={k}>{LEVEL[k]}</SelectItem>)}</SelectContent></Select></Field>}
    {wets && <Group label="Temperatures" check={bad('temps')}><div className="flex flex-wrap gap-2">{[...new Set([...TEMPS, ...v.temps])].sort((a, b) => a - b).map(t => <Chip key={t} on={v.temps.includes(t)} onClick={() => put({ temps: flip(v.temps, t) })}>{degrees(t)}</Chip>)}</div></Group>}
    <div className={'grid gap-3 ' + (wets ? 'grid-cols-3' : 'grid-cols-2')}>{wets && <Field label="Top spin" unsure={bad('spin')}><Select value={v.spin === undefined ? '' : String(v.spin)} onValueChange={x => put({ spin: +x })}><SelectTrigger className="h-11! w-full pointer-fine:h-9!"><SelectValue placeholder="rpm" /></SelectTrigger><SelectContent>{spins.map(x => <SelectItem key={x} value={String(x)}>{x || 'Off'}</SelectItem>)}</SelectContent></Select></Field>}
      <Field label="Load, kg" unsure={bad('kg')}><NumberInput value={v.kg} set={x => put({ kg: x || undefined })} placeholder="4" /></Field><Field label="Minutes"><NumberInput value={v.minutes} set={x => put({ minutes: x || undefined })} placeholder="60" /></Field></div>
    <Row>{p && <Button type="button" variant="ghost" className="mr-auto -ml-4 text-destructive" disabled={busy} onClick={() => save(m.programmes.filter(o => o.id !== p.id), 'Deleted')}>Delete</Button>}<Button type="button" variant="outline" onClick={close}>Cancel</Button><Button disabled={busy || !v.name.trim() || v.use !== 'other' && (!v.fabrics.length || wets && !v.temps.length)}>Save</Button></Row>
  </form></Sheet>;
}
