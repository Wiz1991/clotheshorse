// What is still on its way: pictures being sent, garments being read, and pictures that need a decision first.
import type { Draft } from '../../../../shared/types.ts';
import { cap } from '../../../../shared/logic.ts';
import { Icon, Spinner } from '../kit.tsx';
import { Head } from '../Pieces.tsx';
import { Button } from '../shadcn/button.tsx';
import { Choose } from './Choose.tsx';
import { Face, FROM_ICON } from './Face.tsx';
import { SHOT, verdict } from './Guide.tsx';
import { addShot, allow, discard, retry, SHOTS, useQueue, type Garment, type ShotKind } from './queue.ts';

const odd = (g: Garment) => SHOTS.find(k => g.shots[k] && ['ask', 'failed'].includes(g.shots[k]!.state)), face = (g: Garment) => SHOTS.map(k => g.shots[k]?.url).find(Boolean);
export type Progress = ReturnType<typeof useProgress>;
export function useProgress(drafts: Draft[]) {
  const q = useQueue(), closed = q.filter(g => g.closed && !g.draft), held = closed.filter(g => g.stuck || odd(g)), going = closed.filter(g => !held.includes(g)), work = drafts.filter(d => d.state === 'working'), just = q.filter(g => g.draft && !drafts.some(d => d.id === g.draft));
  return { held, going, work, just, open: q.find(g => !g.closed && Object.keys(g.shots).length) };
}
/** One line for everything that is moving, with the pictures small beside it. */
export function InProgress({ drafts }: { drafts: Draft[] }) {
  const { going, work, just } = useProgress(drafts), n = going.length + work.length + just.length; if (!n) return null;
  const wait = going.find(g => g.error)?.error, checking = going.filter(g => SHOTS.some(k => g.shots[k]?.state === 'checking')).length, sending = going.length - checking, steps = [...new Set(work.map(d => d.step).filter(Boolean))];
  const now = [checking && `checking ${checking}`, sending && `uploading ${sending}`, work.length + just.length && (steps.length === 1 ? steps[0]!.toLowerCase() : `reading ${work.length + just.length}`)].filter(Boolean).join(', ');
  const box = 'h-14 w-11 shrink-0 overflow-hidden bg-tile';
  return <section aria-label="In progress"><Head title="In progress" note={n} />
    <div className="grid gap-3">{wait ? <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status"><Icon k="warn" size={16} />{wait}</p> : <Spinner label={cap(now)} />}
      <div className="flex flex-wrap gap-1">{[...going, ...just].map(g => face(g) && <span key={g.id} className={box}><img src={face(g)} alt="" className="size-full object-cover opacity-60" /></span>)}{work.map(d => <a key={d.id} href={'#add-review-' + encodeURIComponent(d.id)} className={box} title={d.step} aria-label={d.step ?? 'Reading'}><Face i={d.item} icon={FROM_ICON[d.from]} w={160} small /></a>)}</div></div>
  </section>;
}
/** A row of the list that waits, and the picture in it. */
export const ROW = 'flex items-center gap-3.5 py-2 pr-2', ROW_PICTURE = 'grid h-17 w-14 shrink-0 place-items-center overflow-hidden bg-tile text-neutral-400';
/** A photo that did not pass its check, or could not be sent. Nothing happens to it until someone says so. */
export function HeldRow({ g }: { g: Garment }) {
  const k = odd(g) ?? 'front', p = g.shots[k]!, broken = p.state === 'failed' || !!g.stuck;
  return <li className={ROW + ' max-sm:flex-wrap'}><span className={ROW_PICTURE + ' lg:ml-2'}>{p.url ? <img src={p.url} alt="" className="size-full object-cover" /> : <Icon k="camera" />}</span>
    <span className="min-w-0 flex-1 text-[15px] leading-snug">{SHOT[k].name} photo<span className={'block text-sm ' + (broken ? 'text-destructive' : 'text-warn')}>{broken ? p.error ?? g.error ?? 'Not sent' : verdict(p) || 'Check the photo'}</span></span>
    <span className="flex items-center gap-2 max-sm:order-last max-sm:w-full">{broken ? p.check && <Button type="button" variant="outline" className="max-sm:flex-1" onClick={() => retry(g.id)}><Icon k="refresh" size={18} />Try again</Button> : <Button type="button" variant="outline" className="max-sm:flex-1" onClick={() => allow(g.id, k as ShotKind)}>Use anyway</Button>}<Choose variant="outline" className="max-sm:flex-1" on={([f]) => addShot(k, f, g.id)}>Replace</Choose></span>
    <Button type="button" variant="ghost" size="icon" aria-label="Delete photo" title="Delete photo" onClick={() => discard(g.id)}><Icon k="close" size={18} /></Button></li>;
}
/** The one that is being photographed. */
export const OpenRow = ({ g }: { g: Garment }) => { const n = Object.keys(g.shots).length; return <li className={ROW}><span className={ROW_PICTURE + ' lg:ml-2'}><img src={face(g)} alt="" className="size-full object-cover" /></span><span className="min-w-0 flex-1 text-[15px] leading-snug">Unfinished item<span className="block text-sm text-muted-foreground">{n} {n === 1 ? 'photo' : 'photos'}</span></span><Button asChild variant="outline"><a href="#add-photos">Continue</a></Button></li>; };
export const canAllow = (held: Garment[]) => held.filter(g => !g.stuck && g.shots[odd(g)!]?.state === 'ask');
export const allowAll = (held: Garment[]) => canAllow(held).forEach(g => allow(g.id, odd(g)!));
