// The pictures of one item: swipe or pick a view, open it full screen, add missing ones, choose which one the wardrobe shows.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Item, ItemPhotos } from '../../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { Icon, Sheet, Spinner, drawing, mediaUrl, shownPhoto } from '../ui/kit.tsx';

export interface View { k: string; id: string; name: string; about: string; fill: boolean; show?: ItemPhotos['shown'] }
type Shot = 'front' | 'back' | 'texture' | 'label';
export function viewsOf(i: Item): View[] {
  const p = i.photos, v: View[] = [], add = (k: string, id: string | undefined, name: string, about: string, fill: boolean, show?: ItemPhotos['shown']) => { if (id) v.push({ k, id, name, about, fill, show }); };
  add('flat', p.flat, 'Flat lay', p.worn ? 'Made by AI from the shop pictures. Small details can differ from the real thing.' : 'Recreated by AI from your photo. Small details can differ from the real thing.', false, 'flat');
  add('cut', p.cut, 'Cut-out', 'Your own photo with the background taken away.', false, 'cut');
  add('front', p.front, 'Photo', 'As you took it.', true, 'front');
  add('back', p.back, 'Back', 'The back, as you took it.', true); add('texture', p.texture, 'Close-up', 'The cloth from close by.', true); add('label', p.label, 'Label', 'The care label.', true);
  add('shop', p.shop, 'Shop', `The picture from ${i.store || i.brand || 'the shop'}.`, true, 'shop'); p.more?.forEach((id, n) => add('more' + n, id, `${p.worn ? 'Shop' : 'Photo'} ${n + 2}`, p.worn ? `From ${i.store || i.brand || 'the shop'}.` : 'As you took it.', true));
  return v;
}
/** Upload a picture and let the server do what follows from it: cut out a front, read a label. */
export function usePhoto(i: Item) {
  const { act, say } = useApp(), [step, set] = useState(''), prev = useRef<{ cut?: string; at: number } | null>(null);
  useEffect(() => { if (step !== CUT) return; if (prev.current && i.photos.cut && i.photos.cut !== prev.current.cut) { set(''); return; } const t = setTimeout(() => set(''), 9e4); return () => clearTimeout(t); }, [step, i.photos.cut]);
  const add = async (kind: Shot, file?: File | null) => {
    if (!file) return; set('Saving');
    try {
      const f = new FormData(); f.append('kind', kind); f.append('file', file); const { data } = await api<{ data: { id: string } }>('POST', '/api/media', f);
      // the server puts a label in its place itself: it may be another page of the one before
      if (kind !== 'label' && !await act('PATCH', `/api/items/${i.id}`, { photos: { [kind]: data.id } }, 'Photo added')) return set('');
      if (kind === 'front') { prev.current = { cut: i.photos.cut, at: Date.now() }; set(CUT); if (!await act('POST', `/api/items/${i.id}/cutout`, {})) set(''); }
      else if (kind === 'label') { set('Reading label'); await act('POST', `/api/items/${i.id}/label`, { media: data.id }, 'Label read'); set(''); } else set('');
    } catch (e) { set(''); say((e as Error).message, { bad: true }); }
  };
  return { step, add };
}
const CUT = 'Removing background';
const TAKE: [Shot, string, string][] = [['front', 'Front', 'Whole garment, flat or on a hanger'], ['back', 'Back', 'Turned over'], ['texture', 'Close-up', 'Fabric, sharp'], ['label', 'Label', 'Flat, text readable']];
export const PhotoInput = ({ set, label }: { set: (f: File | null) => void; label: string }) => <input className="absolute inset-0 size-full cursor-pointer opacity-0" type="file" accept="image/jpeg,image/png,image/webp" aria-label={label} onChange={e => { set(e.target.files?.[0] ?? null); e.target.value = ''; }} />;

