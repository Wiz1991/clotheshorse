// Small parts for things from shops, and for choosing an owned piece.
import { useMemo, useState, type ReactNode } from 'react';
import type { Item } from '../../../shared/types.ts';
import { kindOf } from '../../../shared/logic.ts';
import { Icon, Pic, Sheet, StateIcon, mediaUrl } from './kit.tsx';
import { Input } from './shadcn/input.tsx';
import { TabsList, TabsTrigger } from './shadcn/tabs.tsx';

/** The look of a text field for inputs that are not `Input` themselves, and a field height that suits a finger. */
export const TALL = 'h-11 pointer-fine:h-9', BOX = TALL + ' w-full rounded-md border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30';
/** The tabs under the page heading of Wardrobe and You. */
export const TabBar = ({ tabs }: { tabs: [string, string, number?][] }) => <div className="mb-6 border-b"><TabsList variant="line" className="-ml-2 h-auto! gap-2 p-0">{tabs.map(([k, t, c]) => <TabsTrigger key={k} value={k} className="h-11 flex-none rounded-none border-0! bg-transparent! px-2 text-[15px] font-normal shadow-none! after:inset-x-2! after:bottom-[-1px]! after:h-px!">{t}{!!c && <span className="text-[13px] text-muted-foreground">{c}</span>}</TabsTrigger>)}</TabsList></div>;

/** Only web addresses become links. */
export const shopLink = (u: string) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : undefined; } catch { return undefined; } };
/** The shop's picture, if there is one. */
export function ShopPic({ id, alt = '', small, w = small ? 160 : 480 }: { id?: string; alt?: string; small?: boolean; w?: number }) {
  const [bad, set] = useState(false); if (id && !bad) return <img src={mediaUrl(id, w)} alt={alt} loading="lazy" decoding="async" onError={() => set(true)} className="size-full object-cover" />;
  return <span className="grid size-full place-items-center text-neutral-500"><Icon k="tag" size={small ? 18 : 28} /></span>;
}

/** Choose one owned item: a search field and small boxes. */
export function PickItem({ title, items, line, mark, on, pick, close, children }: { title: string; items: Item[]; line?: (i: Item) => string; mark?: (i: Item) => 'ok' | 'warn' | 'bad' | undefined; on?: string; pick: (i: Item) => void; close: () => void; children?: ReactNode }) {
  const [q, setQ] = useState(''), found = useMemo(() => { const w = q.trim().toLowerCase(); return w ? items.filter(i => `${i.name} ${i.colour} ${i.brand} ${kindOf(i)}`.toLowerCase().includes(w)) : items; }, [items, q]);
  return <Sheet title={title} close={close} wide>{children}<label className="relative block"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground"><Icon k="search" size={18} /></span><Input type="search" aria-label="Search" placeholder="Search" autoComplete="off" className="h-11 pl-10 font-normal pointer-fine:h-9" value={q} onChange={e => setQ(e.target.value)} /></label>
    <div className="-m-1 grid max-h-[calc(92dvh-13rem)] grid-cols-3 content-start gap-x-2 gap-y-5 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-6">{found.slice(0, 90).map(i => { const m = mark?.(i), t = line ? line(i) : i.colour; return <button type="button" key={i.id} aria-pressed={on === undefined ? undefined : on === i.id} className="grid content-start text-left aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground" onClick={() => pick(i)}><span className="mb-1.5 block aspect-[4/5] overflow-hidden bg-tile"><Pic item={i} w={240} alt="" className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0" /></span><span className="truncate text-[13px]">{i.name}</span>{t && <span className="flex items-center gap-1 text-[13px] text-muted-foreground">{m && <StateIcon k={m} />}<span className="truncate">{t}</span></span>}</button>; })}</div>
    {!found.length && <p className="py-6 text-center text-sm">No items</p>}</Sheet>;
}
