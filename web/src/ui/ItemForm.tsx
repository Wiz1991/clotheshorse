// One form for everything known about a garment. Used to edit an item and to review something that is about to be added.
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import type { Care, Fibre, GarmentType, Item, Pattern, Slot, Source, Texture } from '../../../shared/types.ts';
import { OCC, OCCASIONS, SLOT_NAMES, TYPES, after, care, lookOf, slot, stylesOf, warmth } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { hexOf } from '../lib/colour.ts';
import { Icon, Seg, Toggle } from './kit.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './shadcn/accordion.tsx';
import { Button } from './shadcn/button.tsx';
import { cn } from './shadcn/cn.ts';
import { Input } from './shadcn/input.tsx';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from './shadcn/select.tsx';
import { Textarea } from './shadcn/textarea.tsx';

type SrcKey = keyof Item['src'];
const SRC: SrcKey[] = ['name', 'brand', 'type', 'colour', 'comp', 'care', 'size', 'price', 'fit', 'code', 'look', 'styles'];
const MORE = ['care', 'code', 'after', 'f', 'warm', 'pattern', 'texture', 'bought', 'store', 'url', 'notes', 'tags'];
const ORDER: Slot[] = ['top', 'mid', 'outer', 'bottom', 'full', 'shoes', 'extra', 'base'];
const PATTERNS: [Pattern, string][] = [['plain', 'Plain'], ['stripe', 'Stripe'], ['check', 'Check'], ['print', 'Print'], ['colourblock', 'Colour block']];
const TEXTURES: [Texture, string][] = [['jersey', 'Jersey'], ['rib', 'Rib'], ['cable', 'Cable knit'], ['waffle', 'Waffle'], ['knit', 'Smooth knit'], ['cord', 'Corduroy'], ['twill', 'Twill'], ['denim', 'Denim'], ['oxford', 'Oxford'], ['melange', 'Marl or melange'], ['fleece', 'Fleece'], ['leather', 'Leather'], ['satin', 'Satin'], ['linen', 'Linen']];
const FIBRES = ['cotton', 'organic cotton', 'wool', 'merino wool', 'cashmere', 'linen', 'silk', 'viscose', 'lyocell', 'modal', 'polyester', 'polyamide', 'nylon', 'acrylic', 'elastane', 'alpaca', 'mohair', 'leather', 'suede', 'down'];
const WASH: [Care['wash'] | 'gentle', string][] = [['machine', 'Machine'], ['gentle', 'Machine, gentle'], ['wool', 'Wool cycle'], ['hand', 'By hand'], ['dryclean', 'Dry clean'], ['wipe', 'Wipe']];
const CURRENCIES = ['GBP', 'EUR', 'USD', 'SEK', 'DKK', 'NOK', 'CHF', 'PLN', 'CAD', 'AUD', 'JPY'];
/** Empty values leave the form as undefined. The server clears a field on null, so pass a change through this before sending it. */
export const forServer = (p: Partial<Item>) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v === undefined ? null : v]));
const full = (v: Partial<Item>): Item => ({ id: '', type: 'tee', name: '', brand: '', colour: '', hex: '#8a8d94', pattern: 'plain', texture: 'jersey', size: '', comp: [], tags: [], status: 'ready', wears: 0, total: 0, photos: {}, src: {}, created: 0, updated: 0, ...v });

