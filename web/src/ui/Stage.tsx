// What somebody wears, in one place: a row of icons (home, the styles, the plans of today) and below it the clothes that belong to the one that is picked.
import { useState, type ReactNode } from 'react';
import { CalendarDays, Coffee, Dumbbell, House, Wine } from 'lucide-react';
import type { Item, Occasion, Outing, Slot, State } from '../../../shared/types.ts';
import { HOUR, OCC, OCCASIONS, dryWhen, forYou, outfitName, pieces, slot, styling, wday } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { time } from '../lib/words.ts';
import { HomePick, HomeSheet, SwapSheet } from './OutfitPanel.tsx';
import { Box, Swap, stateText } from './Pieces.tsx';
import { Icon } from './kit.tsx';
import { Button } from './shadcn/button.tsx';
import { another, atHome, restart, swap, whyNothing, type useSuggestion } from './suggest.ts';

type G = ReturnType<typeof useSuggestion>;
const line = (d: ReactNode) => (p: { size: number }) => <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const Board = line(<><path d="M2 6c.5 2.6 2 4 4.5 4h11c2.5 0 4-1.4 4.5-4" /><path d="M7 10v3M17 10v3" /><circle cx="7" cy="15.5" r="2.5" /><circle cx="17" cy="15.5" r="2.5" /></>), Bow = line(<><path d="M9.5 10 3.7 6.200A1.1 1.1 0 0 0 2 7.100v9.800a1.1 1.1 0 0 0 1.7.9L9.5 14M14.5 10l5.8-3.800a1.1 1.1 0 0 1 1.7.9v9.800a1.1 1.1 0 0 1-1.7.9L14.5 14" /><rect x="9.5" y="9" width="5" height="6" rx="1.2" /></>);
const lucide = (I: typeof House) => (p: { size: number }) => <I size={p.size} strokeWidth={1.5} aria-hidden="true" />;
const LOOK: Record<Occasion, (p: { size: number }) => ReactNode> = { casual: lucide(Coffee), street: Board, smartcasual: lucide(Wine), smart: Bow, sporty: lucide(Dumbbell) }, Home = lucide(House), Day = lucide(CalendarDays);

