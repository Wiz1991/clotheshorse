// The one conversation of this page. It lives outside the screens, so an answer goes on while somebody looks at something else, and it is still there on the way back.
import { Chat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import type { ChatAsk, ChatCard, ChatDone, ChatMessage } from '../../../../shared/types.ts';
import { api, ApiFail, whose } from '../../lib/api.ts';
import { peek, put } from './store.ts';

export type Msg = UIMessage<{ about?: string }, { card: ChatCard; done: ChatDone; ask: ChatAsk; step: { text: string } }>;
/** Errors arrive with a sentence that can be shown as it is, like everywhere else. */
const send: typeof fetch = async (to, o) => {
  let r: Response; try { r = await fetch(to, o); } catch (e) { if ((e as Error).name === 'AbortError') throw e; throw new ApiFail({ error: 'No connection. Check the network and try again.', code: 'offline' }, 0); }
  if (r.ok) return r; const j = await r.json().catch(() => null), e = new ApiFail(j ?? { error: 'That did not work. Try again in a moment.', code: 'server' }, r.status); if (e.code === 'signed_out' || e.code === 'other_person') window.dispatchEvent(new Event('dresser:signed-out')); throw e;
};
const headers = () => ({ 'x-dresser': '1', ...(whose() && { 'x-dresser-who': whose() }) }), words = (m?: Msg) => m?.parts.flatMap(p => p.type === 'text' ? [p.text] : []).join('\n') ?? '', fresh = () => { window.dispatchEvent(new Event('dresser:fresh')); };
/** The page behind the sidebar: "laundry", "item". The server only takes a plain word. */
const pageNow = () => location.hash.slice(1).split('-')[0] || 'today';
let chat: Chat<Msg> | null = null;
/** The server keeps the conversation; only the last message is sent. */
export const theChat = () => chat ??= new Chat<Msg>({
  id: 'dresser', transport: new DefaultChatTransport<Msg>({ api: '/api/chat', fetch: send, credentials: 'same-origin', prepareSendMessagesRequest: ({ messages, trigger }) => { const m = messages.findLast(x => x.role === 'user'); return { headers: headers(), body: { text: words(m), id: m?.id, about: m?.metadata?.about, page: pageNow(), ...(trigger === 'regenerate-message' && { again: true }) } }; }, prepareReconnectToStreamRequest: () => ({ api: '/api/chat/stream', headers: headers() }) }),
  onData: p => { if (p.type === 'data-step') put({ step: p.data.text }); else fresh(); }, onFinish: () => put({ step: '' }), onError: () => put({ step: '' }),
});
const idle = (c: Chat<Msg>) => c.status === 'ready' || c.status === 'error';
/** What the server has, unless an answer is just coming in. Called when the conversation opens and whenever the page is looked at again. */
export async function load() {
  const c = theChat(); if (peek().loaded && !idle(c)) return;
  try { const { data } = await api<{ data: { messages: ChatMessage[] } }>('GET', '/api/chat'), had = c.messages, got = data.messages as Msg[]; if (idle(c) && (got.length > had.length || got.length < had.length && c.status !== 'error' || JSON.stringify(got.at(-1)) !== JSON.stringify(had.at(-1)) && got.length === had.length)) c.messages = got; } catch { /* offline: what is on the page stays */ } finally { put({ loaded: true }); }
}
/** False while an answer is still being made. `item`: the garment it is about, when a button said so. */
export async function say(text: string, item?: string) { const c = theChat(); if (!idle(c)) return false; if (!peek().loaded) await load(); const about = item ?? peek().about; put({ step: 'Working', about: undefined }); void c.sendMessage({ text, metadata: about ? { about } : {} }); return true; }
export const again = () => { theChat().clearError(); put({ step: 'Working' }); return theChat().regenerate(); };
export const stop = () => { void api('POST', '/api/chat/stop').catch(() => {}); return theChat().stop(); };
export const clear = async () => { await theChat().stop(); await api('DELETE', '/api/chat'); theChat().messages = []; theChat().clearError(); put({ step: '', about: undefined }); };
/** A tap on "Which one?" or on Undo. The server does it and gives the message back as it is now. */
const tap = async (url: string, body: unknown) => { const { data } = await api<{ data: ChatMessage }>('POST', url, body), c = theChat(); c.messages = c.messages.map(m => m.id === data.id ? data as Msg : m); fresh(); };
export const pick = (ask: string, group: number, item?: string) => tap('/api/chat/pick', { ask, group, item }), undo = (done: string) => tap('/api/chat/undo', { done });
/** Models are asked for plain text. What still comes as Markdown loses its marks. */
export const plain = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/^\s*[-*]\s+/gm, '– ').replace(/`([^`]+)`/g, '$1');
