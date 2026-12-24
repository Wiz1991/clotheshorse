// A week, and what is worn on each day of it. A day can hold several outfits. What was tapped opens beside the week, or in a sheet on a phone.
import { useEffect, useMemo, useState } from 'react';
import { DAY, OCC, pieces, upcoming, weatherAt } from '../../../shared/logic.ts';
import type { State, Trip } from '../../../shared/types.ts';
import { planState } from '../lib/planned.ts';
import { useApp } from '../lib/store.tsx';
import { chosenOf, isToday, outfitsOn, weekName, weekOf, weeksTo, type DayOutfit } from '../lib/week.ts';
import { useWide } from '../lib/wide.ts';
import { date, time } from '../lib/words.ts';
import { TopBar } from '../ui/Bar.tsx';
import { openAssistant } from '../ui/chat/index.tsx';
import { DayPanel } from '../ui/DayPanel.tsx';
import { Icon, Pic } from '../ui/kit.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { Page } from '../ui/Pieces.tsx';
import { dueSoon, span, suitcase, useLive, useNow, washBy } from '../ui/PlanBits.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { atHome } from '../ui/suggest.ts';

/** What was worn is kept for 60 days. */
const FIRST_WEEK = -8, LAST_WEEK = 26;
const isOver = (trip: Trip, now: number) => trip.state === 'done' || (trip.state !== 'away' && trip.from + trip.days * DAY <= now);
const shortDay = (day: number) => new Date(day).toLocaleDateString('en-GB', { weekday: 'short' });
const longDay = (day: number) => new Date(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');

/** Everything that is shown for one week. */
function useWeek(offset: number) {
  const now = useNow(30_000);
  const state = useLive(now);
  return useMemo(() => {
    const days = weekOf(state.now, offset);
    const source = {
      state,
      upcoming: upcoming(state, Math.max(14, Math.ceil((days[6] - state.now) / DAY) + 1)),
      home: atHome(state).items,
      tripDays: (trip: Trip) => suitcase(state, trip).k.days.map(day => ({ at: day.at, occ: day.occ, items: day.outfit ? pieces(day.outfit.o) : [], what: trip.how?.what?.[day.d] ?? OCC[day.occ].label })),
    };
    return { state, days: days.map(day => ({ day, outfits: outfitsOn(day, source) })) };
  }, [state, offset]);
}
/** Under the name of an outfit: when, and what is in the way of it. */
function noteOf(outfit: DayOutfit, state: State): { text: string; isUrgent?: boolean } {
  if (outfit.kind === 'now') return { text: 'Now' };
  if (outfit.planned) {
    const { first, washBy: deadlines, gone, missing, nothingClean } = planState(outfit.planned, state);
    if (gone.size || outfit.planned.clash) return { text: 'Not ready', isUrgent: true };
    if (first) { const by = deadlines.get(first.id)!; return { text: washBy(first, by), isUrgent: dueSoon(by, state.now) }; }
    if (nothingClean) return { text: 'Nothing clean', isUrgent: true };
    if (missing) return { text: 'No outfit' };
  }
  return { text: outfit.note ?? (outfit.at === undefined ? '' : time(outfit.at)) };
}
const Picture = ({ item, className }: { item: DayOutfit['items'][number]; className: string }) =>
  <span className={'block bg-tile p-1 ' + className}><Pic item={item} w={240} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>;

/** One outfit fills the column, more of them stand under each other with smaller pictures. */
function ColumnOutfit({ outfit, count, state, isOpen, open }: { outfit: DayOutfit; count: number; state: State; isOpen: boolean; open: () => void }) {
  const note = noteOf(outfit, state);
  const [columns, height] = count < 2 ? ['', 'h-[102px]'] : count < 3 ? ['grid-cols-2', 'h-[76px]'] : ['grid-cols-3', 'h-12'];
  return <button type="button" aria-pressed={isOpen} onClick={open} className="group block w-full text-left">
    <span className={'block truncate text-sm font-medium underline-offset-4 group-hover:underline' + (outfit.kind === 'past' ? ' text-muted-foreground' : '')}>{outfit.title}</span>
    <span className={'mb-1.5 block min-h-5 truncate text-[13px] ' + (note.isUrgent ? 'text-destructive' : 'text-muted-foreground')}>{note.text}</span>
    <span className={'grid gap-1 ' + columns}>{outfit.items.slice(0, 5).map(item => <Picture key={item.id} item={item} className={height} />)}</span>
  </button>;
}
function RowOutfit({ outfit, state, open }: { outfit: DayOutfit; state: State; open: () => void }) {
  const note = noteOf(outfit, state);
  return <button type="button" onClick={open} className="block w-full text-left">
    <span className="mb-1.5 flex items-baseline justify-between gap-3"><span className={'truncate text-[15px]' + (outfit.kind === 'past' ? ' text-muted-foreground' : '')}>{outfit.title}</span><span className={'shrink-0 text-[13px] ' + (note.isUrgent ? 'text-destructive' : 'text-muted-foreground')}>{note.text}</span></span>
    <span className="flex gap-1">{outfit.items.slice(0, 5).map(item => <Picture key={item.id} item={item} className="h-[50px] w-[42px] p-0.5!" />)}</span>
  </button>;
}
const TripLine = ({ trip, state }: { trip: Trip; state: State }) => {
  const { done, total, loads } = suitcase(state, trip);
  const status = trip.state === 'done' ? '' : trip.state === 'away' ? `Until ${date(trip.from + (trip.days - 1) * DAY)}` : loads[0] && dueSoon(loads[0].by, state.now) ? washBy(loads[0].w.items[0], loads[0].by) : `${done} of ${total} packed`;
  return <li><a href={'#trip-' + encodeURIComponent(trip.id)} className="flex min-h-14 items-center gap-3 text-sm no-underline"><span className="font-medium">{trip.place}</span><span className="mr-auto truncate text-muted-foreground">{span(trip.from, trip.days)}</span><span className="shrink-0 text-muted-foreground">{status}</span><Icon k="next" size={18} /></a></li>;
};

export function PlanScreen({ id }: { id: string }) {
  const { s } = useApp();
  const wide = useWide();
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<{ day: number; key: string; adding?: boolean } | null>(null);
  const { state, days } = useWeek(offset);
  const [monday, sunday] = [days[0].day, days[6].day];

  // #plan-<id> opens that outfit in its week
  useEffect(() => {
    const plan = s.plans.find(plan => plan.id === id);
    if (!plan) return;
    const week = Math.min(LAST_WEEK, Math.max(FIRST_WEEK, weeksTo(s.now, plan.at)));
    setOffset(week);
    setOpen({ day: new Date(plan.at).setHours(12, 0, 0, 0), key: id });
  }, [id]);

  const shown = days.find(({ day }) => day === open?.day) ?? (wide ? days.find(({ day }) => isToday(day, state.now)) ?? days[0] : undefined);
  const chosen = shown && chosenOf(shown.outfits, open?.key);
  const move = (by: number) => { setOffset(offset + by); setOpen(null); };
  const plan = () => {
    const from = offset < 0 ? 0 : offset;
    const free = days.find(({ day, outfits }) => day > state.now && !outfits.length)?.day ?? weekOf(state.now, from + 1)[0];
    setOffset(weeksTo(state.now, free));
    setOpen({ day: free, key: '', adding: true });
  };
  const trips = s.trips.filter(trip => offset < 0 ? trip.from <= sunday && trip.from + trip.days * DAY > monday : !isOver(trip, state.now)).sort((a, b) => a.from - b.from);
  const lastPlan = Math.max(0, ...s.plans.filter(plan => !plan.hidden).map(plan => weeksTo(s.now, plan.at)));

  const arrows = <>
    <Button variant="ghost" size="icon" className="-ml-3 shrink-0" aria-label="Week before" title="Week before" disabled={offset <= FIRST_WEEK} onClick={() => move(-1)}><Icon k="back" /></Button>
    <h1 className="shrink-0 text-base font-medium tabular-nums" aria-live="polite">{weekName(days.map(({ day }) => day))}</h1>
    <Button variant="ghost" size="icon" className="mr-auto shrink-0" aria-label="Next week" title="Next week" disabled={offset >= Math.max(LAST_WEEK, lastPlan)} onClick={() => move(1)}><Icon k="next" /></Button>
  </>;
  const newTrip = () => openAssistant({ text: 'Trip to ' });
  const row = 'grid grid-cols-7 gap-x-1';
  return <Page><div className={wide ? COLUMNS : ''}>
    {wide ? <div className="mb-3 flex min-h-11 items-center gap-2">{arrows}<Button variant="outline" onClick={newTrip}><Icon k="luggage" size={18} />Trip</Button><Button variant="outline" onClick={plan}><Icon k="plus" size={18} />Plan</Button></div>
      : <TopBar>{arrows}<Button variant="ghost" size="icon" className="shrink-0 max-[359px]:hidden" aria-label="Trip" title="Trip" onClick={newTrip}><Icon k="luggage" /></Button><Button variant="ghost" size="icon" className="shrink-0" aria-label="Plan" title="Plan" onClick={plan}><Icon k="plus" /></Button></TopBar>}
    <div className="min-w-0">
      <h2 className="sr-only">Week</h2>
      <ol aria-label="Week" className={wide ? row + ' min-h-[calc(100dvh-14rem)]' : 'divide-y'}>{days.map(({ day, outfits }) => {
        const isNow = isToday(day, state.now);
        const isFree = !outfits.length && (isNow || day > state.now);
        const weather = weatherAt(state, day);
        const number = <span className={'tabular-nums' + (isNow ? ' rounded-sm bg-foreground px-1.5 text-background' : '')}>{new Date(day).getDate()}</span>;
        const show = (key: string) => () => setOpen({ day, key });
        if (!wide) return <li key={day} aria-label={longDay(day)} aria-current={isNow ? 'date' : undefined} className={'grid grid-cols-[52px_minmax(0,1fr)] py-3' + (outfits.length || isFree ? ' min-h-23' : '')}>
          <span className="grid content-start justify-items-center gap-0.5 pr-3 text-[13px]"><span className={isNow ? '' : 'text-muted-foreground'}>{shortDay(day)}</span><span className="text-[15px] font-medium">{number}</span></span>
          <div className="grid content-start gap-4">{outfits.map(outfit => <RowOutfit key={outfit.key} outfit={outfit} state={state} open={show(outfit.key)} />)}{isFree && <Button variant="ghost" className="mt-2 -ml-3 justify-self-start font-normal text-muted-foreground" onClick={show('')}><Icon k="plus" size={18} />Plan</Button>}</div>
        </li>;
        return <li key={day} aria-label={longDay(day)} aria-current={isNow ? 'date' : undefined} className={'min-w-0 border-t p-1.5 ' + (shown?.day === day ? 'bg-card' : '')}>
          <button type="button" aria-label={longDay(day)} aria-pressed={shown?.day === day} onClick={show('')} className="flex h-9 w-full pointer-coarse:h-11 items-center gap-2 text-sm"><span className={isNow ? '' : 'text-muted-foreground'}>{shortDay(day)}</span>{number}{weather.known && !(day < state.now && !isNow) && <span className="ml-auto text-muted-foreground">{Math.round(weather.temp)}°</span>}</button>
          <div className="grid gap-3.5">{outfits.map(outfit => <ColumnOutfit key={outfit.key} outfit={outfit} count={outfits.length} state={state} isOpen={shown?.day === day && chosen === outfit} open={show(outfit.key)} />)}
            {isFree && <button type="button" aria-label={`Plan ${longDay(day)}`} onClick={show('')} className="mt-[46px] grid h-[102px] place-items-center border border-dashed text-muted-foreground hover:text-foreground"><Icon k="plus" /></button>}</div>
        </li>;
      })}</ol>
      {trips.length > 0 && <ul aria-label="Trips" className="divide-y border-t">{trips.map(trip => <TripLine key={trip.id} trip={trip} state={state} />)}</ul>}
    </div>
    {shown && <div className={wide ? SIDE : ''}><DayPanel key={shown.day + (open?.adding ? '+' : '')} day={shown.day} title={longDay(shown.day)} outfits={shown.outfits} open={chosen} choose={key => setOpen({ day: shown.day, key, adding: open?.adding })} startAdding={open?.adding} close={() => setOpen(null)} /></div>}
  </div></Page>;
}
