// Clothes on the person, made from their own photo. First what goes on, then the picture with the fit beside it. The fit is worked out from sizes and never read from the picture, because pictures flatter.
import { useEffect, useState, type ReactNode } from 'react';
import { answer, ctxOf, pieces, slot } from '../../../shared/logic.ts';
import type { Item, Slot, State, TryOn } from '../../../shared/types.ts';
import { fitNote } from '../lib/fitnote.ts';
import { go } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { able, cap } from '../lib/words.ts';
import { TopBar } from '../ui/Bar.tsx';
import { asOutfit, byIds, nameOf, ownTryOns, TriedOn } from '../ui/TriedOn.tsx';
import { BodyPhotos, latestShot, SHOT_NAMES } from '../ui/BodyPhotos.tsx';
import { useConfirm, useWhere } from '../ui/Confirm.tsx';
import { Mark } from '../ui/FitReport.tsx';
import { Empty, Icon, mediaUrl, Pic, Seg, Spinner, StateIcon } from '../ui/kit.tsx';
import { coatDown } from '../ui/LookPanel.tsx';
import { COLUMNS, SIDE } from '../ui/Panel.tsx';
import { PiecePicker } from '../ui/PiecePicker.tsx';
import { Page } from '../ui/Pieces.tsx';
import { Button } from '../ui/shadcn/button.tsx';

const VIEWS = ['front', 'threequarter', 'side', 'back'] as const;
type View = (typeof VIEWS)[number];
/** A drawing is not enough to try something on. */
const hasPhoto = (item: Item) => !!(item.photos?.cut || item.photos?.shop || item.photos?.flat || item.photos?.front);
/** What is worn, or what would be for today. */
function clothesOfToday(state: State): string[] {
  if (state.wearing) return state.wearing.ids;
  const first = answer(state.items, ctxOf(state, 'casual')).ready[0];
  return first ? pieces(first.o).map(item => item.id) : [];
}

/** `id`: the pieces to start with. `part`: a picture that was made before. */
export function TryOnScreen({ id, part }: { id: string; part: string }) {
  const { s, act } = useApp();
  const wide = useWide();
  const { first, sheet } = useConfirm();
  const [ids, setIds] = useState(() => id ? id.split(',') : clothesOfToday(s));
  const [chosen, choose] = useState(part);
  const [picking, setPicking] = useState<Slot | true | null>(null);
  const [isSending, setSending] = useState(false);
  const tried = s.tryons.find(one => one.id === chosen);
  const items = coatDown(byIds(s, tried ? tried.ids : ids).filter(item => slot(item) !== 'base'));
  const run = async (pieceIds: string[], photo?: string) => {
    setSending(true);
    const done = await act('POST', '/api/tryon', { ids: pieceIds, ...(photo && { photo }) });
    setSending(false);
    if (done) choose((done.data as TryOn).id);
  };
  useEffect(() => { scrollTo(0, 0); }, [chosen]);
  const back = () => { if (tried && !part) choose(''); else if (history.length > 1) history.back(); else go('today'); };
  const bar = <><Button variant="ghost" size="icon" className="-ml-3 shrink-0" aria-label="Back" title="Back" onClick={back}><Icon k="back" /></Button><h1 className="truncate text-base font-medium lg:text-lg">{items.length ? nameOf(items) : 'Try on'}</h1></>;
  const earlier = <Earlier chosen={chosen} choose={choose} />;

  return <Page><div className={wide ? COLUMNS : 'grid gap-5'}>
    {wide ? <div className="mb-3 flex min-h-11 items-center">{bar}</div> : <TopBar alone>{bar}</TopBar>}
    <div className="min-w-0">{tried ? <div className="grid items-start gap-6 sm:grid-cols-2 lg:gap-8"><Picture tried={tried} name={nameOf(items)} /><div className="max-sm:order-2"><Fit items={items} tried={tried} /></div>{!wide && <div className="max-sm:order-1 sm:col-span-2"><Actions tried={tried} items={items} again={() => first(() => run(tried.ids, tried.photo))} gone={() => choose('')} isSending={isSending} /></div>}</div>
      : items.length ? <><h2 className="sr-only">Clothes</h2><Clothes items={items} wide={wide} open={item => setPicking(item ? slot(item) : true)} /></> : <Empty title="Choose clothes"><Button onClick={() => setPicking(true)}><Icon k="wardrobe" />Choose</Button></Empty>}</div>
    <section aria-label="Try on" className={wide ? SIDE + ' grid gap-8 pt-14' : 'grid gap-8'}>
      {tried ? wide && <Actions tried={tried} items={items} again={() => first(() => run(tried.ids, tried.photo))} gone={() => choose('')} isSending={isSending} />
        : <Send items={items} isSending={isSending} send={photo => first(() => run(items.filter(hasPhoto).map(item => item.id), photo))} />}
      {earlier}
    </section></div>
    {sheet}
    {picking && <PiecePicker title="Clothes" start={asOutfit(items)} first={picking === true ? undefined : picking} ctx={ctxOf(s, 'casual')} avail={() => ({ k: 'yes' })} save={async next => { setIds(next); return true; }} close={() => setPicking(null)} />}
  </Page>;
}

