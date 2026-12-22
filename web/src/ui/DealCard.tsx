// A product from a shop: the person wearing it, name, shop, price. Prices and sizes are shown only when they were read on the shop's own page.
import { useMemo, useState, type ReactNode } from 'react';
import type { Deal, Item, TryOn } from '../../../shared/types.ts';
import { kindOf, slot } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { go } from '../lib/route.ts';
import { usePrice } from '../lib/price.ts';
import { able, cap } from '../lib/words.ts';
import { Icon, Pic, Sheet, Spinner, StateIcon, drawing, mediaUrl } from './kit.tsx';
import { href } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
import { TabsList, TabsTrigger } from './shadcn/tabs.tsx';

/** The look of a text field for inputs that are not `Input` themselves, and a field height that suits a finger. */
export const TALL = 'h-11 pointer-fine:h-9', BOX = TALL + ' w-full rounded-md border border-input bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30';
/** The tabs under the page heading of Shop and Fit. */
export const TabBar = ({ tabs }: { tabs: [string, string, number?][] }) => <div className="mb-6 border-b"><TabsList variant="line" className="-ml-2 h-auto! gap-2 p-0">{tabs.map(([k, t, c]) => <TabsTrigger key={k} value={k} className="h-11 flex-none rounded-none border-0! bg-transparent! px-2 text-[15px] font-normal shadow-none! after:inset-x-2! after:bottom-[-1px]! after:h-px!">{t}{!!c && <span className="text-[13px] text-muted-foreground">{c}</span>}</TabsTrigger>)}</TabsList></div>;

/** Only web addresses become links. */
export const shopLink = (u: string) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : undefined; } catch { return undefined; } };
/** The shop's picture if there is one, else a drawing of what was looked for. */
export function ShopPic({ id, like, alt = '', small, w = small ? 160 : 480 }: { id?: string; like?: Item; alt?: string; small?: boolean; w?: number }) {
  const [bad, set] = useState(false); if (id && !bad) return <img src={mediaUrl(id, w)} alt={alt} loading="lazy" decoding="async" onError={() => set(true)} className="size-full object-cover" />;
  return like ? <img src={drawing(like)} alt={alt} className="size-full object-contain p-[7%] opacity-60" /> : <span className="grid size-full place-items-center text-neutral-500"><Icon k="tag" size={small ? 18 : 28} /></span>;
}
const TO = { target: '_blank', rel: 'noopener noreferrer' }, ON = 'absolute grid place-items-center rounded-full bg-white text-neutral-900 [&_*]:text-neutral-900 ';
/** What a find is, for a drawing while there is no picture. */
const likeOf = (d: Deal) => d.item?.type ? { pattern: 'plain', texture: 'jersey', hex: '#8a8d94', name: d.title, ...d.item } as Item : undefined;
/** The pictures of a find on the person, and whether another one can be made. The last good one stays until the next is ready. */
function useOnMe(d: Deal) {
  const { s, act } = useApp(), [sent, send] = useState(false), all = s.tryons.filter(t => t.deal === d.id).sort((a, b) => b.created - a.created), ready = all.find(t => t.state === 'ready' && t.media), busy = sent || all.some(t => t.state === 'working'), failed = !busy && all[0]?.state === 'failed' ? all[0] : undefined;
  const photo = s.settings.adultConfirmed && s.bodyPhotos.some(p => p.kind !== 'face'), here = able(s, 'tryon');
  return { ready, busy, failed, photo, here, can: !!d.image && photo && here, make: async () => { send(true); await act('POST', `/api/deals/${d.id}/tryon`); send(false); } };
}
/** Only what makes the picture a bad guide: another face or another body. */
const offBy = (t?: TryOn) => { const bad = (t?.checks ?? []).filter(c => !c.ok && (c.name === 'Face' || c.name === 'Body')).map(c => c.name); return bad.length ? `${cap(bad.join(' and ').toLowerCase())} not exact` : ''; };
const Off = ({ t }: { t?: TryOn }) => { const x = offBy(t); return x ? <p className="flex items-center gap-1.5 text-[13px]"><StateIcon k="warn" />{x}</p> : null; };
/** Whole in the large view. In a box a tall photo loses its feet, or for shoes its head. */
const OnMe = ({ t, d, w, whole }: { t: TryOn; d: Deal; w: number; whole?: boolean }) => <img src={mediaUrl(t.media!, w)} alt={`${d.title} on you, made by AI`} loading="lazy" decoding="async" className={'size-full ' + (whole ? 'object-contain' : d.item && slot(d.item as Item) === 'shoes' ? 'object-cover object-bottom' : 'object-cover object-top')} />;
const Making = () => <span className={ON + 'top-2 left-2 size-8'} title="Making picture"><Spinner /><span className="sr-only">Making picture</span></span>;
const Price = ({ d, price = usePrice() }: { d: Deal; price?: ReturnType<typeof usePrice> }) => <><p className="mt-1 text-sm">{d.verified ? <>{price(d.price, d.currency)}{d.was !== undefined && d.was > d.price && <s className="ml-2 text-muted-foreground"><span className="sr-only">Before </span>{price(d.was, d.currency)}</s>}</> : 'Price in shop'}</p>
  {d.inStock === false ? <p className="text-[13px] text-destructive">{d.size ? `Size ${d.size} sold out` : 'Sold out'}</p> : d.verified && d.size && <p className="text-[13px] text-muted-foreground">Size {d.size}</p>}</>;