/** Which picture is open. Shared by the large one and the strip of small ones, which stand apart on a phone. */
export function useViews(i: Item) {
  const first = useRef(shownPhoto(i)?.kind), [at, setAt] = useState(0), [adding, setAdding] = useState(false), track = useRef<HTMLDivElement>(null);
  // the picture the wardrobe shows comes first, and the order stays put while looking
  const views = useMemo(() => { const v = viewsOf(i), k = v.findIndex(x => x.k === first.current); return k > 0 ? [v[k], ...v.filter((_, n) => n !== k)] : v; }, [i]);
  const n = Math.min(at, Math.max(0, views.length - 1));
  const goal = useRef({ k: 0, until: 0 }), to = (k: number, smooth = true) => { goal.current = { k, until: Date.now() + 900 }; const t = track.current; if (t) t.scrollTo({ left: k * t.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }); setAt(k); };
  const had = useRef(views.map(x => x.k)); // a new picture comes to the front of attention
  useLayoutEffect(() => { const k = views.findIndex(x => !had.current.includes(x.k)); had.current = views.map(x => x.k); if (k >= 0) to(k, false); }, [views]);
  useEffect(() => { const f = () => { const t = track.current; if (t) t.scrollLeft = n * t.clientWidth; }; addEventListener('resize', f); return () => removeEventListener('resize', f); }, [n]);
  const settle = useRef(0), scrolled = () => { clearTimeout(settle.current); settle.current = window.setTimeout(() => { const t = track.current; if (!t) return; const k = Math.round(t.scrollLeft / t.clientWidth); if (k === goal.current.k || Date.now() > goal.current.until) setAt(k); }, 60); }; // on the way to a picked view, the ones passed do not count
  return { views, n, v: views[n] as View | undefined, to, setAt, track, scrolled, adding, setAdding };
}
type Shown = ReturnType<typeof useViews>;
/** The large picture, swiped through. */
export function Views({ i, v: { views, n, v, to, setAt, track, scrolled, adding, setAdding } }: { i: Item; v: Shown }) {
  const { step, add } = usePhoto(i), [zoom, open] = useState(false);
  const shot = (x: View, eager: boolean) => <img src={mediaUrl(x.id, 960)} className={'size-full ' + (x.fill ? 'object-cover max-md:object-contain' : 'object-contain p-[7%] max-md:p-4')} alt={`${i.name}, ${x.name.toLowerCase()}`} loading={eager ? 'eager' : 'lazy'} draggable={false} />;
  const box = 'relative aspect-[4/5] max-h-[56dvh] w-full overflow-hidden bg-tile xl:max-h-none max-md:-mx-4 max-md:w-auto max-md:aspect-auto max-md:h-[42dvh] max-md:min-h-52 max-md:group-has-[[data-line]]/pics:h-[36dvh]';
  return <>
    {views.length ? <div className={box}><div className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]" ref={track} onScroll={scrolled}>{views.map((x, k) => <button type="button" key={x.k} className="relative h-full w-full shrink-0 cursor-zoom-in snap-start snap-always focus-visible:-outline-offset-4" tabIndex={k === n ? 0 : -1} aria-label={`${x.name}, full screen`} onClick={() => { setAt(k); open(true); }}>{shot(x, !k)}{x.k === 'flat' && <span className="absolute bottom-3 left-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900">AI image</span>}</button>)}</div>{views.length > 1 && <span aria-hidden="true" className="pointer-events-none absolute right-3 bottom-3 bg-white px-1.5 py-0.5 text-xs text-neutral-900 tabular-nums md:hidden">{n + 1}/{views.length}</span>}</div>
      : <div className={box}><img src={drawing(i)} className="size-full object-contain p-[9%] max-md:p-4" alt={i.name} /></div>}
    {(step || i.photos.worn === 'busy') && <Spinner label={step || 'Extracting the clothing'} />}
    {zoom && v && <Zoom views={views} at={n} name={i.name} close={k => { open(false); to(k, false); }} />}
    {adding && <Sheet title="Photos" close={() => setAdding(false)}><ul className="divide-y">{TAKE.map(([k, t, tip]) => <li key={k} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3"><span className="grid h-16 w-14 place-items-center overflow-hidden bg-tile text-neutral-500">{i.photos[k] ? <img className="size-full object-cover" src={mediaUrl(i.photos[k]!, 160)} alt="" /> : <Icon k="camera" />}</span><div className="text-sm">{t}<p className="text-[13px] text-muted-foreground">{tip}</p></div><Button asChild variant="outline" size="sm" className="relative"><label>{i.photos[k] ? 'Replace' : 'Add'}<PhotoInput label={`${i.photos[k] ? 'Replace' : 'Add'} ${t}`} set={f => { if (f) { setAdding(false); add(k, f); } }} /></label></Button></li>)}</ul></Sheet>}
  </>;
}
/** All pictures small, a place to add one, and which one the wardrobe shows. */
export function Strip({ i, v: { views, n, v, to, setAdding } }: { i: Item; v: Shown }) {
  const { act, s } = useApp(), shown = shownPhoto(i)?.kind;
  return <>
    <div className="-m-0.5 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]" role="group" aria-label="Pictures">{views.length > 1 && views.map((x, k) => <button type="button" key={x.k} aria-pressed={k === n} aria-label={x.name} title={x.name} onClick={() => to(k)} className="h-20 w-16 shrink-0 bg-tile aria-pressed:outline aria-pressed:outline-foreground"><img src={mediaUrl(x.id, 160)} className={'size-full ' + (x.fill ? 'object-cover' : 'object-contain p-[7%]')} alt="" loading="lazy" draggable={false} /></button>)}
      {s.role === 'owner' && <button type="button" className="grid h-20 w-16 shrink-0 place-content-center justify-items-center gap-1 border text-[11px] text-muted-foreground hover:text-foreground" onClick={() => setAdding(true)}><Icon k="camera" size={20} />Add</button>}</div>
    {v?.show && views.filter(x => x.show).length > 1 && (v.show === shown ? <p className="text-[13px] text-muted-foreground">{v.name}, main picture</p> : <Button variant="link" size="sm" className="justify-self-start px-0" onClick={() => act('PATCH', `/api/items/${i.id}`, { photos: { shown: v.show } }, 'Main picture changed')}>Use as main picture</Button>)}
  </>;
}

const ROUND = 'grid size-11 place-items-center rounded-full bg-black/60 text-white';
/** Full screen: pinch, wheel, double tap or click to zoom, drag to move, swipe for the next picture. */
function Zoom({ views, at, name, close }: { views: View[]; at: number; name: string; close: (k: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null), img = useRef<HTMLImageElement>(null), [k, setK] = useState(at), [big, setBig] = useState(false), T = useRef({ x: 0, y: 0, z: 1 }), pts = useRef(new Map<number, [number, number]>()), g = useRef({ x: 0, y: 0, t: 0, moved: false, dist: 0, tap: 0, many: false }), v = views[k];
  const paint = (soft = false) => { const e = img.current, t = T.current; if (!e) return; const w = Math.max(0, (e.offsetWidth * t.z - innerWidth) / 2), h = Math.max(0, (e.offsetHeight * t.z - innerHeight) / 2); if (t.z > 1) { t.x = Math.max(-w, Math.min(w, t.x)); t.y = Math.max(-h, Math.min(h, t.y)); } e.style.transition = soft ? 'transform .2s' : 'none'; e.style.transform = `translate(${t.x}px,${t.y}px) scale(${t.z})`; setBig(t.z > 1.01); };
  const zoomAt = (cx: number, cy: number, z: number, soft = false) => { const t = T.current, n = Math.max(1, Math.min(6, z)), dx = cx - innerWidth / 2, dy = cy - innerHeight / 2; t.x = dx - (dx - t.x) * n / t.z; t.y = dy - (dy - t.y) * n / t.z; t.z = n; if (n === 1) t.x = t.y = 0; paint(soft); };
  const go = (d: number) => { if (views.length < 2) return; T.current = { x: 0, y: 0, z: 1 }; setK(o => (o + d + views.length) % views.length); };
  useEffect(() => { const d = ref.current!, was = document.activeElement as HTMLElement | null; d.showModal(); document.documentElement.classList.add('locked'); const w = (e: WheelEvent) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, T.current.z * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0025))); }; d.addEventListener('wheel', w, { passive: false }); return () => { d.removeEventListener('wheel', w); document.documentElement.classList.remove('locked'); was?.focus?.({ preventScroll: true }); }; }, []);
  useEffect(() => { T.current = { x: 0, y: 0, z: 1 }; paint(); }, [k]);
  const down = (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, [e.clientX, e.clientY]); if (pts.current.size === 1) g.current = { ...g.current, x: e.clientX, y: e.clientY, t: Date.now(), moved: false, many: false }; else { const [a, b] = [...pts.current.values()]; g.current.dist = Math.hypot(a[0] - b[0], a[1] - b[1]); g.current.many = true; } };
  const move = (e: React.PointerEvent) => {
    const o = pts.current.get(e.pointerId); if (!o) return; pts.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (Math.hypot(e.clientX - g.current.x, e.clientY - g.current.y) > 7) g.current.moved = true;
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); T.current.x += (e.clientX - o[0]) / 2; T.current.y += (e.clientY - o[1]) / 2; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, T.current.z * d / (g.current.dist || d)); g.current.dist = d; }
    else if (!g.current.many) { T.current.x += e.clientX - o[0]; if (T.current.z > 1) T.current.y += e.clientY - o[1]; paint(); }
  };
  const up = (e: React.PointerEvent) => {
    if (!pts.current.delete(e.pointerId) || pts.current.size) return; const dx = e.clientX - g.current.x, dy = e.clientY - g.current.y, t = T.current;
    if (g.current.many) return;
    if (!g.current.moved) { if (e.pointerType === 'mouse' || Date.now() - g.current.tap < 320) { zoomAt(e.clientX, e.clientY, t.z > 1.01 ? 1 : 2.6, true); g.current.tap = 0; } else g.current.tap = Date.now(); return; }
    if (t.z <= 1.01) { if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (dy > 110 && Math.abs(dx) < 60) return close(k); t.x = t.y = 0; paint(true); }
  };
  return <dialog ref={ref} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-neutral-950 p-0 text-white backdrop:bg-neutral-950" aria-label={`${name}, ${v.name}`} onCancel={e => { e.preventDefault(); close(k); }} onKeyDown={e => { const f = ({ ArrowRight: () => go(1), ArrowLeft: () => go(-1), '+': () => zoomAt(innerWidth / 2, innerHeight / 2, T.current.z * 1.4, true), '=': () => zoomAt(innerWidth / 2, innerHeight / 2, T.current.z * 1.4, true), '-': () => zoomAt(innerWidth / 2, innerHeight / 2, T.current.z / 1.4, true) } as Record<string, () => void>)[e.key]; if (f) { e.preventDefault(); f(); } }}>
    <div className={'absolute inset-0 grid touch-none place-items-center select-none ' + (big ? 'cursor-zoom-out' : 'cursor-zoom-in')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><img ref={img} key={v.id} className="pointer-events-none max-h-[calc(100dvh-120px)] max-w-[100vw] bg-tile object-contain will-change-transform" src={mediaUrl(v.id, 1920)} alt={`${name}, ${v.name.toLowerCase()}`} draggable={false} onLoad={() => paint()} /></div>
    <button type="button" className={ROUND + " absolute top-[calc(8px+env(safe-area-inset-top,0px))] right-3"} aria-label="Close" onClick={() => close(k)}><Icon k="close" /></button>
    <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 px-4 pb-[calc(10px+env(safe-area-inset-bottom,0px))] text-sm">{views.length > 1 && <button type="button" className={ROUND} aria-label="Previous picture" onClick={() => go(-1)}><Icon k="back" /></button>}<p aria-live="polite">{v.name}{v.k === 'flat' && ', AI image'}{views.length > 1 && <span> {k + 1} of {views.length}</span>}</p>{views.length > 1 && <button type="button" className={ROUND} aria-label="Next picture" onClick={() => go(1)}><Icon k="next" /></button>}</div>
  </dialog>;
}
