// Pictures on their way in. Lives outside React and in the browser's own storage, so nothing is lost by leaving the screen, losing the network or closing the app.
import { useSyncExternalStore } from 'react';
import type { Changed, Draft, State } from '../../../../shared/types.ts';
import { api, ApiFail } from '../../lib/api.ts';
import { BadPicture, forUpload, look, type Look, type ShotKind } from '../../lib/photo.ts';
/** Why a file could not be opened, short enough for one line. */
export const unread = (e: unknown) => /HEIC/.test((e as Error).message) ? 'HEIC not supported, use JPEG' : 'Photo could not be opened';
export type { ShotKind };
export const SHOTS: ShotKind[] = ['front', 'texture', 'label', 'back'];
/** ask: the check found a problem and the person has not said "use it anyway" yet. ready: waiting for its turn to be sent. */
export type PicState = 'checking' | 'ask' | 'ready' | 'sending' | 'sent' | 'failed';
export interface Pic { id: string; file?: Blob; small?: Blob; url?: string; check?: Look; state: PicState; use?: boolean; media?: string; error?: string }
export interface Garment { id: string; created: number; shots: Partial<Record<ShotKind, Pic>>; closed: boolean; bulk?: boolean; noLabel?: boolean; draft?: string; error?: string; stuck?: boolean; /** the open tab that looks after it */ tab?: string }
export const MAX = 40;

let list: Garment[] = [], safe = true, finished = 0; const subs = new Set<() => void>();
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const TAB = uid();
const emit = () => subs.forEach(f => f());
export const useQueue = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => list);
/** Garments finished since the app was opened, for "3 so far". */
export const sofar = () => finished;
export const current = (l = list) => l.find(g => !g.closed);