/* ---------- before ---------- */
/** Large pictures on a laptop, a list on a phone. A tap changes the piece. */
function Clothes({ items, wide, open }: { items: Item[]; wide: boolean; open: (item?: Item) => void }) {
  const { s } = useApp();
  const noteOf = (item: Item) => hasPhoto(item) ? fitNote(item, s).text : 'No photo, left out';
  if (!wide) return <ul className="divide-y border-b">{items.map(item => <li key={item.id}><button type="button" aria-label={`Swap ${item.name}`} onClick={() => open(item)} className="flex min-h-[67px] w-full items-center gap-3 py-1.5 text-left">
    <span className="block h-[54px] w-11 shrink-0 bg-tile p-0.5"><Pic item={item} w={160} alt="" className={'size-full object-contain [&.photo]:object-cover' + (hasPhoto(item) ? '' : ' opacity-40')} /></span><span className="min-w-0 flex-1"><span className="block truncate text-[15px]">{item.name}</span><span className="block text-[13px] text-muted-foreground">{noteOf(item)}</span></span><span className="text-sm text-muted-foreground">Swap</span></button></li>)}
    <li><button type="button" onClick={() => open()} className="flex min-h-12 w-full items-center gap-2 text-left text-[15px]"><Icon k="plus" size={18} />Add piece</button></li></ul>;
  return <ul className="grid grid-cols-3 gap-x-2 gap-y-5">{items.map(item => <li key={item.id}><button type="button" aria-label={`Swap ${item.name}`} onClick={() => open(item)} className="group block w-full text-left">
    <span className="mb-2 block aspect-square bg-tile p-[6%]"><Pic item={item} w={640} alt="" className={'size-full object-contain [&.photo]:object-cover' + (hasPhoto(item) ? '' : ' opacity-40')} /></span><span className="block truncate text-sm underline-offset-4 group-hover:underline">{item.name}</span><span className="block text-[13px] text-muted-foreground">{noteOf(item)}</span></button></li>)}
    <li><button type="button" onClick={() => open()} className="grid aspect-square w-full place-content-center justify-items-center gap-2 border border-dashed text-sm text-muted-foreground hover:text-foreground"><Icon k="plus" />Add piece</button></li></ul>;
}
/** From which photo, the button, and before anything is sent: to whom. */
function Send({ items, isSending, send }: { items: Item[]; isSending: boolean; send: (photo: string) => void }) {
  const { s } = useApp();
  const [view, setView] = useState<View>('front');
  const service = useWhere(true)?.tryon;
  const views = VIEWS.filter(kind => latestShot(s.bodyPhotos, kind));
  const seen = views.includes(view) ? view : views[0];
  const photo = seen && latestShot(s.bodyPhotos, seen);
  const usable = items.filter(hasPhoto).length;
  if (!able(s, 'tryon')) return null;
  return <div className="grid gap-3">
    {!photo && <section aria-label="Your photo"><h2 className="mb-2 font-medium">Your photo</h2><BodyPhotos kinds={['front', 'threequarter']} className="grid-cols-2 max-w-64" /></section>}
    {views.length > 1 && <div className="grid gap-1.5"><p className="text-sm text-muted-foreground">Seen from</p><Seg label="Seen from" value={seen} set={setView} options={views.map(kind => [kind, SHOT_NAMES[kind]])} /></div>}
    <Button className="h-12 text-base lg:h-11 lg:text-[15px]" disabled={!photo || !usable || isSending} onClick={() => send(photo!.id)}>{isSending ? <Spinner label="Sending" /> : <><Icon k="person" size={18} />Try on</>}</Button>
    <p className="text-[13px] text-muted-foreground">{!photo ? 'Add a front photo first' : items.length && !usable ? 'These clothes have no photo yet' : `Sends your photo${latestShot(s.bodyPhotos, 'face') ? ' and face' : ''}${service ? ` to ${service}` : ''}. About 1 minute`}</p>
  </div>;
}