function useDeal(d: Deal) {
  const { act } = useApp(), [busy, wait] = useState(false), saved = d.state === 'saved', set = (state: Deal['state'], text: string) => act('PATCH', `/api/deals/${d.id}`, { state }, text);
  return { busy, bought: async () => { wait(true); if (await act('POST', '/api/lookup', { text: d.url })) { await act('PATCH', `/api/deals/${d.id}`, { state: 'bought' }, 'Bought'); go('add'); } wait(false); },
    icons: <><Button variant="ghost" size="icon" aria-label={`${saved ? 'Saved' : 'Save'} ${d.title}`} title={saved ? 'Saved' : 'Save'} aria-pressed={saved} className="aria-pressed:[&_svg]:fill-current" onClick={() => set(saved ? 'new' : 'saved', saved ? 'Removed' : 'Saved')}><Icon k="heart" size={18} /></Button>
      <Button variant="ghost" size="icon" aria-label={`Discard ${d.title}`} title="Discard" onClick={() => set('hidden', 'Discarded')}><Icon k="trash" size={18} /></Button></> };
}

export function DealCard({ d }: { d: Deal }) {
  const me = useOnMe(d), deal = useDeal(d), [open, setOpen] = useState(false), [shop, flip] = useState(false), url = shopLink(d.url), mine = !!me.ready && !shop, why = d.reasons?.[0] ?? d.why.replace(/\.$/, '');
  return <article aria-label={d.title} className="flex flex-col">
    <div className="relative mb-2.5 aspect-[3/4] bg-tile">
      <button type="button" className="absolute inset-0 block overflow-hidden" aria-label={`Open ${d.title}`} onClick={() => setOpen(true)}>{mine ? <OnMe t={me.ready!} d={d} w={800} /> : <ShopPic id={d.image} like={likeOf(d)} w={800} />}</button>
      {me.busy && <Making />}
      {me.ready ? <button type="button" className="absolute right-2 bottom-2 h-[60px] w-[45px] overflow-hidden border border-white bg-tile" aria-label={mine ? 'Show product' : 'Show on me'} title={mine ? 'Product' : 'On me'} onClick={() => flip(!shop)}>{mine ? <ShopPic id={d.image} like={likeOf(d)} small /> : <img src={mediaUrl(me.ready.media!, 160)} alt="" className="size-full object-cover object-top" />}</button>
        : me.can && !me.busy && <button type="button" className={ON + 'right-1.5 bottom-1.5 size-11 pointer-fine:size-9'} aria-label={`Try on ${d.title}`} title="Try on" onClick={me.make}><Icon k="person" size={18} /></button>}</div>
    <h2 className="line-clamp-2 text-sm font-normal">{d.title}</h2><p className="truncate text-[13px] text-muted-foreground">{d.shop}</p><Price d={d} />
    <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{why}</p>{mine && <Off t={me.ready} />}
    <div className="mt-auto -mr-2 flex items-center pt-2">{url && <Button asChild variant="outline" size="sm" className="mr-auto flex-1 sm:max-w-28"><a href={url} {...TO} aria-label={`View ${d.title}`}>View</a></Button>}{deal.icons}</div>
    {open && <Find d={d} me={me} deal={deal} close={() => setOpen(false)} />}</article>;
}