/* ---- kept in the browser until the server has them ---- */
// Pictures are stored as plain bytes, each once: Safari refuses Blobs in some modes, and rewriting megabytes for every change of state would be slow.
let db: Promise<IDBDatabase | null> | null = null;
const openDb = () => db ??= new Promise(ok => { try { const r = indexedDB.open('dresser-queue', 1); r.onupgradeneeded = () => { r.result.createObjectStore('g', { keyPath: 'id' }); r.result.createObjectStore('p'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => { safe = false; ok(null); }; } catch { safe = false; ok(null); } });
const store = async (name: 'g' | 'p', mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest) => { const d = await openDb(); if (!d) return; try { return await new Promise<any>((ok, no) => { const t = d.transaction(name, mode), q = f(t.objectStore(name)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } catch { safe = false; } };
const keep = (g: Garment) => store('g', 'readwrite', s => s.put({ ...g, tab: TAB, shots: Object.fromEntries(Object.entries(g.shots).map(([k, p]) => [k, { ...p, url: undefined, file: undefined, small: undefined }])) }));
let writing = Promise.resolve();
/** f: the picture itself, s: its small copy. One after the other, so forty of them do not sit in memory together. */
const keepPic = (key: string, b: Blob) => { writing = writing.then(async () => { const id = key.slice(0, -2), p = list.flatMap(g => Object.values(g.shots)).find(x => x!.id === id); if (!p || key.endsWith('.f') && !p.file) return; /* sent or removed in the meantime */ try { const bytes = await b.arrayBuffer(); await store('p', 'readwrite', s => s.put({ bytes, type: b.type }, key)); } catch { safe = false; } }); };
/** Give the id of a picture for both copies, or one full key. */
const lose = (...ids: (string | undefined)[]) => { writing = writing.then(async () => { for (const i of ids) if (i) await store('p', 'readwrite', s => s.delete(i.includes('.') ? i : IDBKeyRange.bound(i + '.', i + '.~'))); }); };
const load = async (key: string): Promise<Blob | undefined> => { const r = await store('p', 'readonly', s => s.get(key)); return r?.bytes ? new Blob([r.bytes], { type: r.type }) : undefined; };

/* ---- changes ---- */
const get = (id: string) => list.find(g => g.id === id);
function set(id: string, p: Partial<Garment>) { list = list.map(g => g.id === id ? { ...g, ...p } : g); const g = get(id); if (g) keep(g); emit(); }
function setPic(id: string, k: ShotKind, pid: string, p: Partial<Pic>) { const g = get(id), o = g?.shots[k]; if (!g || o?.id !== pid) return false; set(id, { shots: { ...g.shots, [k]: { ...o, ...p } } }); return true; }
/** Sent or thrown away on this page. A list that was read from the disk a moment before may still have it. */
const gone = new Set<string>();
function drop(id: string) { gone.add(id); const g = get(id); list = list.filter(x => x.id !== id); store('g', 'readwrite', s => s.delete(id)); lose(...Object.values(g?.shots ?? {}).map(p => p?.id)); emit(); if (g) setTimeout(() => Object.values(g.shots).forEach(p => p?.url && URL.revokeObjectURL(p.url)), 3e4); }

let checking = Promise.resolve();
const show = (file: Blob) => URL.createObjectURL(file);
/** Add or replace one shot. It is checked at once and starts uploading as soon as it is good, or the person says so. */
export function addShot(k: ShotKind, file: Blob, id = current()?.id) {
  let g = id && get(id); if (!g) { g = { id: uid(), created: Date.now(), shots: {}, closed: false }; list = [...list, g]; }
  const pid = uid(), pic: Pic = { id: pid, file, url: show(file), state: 'checking' }; keepPic(pid + '.f', file); lose(g.shots[k]?.id); set(g.id, { shots: { ...g.shots, [k]: pic }, error: undefined, stuck: undefined, ...(k === 'label' && { noLabel: undefined }) }); check(g.id, k, pid); return g.id;
}
function check(id: string, k: ShotKind, pid: string) {
  // one at a time, with a breath in between, so forty photos do not freeze the screen
  checking = checking.then(async () => {
    const p = get(id)?.shots[k]; if (p?.id !== pid || !p.file) return;
    try { const r = await look(p.file, k), now = get(id)?.shots[k]; if (now?.id !== pid) return; const old = now.url; keepPic(pid + '.s', r.thumb); setPic(id, k, pid, { check: r.check, small: r.thumb, url: show(r.thumb), state: r.check.ok || now.use ? 'ready' : 'ask' }); if (old) setTimeout(() => URL.revokeObjectURL(old), 2000); }
    catch (e) { setPic(id, k, pid, { state: 'failed', error: unread(e) }); }
    pump(); await new Promise(r => setTimeout(r, 0));
  });
}
export function allow(id: string, k: ShotKind) { const p = get(id)?.shots[k]; if (p) { setPic(id, k, p.id, { use: true, ...(p.state === 'ask' && { state: 'ready' }) }); pump(); } }
export function removeShot(id: string, k: ShotKind) { const g = get(id); if (!g) return; const { [k]: _, ...rest } = g.shots; lose(_?.id); if (Object.keys(rest).length) set(id, { shots: rest }); else drop(id); pump(); }
export const noLabel = (id: string) => set(id, { noLabel: true });
export const discard = drop;
/** This garment has all its photos. Whatever was taken is used, and the next one can start right away. */
export function finish(id: string) { const g = get(id); if (!g) return; if (!Object.keys(g.shots).length) return drop(id); finished++; set(id, { closed: true, shots: Object.fromEntries(Object.entries(g.shots).filter(([, p]) => p!.state !== 'failed' || p!.media).map(([k, p]) => [k, { ...p!, use: true, state: p!.state === 'ask' ? 'ready' : p!.state }])) }); pump(); }
/** Many photos at once, one garment each. Doubtful ones wait for the person, the rest go straight on. Returns how many were left out. */
export function addMany(files: File[]) { const take = files.slice(0, MAX); for (const f of take) { const g: Garment = { id: uid(), created: Date.now(), shots: { front: { id: uid(), file: f, url: show(f), state: 'checking' } }, closed: true, bulk: true }; list = [...list, g]; keep(g); keepPic(g.shots.front!.id + '.f', f); check(g.id, 'front', g.shots.front!.id); } finished += take.length; emit(); return files.length - take.length; }
export function retry(id: string) { const g = get(id); if (!g) return; set(id, { error: undefined, stuck: undefined, shots: Object.fromEntries(Object.entries(g.shots).map(([k, p]) => [k, p!.state === 'failed' && p!.check ? { ...p!, state: 'ready', error: undefined } : p])) }); tries = 0; pump(); }

/* ---- sending ---- */
let busy = 0, tries = 0, timer = 0; const working = new Set<string>();
/** A refusal that trying again will not change: wrong file, too big. Everything else is worth another try. */
const final = (e: unknown) => e instanceof ApiFail && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);
function later(id: string, e: unknown) { set(id, { error: (e as ApiFail).status === 0 ? 'Offline, will retry' : 'Server busy, will retry' }); clearTimeout(timer); timer = window.setTimeout(pump, Math.min(6e4, 2000 * 2 ** tries++)); }
export function pump() {
  for (const g of list) {
    if (busy >= 2) return; if (g.draft || g.stuck) continue;
    for (const k of SHOTS) { const p = g.shots[k]; if (busy < 2 && p?.state === 'ready' && !working.has(p.id)) sendPic(g.id, k, p); }
    const all = Object.values(g.shots); if (g.closed && all.length && all.every(p => p!.state === 'sent') && !working.has(g.id)) sendGarment(g);
  }
}
async function sendPic(id: string, k: ShotKind, p: Pic) {
  busy++; working.add(p.id); setPic(id, k, p.id, { state: 'sending' });
  try {
    const f = await forUpload(p.file!), b = new FormData(); b.append('kind', k); b.append('file', f, `${k}.${f.type.split('/')[1] ?? 'jpg'}`);
    const r = await api<{ data: { id: string } }>('POST', '/api/media', b); tries = 0; setPic(id, k, p.id, { state: 'sent', media: r.data.id, file: undefined, error: undefined }); lose(p.id + '.f'); if (get(id)?.error) set(id, { error: undefined });
  } catch (e) { const stop = final(e) || e instanceof BadPicture; if (setPic(id, k, p.id, stop ? { state: 'failed', error: e instanceof BadPicture ? unread(e) : (e as Error).message } : { state: 'ready' }) && !stop) { later(id, e); busy--; working.delete(p.id); return; } }
  busy--; working.delete(p.id); pump();
}
async function sendGarment(g: Garment) {
  busy++; working.add(g.id); const photos = Object.fromEntries(SHOTS.filter(k => g.shots[k]).map(k => [k, g.shots[k]!.media!]));
  try {
    // after a lost answer the draft may already be there: look before asking twice
    const had = g.error ? (await api<State>('GET', '/api/state')).drafts.find(d => SHOTS.some(k => photos[k] && d.item.photos?.[k] === photos[k])) : undefined;
    const r = had ?? (await api<Changed<Draft>>('POST', '/api/drafts', { photos })).data!; tries = 0; set(g.id, { draft: r.id, error: undefined }); setTimeout(() => drop(g.id), 15e3);
  } catch (e) { if (final(e)) set(g.id, { error: (e as Error).message, stuck: true }); else { busy--; working.delete(g.id); return later(g.id, e); } }
  busy--; working.delete(g.id); pump();
}
/** Once the server lists the draft, the local copy is no longer needed. */
export const settle = (drafts: Draft[]) => { for (const g of list) if (g.draft && drafts.some(d => d.id === g.draft)) drop(g.id); };

/** Picks up what was left when the app was closed. What another open tab is busy with stays with that tab, or both would make a draft of it. */
let restoring = false, again = false; const waiting = new Set<string>();
/** Takes over the moment that tab is closed. */
const after = (tab: string) => { if (waiting.has(tab)) return; waiting.add(tab); navigator.locks.request('dresser-tab-' + tab, () => {}).then(() => { waiting.delete(tab); restore(); }, () => waiting.delete(tab)); };
async function restore() {
  if (restoring) { again = true; return; } restoring = true; try { await (navigator.locks ? navigator.locks.request('dresser-queue', pickUp) : pickUp()); } finally { restoring = false; if (again) { again = false; restore(); } }
}
async function pickUp() {
  const live = new Set(((await navigator.locks?.query())?.held ?? []).map(l => l.name));
  const old: Garment[] = await store('g', 'readonly', s => s.getAll()) ?? [], keys: string[] = await store('p', 'readonly', s => s.getAllKeys()) ?? [];
  for (const g of old.sort((a, b) => a.created - b.created)) {
    if (get(g.id) || gone.has(g.id)) continue; if (g.tab && g.tab !== TAB && live.has('dresser-tab-' + g.tab)) { after(g.tab); continue; } if (g.draft) { store('g', 'readwrite', s => s.delete(g.id)); continue; }
    const shots: Garment['shots'] = {}; for (const k of SHOTS) { const p = g.shots[k]; if (!p) continue; const [file, small] = await Promise.all([load(p.id + '.f'), load(p.id + '.s')]); if (!file && !p.media) continue; shots[k] = { ...p, file, small, url: small ?? file ? show((small ?? file)!) : undefined, state: p.state === 'sending' ? 'ready' : p.state }; }
    if (!Object.keys(shots).length) { store('g', 'readwrite', s => s.delete(g.id)); continue; }
    list = [...list.filter(x => x.closed), { ...g, shots, error: undefined }, ...list.filter(x => !x.closed)]; await keep(get(g.id)!); for (const k of SHOTS) if (shots[k]?.state === 'checking') check(g.id, k, shots[k]!.id);
  }
  const used = new Set([...list, ...old].flatMap(g => Object.values(g.shots).map(p => p!.id))); if (keys.length) lose(...new Set(keys.map(k => k.split('.')[0]).filter(i => !used.has(i))));
  emit(); pump();
}
navigator.locks?.request('dresser-tab-' + TAB, () => new Promise(() => {})).catch(() => {}); restore(); setTimeout(restore, 4000); // again shortly after: on a reload the old page may let go a moment late
addEventListener('online', () => { tries = 0; pump(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { pump(); restore(); } });
addEventListener('beforeunload', e => { if (!safe && list.some(g => Object.values(g.shots).some(p => p!.state !== 'sent'))) e.preventDefault(); });
