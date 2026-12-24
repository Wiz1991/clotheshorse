// Whether a garment fits, with the numbers and the drawing behind it. The same on the page of an owned piece and for something from a shop.
import { useMemo, useState, type ReactNode } from 'react';
import type { Item, State } from '../../../shared/types.ts';
import { SLOT_NAMES, TYPES, ctxOf, outfits, slot, type Outfit } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { FIT_SLOTS, fits, judge, refOf, type Judged, type RefSlot } from '../lib/fitcheck.ts';
import { Icon, Pic } from './kit.tsx';
import { AgainstBest, Figure, FitTable, Verdict } from './FitReport.tsx';
import { PickItem } from './ShopBits.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './shadcn/accordion.tsx';
import { Button } from './shadcn/button.tsx';

export const Tile = ({ i }: { i: Item }) => <span className="block h-14 w-11 shrink-0 bg-tile"><Pic item={i} w={160} alt="" className="size-full object-contain p-0.5" /></span>;
export const Fold = ({ title, children }: { title: string; children: ReactNode }) => <AccordionItem value={title} className="border-b!"><AccordionTrigger className="items-center py-3 font-normal hover:no-underline">{title}</AccordionTrigger><AccordionContent className="grid gap-4">{children}</AccordionContent></AccordionItem>;

/** Says for one part of the body which piece fits best, or that none does. */
const useBest = () => { const { s, act } = useApp(), body = s.settings.body; return (k: RefSlot, id?: string) => act('PATCH', '/api/settings', { body: { ...body, refs: Object.fromEntries(Object.entries({ ...body.refs, [k]: id }).filter(([, v]) => v)) } }, id ? 'Saved' : 'Removed'); };
/** The piece that fits best for each part of the body. Without measurements everything else is compared with it. */
export function Best() {
  const { s, byId } = useApp(), body = s.settings.body, [pick, setPick] = useState<RefSlot | null>(null), put = useBest(), slots = FIT_SLOTS.filter(k => s.items.some(i => slot(i) === k)); if (!slots.length) return null;
  return <><Accordion type="single" collapsible><Fold title="Best-fitting items"><ul className="divide-y">{slots.map(k => { const i = body.refs?.[k] ? byId(body.refs[k]!) : undefined; return <li key={k} className="flex min-h-14 items-center gap-3 py-2">{i && <Tile i={i} />}<p className="flex-1">{SLOT_NAMES[k]}{i && <span className="block truncate text-[13px] text-muted-foreground">{i.name}</span>}</p><Button variant="outline" size="sm" aria-label={`${i ? 'Change' : 'Choose'} ${SLOT_NAMES[k].toLowerCase()}`} onClick={() => setPick(k)}>{i ? 'Change' : 'Choose'}</Button></li>; })}</ul></Fold></Accordion>
    {pick && <PickItem title={SLOT_NAMES[pick]} items={s.items.filter(i => slot(i) === pick).sort((a, b) => +!!b.fit - +!!a.fit || (b.total || 0) - (a.total || 0))} line={i => i.fit ? i.size : 'Not measured'} on={body.refs?.[pick] ?? ''} close={() => setPick(null)} pick={async i => { await put(pick, i.id); setPick(null); }}>{body.refs?.[pick] && <Button variant="outline" size="sm" className="justify-self-start" onClick={async () => { await put(pick); setPick(null); }}>Remove</Button>}</PickItem>}</>;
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
