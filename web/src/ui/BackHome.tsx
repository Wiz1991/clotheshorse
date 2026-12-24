// Coming home: every piece that was worn is already sorted by its kind, so usually one tap on Done is all. The same sheet puts away an outfit that was changed for another one outside.
import { useState } from 'react';
import type { Item, Outing } from '../../../shared/types.ts';
import { OCC, after, wday } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { Icon, Pic, Seg, Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

type To = 'worn' | 'basket';
/** What of an outfit still has to be put away. A piece that went straight into the next outfit is handled there. */
export function toPutAway(o: Outing, day: Outing[]): string[] { const later = new Set(day.filter(x => x.at > o.at && wday(x.at) === wday(o.at)).flatMap(x => x.ids)); return o.ids.filter(x => !o.did[x] && !later.has(x)); }
/** Where each piece goes. Nothing is sent before Done, and only what the person changed is named: the rest follows the rule of the piece, and the app learns from the difference. */
export function useSorting(o: Outing, done: () => void) {
  const { s, act, byId } = useApp(), [told, set] = useState<Record<string, To>>({}), [feel, setFeel] = useState<'' | 'cold' | 'warm'>(''), [busy, wait] = useState(false), usual = (i: Item): To => after(i) === 'laundry' ? 'basket' : 'worn';
  return { items: toPutAway(o, s.day).map(byId).filter((i): i is Item => !!i), to: (i: Item) => told[i.id] ?? usual(i), feel, busy, setFeel: (v: 'cold' | 'warm') => setFeel(feel === v ? '' : v),
    choose: (i: Item, v: To) => set(({ [i.id]: _, ...rest }) => v === usual(i) ? rest : { ...rest, [i.id]: v }),
    save: async () => { wait(true); if (await act('POST', '/api/return', { outing: o.id, to: told, ...(feel && { feel }) }, o.end ? 'Put away' : 'At home')) done(); else wait(false); } };
}
export function BackHome({ o, close, done }: { o: Outing; close: () => void; /** after it was saved */ done?: () => void }) {
  const { items, to, choose, feel, setFeel, busy, save } = useSorting(o, () => { close(); done?.(); }), hang = items.filter(i => after(i) === 'wardrobe' && to(i) === 'worn'), rows = items.filter(i => !hang.includes(i));
  const pic = 'block h-14 w-11 shrink-0 bg-tile p-0.5', text = 'min-w-0 flex-1 text-[15px]', img = (i: Item) => <Pic item={i} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" />;
  return <Sheet title={o.end ? OCC[o.occ].label : 'Back home'} close={close}>
    <ul className="divide-y border-y">
      {rows.map(i => <li key={i.id} className="flex items-center gap-3 py-2"><span className={pic}>{img(i)}</span><span className={text}>{i.name}</span><Seg label={i.name} value={to(i)} set={v => choose(i, v)} options={[['worn', 'Keep'], ['basket', 'Laundry']]} /></li>)}
      {hang.length > 0 && <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2"><span className={text}>Back on the hanger</span><span className="flex gap-1">{hang.map(i => <button type="button" key={i.id} className={pic + ' hover:opacity-70'} aria-label={`${i.name}: laundry`} title={i.name} onClick={() => choose(i, 'basket')}>{img(i)}</button>)}</span></li>}
    </ul>
    <Seg label="Weather" value={feel} set={setFeel} options={[['cold', 'Too cold'], ['warm', 'Too warm']]} />
    <Button disabled={busy} className="w-full" onClick={save}><Icon k="ok" />Done</Button>
  </Sheet>;
}
