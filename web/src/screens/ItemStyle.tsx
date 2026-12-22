// Every way to wear one piece, for each style it belongs to. Only to look at: what is worn or planned is decided elsewhere.
import { useDeferredValue, useMemo } from 'react';
import type { Item, Occasion, Slot, State } from '../../../shared/types.ts';
import { OCC, ctxOf, kindOf, outfitName, outfits, slot, stylesOf, type Outfit, type Scored } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { Collage } from '../ui/kit.tsx';
import { Head } from '../ui/Pieces.tsx';

/** Up to `n` outfits for one style that really differ: next to this piece, at most one other is the same. The weather outside does not matter here, and a coat is only shown with a coat. */
function ways(s: State, i: Item, occ: Occasion, n = 4): Scored[] {
  const k = slot(i), ctx = { ...ctxOf(s, occ), temp: k === 'outer' ? 8 : ['shorts', 'sandal'].includes(i.type) ? 24 : 16, rain: false, log: undefined }, items = s.items.filter(x => x.status !== 'away'), out: Scored[] = [];
  const same = (a: Outfit, b: Outfit) => (['mid', 'top', 'full', 'bottom', 'shoes'] as Slot[]).filter(x => x !== k && a[x] && a[x] === b[x]).length;
  for (const most of [1, 2]) while (out.length < n) { const [x] = outfits(items, ctx, { n: 1, lock: { ...(k !== 'outer' && { outer: null }), ...(k !== 'extra' && { extra: null }), [k]: i }, ban: o => out.some(b => same(o, b.o) > (o.full ? 0 : most)) }); if (!x || out.length > 1 && most > 1) break; out.push(x); }
  return out;
}
export function StyleIt({ i }: { i: Item }) {
  const { s } = useApp(), ready = useDeferredValue(true, false);
  const rows = useMemo(() => !ready ? null : stylesOf(i).flatMap(occ => { const l = ways(s, i, occ); return l.length ? [{ occ, l }] : []; }), [s.items, s.settings, i, ready]);
  if (rows && !rows.length) return null;
  return <section id="style" aria-label="Outfits"><Head title="Outfits" />
    <div className="grid gap-8">{rows?.map(({ occ, l }) => <div key={occ}><h3 className="mb-2 text-sm">{OCC[occ].label}</h3>
      <ul tabIndex={0} className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0" aria-label={`${OCC[occ].label} with the ${kindOf(i)}`}>{l.map(x => <li key={x.ids.join()} className="w-[44%] shrink-0 snap-start sm:w-auto"><div className="relative aspect-square overflow-hidden bg-tile" role="img" aria-label={outfitName(x.o)} title={outfitName(x.o)}><Collage o={x.o} w={320} /></div></li>)}</ul></div>)}</div>
  </section>;
}