/* ---------- the picture ---------- */
function Picture({ tried, name }: { tried: TryOn; name: string }) {
  const frame = 'relative aspect-[2/3] w-full overflow-hidden ';
  if (tried.state === 'ready' && tried.media) return <figure className={frame + 'bg-tile'}><img src={mediaUrl(tried.media, 1100)} alt={`${name} on you, made by AI`} className="absolute inset-0 size-full object-contain" /><figcaption className="absolute top-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white">AI picture</figcaption></figure>;
  const message = (title: ReactNode, text: string) => <div className={frame + 'grid place-content-center justify-items-center gap-1 bg-card p-6 text-center'}>{title}<p className="text-sm text-muted-foreground">{text}</p></div>;
  if (tried.state === 'working') return message(<><Spinner /><p className="mt-3 text-[15px]" role="status">{tried.step || 'Making the picture'}</p></>, 'About 1 minute. You can leave.');
  return message(<><Icon k="warn" /><p className="mt-2 text-[15px] font-medium" role="alert">No picture this time</p></>, tried.error?.replace(/\.$/, '') ?? 'Try again');
}
function Fit({ items, tried }: { items: Item[]; tried: TryOn }) {
  const { s } = useApp();
  const changed = tried.checks?.filter(check => !check.ok) ?? [];
  return <><h2 className="mb-2 font-medium">Fit</h2>
    <ul className="divide-y border-y" aria-label="Fit">{items.map(item => { const note = fitNote(item, s); return <li key={item.id}><a href={`#item-${encodeURIComponent(item.id)}/fit`} className="flex min-h-[67px] items-center gap-3 py-1.5 no-underline"><span className="block h-[54px] w-11 shrink-0 bg-tile p-0.5"><Pic item={item} w={160} alt="" className="size-full object-contain [&.photo]:object-cover" /></span><span className="min-w-0"><span className="block truncate text-[15px]">{item.name}</span><span className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Mark k={note.k} />{note.text}</span></span></a></li>; })}</ul>
    {changed.length > 0 && <ul className="mt-3 grid gap-1 text-[13px]" aria-label="Changed in the picture">{changed.map(check => <li key={check.name} className="flex items-start gap-2 [&>svg]:mt-0.5"><StateIcon k="warn" />{cap((check.note || check.name).replace(/\.$/, ''))}</li>)}</ul>}
    {tried.state === 'ready' && <p className="mt-3 text-[13px] text-muted-foreground">Worked out from sizes. The picture only shows the style.</p>}</>;
}
function Actions({ tried, items, again, gone, isSending }: { tried: TryOn; items: Item[]; again: () => void; gone: () => void; isSending: boolean }) {
  const { s, act } = useApp();
  const isReady = tried.state === 'ready';
  const wear = async () => { if (await act('POST', '/api/wear', { ids: items.map(item => item.id), occ: s.wearing?.occ ?? 'casual' }, 'Wearing')) go('today'); };
  const remove = async () => { if (await act('DELETE', `/api/tryon/${tried.id}`, undefined, 'Deleted')) gone(); };
  if (tried.state === 'working') return null;
  return <div className="grid grid-cols-2 gap-2">
    {isReady && <Button variant={tried.keep ? 'default' : 'outline'} aria-pressed={!!tried.keep} onClick={() => act('PATCH', `/api/tryon/${tried.id}`, { keep: !tried.keep }, tried.keep ? 'Removed' : 'Kept')}><Icon k={tried.keep ? 'ok' : 'heart'} size={18} />{tried.keep ? 'Kept' : 'Keep'}</Button>}
    {isReady && <Button variant="outline" disabled={items.length < 2 && !s.wearing} onClick={wear}><Icon k="ok" size={18} />Wear this</Button>}
    {able(s, 'tryon') && <Button variant={isReady ? 'outline' : 'default'} disabled={isSending} onClick={again}><Icon k="refresh" size={18} />Try again</Button>}
    <Button variant="outline" onClick={remove}><Icon k="trash" size={18} />Delete</Button>
  </div>;
}
function Earlier({ chosen, choose }: { chosen: string; choose: (id: string) => void }) {
  const { s } = useApp();
  const all = ownTryOns(s);
  if (!all.length || all.length === 1 && all[0].id === chosen) return null;
  return <section aria-label="Earlier"><h2 className="mb-2 font-medium">Earlier</h2><ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{all.map(tried => <li key={tried.id} className="min-w-0"><button type="button" aria-pressed={tried.id === chosen} className="block w-full text-left" onClick={() => choose(tried.id)}><TriedOn tried={tried} isChosen={tried.id === chosen} className="aspect-[2/3]" /></button></li>)}</ul></section>;
}
