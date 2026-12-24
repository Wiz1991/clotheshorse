// The style profile: colouring, build, age, likes. Everything the stylist concludes from it is shown here, so it can be corrected.
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { Build, Cut, GarmentType, Look, Pattern, Slot, StyleRule, Tone } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES } from '../../../shared/logic.ts';
import { EYES, HAIRS, SKINS, TONES, guide, person, ruleName, shapeOf } from '../../../shared/stylist.ts';
import { useApp } from '../lib/store.tsx';
import { api, type ApiFail } from '../lib/api.ts';
import { forUpload } from '../lib/photo.ts';
import { able, date } from '../lib/words.ts';
import { Icon, Seg, Sheet, Spinner, Toggle, mediaUrl } from '../ui/kit.tsx';
import { Head } from '../ui/Pieces.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { BOX } from '../ui/ShopBits.tsx';
import { BodyCamera } from '../ui/BodyCamera.tsx';
import { useConfirm } from '../ui/Confirm.tsx';
import { YourStyle } from '../ui/YourStyle.tsx';
import { PosePicture } from '../ui/PoseOutline.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/shadcn/dropdown-menu.tsx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';
import { Textarea } from '../ui/shadcn/textarea.tsx';

const BUILDS: [Build, string][] = [['slim', 'Slim'], ['average', 'Average'], ['athletic', 'Athletic'], ['broad', 'Broad'], ['full', 'Full']];
const SKIN_NAMES = ['Very fair', 'Fair', 'Fair, warm', 'Light', 'Light, golden', 'Medium', 'Tan', 'Brown', 'Dark brown', 'Very dark'];
type Patch = { [K in keyof Look]?: Look[K] | null };
const useLook = () => { const { s, act } = useApp(); return { look: s.settings.look, save: (look: Patch, text = 'Saved') => act('PATCH', '/api/settings', { look }, text) }; };

export function Style({ measure }: { measure: () => void }) {
  const { s } = useApp(), { look, save } = useLook(), g = useMemo(() => guide(person(s.items, s.settings)), [s.items, s.settings]), face = s.bodyPhotos.find(p => p.kind === 'face'), [open, set] = useState<'points' | 'compare' | 'rule' | null>(null), shape = shapeOf({ ...s.settings, look: { ...look, build: undefined } });
  const auto = BUILDS.find(b => b[0] === shape.build)?.[1];
  return <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
    <div className="grid gap-12">
      <YourStyle />
      <section><Head title="Colouring">{face && <Button variant="outline" size="sm" onClick={() => set('points')}>From photo</Button>}</Head>
        <div className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-5 sm:grid-cols-[132px_minmax(0,1fr)]"><Face />
          <div className="grid gap-4">
            <Swatches label="Skin" value={look.skin} list={SKINS.map((h, k) => [SKIN_NAMES[k], h])} set={v => save({ skin: v, src: { ...look.src, skin: 'you' } })} />
            <Swatches label="Hair" value={look.bald ? undefined : look.hair} list={HAIRS} set={v => save({ hair: v, bald: null, src: { ...look.src, hair: 'you' } })}><button type="button" aria-pressed={!!look.bald} onClick={() => save({ bald: look.bald ? null : true })} className="h-11 rounded-full border px-3 text-[13px] aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-fine:h-9">None</button></Swatches>
            <Swatches label="Eyes" value={look.eyes} list={EYES} set={v => save({ eyes: v, src: { ...look.src, eyes: 'you' } })} />
          </div></div></section>
      <section><Head title="Build and age" /><div className="grid grid-cols-2 gap-4">
        <label className="grid content-start gap-1.5 text-sm">Build<Pick label="Build" value={look.build ?? 'auto'} set={v => save({ build: v === 'auto' ? null : v as Build })} options={[['auto', auto ? `Auto, ${auto.toLowerCase()}` : 'Not set'], ...BUILDS]} /></label>
        <Born key={look.born} value={look.born} set={born => save({ born: born ?? null })} />
        <div className="col-span-full grid justify-items-start gap-1.5 text-sm"><span className="font-medium">People think I am</span><Seg label="People think I am" value={look.seems ?? 'same'} set={v => save({ seems: v === 'same' ? null : v })} options={[['younger', 'Younger'], ['same', 'My age'], ['older', 'Older']]} /></div>
      </div>{!shape.build && !look.build && <Button variant="outline" size="sm" className="mt-4" onClick={measure}>Add measurements</Button>}</section>
      <Notes key={look.note} value={look.note ?? ''} set={note => save({ note: note || null })} />
    </div>
    <div className="grid gap-12">
      <section><Head title="Colours">{face && <Button variant="outline" size="sm" onClick={() => set('compare')}>Compare</Button>}</Head>
        {g.best.length + g.worst.length ? <div className="grid gap-5"><Tones label="Suit you" list={g.best} /><Tones label="Avoid" list={g.worst} /></div> : <p className="text-sm text-muted-foreground">Pick your eye and skin colour</p>}</section>
      {g.yes.length + g.no.length > 0 && <section><Head title="Shapes" /><div className="grid gap-5 sm:grid-cols-2"><Words label="Suit you" k="ok" list={g.yes} /><Words label="Avoid" k="bad" list={g.no} /></div></section>}
      <Rules add={() => set('rule')} />
      <Tips />
    </div>
    {open === 'points' && face && <Points photo={face.id} close={() => set(null)} />}
    {open === 'compare' && face && <Compare photo={face.id} close={() => set(null)} />}
    {open === 'rule' && <RuleSheet close={() => set(null)} />}
  </div>;
}

