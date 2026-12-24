// One day of the week: a button for each outfit of it, and below that what belongs to the one that is chosen.
import { useState, type ReactNode } from 'react';
import { availFor, ctxOf, OCC, OCCASIONS, outfitOf, slot, weatherAt, type Planned } from '../../../shared/logic.ts';
import type { Item, Occasion, Plan, Slot } from '../../../shared/types.ts';
import { planState } from '../lib/planned.ts';
import { tryOn } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { isToday, timeFor, type DayOutfit } from '../lib/week.ts';
import { useWide } from '../lib/wide.ts';
import { able, soon, time, wornNote } from '../lib/words.ts';
import { openAssistant } from './chat/index.tsx';
import { Icon } from './kit.tsx';
import { LookBody, LookPieces } from './LookPanel.tsx';
import { Panel } from './Panel.tsx';
import { PiecePicker } from './PiecePicker.tsx';
import { dueSoon, skyText, timeValue, washBy } from './PlanBits.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
import { STYLE_ICON } from './Stage.tsx';

const NO_PIECE: Partial<Record<Slot, string>> = { top: 'No tops', bottom: 'No trousers', shoes: 'No shoes' };
const Red = ({ children }: { children: ReactNode }) => <span className="text-destructive">{children}</span>;

/** Which outfit of the day, and a plus for one more. */
function Tabs({ outfits, open, adding, add, show }: { outfits: DayOutfit[]; open?: DayOutfit; adding: boolean; add?: () => void; show: (key: string) => void }) {
  if (!outfits.length) return null;
  return <div role="group" aria-label="Outfits" className="flex flex-wrap gap-1.5">
    {outfits.map(outfit => <Button key={outfit.key} variant={outfit === open && !adding ? 'default' : 'outline'} className="max-w-full font-normal" aria-pressed={outfit === open && !adding} onClick={() => show(outfit.key)}>
      <span className="truncate">{outfit.title}</span>{outfit.at !== undefined && <span className="opacity-75">{time(outfit.at)}</span>}
    </Button>)}
    {add && <Button variant={adding ? 'default' : 'outline'} size="icon" aria-label="Add outfit" title="Add outfit" aria-pressed={adding} onClick={add}><Icon k="plus" size={18} /></Button>}
  </div>;
}
/** A new outfit starts with a style. The clothes for it are picked at once and can be changed after that. */
function Styles({ day, hasOutfit, added }: { day: number; hasOutfit: boolean; added: (id: string) => void }) {
  const { s, act } = useApp();
  const plan = async (occ: Occasion) => {
    const answer = await act<Plan>('POST', '/api/plans', { title: OCC[occ].label, occ, at: timeFor(day, Date.now(), hasOutfit) }, 'Planned');
    if (answer?.data) added(answer.data.id);
  };
  return <div className="grid gap-2">
    <h3 className="text-sm text-muted-foreground">What do you want to wear?</h3>
    {s.items.length ? OCCASIONS.map(occ => { const Sign = STYLE_ICON[occ]; return <Button key={occ} variant="outline" className="justify-start font-normal" onClick={() => plan(occ)}><Sign size={20} />{OCC[occ].label}</Button>; })
      : <Button asChild><a href="#add"><Icon k="plus" />Add clothes</a></Button>}
  </div>;
}
const Time = ({ plan }: { plan: Plan }) => {
  const { act } = useApp();
  const save = (value: string) => {
    const [hour, minute] = value.split(':').map(Number);
    const at = new Date(plan.at).setHours(hour, minute, 0, 0);
    if (value && at !== plan.at) act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { at }, 'Saved');
  };
  return <label className="flex min-h-11 items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">Time</span>
    {plan.source === 'calendar' ? <span>{time(plan.at)}</span> : <Input key={plan.at} type="time" required defaultValue={timeValue(plan.at)} className="h-11 w-34 pointer-fine:h-9" onBlur={e => save(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />}
  </label>;
};

/** What a plan still needs, in a line with one button. Nothing when all is well. */
function Needs({ planned, change }: { planned: Planned; change: (ids: string[]) => void }) {
  const { s } = useApp();
  const state = planState(planned, s);
  const row = 'flex min-h-11 items-center justify-between gap-3 text-sm';
  const laundry = <Button asChild variant="outline" size="sm"><a href="#laundry">Laundry</a></Button>;
  if (state.first) {
    const by = state.washBy.get(state.first.id)!;
    return <div className={row}><p>{dueSoon(by, s.now) ? <Red>{washBy(state.first, by)}</Red> : washBy(state.first, by)}<span className="block text-[13px] text-muted-foreground">{state.first.name}</span></p>{laundry}</div>;
  }
  if (state.nothingClean) return <div className={row}><Red>Nothing clean</Red>{laundry}</div>;
  if (state.missing) return <div className={row}><span>{NO_PIECE[state.missing as Slot] ?? 'No outfit'}</span><Button asChild variant="outline" size="sm"><a href="#add">Add clothes</a></Button></div>;
  if (state.better) {
    const names = state.better.need.map(item => item.name).join(', ');
    return <div className={row}><p>{names}<span className="block text-[13px] text-muted-foreground">Better match, wash by {soon(state.better.by)}</span></p><Button variant="outline" size="sm" aria-label={`Use ${names}`} onClick={() => change(state.better!.ids)}>Use</Button></div>;
  }
  return null;
}
/** Changing the style of a day away changes what is packed for it. */
function PackFor({ planned }: { planned: Planned }) {
  const { act } = useApp();
  const { plan, away } = planned;
  if (!away) return null;
  const { trip, day } = away;
  const pack = () => {
    const acts = Array.from({ length: trip.days }, (_, index) => trip.acts[index] ?? 'casual');
    acts[day] = plan.occ;
    const { [day]: _, ...swaps } = trip.swaps ?? {};
    return act('PATCH', `/api/trips/${encodeURIComponent(trip.id)}`, { acts, swaps: Object.keys(swaps).length ? swaps : null }, 'Saved');
  };
  return <div className="flex min-h-11 items-center justify-between gap-3 text-sm"><a href={`#trip-${encodeURIComponent(trip.id)}`} className="hit underline underline-offset-4">Packed for {trip.place}</a>
    {(trip.acts[day] ?? 'casual') !== plan.occ && <Button variant="outline" size="sm" onClick={pack}>Pack for {OCC[plan.occ].label.toLowerCase()}</Button>}</div>;
}
function PlanBody({ outfit, swap, leave }: { outfit: DayOutfit; swap: (item?: Item) => void; /** out of the way of the assistant */ leave: () => void }) {
  const { s, act } = useApp();
  const planned = outfit.planned!;
  const { plan, away, clash, gave } = planned;
  const state = planState(planned, s);
  const url = `/api/plans/${encodeURIComponent(plan.id)}`;
  const isCalendar = plan.source === 'calendar';
  const change = (ids: string[]) => act('PATCH', url, { ids }, 'Saved');
  const shuffle = () => act('PATCH', url, plan.ids?.length ? { ids: null } : { skip: (plan.skip ?? 0) >= 50 ? 0 : (plan.skip ?? 0) + 1 }, 'Changed');
  const wear = () => act('POST', '/api/wear', { ids: outfit.items.map(item => item.id), occ: plan.occ, planId: plan.id }, 'Wearing');
  const canWear = isToday(plan.at, s.now) && outfit.items.length > 0 && !state.washBy.size && !state.gone.size;
  const note = (item: Item) => {
    const by = state.washBy.get(item.id);
    if (by !== undefined) return dueSoon(by, s.now) ? <Red>{washBy(item, by)}</Red> : washBy(item, by);
    if (clash?.item.id === item.id) return <Red>{clash.with.title ? `Worn for ${clash.with.title}` : 'Worn today'}</Red>;
    return state.gone.has(item.id) ? <Red>Not ready</Red> : wornNote(item, s);
  };
  return <>
    <div className="grid gap-2">
      <Time plan={plan} />
      {plan.place && <p className="text-sm text-muted-foreground">{plan.place}</p>}
      <PackFor planned={planned} />
      <Needs planned={planned} change={change} />
      {canWear && <Button onClick={wear}><Icon k="ok" />Wear now</Button>}
      <div className="flex gap-2 *:flex-1">
        {state.canShuffle && <Button variant="outline" onClick={shuffle}><Icon k="refresh" size={18} />Different outfit</Button>}
        <Button variant="outline" className={state.canShuffle ? 'flex-none!' : ''} onClick={() => act('DELETE', url, undefined, isCalendar ? 'Hidden' : 'Removed')}><Icon k={isCalendar ? 'hide' : 'trash'} size={18} />{isCalendar ? 'Hide' : 'Remove'}</Button>
      </div>
      <div className="flex gap-2 *:flex-1">
        {able(s, 'tryon') && outfit.items.length > 0 && <Button asChild variant="outline"><a href={tryOn(outfit.items)}><Icon k="person" size={18} />Try on</a></Button>}
        <Button variant="outline" onClick={() => { leave(); openAssistant({ about: plan.id }); }}><Icon k="edit" size={18} />Change</Button>
      </div>
    </div>
    {outfit.items.length ? <LookPieces items={outfit.items} note={note} faded={item => state.gone.has(item.id)} open={away ? undefined : swap} /> : <Button variant="outline" onClick={() => swap()}>Choose items</Button>}
    {gave && !outfit.items.includes(gave.item) && !state.better && !state.first && <p className="text-[13px] text-muted-foreground">{gave.item.name} is for {gave.to.title}</p>}
  </>;
}

export function DayPanel({ day, title, outfits, open, choose, close, startAdding }: {
  day: number; title: string; outfits: DayOutfit[]; open?: DayOutfit; choose: (key: string) => void; close: () => void; /** opened to add one */ startAdding?: boolean;
}) {
  const { s, act } = useApp();
  const [isAdding, setAdding] = useState(!!startAdding);
  const [swapping, setSwapping] = useState<{ item?: Item } | null>(null);
  const isPast = day < s.now && !isToday(day, s.now);
  const wide = useWide();
  const adding = !isPast && (isAdding || !open);
  const weather = weatherAt(s, open?.at ?? day);
  const hidden = s.plans.filter(plan => plan.hidden && new Date(plan.at).toDateString() === new Date(day).toDateString());
  const show = (key: string) => { setAdding(false); setSwapping(null); choose(key); };
  const body = () => {
    if (adding) return <Styles day={day} hasOutfit={outfits.length > 0} added={show} />;
    if (!open) return <p className="text-sm text-muted-foreground">Nothing worn outside</p>;
    const look = { items: open.items, occ: open.occ };
    if (open.kind === 'plan') return <PlanBody key={open.key} outfit={open} swap={item => setSwapping({ item })} leave={() => { if (!wide) close(); }} />;
    if (open.kind === 'past' || open.kind === 'earlier') return <LookBody key={open.key} look={look} close={close} />;
    const way = open.kind === 'trip' ? { href: `#trip-${encodeURIComponent(open.tripId!)}`, icon: 'luggage' as const, text: 'Trip' } : { href: '#today', icon: 'today' as const, text: 'Today' };
    return <><Button asChild variant="outline"><a href={way.href}><Icon k={way.icon} size={18} />{way.text}</a></Button><LookPieces items={open.items} note={item => wornNote(item, s)} /></>;
  };
  const plan = open?.planned?.plan;
  const picker = swapping && plan && <PiecePicker title={open.title} start={outfitOf(open.items)} first={swapping.item && slot(swapping.item)} ctx={ctxOf(s, plan.occ, Math.max(plan.at, s.now), plan)} avail={availFor(s, plan.at, plan.id)}
    close={() => setSwapping(null)} save={ids => act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { ids }, 'Saved')} />;
  // one sheet at a time on a phone
  if (picker && !wide) return picker;
  return <><Panel title={title} close={close} link={!isPast && weather.known && <span className="mr-auto text-sm text-muted-foreground">{skyText(weather)}</span>}>
    <Tabs outfits={outfits} open={open} adding={adding} add={isPast ? undefined : () => setAdding(!adding)} show={show} />
    {body()}
    {hidden.length > 0 && <section aria-label="Hidden" className="border-t pt-3"><h3 className="text-sm text-muted-foreground">Hidden</h3><ul>{hidden.map(plan => <li key={plan.id} className="flex min-h-11 items-center justify-between gap-3 text-sm"><span className="truncate">{plan.title} {time(plan.at)}</span><Button variant="outline" size="sm" aria-label={`Show ${plan.title}`} onClick={() => act('PATCH', `/api/plans/${encodeURIComponent(plan.id)}`, { hidden: false }, 'Shown')}>Show</Button></li>)}</ul></section>}
  </Panel>{picker}</>;
}