export interface Tab { key: string; label: string; note?: string; occ?: Occasion; planId?: string }
/** What is on now, as a tab: at home unless somebody went out. */
export const onNow = (s: State, on?: Outing) => !on ? 'home' : on.planId && s.plans.some(p => p.id === on.planId) ? 'plan:' + on.planId : on.occ;
export function tabsOf(s: State, g: G, on?: Outing): Tab[] {
  const done = new Set(s.day.map(o => o.planId)), plans = g.up.filter(p => wday(p.plan.at) === wday(s.now) && p.plan.at > s.now - 2 * HOUR && !done.has(p.plan.id)).map(p => p.plan), mine = on?.planId ? s.plans.filter(p => p.id === on.planId) : [];
  return [{ key: 'home', label: 'Home' }, ...[...mine, ...plans].slice(0, 2).map(p => ({ key: 'plan:' + p.id, label: p.title, note: time(p.at), planId: p.id })), ...OCCASIONS.map(occ => ({ key: occ, label: OCC[occ].label, occ }))];
}
export const picked = (s: State, g: G, l: Tab[], on?: Outing) => { const k = g.c.home ? 'home' : g.c.occ ?? (g.c.planId ? 'plan:' + g.c.planId : onNow(s, on)); return l.find(t => t.key === k) ?? l[0]; };
export const show = (s: State, t: Tab, on?: Outing) => restart({ occ: null, planId: null, home: false, ...(t.key !== onNow(s, on) && (t.occ ? { occ: t.occ } : t.planId ? { planId: t.planId } : { home: true })) });
/** Everything fits side by side, on a small phone too. The dot marks what is on when something else is being looked at. `big`: for the wall. */
export function StyleTabs({ l, at, now, pick, big }: { l: Tab[]; at: string; now: string; pick: (t: Tab) => void; big?: boolean }) {
  return <div role="group" aria-label="What to wear" className="grid gap-0.5 rounded-lg border p-1 sm:gap-1" style={{ gridTemplateColumns: `repeat(${l.length}, minmax(0, 1fr))` }}>{l.map(t => { const I = t.occ ? LOOK[t.occ] : t.planId ? Day : Home; return <button type="button" key={t.key} aria-pressed={at === t.key} aria-label={[t.label, t.note, t.key === now && 'on now'].filter(Boolean).join(', ')} onClick={() => pick(t)} className={'relative flex flex-col items-center gap-1 rounded-md px-0.5 text-center text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background ' + (big ? 'min-h-20 pt-3 pb-2 text-[11px] leading-tight min-[390px]:text-[13px] sm:text-base' : 'min-h-[4.25rem] pt-2.5 pb-1.5 text-[11px] leading-[1.15] min-[390px]:text-xs sm:text-sm')}>
    <span className="relative"><I size={big ? 26 : 22} />{t.key === now && at !== now && <span className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-foreground" />}</span><span className={'line-clamp-2' + (t.planId ? ' [overflow-wrap:anywhere]' : '')}>{t.label}</span></button>; })}</div>;
}

export const GRID = 'grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-6';
const Bar = ({ children }: { children: ReactNode }) => <div className="mb-4 grid grid-flow-col auto-cols-fr gap-2 max-[359px]:[&_svg]:hidden sm:flex sm:justify-end">{children}</div>;
const Say = ({ text, children }: { text: string; children?: ReactNode }) => <div className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-y py-5"><p className="text-sm">{text}</p>{children}</div>;
/** The clothes for at home. They stay on until somebody changes them; what goes in the laundry makes room for a clean one. */
export function HomeStage({ out }: { /** somebody is outside and looks what waits at home */ out?: () => void }) {
  const { s, act } = useApp(), { on, items } = atHome(s), [open, setOpen] = useState<Item | 'add' | 'all' | null>(null), close = () => setOpen(null);
  return <>{out && <Bar><Button onClick={out}><Icon k="house" />Back home</Button></Bar>}
    {items.length ? <div className={GRID}>{items.map(i => { const off = !out && (!on?.ids.includes(i.id) || !!on.did[i.id]); return <Box key={i.id} i={i} faded={off} line={off ? stateText(i, s) : i.colour} corner={<Swap i={i} open={() => setOpen(i)} />}>
      {!off && !out && <Button variant="outline" size="sm" className="w-full gap-1.5 px-1 font-normal" aria-label={`${i.name}: laundry`} onClick={() => act('POST', '/api/piece', { id: i.id, to: 'basket', outing: on!.id }, 'In laundry')}><Icon k="basket" size={16} />Laundry</Button>}</Box>; })}
      <button type="button" onClick={() => setOpen('add')} className="group self-start text-left text-sm text-muted-foreground hover:text-foreground"><span className="mb-2.5 grid aspect-[4/5] place-items-center rounded-md border border-dashed group-hover:border-foreground"><Icon k="plus" size={24} /></span>Add</button></div>
      : <Say text="What do you wear at home?"><Button size="sm" onClick={() => setOpen('all')}><Icon k="wardrobe" />Choose</Button></Say>}
    {open === 'all' ? <HomeSheet close={close} /> : open && <HomePick now={open === 'add' ? undefined : open} close={close} />}</>;
}
/** An outfit for the style or the plan that was picked. */
export function OutfitStage({ g, wear }: { g: G; wear: (ids: string[]) => void }) {
  const { s, say } = useApp(), [open, setOpen] = useState<Slot | null>(null), o = g.o;
  if (!o) { const none = whyNothing(s, g, t => dryWhen(t, s.now)); return <Say text={none.title}>{none.start?.length ? <Button asChild size="sm"><a href="#laundry"><Icon k="basket" />Laundry</a></Button> : none.link && <Button asChild variant="outline" size="sm"><a href={none.link[0]}>{none.link[1]}</a></Button>}</Say>; }
  const tips = [forYou(o, g.ctx), styling(o, g.ctx)[0]].filter(Boolean);
  return <div role="region" aria-label={outfitName(o)}><Bar><Button variant="outline" onClick={() => { const none = another(g); if (none) say(none); }}><Icon k="refresh" />Different outfit</Button><Button onClick={() => wear(pieces(o).map(i => i.id))}><Icon k="wardrobe" />Wear this</Button></Bar>
    <div className={GRID}>{pieces(o).map(i => <Box key={i.id} i={i} corner={<Swap i={i} open={() => setOpen(slot(i))} />} />)}</div>
    {tips.length > 0 && <div className="mt-4 grid gap-1 text-sm text-muted-foreground">{tips.map(t => <p key={t}>{t}</p>)}</div>}
    {open && <SwapSheet k={open} o={o} ctx={g.ctx} items={g.items} kept={g.kept} close={() => setOpen(null)} set={x => swap(g, open, x)} />}</div>;
}
