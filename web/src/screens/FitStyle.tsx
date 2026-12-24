// The style profile: colouring, build, age, likes. Everything the stylist concludes from it is shown here, so it can be corrected.
import { useMemo, useState } from 'react';
import type { Cut, GarmentType, Pattern, Slot, StyleRule, Tone } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES } from '../../../shared/logic.ts';
import { TONES, guide, person, ruleName } from '../../../shared/stylist.ts';
import { useApp } from '../lib/store.tsx';
import { Icon, Seg, Sheet, mediaUrl } from '../ui/kit.tsx';
import { Head } from '../ui/Pieces.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { BOX } from '../ui/ShopBits.tsx';
import { LikedLooks } from '../ui/LikedLooks.tsx';
import { LikeToWear } from '../ui/StyleStep.tsx';
import { StylistAdvice } from '../ui/StylistAdvice.tsx';
import { useLook } from '../lib/look.ts';
import { YourLook } from '../ui/YourLook.tsx';
import { YourStyle } from '../ui/YourStyle.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../ui/shadcn/select.tsx';


export function Style() {
  const { s } = useApp(), { look, save } = useLook(), g = useMemo(() => guide(person(s.items, s.settings)), [s.items, s.settings]), face = s.bodyPhotos.find(p => p.kind === 'face'), [open, set] = useState<'compare' | 'rule' | null>(null);
  const yes = s.advice?.suits?.length ? s.advice.suits : g.yes, no = s.advice?.avoid?.length ? s.advice.avoid : g.no;
  return <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
    <div className="grid gap-12">
      <YourStyle />
      <YourLook />
      <section><Head title="Age" /><div className="grid grid-cols-2 gap-4">
        <Born key={look.born} value={look.born} set={born => save({ born: born ?? null })} />
        <div className="col-span-full grid justify-items-start gap-1.5 text-sm"><span className="font-medium">People think I am</span><Seg label="People think I am" value={look.seems ?? 'same'} set={v => save({ seems: v === 'same' ? null : v })} options={[['younger', 'Younger'], ['same', 'My age'], ['older', 'Older']]} /></div>
      </div></section>
      <LikeToWear key={look.note} />
    </div>
    <div className="grid gap-12">
      <section><Head title="Colours">{face && <Button variant="outline" size="sm" onClick={() => set('compare')}>Compare</Button>}</Head>
        {g.best.length + g.worst.length ? <div className="grid gap-5"><Tones label="Suit you" list={g.best} /><Tones label="Avoid" list={g.worst} /></div> : <p className="text-sm text-muted-foreground">Shown once your photos are read</p>}</section>
      {yes.length + no.length > 0 && <section><Head title="Shapes" /><div className="grid gap-5 sm:grid-cols-2"><Words label="Suit you" k="ok" list={yes} /><Words label="Avoid" k="bad" list={no} /></div></section>}
      <LikedLooks />
      <Rules add={() => set('rule')} />
      <StylistAdvice />
    </div>
    {open === 'compare' && face && <Compare photo={face.id} close={() => set(null)} />}
    {open === 'rule' && <RuleSheet close={() => set(null)} />}
  </div>;
}

function Pick({ value, set, options, label }: { value: string; set: (v: string) => void; options: [string, string][]; label: string }) { return <Select value={value} onValueChange={set}><SelectTrigger aria-label={label} className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger><SelectContent>{options.map(([k, t]) => <SelectItem key={k} value={k}>{t}</SelectItem>)}</SelectContent></Select>; }
const Tones = ({ label, list }: { label: string; list: Tone[] }) => list.length ? <div><p className="mb-2 text-sm text-muted-foreground">{label}</p><ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6">{list.map(t => <li key={t} className="text-xs"><span className="mb-1.5 block aspect-[3/2] border border-foreground/10" style={{ background: TONES[t].hex }} />{TONES[t].name}</li>)}</ul></div> : null;
const Words = ({ label, list, k }: { label: string; list: string[]; k: 'ok' | 'bad' }) => list.length ? <div><p className="mb-2 text-sm text-muted-foreground">{label}</p><ul className="grid gap-2 text-sm">{list.map(x => <li key={x} className="flex items-center gap-2"><Icon k={k} size={16} />{x}</li>)}</ul></div> : null;
function Born({ value, set }: { value?: number; set: (v?: number) => void }) {
  const [v, put] = useState(value), year = new Date().getFullYear(), bad = v !== undefined && (v < 1920 || v > year - 13), done = () => { if (v !== value && !bad) set(v); };
  return <label className="grid content-start gap-1.5 text-sm">Birth year<NumberInput className={BOX + ' aria-invalid:border-destructive'} inputMode="numeric" value={v} set={put} onBlurCapture={done} onKeyDown={e => { if (e.key === 'Enter') done(); }} aria-invalid={bad} placeholder="1999" /></label>;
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
