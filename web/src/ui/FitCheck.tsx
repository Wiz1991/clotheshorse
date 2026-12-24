// Whether a garment fits, with the numbers and the drawing behind it. The same on the page of an owned piece and for something from a shop.
import { useMemo, useState, type ReactNode } from 'react';
import type { Item, State } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES, ctxOf, outfits, slot, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { FIT_SLOTS, fits, judge, refOf, type Judged, type RefSlot } from '../lib/fitcheck.ts';
import { Icon, Pic } from './kit.tsx';
import { AgainstBest, Figure, FitTable, Verdict } from './FitReport.tsx';
import { Head } from './Pieces.tsx';
import { PickItem } from './ShopBits.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './shadcn/accordion.tsx';
import { Button } from './shadcn/button.tsx';

export const Tile = ({ i }: { i: Item }) => <span className="block h-14 w-11 shrink-0 bg-tile"><Pic item={i} w={160} alt="" className="size-full object-contain p-0.5" /></span>;
export const Fold = ({ title, children }: { title: string; children: ReactNode }) => <AccordionItem value={title} className="border-b!"><AccordionTrigger className="items-center py-3 font-normal hover:no-underline">{title}</AccordionTrigger><AccordionContent className="grid gap-4">{children}</AccordionContent></AccordionItem>;

/** Says for one part of the body which piece fits best, or that none does. */
const useBest = () => { const { s, act } = useApp(), body = s.settings.body; return (k: RefSlot, id?: string) => act('PATCH', '/api/settings', { body: { ...body, refs: Object.fromEntries(Object.entries({ ...body.refs, [k]: id }).filter(([, v]) => v)) } }, id ? 'Saved' : 'Removed'); };
/** The piece that fits best for each part of the body. Without measurements everything else is compared with it. */
export function Best() {
  const { s, byId } = useApp();
  const [picking, setPicking] = useState<RefSlot | null>(null);
  const put = useBest();
  const refs = s.settings.body.refs ?? {};
  const kinds = FIT_SLOTS.filter(kind => s.items.some(item => slot(item) === kind));
  if (!kinds.length) return null;
  const choices = s.items.filter(item => slot(item) === picking).sort((a, b) => +!!b.fit - +!!a.fit || (b.total || 0) - (a.total || 0));
  return <section aria-label="Fits you best"><Head title="Fits you best" />
    <ul className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-4">{kinds.map(kind => { const item = refs[kind] ? byId(refs[kind]!) : undefined; const name = SLOT_NAMES[kind]; return <li key={kind} className="min-w-0"><button type="button" aria-label={`${item ? 'Change' : 'Choose'} ${name.toLowerCase()}`} className="block w-full text-left" onClick={() => setPicking(kind)}>
      <span className={'relative mb-2 grid aspect-[8/5] place-items-center ' + (item ? 'bg-tile' : 'border border-dashed text-muted-foreground')}>{item ? <Pic item={item} w={480} alt="" className="absolute inset-0 size-full object-contain p-2" /> : <Icon k="plus" />}</span>
      <span className="block truncate text-sm">{item?.name ?? 'Choose'}</span><span className="block text-[13px] text-muted-foreground">{name}</span></button></li>; })}</ul>
    {picking && <PickItem title={SLOT_NAMES[picking]} items={choices} line={item => item.fit ? item.size : 'Not measured'} on={refs[picking] ?? ''} close={() => setPicking(null)} pick={async item => { await put(picking, item.id); setPicking(null); }}>{refs[picking] && <Button variant="outline" className="justify-self-start" onClick={async () => { await put(picking); setPicking(null); }}>Remove</Button>}</PickItem>}
  </section>;
}

/** What to draw around a piece: the best outfit with it, without anything that would cover it. */
function dress(s: State, i: Item): Item[] {
  const k = slot(i), lock: Partial<Record<keyof Outfit, Item | null>> = { [k]: i, ...(k !== 'outer' && { outer: null }), ...((k === 'top' || k === 'full') && { mid: null }) }, occ = (i.f ?? TYPES[i.type].f) >= 3.6 ? 'smart' as const : 'casual' as const, own = s.items.filter(x => !x.home && !x.sport && x.status !== 'away');
  const o = outfits(own.some(x => x.id === i.id) ? own : [...own, i], { ...ctxOf(s, occ), temp: k === 'outer' || k === 'mid' ? 9 : 17, rain: false }, { lock, n: 1 })[0]?.o ?? { [k]: i };
  return Object.values(o).filter((x): x is Item => !!x && slot(x) !== 'extra' && !(k === 'bottom' && slot(x) === 'mid' && !!o.top));
}
function Drawing({ i, j }: { i: Item; j: Judged }) { const { s } = useApp(), wear = useMemo(() => dress(s, i), [s.items, i]); return <div className="max-w-md"><Figure items={wear} body={s.settings.body} dept={s.settings.dept} rows={j.rows} focus={i.id} /></div>; }
/** The numbers behind a verdict, and the two closed details under them. */
export function Report({ i, j }: { i: Item; j: Judged }) {
  const { s } = useApp(), body = s.settings.body, best = refOf(s, i), table = <FitTable j={j} body={body} fit={i.fit} />, against = best && j.ref && <AgainstBest best={best} j={j} />;
  return <>{j.rows.length ? table : against}<Accordion type="multiple" className="border-t">{j.rows.length > 0 && best && against && <Fold title={`Compared with ${best.name}`}>{against}</Fold>}<Fold title="Drawing"><Drawing i={i} j={j} /></Fold></Accordion></>;
}

/** The fit of an owned piece, on its page. */
export function OwnFit({ i, children }: { i: Item; children?: ReactNode }) {
  const { s } = useApp(), put = useBest(), body = s.settings.body, k = slot(i) as RefSlot, best = body.refs?.[k] === i.id, j = useMemo(() => judge(i, body, refOf(s, i)), [i, body, s.items]);
  return <>{j.k !== 'unknown' && <><Verdict k={j.k} text={j.text} /><Report i={i} j={j} /></>}
    <div className="flex flex-wrap gap-2">{children}{j.why === 'body' && <Button asChild variant="outline" size="sm"><a href="#you-size">Add my size</a></Button>}{i.fit && fits(i) && <Button variant="outline" size="sm" aria-pressed={best} onClick={() => put(k, best ? undefined : i.id)}>{best && <Icon k="ok" size={16} />}Best fit</Button>}</div></>;
}
