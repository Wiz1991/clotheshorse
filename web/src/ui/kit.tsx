// Shared building blocks. Use these before inventing new ones.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Undo2, ArrowLeftRight, Barcode, Bell, Calendar, CalendarPlus, Camera, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Cloud, CloudRain, Delete, Dock, Download, Droplets, Ellipsis, Eye, EyeOff, Hand, Heart, House, Layers, Link2, LoaderCircle, LogOut, Luggage, Mail, Minus, Moon, Pencil, Plus, ReceiptText, RefreshCw, Repeat, Ruler, Search, Settings, Share, Shirt, ShoppingBag, ShoppingBasket, Shuffle, SlidersHorizontal, Sofa, Sparkles, SquarePlus, Sun, Tablet, Tag, TextAlignStart, ThumbsDown, ThumbsUp, Trash2, TriangleAlert, Upload, User, WashingMachine, Wind, X, Image as Photo, SwitchCamera, Volume2, VolumeX, type LucideIcon } from 'lucide-react';
import { Button } from './shadcn/button.tsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './shadcn/dialog.tsx';
import { Switch } from './shadcn/switch.tsx';
import type { Item, Slot } from '../../../shared/types.ts';
import { where, type Outfit } from '../../../shared/logic.ts';
import { svg } from '../lib/art.ts';
const memo = new Map<string, string>();
/** The drawing used until there is a photo. */
export function drawing(i: Item) { const a = i.art ?? { type: i.type, color: /^#[0-9a-f]{6}$/i.test(i.hex) ? i.hex : '#8a8d94', tex: i.pattern && i.pattern !== 'plain' ? i.pattern : i.texture, cut: 'straight' }, k = JSON.stringify(a); if (!memo.has(k)) memo.set(k, svg(a)); return memo.get(k)!; }
export const mediaUrl = (id: string, w?: number) => `/media/${encodeURIComponent(id)}${w ? `?w=${w}` : ''}`;
/** Which picture stands for an item, following what the person chose. */
export function shownPhoto(i: Item): { id: string; kind: 'flat' | 'cut' | 'shop' | 'front' } | null { const p = i.photos, order = [p.shown, 'flat', 'cut', 'shop', 'front'] as const; for (const k of order) if (k && p[k]) return { id: p[k]!, kind: k }; return null; }
// Drawings are detailed SVGs, and Safari redraws them on every scroll. Each is turned into a bitmap once, one at a time, and shared by every picture of that size.
const bitmaps = new Map<string, string>(), waiting = new Map<string, Set<(url: string) => void>>(); let turn: Promise<unknown> = Promise.resolve();
function bitmap(src: string, w: number, ready: (url: string) => void) {
  const k = w + src, seen = bitmaps.get(k); if (seen) { ready(seen); return () => {}; }
  const q = waiting.get(k); if (q) q.add(ready); else {
    waiting.set(k, new Set([ready]));
    turn = turn.then(async () => { try { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 1.2); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); const b = await new Promise<Blob | null>(r => c.toBlob(r)); if (b) { const u = URL.createObjectURL(b); bitmaps.set(k, u); waiting.get(k)?.forEach(f => f(u)); } } catch { /* the SVG stays */ } waiting.delete(k); });
  }
  return () => { waiting.get(k)?.delete(ready); };
}
export function Pic({ item, w = 480, alt, className, eager }: { item: Item; w?: number; alt?: string; className?: string; eager?: boolean }) {
  const p = shownPhoto(item), art = p ? '' : drawing(item), size = w <= 200 ? 240 : w <= 480 ? 560 : 1100, [bmp, set] = useState<{ art: string; url: string } | null>(() => { const url = art && bitmaps.get(size + art); return url ? { art, url } : null; });
  useEffect(() => art ? bitmap(art, size, url => set({ art, url })) : undefined, [art, size]);
  return <img className={`${className ?? ''}${p?.kind === 'front' || p?.kind === 'shop' ? ' photo' : ''}`} src={p ? mediaUrl(p.id, w) : bmp?.art === art ? bmp.url : art} alt={alt ?? item.name} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />;
}
/** Only what gets in the way of wearing it. Clean and ready needs no label. */
export function Flag({ item }: { item: Item }) { const k = where(item).k, t = k === 'basket' ? 'Laundry' : k === 'washing' ? 'Washing' : k === 'drying' ? 'Drying' : k === 'away' ? item.status === 'packed' ? 'Packed' : item.status === 'repair' ? 'Repair' : 'Away' : ''; return t ? <span className="absolute top-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">{t}</span> : null; }
const ICONS = {
  today: House, wardrobe: Shirt, laundry: WashingMachine, plan: Calendar, shop: ShoppingBag, fit: Ruler, ok: Check, bad: X, warn: TriangleAlert, camera: Camera, code: Barcode, mail: Mail, receipt: ReceiptText, link: Link2, gear: Settings, close: X, plus: Plus, minus: Minus, out: LogOut, tag: Tag, search: Search, back: ChevronLeft, next: ChevronRight,
  tablet: Tablet, sliders: SlidersHorizontal, bell: Bell, sun: Sun, moon: Moon, erase: Delete, rain: CloudRain, cloud: Cloud, swap: ArrowLeftRight, shuffle: Shuffle, trash: Trash2, edit: Pencil, home: Sofa, up: ThumbsUp, down: ThumbsDown, again: Repeat, undo: Undo2, worn: Layers, basket: ShoppingBasket, washing: WashingMachine, soap: Droplets, dry: Wind, hand: Hand, more: Ellipsis, eye: Eye, hide: EyeOff, chevron: ChevronDown, heart: Heart, person: User, photo: Photo, flip: SwitchCamera, sound: Volume2, mute: VolumeX, share: Share, addhome: SquarePlus, dock: Dock, pagemenu: TextAlignStart,
  house: House, refresh: RefreshCw, clean: Sparkles, addplan: CalendarPlus, luggage: Luggage, all: CheckCheck, download: Download, upload: Upload,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;
export const Icon = ({ k, size = 20, stroke }: { k: IconName; size?: number; stroke?: string }) => { const I = ICONS[k]; return <I size={size} strokeWidth={1.5} color={stroke ?? 'currentColor'} aria-hidden="true" className="shrink-0" />; };
export const StateIcon = ({ k }: { k: 'ok' | 'warn' | 'bad' }) => <Icon k={k} size={16} stroke={k === 'ok' ? 'var(--good)' : k === 'warn' ? 'var(--warn)' : 'var(--destructive)'} />;
export const Chip = ({ on, onClick, children, label }: { on?: boolean; onClick: () => void; children: ReactNode; label?: string }) => <Button type="button" variant={on ? 'default' : 'outline'} size="sm" className="font-normal" aria-pressed={!!on} aria-label={label} onClick={onClick}>{children}</Button>;
export const Seg = <T extends string>({ value, set, options, label, big }: { value: T | ''; set: (v: T) => void; options: [T, string][]; label: string; big?: boolean }) => <div className="inline-flex max-w-full justify-self-start overflow-x-auto rounded-md border" role="group" aria-label={label}>{options.map(([v, t]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)} className={'whitespace-nowrap not-first:border-l aria-pressed:bg-primary aria-pressed:text-primary-foreground ' + (big ? 'h-14 px-5 text-base' : 'h-11 px-4 text-sm pointer-fine:h-9')}>{t}</button>)}</div>;
export const Spinner = ({ label }: { label?: string }) => <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status"><LoaderCircle size={16} className="animate-spin" aria-hidden="true" />{label}</span>;
export function Field({ label, hint, unsure, children }: { label: string; hint?: ReactNode; unsure?: boolean; children: ReactNode }) { return <label className="grid gap-1.5 text-sm">{unsure ? <span className="flex justify-between gap-2">{label}<span className="font-normal text-warn">Check</span></span> : label}{children}{hint && <span className="text-[13px] font-normal text-muted-foreground">{hint}</span>}</label>; }
export const Toggle = ({ on, set, children }: { on: boolean; set: (v: boolean) => void; children: ReactNode }) => <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-[15px]"><span>{children}</span><Switch checked={on} onCheckedChange={set} /></label>;
/** Inside this a `Sheet` stands in the page, in the place it is given, so that what it is about stays in sight. */
export const InPlace = createContext(false);
/** A dialog: centred on wide screens, a bottom sheet on phones. */
export function Sheet(p: { title: string; close: () => void; children: ReactNode; wide?: boolean }) { return useContext(InPlace) ? <Aside {...p} /> : <Over {...p} />; }
function Aside({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLElement>(null), from = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); return () => { if (from.current?.isConnected) from.current.focus({ preventScroll: true }); }; }, []);
  return <section ref={box} role="dialog" aria-label={title} tabIndex={-1} onKeyDown={e => { if (e.key === 'Escape') close(); }} className="grid gap-4 outline-none"><div className="flex min-h-11 items-center justify-between gap-3"><h2 className="text-base font-medium">{title}</h2><Button type="button" variant="ghost" size="icon" className="-mr-2.5" aria-label="Close" title="Close" onClick={close}><Icon k="close" /></Button></div>{children}</section>;
}
function Over({ title, close, children, wide }: { title: string; close: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef(document.activeElement as HTMLElement | null); // a sheet has no trigger of its own, so give the focus back to whatever opened it
  return <Dialog open onOpenChange={o => { if (!o) close(); }}><DialogContent ref={box} tabIndex={-1} aria-describedby={undefined} onInteractOutside={e => { if ((e.detail.originalEvent.target as Element | null)?.closest('#toast')) e.preventDefault(); }} onOpenAutoFocus={e => { if (!box.current?.querySelector('[autofocus]')) { e.preventDefault(); box.current?.focus({ preventScroll: true }); } }} onCloseAutoFocus={e => { e.preventDefault(); if (from.current?.isConnected) from.current.focus({ preventScroll: true }); }}
    className={'max-h-[92dvh] gap-5 overflow-y-auto rounded-lg p-5 outline-none max-sm:top-auto max-sm:bottom-0 max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] ' + (wide ? 'sm:max-w-4xl' : 'sm:max-w-lg')}><DialogHeader className="text-left"><DialogTitle className="pr-8 text-base font-medium">{title}</DialogTitle></DialogHeader>{children}</DialogContent></Dialog>;
}
/** An outfit laid out like clothes on a bed. Pass onPick to make pieces tappable. */
export function Collage({ o, onPick, w = 480 }: { o: Outfit; onPick?: (slot: Slot, item: Item) => void; w?: number }) {
  const up = (['outer', 'mid', 'top'] as Slot[]).filter(k => o[k]), P: Partial<Record<Slot, [number, number, number]>> = {};
  if (o.full) { P.full = o.outer || o.mid ? [36, 8, 48] : [26, 5, 58]; if (o.outer) P.outer = [1, 3, 42]; if (o.mid) P.mid = o.outer ? [68, 2, 31] : [2, 4, 40]; }
  else { const at: [number, number, number][] = up.length === 3 ? [[1, 3, 42], [34, 2, 37], [65, 1, 34]] : up.length === 2 ? [[3, 3, 45], [46, 1, 40]] : [[12, 3, 48]]; up.forEach((k, j) => { P[k] = at[j]; }); P.bottom = up.length === 1 ? [50, 33, 43] : [37, 45, 38]; }
  P.shoes = [73, 62, 26]; P.extra = [6, 61, 25];
  return <div className="absolute inset-0 [container-type:size]"><div className="absolute inset-0 m-auto aspect-[1.05] w-[min(100cqw,105cqh)] [&>*]:absolute [&>*]:block [&_img]:aspect-[5/6] [&_img]:w-full [&_img]:object-contain">{(Object.keys(P) as Slot[]).filter(k => o[k]).map(k => { const [x, y, z] = P[k]!, st = { left: x + '%', top: y + '%', width: z + '%' }, i = o[k]!; return onPick ? <button type="button" key={k} style={st} onClick={() => onPick(k, i)} aria-label={`Change the ${i.name}`}><Pic item={i} w={w} alt="" eager /></button> : <span key={k} style={st}><Pic item={i} w={w} eager /></span>; })}</div></div>;
}
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="grid justify-items-center gap-4 py-20 text-center"><h2 className="text-base font-medium">{title}</h2>{children}</div>;
