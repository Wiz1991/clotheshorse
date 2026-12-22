// What every screen may know about the assistant: whether it is open, what is being typed, and what it is about. Kept small, because it is loaded with the first page; the conversation itself is in talk.ts.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/** What the next message is about, what is typed for the person, and whether it is sent or listened to at once. */
export interface Context { /** the id of a trip, an event or a garment */ about?: string; text?: string; send?: boolean; talk?: boolean }
interface Now { open: boolean; text: string; about?: string; /** the conversation has come from the server */ loaded: boolean; step: string; /** asking for the microphone, listening, or finding out what was said */ voice: 'off' | 'asking' | 'on' | 'reading'; /** why nothing was heard */ deaf: string }
let now: Now = { open: false, text: '', loaded: false, step: '', voice: 'off', deaf: '' }; const heard = new Set<() => void>();
export const put = (n: Partial<Now>) => { if (Object.entries(n).every(([k, v]) => now[k as keyof Now] === v)) return; now = { ...now, ...n }; heard.forEach(f => f()); }, peek = () => now;
export const useTalk = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, peek);

export const WIDE = '(min-width: 1024px)', wide = () => matchMedia(WIDE).matches;
/** The field to write in, while the sidebar is open. */
let field: HTMLTextAreaElement | null = null;
export const setField = (e: HTMLTextAreaElement | null) => { field = e; };
/** Has to be called right from the tap: phones open the keyboard and the microphone for nothing else. */
export function openAssistant(c: Context = {}) {
  flushSync(() => put({ deaf: '', ...('about' in c && { about: c.about }), ...(c.text !== undefined && { text: c.text }), open: true }));
  if (!wide() && !history.state?.assistant) history.pushState({ ...history.state, assistant: true }, ''); // the way back closes it
  if (c.talk) void import('./voice.ts').then(m => m.start()); else field?.focus({ preventScroll: true }); if (c.send && c.text) void submit();
}
export const closeAssistant = () => { if (history.state?.assistant) history.back(); else put({ open: false }); };
/** Going back, or following a link out of it. */
export const followHistory = () => { const f = () => { if (!wide()) put({ open: !!history.state?.assistant }); }; f(); addEventListener('popstate', f); return () => removeEventListener('popstate', f); };
/** Sends what stands in the box. */
export async function submit() { const text = now.text.trim(); if (!text) return; const m = await import('./talk.ts'); if (await m.say(text)) put({ text: '' }); }
