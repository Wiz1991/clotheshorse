// The parts of a conversation, after Vercel's AI Elements (Conversation, Message, Prompt Input, Tool), cut down to what is used here and in the look of the shop.
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { ArrowDown, ArrowUp, LoaderCircle, Mic, Square } from 'lucide-react';
import { cn } from '../shadcn/cn.ts';
import { Button } from '../shadcn/button.tsx';
import { onLevel } from './voice.ts';

/** Follows an answer while it grows, but never pushes the question off the top: a trip is taller than the screen, and it is read from its beginning. Stops when somebody scrolls. `mine` counts the person's messages: sending one starts it again. */
export function Conversation({ children, busy, mine, className }: { children: ReactNode; busy: boolean; mine: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null), stick = useRef(true), [away, setAway] = useState(false);
  const down = (smooth = false) => { const b = box.current, q = [...b?.querySelectorAll<HTMLElement>('[data-mine]') ?? []].at(-1), top = q && !smooth ? q.offsetTop - 20 : Infinity; if (b) b.scrollTo({ top: Math.min(b.scrollHeight - b.clientHeight, top), behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' }); };
  useLayoutEffect(() => { stick.current = true; down(); }, [mine]);
  useEffect(() => { const o = new ResizeObserver(() => { if (stick.current) down(); }); if (inner.current) o.observe(inner.current); if (box.current) o.observe(box.current); return () => o.disconnect(); }, []);
  return <div className={cn('relative min-h-0 flex-1', className)}><div ref={box} role="log" aria-label="Messages" aria-busy={busy} tabIndex={0} className="@container h-full overflow-y-auto overscroll-contain outline-offset-[-2px]" onWheel={() => { stick.current = false; }} onTouchMove={() => { stick.current = false; }} onKeyDown={() => { stick.current = false; }} onScroll={e => { const b = e.currentTarget; setAway(b.scrollHeight - b.scrollTop - b.clientHeight > 48); }}><div ref={inner} className="relative grid gap-6 px-4 py-5">{children}</div></div>
    {away && <Button type="button" variant="outline" size="icon" aria-label="Newest" title="Newest" className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background dark:bg-background" onClick={() => down(true)}><ArrowDown size={18} strokeWidth={1.5} /></Button>}</div>;
}
export const Message = ({ from, children }: { from: 'user' | 'assistant'; children: ReactNode }) => <div data-mine={from === 'user' || undefined} className={from === 'user' ? 'ml-auto max-w-[85%] rounded-lg bg-muted px-4 py-2.5 text-[15px] break-words whitespace-pre-wrap' : 'grid max-w-full gap-3 text-[15px] break-words'}><span className="sr-only">{from === 'user' ? 'You' : 'Clotheshorse'}: </span>{children}</div>;
/** What is being done right now, in place of an answer. */
export const Step = ({ children }: { children: ReactNode }) => <p className="flex min-h-6 items-center gap-2 text-sm text-muted-foreground" role="status"><LoaderCircle size={16} strokeWidth={1.5} className="shrink-0 animate-spin" aria-hidden="true" />{children}</p>;
/** Grows with the text. Enter sends, Shift and Enter starts a new line. While an answer is made the button stops it. `ear`: a microphone stands next to it. */
export function PromptInput({ value, set, submit, stop, busy, field, ear, className, ...rest }: { value: string; set: (v: string) => void; submit: () => void; stop: () => void; busy: boolean; field: Ref<HTMLTextAreaElement>; ear?: { on: boolean; reading: boolean; press: () => void } } & Omit<ComponentProps<'textarea'>, 'value' | 'ref'>) {
  return <form className={cn('flex items-end gap-1 rounded-lg border border-input bg-background p-1 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20', className)} onSubmit={e => { e.preventDefault(); busy ? stop() : submit(); }}>
    <textarea ref={field} rows={1} aria-label="Message" enterKeyHint="send" maxLength={2000} autoComplete="off" value={value} onChange={e => set(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!busy) submit(); } else if (e.key === 'Escape' && busy) { e.stopPropagation(); stop(); } }} className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base leading-6 outline-none placeholder:text-muted-foreground" {...rest} />
    {ear && !busy && <Ear {...ear} />}
    {busy ? <Button type="submit" size="icon" className="size-11 pointer-fine:size-11" aria-label="Stop" title="Stop"><Square size={14} fill="currentColor" strokeWidth={0} /></Button> : !ear?.on && <Button type="submit" size="icon" className="size-11 pointer-fine:size-11" aria-label="Send" title="Send" disabled={!value.trim() || ear?.reading}><ArrowUp size={20} strokeWidth={1.5} /></Button>}
  </form>;
}
/** The microphone. While it listens a ring moves with the voice, so it is plain that it hears something. */
function Ear({ on, reading, press }: { on: boolean; reading: boolean; press: () => void }) {
  const ring = useRef<HTMLSpanElement>(null); useEffect(() => on ? onLevel(v => { if (ring.current) ring.current.style.transform = `scale(${1 + v * .45})`; }) : undefined, [on]);
  return <span className="relative grid size-11 shrink-0 place-items-center">{on && <span ref={ring} aria-hidden="true" className="absolute inset-1 rounded-full bg-destructive/20 transition-transform duration-75" />}<Button type="button" variant={on ? 'default' : 'ghost'} size="icon" className={'relative size-11 pointer-fine:size-11' + (on ? ' size-9 rounded-full bg-destructive text-white hover:bg-destructive pointer-fine:size-9 dark:text-black' : '')} aria-label={on ? 'Stop listening' : 'Speak'} aria-pressed={on} title={on ? 'Stop' : 'Speak'} disabled={reading} onClick={press}>{reading ? <LoaderCircle size={18} strokeWidth={1.5} className="animate-spin" /> : on ? <Square size={12} fill="currentColor" strokeWidth={0} /> : <Mic size={20} strokeWidth={1.5} />}</Button></span>;
}
