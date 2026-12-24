// One piece in the second column: what it is, what to do with it now, and what it goes with. Its whole page is behind Details.
import { useDeferredValue, useMemo, useState } from 'react';
import { after, dryClean, OCC, outfitOf, pieces, slot, where } from '../../../shared/logic.ts';
import type { Item, Occasion } from '../../../shared/types.ts';
import { goesWith, matchLabel, type Match } from '../../../shared/goes-with.ts';
import { wornText, type Look } from '../lib/looks.ts';
import { tryOn } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { able, careShort, statusText } from '../lib/words.ts';
import { washes } from '../../../shared/washing.ts';
import { Icon, Pic } from './kit.tsx';
import { LookPanel } from './LookPanel.tsx';
import { Panel } from './Panel.tsx';
import { href, ToLaundry } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';
import { startLoad } from './suggest.ts';

/** The outfit of today that has it on. */
function useWorn(item: Item) {
  const { s } = useApp();
  const outing = s.day.findLast(o => o.ids.includes(item.id));
  return outing && !outing.did[item.id] ? outing : undefined;
}
/** The one or two things to do with it as it is now. */
export function PieceActions({ item }: { item: Item }) {
  const { s, act, byId } = useApp();
  const worn = useWorn(item);
  const state = where(item, s.now, s.settings).k;
  const ids = [item.id];
  // on top of what is on now, in the place of whatever filled that part of the body
  const wear = () => {
    const now = s.wearing;
    if (!now && !['outer', 'shoes', 'extra'].includes(slot(item))) return act('POST', '/api/home', { add: item.id }, 'Wearing');
    const on = now?.ids.flatMap(id => byId(id) ?? []) ?? [];
    const outfit = { ...outfitOf(on), [slot(item)]: item };
    return act('POST', '/api/wear', { ids: pieces(outfit).map(x => x.id), occ: now?.occ ?? ('casual' as Occasion), change: !!now, ...(now?.planId && { planId: now.planId }) }, 'Wearing');
  };
  const toLaundry = () => act('POST', '/api/piece', { id: item.id, to: 'basket' }, 'In laundry');
  const buttons = () => {
    if (worn) return worn.home && <ToLaundry i={item} outing={worn.id} size="default" />;
    if (state === 'basket') return <>
      <Button onClick={() => startLoad(act, washes([item], s.machine, s.settings)[0])}><Icon k={dryClean(item) ? 'ok' : 'washing'} />{dryClean(item) ? 'Dropped off' : 'Start wash'}</Button>
      <Button variant="outline" onClick={() => act('POST', '/api/laundry/basket', { ids, on: false }, 'Removed')}>Remove</Button></>;
    if (state === 'washing' || state === 'drying') return <Button onClick={() => act('POST', '/api/laundry/dry', { ids }, 'Clean')}><Icon k="clean" />Clean</Button>;
    if (state === 'away') return <Button onClick={() => act('PATCH', `/api/items/${item.id}`, { status: 'ready' }, 'Back')}>Back</Button>;
    return <><Button onClick={wear}><Icon k="ok" />Wear today</Button>{after(item) !== 'wardrobe' && <Button variant="outline" onClick={toLaundry}><Icon k="basket" size={18} />Laundry</Button>}</>;
  };
  return <div role="group" aria-label="Actions" className="grid gap-2">
    <div className="flex gap-2 *:flex-1 empty:hidden">{buttons()}</div>
    {able(s, 'tryon') && slot(item) !== 'base' && <Button asChild variant="outline"><a href={tryOn([item])}><Icon k="person" size={18} />Try on</a></Button>}
  </div>;
}
export function PieceFacts({ item }: { item: Item }) {
  const { s } = useApp();
  const state = useWorn(item) ? 'Wearing' : statusText(item, s.settings);
  return <div className="text-sm [&_p]:min-h-6">
    <p>{[item.brand || item.colour, item.size].filter(Boolean).join(', ')}</p>
    <p>{careShort(item)}</p>
    <p className="text-muted-foreground">{wornText(item)}</p>
    {state && !['Clean', 'Worn'].includes(state) && <p>{state}</p>}
  </div>;
}
const Row = ({ match, open }: { match: Match; open: (look: Look) => void }) => {
  const items = pieces(match.outfit);
  const isOff = (item: Item) => match.inLaundry.includes(item.id);
  return <li><button type="button" aria-label={matchLabel(match)} onClick={() => open({ items, occ: match.style })} className="group flex min-h-16 w-full items-center justify-between gap-3 py-1 text-left">
    <span className="text-[13px] leading-[18px]">
      <span className="block text-sm group-hover:underline underline-offset-4">{OCC[match.style].label}</span>
      <span className="block text-muted-foreground">{match.timesWorn ? `Worn ${match.timesWorn}×` : 'New'}</span>
      {match.inLaundry.length > 0 && <span className="block text-muted-foreground">{match.inLaundry.length} in laundry</span>}
    </span>
    <span className="flex shrink-0 gap-1">{items.slice(0, 5).map(item => <span key={item.id} className="block h-13 w-10 bg-tile p-0.5 lg:w-11"><Pic item={item} w={160} alt="" className={'size-full object-contain [&.photo]:object-cover' + (isOff(item) ? ' opacity-40' : '')} /></span>)}</span>
  </button></li>;
};
/** Up to four outfits, really worn ones first. A tap opens the outfit. */
export function GoesWith({ item, open }: { item: Item; open: (look: Look) => void }) {
  const { s } = useApp();
  // the outfits take a moment to work out, so the piece itself is drawn first
  const ready = useDeferredValue(true, false);
  const matches = useMemo(() => (ready ? goesWith(s, item) : []), [s.items, s.log, s.settings, item, ready]);
  if (!matches.length) return null;
  return <section aria-label="Goes with" className="border-t pt-4"><h2 className="mb-1 text-sm font-medium">Goes with</h2><ul>{matches.map(match => <Row key={match.ids.join()} match={match} open={open} />)}</ul></section>;
}
/** `page`: beside the whole page of the piece, which has the pictures already. */
export function PiecePanel({ item, close, page }: { item: Item; close: () => void; page?: boolean }) {
  const wide = useWide();
  const [look, setLook] = useState<Look | null>(null);
  if (look) return <LookPanel look={look} title={OCC[look.occ].label} back={{ name: item.name, go: () => setLook(null) }} close={close} />;
  const details = <a href={href(item)} className="hit inline-flex shrink-0 items-center gap-1 text-sm no-underline underline-offset-4 hover:underline">Details<Icon k="next" size={16} /></a>;
  const picture = <a href={href(item)} tabIndex={-1} aria-hidden="true" className="block bg-tile p-3 [&:has(.photo)]:p-0"><Pic item={item} w={960} alt="" eager className="size-full object-contain [&.photo]:object-cover" /></a>;
  return <Panel title={item.name} link={page ? undefined : details} heading={page ? 'h1' : 'h2'} close={close}>
    {wide ? <>{!page && <div className="h-[300px] *:size-full">{picture}</div>}<PieceFacts item={item} /></>
      : <div className="grid grid-cols-[132px_minmax(0,1fr)] gap-4"><div className="h-40 *:size-full">{picture}</div><div className="grid content-start gap-2"><PieceFacts item={item} />{details}</div></div>}
    <PieceActions key={item.id} item={item} />
    <GoesWith item={item} open={setLook} />
  </Panel>;
}