function Pick({ value, set, options, label }: { value: string; set: (v: string) => void; options: [string, string][]; label: string }) { return <Select value={value} onValueChange={set}><SelectTrigger aria-label={label} className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent>{options.map(([k, t]) => <SelectItem key={k} value={k}>{t}</SelectItem>)}</SelectContent></Select>; }
function Swatches({ label, value, list, set, children }: { label: string; value?: string; list: [string, string][]; set: (hex: string) => void; children?: ReactNode }) {
  const own = value && !list.some(x => x[1] === value) ? [['Measured', value] as [string, string], ...list] : list;
  return <div role="group" aria-label={label}><p className="mb-1.5 text-sm font-medium">{label}</p><div className="flex flex-wrap gap-1.5">{own.map(([name, hex]) => <button type="button" key={hex} title={name} aria-label={name} aria-pressed={hex === value} onClick={() => set(hex)} className="size-11 rounded-full border border-foreground/15 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground pointer-fine:size-9" style={{ background: hex }} />)}{children}</div></div>;
}
const Tones = ({ label, list }: { label: string; list: Tone[] }) => list.length ? <div><p className="mb-2 text-sm text-muted-foreground">{label}</p><ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6">{list.map(t => <li key={t} className="text-xs"><span className="mb-1.5 block aspect-[3/2] border border-foreground/10" style={{ background: TONES[t].hex }} />{TONES[t].name}</li>)}</ul></div> : null;
const Words = ({ label, list, k }: { label: string; list: string[]; k: 'ok' | 'bad' }) => list.length ? <div><p className="mb-2 text-sm text-muted-foreground">{label}</p><ul className="grid gap-2 text-sm">{list.map(x => <li key={x} className="flex items-center gap-2"><Icon k={k} size={16} />{x}</li>)}</ul></div> : null;
function Born({ value, set }: { value?: number; set: (v?: number) => void }) {
  const [v, put] = useState(value), year = new Date().getFullYear(), bad = v !== undefined && (v < 1920 || v > year - 13), done = () => { if (v !== value && !bad) set(v); };
  return <label className="grid content-start gap-1.5 text-sm">Birth year<NumberInput className={BOX + ' aria-invalid:border-destructive'} inputMode="numeric" value={v} set={put} onBlurCapture={done} onKeyDown={e => { if (e.key === 'Enter') done(); }} aria-invalid={bad} placeholder="1999" /></label>;
}
function Notes({ value, set }: { value: string; set: (v: string) => void }) { const [v, put] = useState(value); return <label className="grid gap-1.5 text-sm">Notes<Textarea value={v} maxLength={400} rows={3} placeholder="Heavy cotton, nothing tight, no logos" onChange={e => put(e.target.value)} onBlur={() => { if (v.trim() !== value) set(v.trim()); }} /></label>; }

