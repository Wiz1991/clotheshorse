// The conversation itself, in a sidebar: beside the page on a laptop, over the whole screen on a phone.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import type { State } from '../../../../shared/types.ts';
import { DAY } from '../../../../shared/logic.ts';
import { useRoute } from '../../lib/route.ts';
import { useApp } from '../../lib/store.tsx';
import { Icon, Pic } from '../kit.tsx';
import { ROW } from '../PlanBits.tsx';
import { Button } from '../shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../shadcn/dropdown-menu.tsx';
import { Card } from './Cards.tsx';
import { Conversation, Message, PromptInput, Step } from './Elements.tsx';
import { closeAssistant, put, setField, submit, useTalk, WIDE, wide } from './store.ts';
import { again, clear, load, plain, stop, theChat, type Msg } from './talk.ts';
import { canHear, cancel, toggle } from './voice.ts';

interface Idea { text: string; name?: string; about?: string }
/** Things to say that come from what is really there. `about` is who it is said about. */
function ideas(s: State, plan: boolean): Idea[] {
  const out: Idea[] = [], long = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  for (const n of s.notices.filter(n => n.key.startsWith('trip-suggest:') && n.due && n.due > s.now).sort((a, b) => a.due! - b.due!).slice(0, 1)) { const place = /^Pack for (.+)\?$/.exec(n.title)?.[1], days = +(/, (\d+) days/.exec(n.body ?? '')?.[1] ?? 0); if (place && place !== 'your trip' && days) out.push({ text: `${place}, ${long(n.due!)} to ${long(n.due! + (days - 1) * DAY)}` }); }
  const trip = s.trips.filter(t => (t.state ?? 'planned') === 'planned' && t.from > s.now).sort((a, b) => a.from - b.from)[0], next = s.plans.filter(p => !p.hidden && p.at > s.now).sort((a, b) => a.at - b.at)[0], home = s.items.filter(i => s.settings.homeSet.includes(i.id)).slice(0, 2);
  if (plan) { if (trip) out.push({ name: trip.place, about: trip.id, text: trip.how?.bag === 'hand' && trip.days > 3 ? `Can wash on day ${Math.ceil(trip.days / 2)}` : 'Hand luggage only' }); if (next) out.push({ name: next.title, about: next.id, text: 'Another outfit' }); return [...out, { text: 'Dinner on Friday at 20:00' }].slice(0, 3); }
  const at = home.length ? home : s.items.filter(i => i.home || ['tee', 'sweats'].includes(i.type)).slice(0, 2); if (at.length) out.unshift({ text: `I'm wearing the ${at.map(i => i.name.toLowerCase()).join(' and the ')} at home` });
  if (s.items.some(i => i.status === 'basket')) out.push({ text: 'Wash the darks' }); return [...out, { text: 'Dinner on Friday at 20:00' }].slice(0, 3);
}
/** The part of the screen that is left over when the keyboard of a phone is open. */
function useVisible(on: boolean, box: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const v = window.visualViewport, e = box.current; if (!on || !v || !e) return; const f = () => { e.style.height = `${v.height}px`; e.style.transform = v.offsetTop ? `translateY(${v.offsetTop}px)` : ''; e.classList.toggle('typing', innerHeight - v.height > 120); /* the keyboard has no home bar under it */ }; f();
    v.addEventListener('resize', f); v.addEventListener('scroll', f); return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); e.style.height = e.style.transform = ''; e.classList.remove('typing'); };
  }, [on]);
}
/** Opened from a button, on any page. */
export function Assistant() {
  // on a large screen the page makes room, so that what changes can be seen
  const at = useRoute(); useEffect(() => { document.documentElement.classList.add('beside'); return () => document.documentElement.classList.remove('beside'); }, []);
  const [narrow, set] = useState(() => !wide()), { dismiss } = useApp(), box = useRef<HTMLElement>(null); useEffect(() => { const m = matchMedia(WIDE), f = () => set(!m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); useVisible(narrow, box);
  // what lies under it can neither be scrolled nor reached with the keyboard
  useEffect(() => { if (!narrow) return; dismiss(); /* a message about the page would cover the way back */ const under = document.querySelectorAll<HTMLElement>('#bar, #view, #view ~ nav'); under.forEach(e => { e.inert = true; }); document.documentElement.classList.add('locked'); return () => { under.forEach(e => { e.inert = false; }); document.documentElement.classList.remove('locked'); }; }, [narrow]);
  const from = useRef(document.activeElement as HTMLElement | null); useEffect(() => () => { cancel(); if (from.current?.isConnected) from.current.focus({ preventScroll: true }); }, []);
  return <section ref={box} aria-label="Assistant" {...(narrow && { role: 'dialog', 'aria-modal': true })} onKeyDown={e => { if (e.key === 'Escape') closeAssistant(); }} className={'fixed flex flex-col bg-background ' + (narrow ? 'inset-x-0 top-0 z-50 h-dvh pt-[env(safe-area-inset-top,0px)]' : 'top-16 right-0 bottom-0 z-30 w-[28rem] border-l')}><Panel close={closeAssistant} plan={at.name === 'plan' || at.name === 'trip'} /></section>;
}
function Panel({ close, plan = false }: { close?: () => void; plan?: boolean }) {
  const { s, say: toast, byId } = useApp(), t = useTalk(), { messages, status, error } = useChat<Msg>({ chat: theChat(), resume: t.loaded /* what was said before comes first */, throttle: 50 }), busy = status === 'submitted' || status === 'streaming', ear = canHear(s), listening = t.voice === 'on' || t.voice === 'asking';
  const thing = t.about && byId(t.about), about = t.about && (thing ? thing.name : s.trips.find(x => x.id === t.about)?.place ?? s.plans.find(x => x.id === t.about)?.title), list = useMemo(() => ideas(s, plan), [s, plan]), field = useRef<HTMLTextAreaElement>(null);
  // an answer that was finished while the phone was asleep
  useEffect(() => { void load(); let w = 0; const f = () => { if (!document.hidden) w = window.setTimeout(load, 600); }; document.addEventListener('visibilitychange', f); return () => { clearTimeout(w); document.removeEventListener('visibilitychange', f); }; }, []);
  useEffect(() => { setField(field.current); if (close && t.voice === 'off') field.current?.focus({ preventScroll: true }); return () => setField(null); }, []);
  const send = () => { if (!busy) void submit(); }, choose = (x: Idea) => { put({ about: x.about, text: x.text }); field.current?.focus(); };
  const last = messages.at(-1), waiting = busy && !(last?.role === 'assistant' && last.parts.some(p => p.type === 'text' && p.text)), shown = new Map<string, number>(); messages.forEach((m, j) => { for (const p of m.parts) if (p.type === 'data-card') shown.set(p.data.id, j); }); // a card stands once, under the last answer about it
  const missed = !busy && !error && t.loaded && !!last && (last.role === 'user' || !last.parts.some(p => p.type !== 'text' || p.text)); // stopped before a word was said
  return <><div className="flex min-h-14 items-center gap-1 border-b px-2 lg:px-4">{close && <Button type="button" variant="ghost" size="icon" className="lg:hidden" aria-label="Back" title="Back" onClick={close}><Icon k="back" /></Button>}<h2 className={'flex-1 text-base font-medium' + (close ? ' max-lg:text-center' : '')}>Assistant</h2>
      {messages.length > 0 ? <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label="More" title="More"><Icon k="more" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="z-[60]"><DropdownMenuItem className={ROW} onSelect={() => { clear().catch(e => toast((e as Error).message, { bad: true })); }}>Clear</DropdownMenuItem></DropdownMenuContent></DropdownMenu> : close && <span className="w-11 lg:hidden" />}{close && <Button type="button" variant="ghost" size="icon" className="max-lg:hidden" aria-label="Close" title="Close" onClick={close}><Icon k="close" /></Button>}</div>
    <Conversation busy={busy} mine={messages.filter(m => m.role === 'user').length}>
      {t.loaded && !messages.length && !busy && <ul className="grid justify-items-start gap-2" aria-label="Examples">{list.map(x => <li key={x.text + x.name} className="max-w-full"><button type="button" onClick={() => choose(x)} className="min-h-11 rounded-md border px-4 py-2 text-left text-sm hover:bg-accent">{x.name && <span className="text-muted-foreground">{x.name} </span>}{x.text}</button></li>)}</ul>}
      {messages.map((m, j) => <Bubble key={m.id} m={m} shown={id => shown.get(id) === j} isLast={!busy && m === last} />)}
      {waiting && <Step>{t.step || 'Working'}</Step>}
      {(error || missed) && <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" role={error ? 'alert' : undefined}><span className={error ? 'text-destructive' : 'text-muted-foreground'}>{error ? error.message : 'No answer'}</span><Button type="button" variant="outline" size="sm" onClick={() => void again()}><Icon k="refresh" />Try again</Button></div>}
    </Conversation>
    <div className={'px-4 py-2 lg:pb-4' + (close ? ' max-lg:pb-[max(.5rem,env(safe-area-inset-bottom,0px))] [.typing_&]:max-lg:pb-2' : '')}>
      {about && <p className="mb-2 flex w-fit max-w-full items-center rounded-md border text-sm">{thing && <span className="ml-1 h-9 w-7 shrink-0 bg-tile p-px"><Pic item={thing} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" /></span>}<span className="truncate py-1.5 pl-3">{about}</span><button type="button" aria-label={`Not about ${about}`} title="Remove" className="grid size-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9" onClick={() => put({ about: undefined })}><Icon k="close" size={14} /></button></p>}
      {t.deaf && <p className="mb-2 text-sm text-destructive" role="alert">{t.deaf}</p>}
      <PromptInput field={field} value={t.text} set={text => { if (t.voice !== 'off') cancel(); /* somebody who types is not speaking */ put({ text, deaf: '' }); }} submit={send} stop={() => void stop()} busy={busy} ear={ear ? { on: listening, reading: t.voice === 'reading', press: () => void toggle() } : undefined} placeholder={listening ? 'Listening' : t.voice === 'reading' ? 'One moment' : about ? thing ? 'A bit small now' : 'No boots' : plan ? 'Lisbon, 3 to 7 January' : "I'm wearing the grey jumper"} /></div></>;
}
function Bubble({ m, shown, isLast }: { m: Msg; shown: (id: string) => boolean; isLast: boolean }) {
  const { s, byId } = useApp(), text = m.parts.flatMap(p => p.type === 'text' && p.text.trim() ? [plain(p.text)] : []).join('\n'), about = m.metadata?.about, name = m.role === 'user' && about ? byId(about)?.name ?? s.trips.find(t => t.id === about)?.place ?? s.plans.find(p => p.id === about)?.title : undefined, cards = m.parts.flatMap(p => p.type === 'data-done' || p.type === 'data-ask' || p.type === 'data-card' && shown(p.data.id) ? [p] : []);
  if (!text && !cards.length) return null;
  return <Message from={m.role === 'user' ? 'user' : 'assistant'}>{name && <span className="block text-[13px] text-muted-foreground">{name}</span>}{text && (m.role === 'user' ? text : <p className="whitespace-pre-line">{text}</p>)}{cards.map(p => <Card key={p.type + p.data.id} p={p} isLast={isLast} />)}</Message>;
}