/** 44 px and 16 px text on touch (smaller text makes iPhones and iPads zoom in), shop size with a mouse. */
const SIZE = 'h-11 md:text-base pointer-fine:h-9 md:pointer-fine:text-sm';
/** A text input that keeps what is being typed, even when the value outside arrives late. */
function Text({ value, set, area, className, ...p }: { value: string; set: (v: string) => void; area?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [t, setT] = useState(value), focus = useRef(false);
  useEffect(() => { if (!focus.current) setT(value); }, [value]);
  const h = { value: t, onFocus: () => { focus.current = true; }, onBlur: () => { focus.current = false; }, onChange: (e: { target: { value: string } }) => { setT(e.target.value); set(e.target.value); } };
  return area ? <Textarea id={p.id} {...h} rows={2} maxLength={p.maxLength} placeholder={p.placeholder} className={cn('md:text-base md:pointer-fine:text-sm', className)} /> : <Input type="text" autoComplete="off" {...p} {...h} className={cn(SIZE, className)} />;
}
export const readNumber = (t: string) => { const v = parseFloat(t.replace(/[^\d.,-]/g, '').replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : undefined; };
export const NumberInput = ({ value, set, digits, ...p }: { value?: number; set: (v: number | undefined) => void; digits?: number } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => <Text inputMode="decimal" {...p} value={value === undefined ? '' : digits && value % 1 ? value.toFixed(digits) : String(value)} set={t => set(readNumber(t))} />;

const Mark = ({ id, missing }: { id?: string; missing?: boolean }) => <span id={id} className={'text-xs font-medium ' + (missing ? 'text-destructive' : 'text-warn')}>{missing ? 'Required' : 'Check'}</span>;
type Tie = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean };
/** The label is tied by id: a Select inside a <label> would open and close again with one tap. */
function F({ label, check, missing, wide, children }: { label: string; check?: boolean; missing?: boolean; wide?: boolean; children: (t: Tie) => ReactNode }) {
  const id = useId(), mark = check || missing;
  return <div className={'grid content-start gap-1.5' + (wide ? ' col-span-full' : '')}><div className="flex items-baseline gap-2"><label htmlFor={id} className="block text-sm">{label}</label>{mark && <Mark id={id + 'm'} missing={missing} />}</div>{children({ id, ...(mark && { 'aria-describedby': id + 'm' }), ...(missing && { 'aria-invalid': true }) })}</div>;
}
type Options = [string, string][];
function Choice({ value, set, options, groups, placeholder, ...p }: { value: string; set: (v: string) => void; options?: Options; groups?: [string, Options][]; placeholder?: string } & Partial<Tie>) {
  const items = (o: Options) => o.map(([k, t]) => <SelectItem key={k} value={k} className="min-h-11 pointer-fine:min-h-8">{t}</SelectItem>);
  return <Select value={value} onValueChange={v => v && set(v)}><SelectTrigger {...p} className="h-11! w-full border-input text-base dark:bg-input/30 pointer-fine:h-9! pointer-fine:text-sm"><SelectValue placeholder={placeholder} /></SelectTrigger><SelectContent position="popper" className="max-h-80">{groups ? groups.map(([g, o]) => <SelectGroup key={g}><SelectLabel>{g}</SelectLabel>{items(o)}</SelectGroup>) : items(options!)}</SelectContent></Select>;
}
/** A label on the left, a small control on the right. */
const Line = ({ label, check, children }: { label: string; check?: boolean; children: ReactNode }) => <div className="flex min-h-11 items-center justify-between gap-4 text-sm"><span className="flex items-baseline gap-2">{label}{check && <Mark />}</span>{children}</div>;

function Fibres({ value, set, unsure }: { value: Fibre[]; set: (v: Fibre[]) => void; unsure: boolean }) {
  // rows being typed live here; only finished ones are passed on
  const [rows, setRows] = useState<{ fibre: string; pct?: number }[]>(value.length ? value : [{ fibre: '' }]), sent = useRef(JSON.stringify(value));
  useEffect(() => { const k = JSON.stringify(value); if (k !== sent.current) { sent.current = k; setRows(value.length ? value : [{ fibre: '' }]); } }, [value]);
  const push = (r: typeof rows) => { setRows(r); const done = r.filter((x): x is Fibre => !!x.fibre.trim() && x.pct !== undefined && x.pct > 0 && x.pct <= 100).map(x => ({ fibre: x.fibre.trim().toLowerCase(), pct: x.pct })); sent.current = JSON.stringify(done); set(done); };
  const sum = rows.reduce((a, r) => a + (r.fibre ? r.pct ?? 0 : 0), 0), any = rows.some(r => r.fibre), off = any && Math.round(sum) !== 100;
  return <div className="col-span-full grid gap-1.5" role="group" aria-label="Material">
    <div className="flex items-baseline gap-2 text-sm"><span className="font-medium">Material</span>{unsure && <Mark />}</div>
    {rows.map((r, k) => <div className="flex gap-2" key={k}>
      <Text aria-label={`Fibre ${k + 1}`} list="dresser-fibres" autoCapitalize="none" maxLength={40} placeholder="Cotton" value={r.fibre} set={v => push(rows.map((x, j) => j === k ? { fibre: v, pct: x.pct ?? (v ? Math.max(0, 100 - sum) || undefined : undefined) } : x))} />
      <span className="relative w-20 shrink-0"><NumberInput aria-label={`Percent of fibre ${k + 1}`} placeholder="100" className="pr-7" value={r.pct} set={v => push(rows.map((x, j) => j === k ? { ...x, pct: v } : x))} /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground" aria-hidden="true">%</span></span>
      {(rows.length > 1 || r.fibre) && <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${r.fibre || 'fibre'}`} title="Remove" onClick={() => push(rows.length > 1 ? rows.filter((_, j) => j !== k) : [{ fibre: '' }])}><Icon k="close" size={16} /></Button>}</div>)}
    <datalist id="dresser-fibres">{FIBRES.map(f => <option key={f} value={f} />)}</datalist>
    {off && <div className="flex min-h-9 items-center justify-between gap-3">{rows.length < 8 && <Button type="button" variant="link" size="sm" className="px-0 font-normal" onClick={() => setRows([...rows, { fibre: '', pct: sum && sum < 100 ? 100 - sum : undefined }])}>Add fibre</Button>}<span className="text-[13px] text-warn" role="status">Total {Math.round(sum)}%</span></div>}
  </div>;
}

/** Sizes a shop sells, as the size boxes on a product page. Anything else can still be typed. */
function Sizes({ value, set, sizes, tie }: { value: string; set: (v: string) => void; sizes: string[]; tie: Tie }) {
  const [other, setOther] = useState(!!value && !sizes.includes(value)), b = 'h-11 min-w-11 rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background pointer-fine:h-9 pointer-fine:min-w-9';
  return <div className="flex flex-wrap gap-2">{sizes.map((z, k) => <button type="button" key={z} {...(!k && !other ? tie : {})} aria-label={`Size ${z}`} aria-pressed={!other && z === value} className={b} onClick={() => { setOther(false); set(z); }}>{z}</button>)}<button type="button" className={b} aria-pressed={other} onClick={() => setOther(true)}>Other</button>{other && <Text {...tie} className="w-28" maxLength={40} value={value} set={set} />}</div>;
}

/** `unsure` names the fields to have a look at, `missing` the ones it cannot be saved without. A field stops asking once it has been touched. `extra` goes under Material. `owned`: it has a page of its own, where the tags, the notes and what happens after wearing are changed directly, so they are not here a second time. */
export function ItemForm({ value, onChange, unsure = [], missing = [], sizes, extra, owned }: { value: Partial<Item>; onChange: (patch: Partial<Item>) => void; unsure?: string[]; missing?: string[]; sizes?: string[]; extra?: ReactNode; owned?: boolean }) {
  const { s } = useApp(), i = full(value), [touched, touch] = useState<string[]>([]), doubt = (k: string) => unsure.includes(k) && !touched.includes(k), hidden = MORE.filter(doubt).join();
  const [more, setMore] = useState(!!hidden); useEffect(() => { if (hidden) setMore(true); }, [hidden]);
  const put = (p: Partial<Item>) => { const ks = Object.keys(p); touch(t => [...new Set([...t, ...ks])]); const own = ks.filter((k): k is SrcKey => SRC.includes(k as SrcKey)); onChange(own.length ? { ...p, src: { ...value.src, ...Object.fromEntries(own.map(k => [k, 'you' as Source])) } } : p); };
  const c = care(i), setCare = (p: Partial<Care>) => { const n = { ...c, ...p }; if (n.wash === 'dryclean' || n.wash === 'wipe') { delete n.temp; n.tumble = false; } else n.temp ??= 30; put({ care: n }); };
  const styles = i.styles?.length ? i.styles : stylesOf(i), warm0 = warmth({ ...i, warm: undefined }), warmth3 = i.warm === undefined ? 'usual' : i.warm < warm0 * .9 ? 'light' : i.warm > warm0 * 1.1 ? 'warm' : 'usual';
  const cur = i.currency ?? s.settings.currency, k = value.type ? slot(i) : null, wet = c.wash !== 'wipe' && c.wash !== 'dryclean', two = 'grid grid-cols-2 gap-x-3 gap-y-4';
  const known = [...new Set([...Object.entries(s.settings.sizes).filter(([z]) => z.toLowerCase() === value.type || z.toLowerCase() === k).map(x => x[1]), ...s.items.filter(x => k && slot(x) === k).map(x => x.size)].filter(Boolean))].slice(0, 8);
  return <div className="grid gap-2">
    <div className={two}>
      <F label="Name" check={doubt('name')} missing={missing.includes('name')} wide>{t => <Text {...t} value={i.name} set={v => put({ name: v })} maxLength={120} placeholder="Oxford shirt" />}</F>
      <F label="Type" check={doubt('type')} missing={missing.includes('type')} wide={!!sizes?.length}>{t => <Choice {...t} placeholder="Select" value={value.type ?? ''} set={v => put({ type: v as GarmentType })} groups={ORDER.map(o => [SLOT_NAMES[o], (Object.keys(TYPES) as GarmentType[]).filter(x => TYPES[x].slot === o).map(x => [x, TYPES[x].label])])} />}</F>
      <F label="Size" check={doubt('size')} wide={!!sizes?.length}>{t => sizes?.length ? <Sizes tie={t} sizes={sizes.slice(0, 20)} value={i.size} set={v => put({ size: v })} /> : <Text {...t} value={i.size} set={v => put({ size: v })} maxLength={40} list="dresser-sizes" autoCapitalize="characters" placeholder={k === 'shoes' ? 'EU 43' : k === 'bottom' ? '32/32' : 'M'} />}</F>
      <F label="Brand" check={doubt('brand')}>{t => <Text {...t} value={i.brand} set={v => put({ brand: v })} maxLength={60} list="dresser-brands" />}</F>
      <F label="Colour" check={doubt('colour')}>{t => <span className="relative"><Text {...t} className="pr-11" value={i.colour} set={v => { const h = hexOf(v); put({ colour: v, ...(h && { hex: h }) }); }} maxLength={60} placeholder="Navy" /><input type="color" aria-label="Exact colour" className="absolute top-0 right-0 size-11 min-h-0 cursor-pointer appearance-none rounded-md border-0 bg-transparent p-3 pointer-fine:size-9 pointer-fine:p-2.5 [&::-moz-color-swatch]:rounded-full [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-foreground/25 [&::-webkit-color-swatch-wrapper]:p-0" value={/^#[0-9a-f]{6}$/i.test(i.hex) ? i.hex : '#8a8d94'} onChange={e => put({ hex: e.target.value })} /></span>}</F>
      <Fibres value={i.comp} set={v => put({ comp: v })} unsure={doubt('comp')} />
      {extra && <div className="col-span-full">{extra}</div>}
      <F label="Price" check={doubt('price')}>{t => <NumberInput {...t} digits={2} value={i.price} set={v => put({ price: v, currency: cur })} placeholder="39.90" />}</F>
      <F label="Currency">{t => <Choice {...t} value={cur} set={v => put({ currency: v })} options={[...new Set([cur, s.settings.currency, ...CURRENCIES])].map(x => [x, x])} />}</F>
    </div>
    <datalist id="dresser-brands">{[...new Set(s.items.map(x => x.brand).filter(Boolean))].sort().map(b => <option key={b} value={b} />)}</datalist>
    <datalist id="dresser-sizes">{known.map(z => <option key={z} value={z} />)}</datalist>
    <Accordion type="single" collapsible value={more ? 'more' : ''} onValueChange={v => setMore(!!v)} className="mt-3 border-t"><AccordionItem value="more" className="border-b!"><AccordionTrigger className="items-center py-4 font-normal hover:no-underline">More</AccordionTrigger><AccordionContent className="grid gap-5 px-px pb-6">
      <div className="grid gap-2">
        <div className={two}><F label="Wash" check={doubt('care')} wide={!wet}>{t => <Choice {...t} value={c.wash === 'machine' && c.mild ? 'gentle' : c.wash} set={v => setCare(v === 'gentle' ? { wash: 'machine', mild: true } : { wash: v as Care['wash'], mild: v === 'machine' ? false : undefined })} options={WASH} />}</F>
          {wet && <F label="Temperature">{t => <Choice {...t} value={String(c.temp ?? 30)} set={v => setCare({ temp: +v })} options={[...new Set([20, 30, 40, 60, 90, c.temp ?? 30])].sort((a, b) => a - b).map(x => [String(x), `${x}°`])} />}</F>}</div>
        {c.wash !== 'wipe' && <Line label="Iron"><Seg label="Iron" value={String(c.iron) as '0' | '1' | '2'} set={v => setCare({ iron: +v as Care['iron'] })} options={[['0', 'No'], ['1', 'Cool'], ['2', 'Medium']]} /></Line>}
        {wet && <Line label="Tumble dry"><Seg label="Tumble dry" value={c.tumble ? c.heat === 2 ? '2' : '1' : '0'} set={v => setCare({ tumble: v !== '0', heat: v === '0' ? undefined : +v as Care['heat'] })} options={[['0', 'No'], ['1', 'Low'], ['2', 'Normal']]} /></Line>}
        {wet && <div><Toggle on={c.bleach} set={v => setCare({ bleach: v })}><span className="text-sm font-normal">Bleach</span></Toggle></div>}
        {!owned && <Line label="After wearing"><Seg label="After wearing" value={after(i)} set={v => put({ after: v === after({ ...i, after: undefined }) ? undefined : v })} options={[['laundry', 'Laundry'], ['worn', 'Worn'], ['wardrobe', 'Wardrobe']]} /></Line>}
      </div>
      <div className="grid gap-2 border-t pt-5">
        <div className={two}><F label="Pattern">{t => <Choice {...t} value={i.pattern} set={v => put({ pattern: v as Pattern })} options={PATTERNS} />}</F><F label="Fabric">{t => <Choice {...t} value={i.texture} set={v => put({ texture: v as Texture })} options={TEXTURES} />}</F></div>
        <div className="grid gap-1.5" role="group" aria-label="Styles"><span className="text-sm font-medium">Styles</span><div className="flex flex-wrap gap-2">{OCCASIONS.map(o => <button type="button" key={o} aria-pressed={styles.includes(o)} className="h-11 rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background pointer-fine:h-9" onClick={() => put({ styles: OCCASIONS.filter(x => x === o ? !styles.includes(o) : styles.includes(x)) })}>{OCC[o].label}</button>)}</div></div>
        <Line label="Warmth"><Seg label="Warmth" value={warmth3} set={v => put({ warm: v === 'usual' ? undefined : Math.round(warm0 * (v === 'light' ? .7 : 1.35) * 100) / 100 })} options={[['light', 'Lighter'], ['usual', 'Usual'], ['warm', 'Warmer']]} /></Line>
        <div>{([['rain', 'Rainproof'], ['sport', 'Sport'], ['home', 'Home only']] as const).map(([f, t]) => <Toggle key={f} on={!!i[f]} set={v => put({ [f]: v })}><span className="text-sm font-normal">{t}</span></Toggle>)}</div>
      </div>
      <div className={two + ' border-t pt-5'}>
        <F label="Bought">{t => <Input {...t} type="date" className={SIZE + ' appearance-none max-[359px]:px-2 max-[359px]:text-sm'} max={new Date().toLocaleDateString('sv')} value={i.bought ? new Date(i.bought).toLocaleDateString('sv') : ''} onChange={e => put({ bought: e.target.value ? new Date(e.target.value + 'T12:00').getTime() : undefined })} />}</F>
        <F label="Shop">{t => <Text {...t} value={i.store ?? ''} set={v => put({ store: v })} maxLength={80} />}</F>
        <F label="Code" check={doubt('code')}>{t => <Text {...t} value={i.code ?? ''} set={v => put({ code: v })} maxLength={60} autoCapitalize="characters" />}</F>
        <F label="Link">{t => <Text {...t} type="url" inputMode="url" value={i.url ?? ''} set={v => { const t = v.trim(), x = !t || /^https?:\/\//i.test(t) ? t : 'https://' + t; if (!x || /^https?:\/\/[^\s.]+\.[^\s.]\S+$/i.test(x)) put({ url: x }); }} placeholder="https://" />}</F>
        <F label="Description" wide>{t => <Text {...t} area value={i.look ?? ''} set={v => put({ look: v })} maxLength={300} placeholder={lookOf({ ...i, look: undefined })} />}</F>
        <F label="You call it" wide>{t => <Text {...t} value={(i.calls ?? []).join(', ')} set={v => put({ calls: [...new Set(v.split(',').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, 12) })} autoCapitalize="none" placeholder="my Berlin shirt" />}</F>
        {!owned && <><F label="Tags" wide>{t => <Text {...t} value={i.tags.join(', ')} set={v => put({ tags: [...new Set(v.split(',').map(x => x.trim().slice(0, 40)).filter(Boolean))].slice(0, 30) })} autoCapitalize="none" placeholder="work, summer" />}</F>
        <F label="Notes" wide>{t => <Text {...t} area value={i.notes ?? ''} set={v => put({ notes: v })} maxLength={2000} />}</F></>}
      </div>
    </AccordionContent></AccordionItem></Accordion>
  </div>;
}