/** The photo of the face, or the place to add one. */
function Face() {
  const { s, act, say, refresh } = useApp(), face = s.bodyPhotos.find(p => p.kind === 'face'), { first, sheet } = useConfirm(), [busy, wait] = useState(false), [doubt, setDoubt] = useState<{ file: File; text: string } | null>(null), [cam, setCam] = useState(false), pick = useRef<HTMLInputElement>(null);
  const add = async (file: File | null, anyway = false) => { if (!file) return; setDoubt(null); wait(true); try { const f = new FormData(); f.append('kind', 'face'); if (anyway) f.append('anyway', '1'); f.append('file', await forUpload(file), 'face.jpg'); await api('POST', '/api/body/photos', f); await refresh(); say('Added'); } catch (e) { const x = e as ApiFail; if (x.code === 'photo_check') setDoubt({ file, text: x.message }); else say(x.message, { bad: true }); } wait(false); };
  return <div className="grid gap-2"><DropdownMenu><DropdownMenuTrigger className="relative block aspect-[3/4] w-full overflow-hidden bg-tile text-neutral-900" aria-label="Face photo" title="Face" disabled={busy}>{face ? <img src={mediaUrl(face.id, 480)} alt="Your face" className="size-full object-cover" /> : <><PosePicture k="face" /><span className="absolute inset-0 grid place-items-center"><span className="grid size-9 place-items-center rounded-full bg-white"><Icon k="plus" /></span></span></>}
    {busy && <span className="absolute inset-0 grid place-items-center bg-white/80"><Spinner /></span>}</DropdownMenuTrigger><DropdownMenuContent align="start"><DropdownMenuItem onSelect={() => setCam(true)}>Take photo</DropdownMenuItem><DropdownMenuItem onSelect={() => pick.current?.click()}>Choose photo</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    <input ref={pick} type="file" className="hidden" accept="image/jpeg,image/png,image/webp" aria-label={face ? 'Replace the photo of your face' : 'Add a photo of your face'} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) first(() => add(f), f); }} />
    {face && <Button variant="ghost" size="sm" className="font-normal text-muted-foreground" onClick={() => act('DELETE', `/api/body/photos/${face.id}`, undefined, 'Deleted')}>Delete</Button>}
    {sheet}{cam && <BodyCamera kinds={['face']} close={() => setCam(false)} />}
    {doubt && <Sheet title="Check photo" close={() => setDoubt(null)}><p className="text-sm">{doubt.text}</p><div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={() => add(doubt.file, true)}>Use anyway</Button><Button size="sm" onClick={() => setDoubt(null)}>Choose another</Button></div></Sheet>}</div>;
}

/* ---------- colours from the photo ---------- */
type Spot = [number, number]; type Part = 'skin' | 'hair' | 'eyes' | 'white'; type Spots = Partial<Record<Part, Spot>>;
const PARTS: [Part, string, string][] = [['skin', 'Skin', 'Tap your cheek'], ['hair', 'Hair', 'Tap your hair'], ['eyes', 'Eye', 'Tap the coloured ring of one eye'], ['white', 'White', 'Tap something white, if there is any']];
function Points({ photo, close }: { photo: string; close: () => void }) {
  const { s, say } = useApp(), { look, save } = useLook(), smart = able(s, 'read'), [at, setAt] = useState<Spots>({}), [part, setPart] = useState<Part>('skin'), [got, setGot] = useState<Pick<Look, 'skin' | 'hair' | 'eyes' | 'bald'>>({}), [busy, wait] = useState(false), last = useRef(0);
  const measure = async (points?: Spots) => { const n = ++last.current; wait(true); try { const r = await api('POST', '/api/style/colours', { photo, ...(points && { points }) }); if (n !== last.current) return; setGot(r.data); if (!points) setAt(r.data.points); } catch (e) { if (n === last.current) say((e as Error).message, { bad: true }); } finally { if (n === last.current) wait(false); } };
  const tap = (e: React.MouseEvent<HTMLButtonElement>) => { const b = e.currentTarget.getBoundingClientRect(), next = { ...at, [part]: [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))] as Spot }; setAt(next); const k = PARTS.findIndex(x => x[0] === part); if (!at[part] && k < 3) setPart(PARTS[k + 1][0]); if (next.skin) measure(next); };
  return <Sheet title="Colours from photo" close={close} wide><div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_240px]">
    <button type="button" onClick={tap} className="relative block w-full max-w-md cursor-crosshair justify-self-center" aria-label={PARTS.find(p => p[0] === part)![2]}><img src={mediaUrl(photo, 960)} alt="" className="block w-full" draggable={false} />{PARTS.map(([k, name]) => at[k] && <span key={k} className="pointer-events-none absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]" style={{ left: at[k]![0] * 100 + '%', top: at[k]![1] * 100 + '%' }} title={name} />)}</button>
    <div className="grid gap-5"><p className="text-sm">{PARTS.find(p => p[0] === part)![2]}</p>
      <ul className="divide-y border-y">{PARTS.map(([k, name]) => <li key={k}><button type="button" aria-pressed={part === k} onClick={() => setPart(k)} className="flex h-11 w-full items-center gap-3 text-sm text-muted-foreground aria-pressed:text-foreground"><span className="size-6 rounded-full border border-foreground/15" style={{ background: k === 'white' ? at.white ? '#fff' : undefined : got[k] }} />{name}{at[k] && <Icon k="ok" size={16} />}</button></li>)}</ul>
      <div className="flex flex-wrap items-center gap-2"><Button size="sm" disabled={!got.skin || busy} onClick={async () => { const src = Object.fromEntries((['skin', 'hair', 'eyes'] as const).filter(k => got[k]).map(k => [k, 'photo'])); if (await save({ ...(got.skin && { skin: got.skin }), ...(got.hair && { hair: got.hair, bald: null }), ...(got.eyes && { eyes: got.eyes }), ...(got.bald && { bald: true }), src: { ...look.src, ...src } })) close(); }}>Save</Button>{smart && <Button variant="outline" size="sm" disabled={busy} onClick={() => measure()}>Find for me</Button>}{busy && <Spinner />}</div></div></div></Sheet>;
}

