// One whole outfit in the second column: wear it, try it on, save it. Opened from Outfits, from what a piece goes with, and from a past day in Plan.
import { useState, type ReactNode } from 'react';
import { slot } from '../../../shared/logic.ts';
import type { Item, SavedOutfit } from '../../../shared/types.ts';
import { lookName, lookState, notReady, sameLook, type Look } from '../lib/looks.ts';
import { tryOn } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { able, statusText, wornNote } from '../lib/words.ts';
import { Icon, Pic, Sheet } from './kit.tsx';
import { Panel } from './Panel.tsx';
import { href } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';

/** The name of a saved outfit, new or changed. */
export function NameSheet({ items, saved, close }: { items: Item[]; saved?: SavedOutfit; close: () => void }) {
  const { act } = useApp();
  const [name, setName] = useState(saved?.name ?? lookName(items));
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const done = saved
      ? await act('PATCH', `/api/outfits/${encodeURIComponent(saved.id)}`, { name }, 'Saved')
      : await act('POST', '/api/outfits', { name, ids: items.map(item => item.id) }, 'Saved');
    if (done) close();
    else setBusy(false);
  };
  return <Sheet title={saved ? 'Rename' : 'Save outfit'} close={close}>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); save(); }}>
      <Input autoFocus aria-label="Name" autoComplete="off" maxLength={60} className="h-11 flex-1" value={name} onFocus={e => e.target.select()} onChange={e => setName(e.target.value)} />
      <Button disabled={busy || !name.trim()}><Icon k="ok" />Save</Button>
    </form>
  </Sheet>;
}
/** Says so when it is saved already. */
export function SaveOutfit({ items, className }: { items: Item[]; className?: string }) {
  const { s } = useApp();
  const [naming, setNaming] = useState(false);
  const ids = items.map(item => item.id);
  const saved = s.outfits.find(outfit => sameLook(outfit.ids, ids));
  if (s.role === 'tablet' || ids.length < 2) return null;
  return <>
    <Button variant="outline" className={className} disabled={!!saved} onClick={() => setNaming(true)}><Icon k={saved ? 'ok' : 'heart'} size={18} />{saved ? 'Saved' : 'Save outfit'}</Button>
    {naming && <NameSheet items={items} close={() => setNaming(false)} />}
  </>;
}
function Piece({ item, note, faded, open }: { item: Item; note: ReactNode; faded: boolean; open?: () => void }) {
  const row = 'flex min-h-18 w-full items-center gap-3 py-1.5 text-left no-underline';
  const inside = <>
    <span className="block h-16 w-13 shrink-0 bg-tile p-0.5"><Pic item={item} w={160} alt="" className={'size-full object-contain [&.photo]:object-cover' + (faded ? ' opacity-40' : '')} /></span>
    <span className="min-w-0 flex-1 text-sm"><span className="block truncate">{item.name}</span>{open && note && <span className="block text-[13px] text-muted-foreground">{note}</span>}</span>
    <span className="text-[13px] text-muted-foreground">{open ? 'Swap' : note}</span>
  </>;
  return <li>{open ? <button type="button" aria-label={`Swap ${item.name}`} className={row} onClick={open}>{inside}</button> : <a href={href(item)} className={row}>{inside}</a>}</li>;
}

/** From the coat down to the shoes. */
export const coatDown = (items: Item[]) => [...items].sort((a, b) => ORDER.indexOf(slot(a)) - ORDER.indexOf(slot(b)));
/** The pieces of an outfit, from the coat down. */
export function LookPieces({ items, note, faded, open }: { items: Item[]; note: (item: Item) => ReactNode; faded?: (item: Item) => boolean; /** changes a piece; without it a tap opens its page */ open?: (item: Item) => void }) {
  return <ul className="divide-y border-t">{coatDown(items).map(item => <Piece key={item.id} item={item} faded={!!faded?.(item)} note={note(item)} open={open && (() => open(item))} />)}</ul>;
}
/** What to do with a whole outfit, and its pieces. */
export function LookBody({ look, close, gone }: { look: Look; close: () => void; /** after it was deleted */ gone?: () => void }) {
  const { s, act } = useApp();
  const [naming, setNaming] = useState(false);
  const { items, occ, saved } = look;
  const missing = notReady(items, s);
  const inBasket = missing.some(item => item.status === 'basket' || item.status === 'washing');
  const wear = async () => { if (await act('POST', '/api/wear', { ids: items.map(item => item.id), occ }, 'Wearing')) close(); };
  const remove = async () => { if (await act('DELETE', `/api/outfits/${encodeURIComponent(saved!.id)}`, undefined, 'Deleted')) gone?.(); };
  return <>
    <p className="-mt-3 text-sm text-muted-foreground">{lookState(items, s)}</p>
    <div className="grid gap-2">
      {missing.length ? inBasket && <Button asChild><a href="#laundry"><Icon k="basket" size={18} />Laundry</a></Button> : <Button onClick={wear}><Icon k="ok" />Wear today</Button>}
      <div className="flex gap-2 *:flex-1">
        {able(s, 'tryon') && <Button asChild variant="outline"><a href={tryOn(items)}><Icon k="person" size={18} />Try on</a></Button>}
        {saved ? <><Button variant="outline" onClick={() => setNaming(true)}><Icon k="edit" size={18} />Rename</Button><Button variant="outline" onClick={remove}><Icon k="trash" size={18} />Delete</Button></> : <SaveOutfit items={items} />}
      </div>
    </div>
    {naming && <NameSheet items={items} saved={saved} close={() => setNaming(false)} />}
    <LookPieces items={items} faded={item => missing.includes(item)} note={item => missing.includes(item) ? statusText(item, s.settings) : wornNote(item, s)} />
  </>;
}
export const LookPanel = ({ look, title, back, close, gone }: { look: Look; title: string; back?: { name: string; go: () => void }; close: () => void; gone?: () => void }) =>
  <Panel title={title} back={back} close={close}><LookBody look={look} close={close} gone={gone} /></Panel>;
const ORDER = ['outer', 'mid', 'top', 'full', 'bottom', 'shoes', 'extra', 'base'];
