// What somebody wears, in one place: a row of icons (home, the styles, the plans of today) and below it the clothes that belong to the one that is picked.
import type { CSSProperties, ReactNode } from 'react';
import { CalendarDays, Coffee, Dumbbell, House, Wine } from 'lucide-react';
import type { Item, Occasion, Outing, State } from '../../../shared/types.ts';
import { HOUR, OCC, OCCASIONS, wday } from '../../../shared/logic.ts';
import { time } from '../lib/words.ts';
import { Icon, Pic } from './kit.tsx';
import { restart, type useSuggestion } from './suggest.ts';

type G = ReturnType<typeof useSuggestion>;
const line = (d: ReactNode) => (p: { size: number }) => <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
const Board = line(<><path d="M2 6c.5 2.6 2 4 4.5 4h11c2.5 0 4-1.4 4.5-4" /><path d="M7 10v3M17 10v3" /><circle cx="7" cy="15.5" r="2.5" /><circle cx="17" cy="15.5" r="2.5" /></>), Bow = line(<><path d="M9.5 10 3.7 6.200A1.1 1.1 0 0 0 2 7.100v9.800a1.1 1.1 0 0 0 1.7.9L9.5 14M14.5 10l5.8-3.800a1.1 1.1 0 0 1 1.7.9v9.800a1.1 1.1 0 0 1-1.7.9L14.5 14" /><rect x="9.5" y="9" width="5" height="6" rx="1.2" /></>);
const lucide = (I: typeof House) => (p: { size: number }) => <I size={p.size} strokeWidth={1.5} aria-hidden="true" />;
export const STYLE_ICON: Record<Occasion, (p: { size: number }) => ReactNode> = { casual: lucide(Coffee), street: Board, smartcasual: lucide(Wine), smart: Bow, sporty: lucide(Dumbbell) }, Home = lucide(House), Day = lucide(CalendarDays);

export interface Tab { key: string; label: string; note?: string; occ?: Occasion; planId?: string }
/** What is on now, as a tab: at home unless somebody went out. */
export const onNow = (s: State, on?: Outing) => !on ? 'home' : on.planId && s.plans.some(p => p.id === on.planId) ? 'plan:' + on.planId : on.occ;
export function tabsOf(s: State, g: G, on?: Outing): Tab[] {
  const done = new Set(s.day.map(o => o.planId)), plans = g.up.filter(p => wday(p.plan.at) === wday(s.now) && p.plan.at > s.now - 2 * HOUR && !done.has(p.plan.id)).map(p => p.plan), mine = on?.planId ? s.plans.filter(p => p.id === on.planId) : [];
  return [{ key: 'home', label: 'Home' }, ...[...mine, ...plans].slice(0, 2).map(p => ({ key: 'plan:' + p.id, label: p.title, note: time(p.at), planId: p.id })), ...OCCASIONS.map(occ => ({ key: occ, label: OCC[occ].label, occ }))];
}
export const picked = (s: State, g: G, l: Tab[], on?: Outing) => { const k = g.c.home ? 'home' : g.c.occ ?? (g.c.planId ? 'plan:' + g.c.planId : onNow(s, on)); return l.find(t => t.key === k) ?? l[0]; };
export const show = (s: State, t: Tab, on?: Outing) => restart({ occ: null, planId: null, home: false, ...(t.key !== onNow(s, on) && (t.occ ? { occ: t.occ } : t.planId ? { planId: t.planId } : { home: true })) });
/** Everything fits side by side, on a small phone too: the word under the icon, and beside it where there is room. The dot marks what is on when something else is being looked at. `big`: for the wall. */
export function StyleTabs({ l, at, now, pick, big }: { l: Tab[]; at: string; now: string; pick: (t: Tab) => void; big?: boolean }) {
  return <div className="@container"><div role="group" aria-label="What to wear" className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-0.5 sm:gap-1 @min-[800px]:flex" style={{ '--n': l.length } as CSSProperties}>{l.map(t => { const I = t.occ ? STYLE_ICON[t.occ] : t.planId ? Day : Home; return <button type="button" key={t.key} aria-pressed={at === t.key} aria-label={[t.label, t.note, t.key === now && 'on now'].filter(Boolean).join(', ')} onClick={() => pick(t)} className={'flex flex-auto flex-col items-center gap-1 rounded-md px-0.5 text-center text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background ' + (big ? 'min-h-19 justify-center text-[11px] leading-tight min-[390px]:text-[13px] sm:text-lg sm:leading-[22px]' : 'min-h-15 pt-1.5 pb-1 text-[11px] leading-[1.15] min-[390px]:text-xs @min-[800px]:min-h-11 @min-[800px]:flex-row @min-[800px]:justify-center @min-[800px]:gap-2 @min-[800px]:px-2.5 @min-[800px]:py-0 @min-[800px]:text-[15px]')}>
    <span className="relative shrink-0"><I size={big ? 28 : 20} />{t.key === now && at !== now && <span className="absolute -top-0.5 -right-2 size-1.5 rounded-full bg-foreground" />}</span><span className={'line-clamp-2' + (t.planId ? ' [overflow-wrap:anywhere]' : '')}>{t.label}</span></button>; })}</div></div>;
}

/** Up to four pieces two by two, five as two large and three small, more in threes. On anything wider than a phone always three across. */
const span = (n: number, k: number) => (n < 5 || n === 5 && k < 2 ? 'col-span-3 ' + (n < 5 ? '[--h:186px]' : '[--h:176px]') : 'col-span-2 [--h:122px]') + ' sm:col-span-2 sm:[--h:clamp(220px,30vw,306px)]';
/** The pieces of an outfit. The picture is the button: a tap swaps that piece. */
export const Fit = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-6 items-start gap-x-2 gap-y-2.5 sm:gap-y-4">{children}</div>;
export function Tile({ i, n, k, note, faded, open, on }: { i: Item; /** how many there are, and which one this is */ n: number; k: number; note?: string; faded?: boolean; open?: () => void; /** it is being swapped */ on?: boolean }) {
  const body = <><span className={'block h-(--h) bg-tile p-2.5 sm:p-4 [&:has(.photo)]:p-0' + (on ? ' outline-2 outline-offset-2 outline-foreground' : '')}><Pic item={i} w={640} alt="" eager className={'size-full object-contain [&.photo]:object-cover' + (faded ? ' opacity-40' : '')} /></span><span className="mt-2 block truncate text-sm leading-[18px] sm:text-[15px] sm:leading-5">{i.name}</span><span className="block min-h-[18px] truncate text-[13px] leading-[18px] text-muted-foreground sm:text-sm">{note}</span></>, box = 'min-w-0 text-left ' + span(n, k);
  return open ? <button type="button" className={box} aria-label={`Change ${i.name}`} aria-expanded={on} onClick={open}>{body}</button> : <div className={box}>{body}</div>;
}
/** The free place beside the clothes for at home. */
export const More = ({ open }: { open: () => void }) => <button type="button" onClick={open} className="col-span-6 flex min-h-12 items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-accent sm:col-span-2 sm:min-h-[clamp(220px,30vw,306px)] sm:rounded-none sm:border-dashed sm:font-normal sm:text-muted-foreground"><Icon k="plus" size={18} />Add</button>;
export const Say = ({ text, children }: { text: string; children?: ReactNode }) => <div className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-y py-5"><p className="text-sm">{text}</p>{children}</div>;