/** One find, large. */
function Find({ d, me, deal, close }: { d: Deal; me: ReturnType<typeof useOnMe>; deal: ReturnType<typeof useDeal>; close: () => void }) {
  const { byId } = useApp(), [shop, flip] = useState(false), url = shopLink(d.url), mine = !!me.ready && !shop, own = (d.with ?? []).map(byId).filter((i): i is Item => !!i), why = d.reasons?.length ? d.reasons : own.length ? [] : [d.why.replace(/\.$/, '')], side = 'block aspect-[3/4] w-14 overflow-hidden bg-tile aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground';
  return <Sheet title={d.title} close={close} wide><div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
    <div className="grid content-start gap-3"><figure className="relative aspect-[3/4] overflow-hidden bg-tile">{mine ? <OnMe t={me.ready!} d={d} w={1100} whole /> : <ShopPic id={d.image} like={likeOf(d)} alt={d.title} w={1100} />}{me.busy ? <Making /> : mine && <figcaption className="absolute top-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">AI image</figcaption>}</figure>
      {me.ready && <div className="flex gap-3 text-xs" role="group" aria-label="Picture"><button type="button" aria-pressed={mine} onClick={() => flip(false)}><span className={side}><img src={mediaUrl(me.ready.media!, 160)} alt="" className="size-full object-cover object-top" /></span><span className="mt-1.5 block">On me</span></button><button type="button" aria-pressed={!mine} onClick={() => flip(true)}><span className={side}><ShopPic id={d.image} like={likeOf(d)} small /></span><span className="mt-1.5 block">Product</span></button></div>}</div>
    <div className="grid content-start gap-5">
      <div><p className="text-sm text-muted-foreground">{[d.shop, d.item?.colour].filter(Boolean).join(', ')}</p><Price d={d} /></div>
      <div className="flex items-center gap-1">{url && <Button asChild size="sm" className="mr-1 min-w-24"><a href={url} {...TO} aria-label={`View ${d.title}`}>View</a></Button>}{deal.icons}<Button variant="ghost" size="sm" className="ml-auto" disabled={deal.busy} onClick={deal.bought}>{deal.busy ? <Spinner label="Adding" /> : 'Bought'}</Button></div>
      {why.length > 0 && <ul className="grid gap-1.5 text-sm" aria-label="Why">{why.map(t => <li key={t} className="flex items-start gap-2 [&>svg]:mt-0.5"><StateIcon k="ok" />{t}</li>)}</ul>}
      {own.length > 0 && <div><h3 className="mb-2 text-sm font-medium">Goes with</h3><ul className="grid grid-cols-4 gap-2">{own.map(i => <li key={i.id}><a href={href(i)} title={i.name} aria-label={i.name} className="block aspect-[4/5] bg-tile"><Pic item={i} w={240} alt="" className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0" /></a></li>)}</ul></div>}
      {mine && <Off t={me.ready} />}
      {me.busy ? <Spinner label="Making picture" /> : d.image && me.here && <div className="border-t pt-4">{me.failed && <div className="mb-3 text-sm"><p>Try-on failed</p>{me.failed.error && <p className="text-[13px] text-muted-foreground">{me.failed.error.replace(/\.$/, '')}</p>}</div>}
        {!me.photo ? <Button asChild variant="outline" size="sm"><a href="#fit-tryon">Add photo</a></Button>
          : <div className="flex items-center gap-3"><Button variant="outline" size="sm" onClick={me.make}>{me.failed ? 'Try again' : me.ready ? 'New picture' : 'Try on'}</Button><span className="text-[13px] text-muted-foreground">1–2 min</span></div>}</div>}
    </div></div></Sheet>;
}

/** Choose one owned item: a search field and small boxes. */
export function PickItem({ title, items, line, mark, on, pick, close, children }: { title: string; items: Item[]; line?: (i: Item) => string; mark?: (i: Item) => 'ok' | 'warn' | 'bad' | undefined; on?: string; pick: (i: Item) => void; close: () => void; children?: ReactNode }) {
  const [q, setQ] = useState(''), found = useMemo(() => { const w = q.trim().toLowerCase(); return w ? items.filter(i => `${i.name} ${i.colour} ${i.brand} ${kindOf(i)}`.toLowerCase().includes(w)) : items; }, [items, q]);
  return <Sheet title={title} close={close} wide>{children}<label className="relative block"><span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground"><Icon k="search" size={18} /></span><Input type="search" aria-label="Search" placeholder="Search" autoComplete="off" className="h-11 pl-10 font-normal pointer-fine:h-9" value={q} onChange={e => setQ(e.target.value)} /></label>
    <div className="-m-1 grid max-h-[calc(92dvh-13rem)] grid-cols-3 content-start gap-x-2 gap-y-5 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-6">{found.slice(0, 90).map(i => { const m = mark?.(i), t = line ? line(i) : i.colour; return <button type="button" key={i.id} aria-pressed={on === undefined ? undefined : on === i.id} className="grid content-start text-left aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground" onClick={() => pick(i)}><span className="mb-1.5 block aspect-[4/5] overflow-hidden bg-tile"><Pic item={i} w={240} alt="" className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0" /></span><span className="truncate text-[13px]">{i.name}</span>{t && <span className="flex items-center gap-1 text-[13px] text-muted-foreground">{m && <StateIcon k={m} />}<span className="truncate">{t}</span></span>}</button>; })}</div>
    {!found.length && <p className="py-6 text-center text-sm">No items</p>}</Sheet>;
}
