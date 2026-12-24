// The whole state is fetched once and again whenever the server says it changed, so phone, laptop and tablet always agree.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Changed, Item, State } from '../../../shared/types.ts';
import { api, ApiFail, whose } from './api.ts';
interface Toast { text: string; undo?: string; bad?: boolean; n: number }
interface Dresser {
  s: State; byId: (id: string) => Item | undefined; offline: boolean;
  /** Send a change, show `text` with Undo, refresh. Errors are shown for you; resolves to undefined when it failed. */
  act: <T = unknown>(method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, body?: unknown, text?: string) => Promise<Changed<T> | undefined>;
  say: (text: string, o?: { undo?: string; bad?: boolean }) => void; toast: Toast | null; dismiss: () => void; undo: () => void; refresh: () => Promise<void>;
}
const C = createContext<Dresser | null>(null);
export const useApp = () => { const c = useContext(C); if (!c) throw new Error('useApp outside AppProvider'); return c; };
export function AppProvider({ children, loading }: { children: ReactNode; loading: ReactNode }) {
  const [s, set] = useState<State | null>(null), [offline, off] = useState(false), [toast, setToast] = useState<Toast | null>(null), [err, setErr] = useState(''), busy = useRef<Promise<void> | null>(null), again = useRef(false), rev = useRef(-1);
  const refresh = useCallback(async () => {
    if (busy.current) { again.current = true; return busy.current; }
    busy.current = (async () => { do { again.current = false; try { const n = await api<State>('GET', '/api/state'); if (n.who && whose() && n.who !== whose()) return void dispatchEvent(new CustomEvent('dresser:who', { detail: n })); /* somebody else now: nothing on this page is theirs */ rev.current = n.rev; set({ ...n, outfits: n.outfits ?? [] }); /* kept from before the update, for when there is no connection */ off(!!n.stale); setErr(''); } catch (e) { if ((e as ApiFail).code !== 'signed_out') { off(true); setErr((e as Error).message); } } } while (again.current); })();
    await busy.current; busy.current = null;
  }, []);
  useEffect(() => {
    refresh(); let es: EventSource | null = null, t = 0;
    const open = () => { es = new EventSource('/api/events'); es.onmessage = e => { off(false); if (+e.data !== rev.current) refresh(); }; es.onerror = () => { off(true); if (es?.readyState === 2) { es.close(); refresh(); /* turned away: signed out, or the server is starting */ t = window.setTimeout(open, 4000); } }; };
    open(); const wake = () => { if (!document.hidden) refresh(); }, tick = setInterval(wake, 6e4); document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake); window.addEventListener('dresser:fresh', refresh);
    return () => { es?.close(); clearTimeout(t); clearInterval(tick); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); window.removeEventListener('dresser:fresh', refresh); };
  }, [refresh]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.undo ? 9000 : toast.bad ? 7000 : 4000); return () => clearTimeout(t); }, [toast]);
  const say = useCallback<Dresser['say']>((text, o) => setToast({ text, ...o, n: Date.now() }), []);
  const act = useCallback<Dresser['act']>(async (m, u, b, text) => { if (text) setToast(null); /* or a quick tap on Undo takes back the change before this one */ try { const r = await api<Changed<any>>(m, u, b); await refresh(); if (text) say(text, { undo: r?.undo }); return r; } catch (e) { say((e as Error).message, { bad: true }); return undefined; } }, [refresh, say]);
  const undo = useCallback(async () => { const u = toast?.undo; setToast(null); if (u) await act('POST', '/api/undo/' + u, undefined, 'Undone'); }, [toast, act]);
  const map = useMemo(() => new Map(s?.items.map(i => [i.id, i])), [s]);
  if (!s) return <>{err ? <div className="grid min-h-dvh place-content-center justify-items-center gap-4 p-6 text-center text-sm"><p>{err}</p><button type="button" className="h-11 rounded-md bg-foreground px-4 font-medium text-background" onClick={() => refresh()}>Try again</button></div> : loading}</>;
  return <C.Provider value={{ s, byId: id => map.get(id), offline, act, say, toast, dismiss: () => setToast(null), undo, refresh }}>{children}</C.Provider>;
}
