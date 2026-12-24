// The outfits somebody saved. A tap shows one in the second column.
import { useState } from 'react';
import { outfitOf, pieces } from '../../../shared/logic.ts';
import type { SavedOutfit } from '../../../shared/types.ts';
import { lookState, notReady, styleOf } from '../lib/looks.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { Collage, Empty, Icon, Pic } from '../ui/kit.tsx';
import { LookPanel } from '../ui/LookPanel.tsx';
import { SIDE } from '../ui/Panel.tsx';
import { Button } from '../ui/shadcn/button.tsx';

export function Outfits() {
  const { s, byId } = useApp();
  const wide = useWide();
  const [open, setOpen] = useState('');
  const itemsOf = (outfit: SavedOutfit) => outfit.ids.flatMap(id => byId(id) ?? []);
  const shown = s.outfits.find(outfit => outfit.id === open) ?? (wide ? s.outfits[0] : undefined);
  if (!s.outfits.length) return <Empty title="No saved outfits"><Button asChild><a href="#today"><Icon k="today" />Today</a></Button></Empty>;
  const items = shown && itemsOf(shown);
  return <>
    {wide ? <ul className="mt-4 grid grid-cols-2 gap-x-2 gap-y-6 xl:grid-cols-3">{s.outfits.map(outfit => <li key={outfit.id}><button type="button" aria-pressed={outfit === shown} onClick={() => setOpen(outfit.id)} className="group w-full text-left">
      <span aria-hidden="true" className="relative mb-2.5 block aspect-square bg-tile outline-offset-2 outline-foreground group-aria-pressed:outline-2"><Collage o={outfitOf(itemsOf(outfit))} w={320} /></span>
      <span className="block truncate text-[15px]">{outfit.name}</span><span className="block truncate text-sm text-muted-foreground">{lookState(itemsOf(outfit), s)}</span></button></li>)}</ul>
      : <ul className="divide-y">{s.outfits.map(outfit => { const own = pieces(outfitOf(itemsOf(outfit))), off = notReady(own, s); return <li key={outfit.id}><button type="button" onClick={() => setOpen(outfit.id)} className="w-full py-4 text-left">
        <span className="mb-2 flex items-baseline justify-between gap-3"><span className="truncate text-[15px] font-medium">{outfit.name}</span><span className="shrink-0 text-[13px] text-muted-foreground">{lookState(own, s)}</span></span>
        <span className="grid grid-cols-5 gap-1 sm:grid-cols-8">{own.slice(0, 5).map(item => <span key={item.id} className="block aspect-[5/6] bg-tile p-1"><Pic item={item} w={240} alt="" className={'size-full object-contain [&.photo]:object-cover' + (off.includes(item) ? ' opacity-40' : '')} /></span>)}</span></button></li>; })}</ul>}
    {shown && items && <div className={wide ? SIDE : ''}><LookPanel key={shown.id} look={{ items, occ: styleOf(items), saved: shown }} title={shown.name} close={() => setOpen('')} gone={() => setOpen('')} /></div>}
  </>;
}