/* ---------- comparing colours next to the face ---------- */
const NEAR: Tone[] = ['navy', 'black', 'white', 'cream', 'grey', 'charcoal', 'sky', 'olive', 'green', 'burgundy', 'orange', 'beige', 'brown', 'teal'], ROUNDS = 14;
/** Two colours that say the most next: seen least so far, and closest to each other in the score. */
function pair(v: Partial<Record<Tone, number>>, seen: Map<Tone, number>, turn: number): [Tone, Tone] { const n = (t: Tone) => seen.get(t) ?? 0, a = [...NEAR].sort((x, y) => n(x) - n(y) || (NEAR.indexOf(x) * 5 + turn * 3) % NEAR.length - (NEAR.indexOf(y) * 5 + turn * 3) % NEAR.length)[0], b = NEAR.filter(t => t !== a).sort((x, y) => n(x) - n(y) || Math.abs((v[x] ?? 0) - (v[a] ?? 0)) - Math.abs((v[y] ?? 0) - (v[a] ?? 0)))[0]; return turn % 2 ? [a, b] : [b, a]; }
function Compare({ photo, close }: { photo: string; close: () => void }) {
  const { look, save } = useLook(), [st, set] = useState(() => { const v = { ...look.tones }, seen = new Map<Tone, number>(); return { v, seen, turn: 0, two: pair(v, seen, 0) }; }), done = st.turn >= ROUNDS;
  const next = (win?: Tone) => { const v = { ...st.v }, seen = new Map(st.seen), [a, b] = st.two; for (const t of st.two) seen.set(t, (seen.get(t) ?? 0) + 1); if (win) { const lose = win === a ? b : a, d = (v[win] ?? 0) - (v[lose] ?? 0), step = .7 / (1 + Math.exp(3 * d)); v[win] = Math.min(1, (v[win] ?? 0) + step); v[lose] = Math.max(-1, (v[lose] ?? 0) - step); } const turn = st.turn + 1; set({ v, seen, turn, two: pair(v, seen, turn) }); };
  const keep = async () => { if (await save({ tones: Object.fromEntries(Object.entries(st.v).map(([k, x]) => [k, Math.round(x! * 100) / 100])) })) close(); };
  return <Sheet title="Which looks better on you?" close={close} wide>{done ? <div className="flex justify-end"><Button onClick={keep}>Save</Button></div> : <><div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-3">{st.two.map(t => <button type="button" key={t} onClick={() => next(t)} aria-label={TONES[t].name} className="grid gap-2 text-sm"><span className="block overflow-hidden"><img src={mediaUrl(photo, 640)} alt="" className="block aspect-square w-full object-cover object-top" draggable={false} /><span className="block aspect-[2/1] w-full" style={{ background: TONES[t].hex }} /></span>{TONES[t].name}</button>)}</div>
    <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted-foreground tabular-nums">{st.turn + 1} of {ROUNDS}</span><span className="flex gap-2"><Button variant="outline" size="sm" onClick={() => next()}>Same</Button>{st.turn > 3 && <Button variant="outline" size="sm" onClick={keep}>Save now</Button>}</span></div></>}</Sheet>;
}

/* ---------- own rules ---------- */
function Rules({ add }: { add: () => void }) {
  const { look, save } = useLook(), all = look.rules ?? [];
  return <section><Head title="Likes and dislikes"><Button variant="outline" size="sm" onClick={add}><Icon k="plus" size={16} />Add</Button></Head>
    {all.length > 0 && <ul className="divide-y border-y">{all.map(r => <li key={r.id} className="flex min-h-12 items-center gap-3 text-sm"><Icon k={r.say === 'love' ? 'up' : 'down'} size={18} /><span className="flex-1">{ruleName(r)}<span className="sr-only">{r.say === 'love' ? ', more of this' : ', never'}</span></span><Button variant="ghost" size="icon" aria-label={`Remove ${ruleName(r).toLowerCase()}`} onClick={() => save({ rules: all.filter(x => x.id !== r.id) }, 'Removed')}><Icon k="close" size={16} /></Button></li>)}</ul>}</section>;
}
const GROUPS = (['top', 'mid', 'outer', 'bottom', 'full', 'shoes', 'extra'] as Slot[]).map(k => [k, SLOT_NAMES[k], (Object.keys(TYPES) as GarmentType[]).filter(t => TYPES[t].slot === k)] as const);
function RuleSheet({ close }: { close: () => void }) {
  const { look, save } = useLook(), [say, setSay] = useState<StyleRule['say']>('never'), [what, setWhat] = useState('any'), [tone, setTone] = useState('any'), [cut, setCut] = useState('any'), [pattern, setPattern] = useState('any'), [kind, v] = what.split(':');
  const r = { ...(kind === 'slot' && { slot: v as Slot }), ...(kind === 'type' && { type: v as GarmentType }), ...(tone !== 'any' && { tone: tone as Tone }), ...(cut !== 'any' && { cut: cut as Cut }), ...(pattern !== 'any' && { pattern: pattern as Pattern }) }, name = ruleName(r);
  return <Sheet title="Add like or dislike" close={close}><Seg label="Like or dislike" value={say} set={setSay} options={[['never', 'Never'], ['love', 'More of this']]} />
    <div className="grid grid-cols-2 gap-4"><label className="grid gap-1.5 text-sm">Type<Select value={what} onValueChange={setWhat}><SelectTrigger aria-label="Type" className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="any">Any</SelectItem>{GROUPS.map(([k, label, types]) => <SelectGroup key={k}><SelectLabel>{label}</SelectLabel><SelectItem value={'slot:' + k}>All {label.toLowerCase()}</SelectItem>{types.map(t => <SelectItem key={t} value={'type:' + t}>{TYPES[t].label}</SelectItem>)}</SelectGroup>)}</SelectContent></Select></label>
      <label className="grid gap-1.5 text-sm">Colour<Pick label="Colour" value={tone} set={setTone} options={[['any', 'Any'], ...(Object.keys(TONES) as Tone[]).map((t): [string, string] => [t, TONES[t].name])]} /></label>
      <label className="grid gap-1.5 text-sm">Cut<Pick label="Cut" value={cut} set={setCut} options={[['any', 'Any'], ['slim', 'Slim'], ['straight', 'Straight'], ['wide', 'Wide']]} /></label>
      <label className="grid gap-1.5 text-sm">Pattern<Pick label="Pattern" value={pattern} set={setPattern} options={[['any', 'Any'], ['plain', 'Plain'], ['stripe', 'Stripes'], ['check', 'Checks'], ['print', 'Prints'], ['colourblock', 'Colour block']]} /></label></div>
    <div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">{name}</p><Button disabled={!name} onClick={async () => { if (await save({ rules: [...(look.rules ?? []).filter(x => ruleName(x) !== name), { id: crypto.randomUUID?.().slice(0, 12) ?? String(Date.now()), say, at: Date.now(), ...r }] }, 'Added')) close(); }}>Add</Button></div></Sheet>;
}

/* ---------- advice ---------- */
function Tips() {
  const { s, act } = useApp(), on = able(s, 'read'), busy = s.notices.some(n => n.key === 'style:running'), failed = s.notices.find(n => n.key === 'style'), pics = s.bodyPhotos.some(p => p.kind === 'face' || p.kind === 'front'), [send, setSend] = useState(false);
  if (!on && !s.advice) return null;
  return <section><Head title="Advice" note={s.advice && !busy ? date(s.advice.at) : undefined}>{on ? <Button variant="outline" size="sm" disabled={busy} onClick={() => act('POST', '/api/style/advice', { photos: send && pics })}>{busy ? <Spinner label="Working" /> : s.advice ? 'Update' : 'Get advice'}</Button> : null}</Head>
    {s.advice?.sum && <p className="max-w-prose text-[15px] leading-relaxed">{s.advice.sum}</p>}{failed && !busy && <p className="text-sm text-destructive">{failed.body}</p>}{on && pics && <div className="mt-2"><Toggle on={send} set={setSend}><span className="text-sm">Send my photos along</span></Toggle></div>}</section>;
}
