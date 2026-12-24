// Taking the photos. On a phone one at a time with the button under the picture; on wider screens all four next to each other, to drop files on.
import { useEffect, useState } from 'react';

import { go } from '../../lib/route.ts';
import { Icon, Sheet, Spinner, StateIcon } from '../kit.tsx';
import { Button } from '../shadcn/button.tsx';
import { Choose, FileInput, usePhone } from './Choose.tsx';
import { DeletePhoto } from './Face.tsx';
import { Guide, SHOT, verdict } from './Guide.tsx';
import { addMany, addShot, allow, current, finish, MAX, noLabel, removeShot, SHOTS, sofar, useQueue, type Garment, type Pic, type ShotKind } from './queue.ts';

type Say = (t: string, o?: { bad?: boolean }) => void; type Take = (f: File[], k?: ShotKind) => void;
/** Files that arrive several at a time: into the garment being photographed, or one garment each. */
export function useArrivals(say: Say) {
  const [ask, setAsk] = useState<File[] | null>(null);
  const each = (f: File[]) => { const left = addMany(f); if (left) say(`${MAX} at once, ${left} left out`); go('add'); };
  const fill = (f: File[]) => { const g = current(); const free = SHOTS.filter(k => !g?.shots[k]); let id = g?.id; f.slice(0, free.length).forEach((x, i) => { id = addShot(free[i], x, id); }); };
  const take = (all: File[], from?: ShotKind) => {
    const f = all.filter(x => x.type.startsWith('image/') || /\.(jpe?g|png|webp|hei[cf])$/i.test(x.name)); if (!f.length) { if (all.length) say('Only photos work here', { bad: true }); return; }
    if (f.length === 1) addShot(from ?? SHOTS.find(k => !current()?.shots[k]) ?? 'front', f[0]); else if (f.length > SHOTS.length) each(f); else setAsk(f);
  };
  const sheet = ask && <Sheet title={`${ask.length} photos`} close={() => setAsk(null)}><Peek files={ask} /><div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={() => { fill(ask); setAsk(null); if (!location.hash.startsWith('#add-photos')) go('add-photos'); }}>Same item</Button><Button type="button" onClick={() => { each(ask); setAsk(null); }}>One item each</Button></div></Sheet>;
  return { take, sheet };
}
function Peek({ files }: { files: File[] }) { const [u, set] = useState<string[]>([]); useEffect(() => { const x = files.map(f => URL.createObjectURL(f)); set(x); return () => x.forEach(URL.revokeObjectURL); }, [files]); return <div className="grid grid-cols-4 gap-2">{u.map(x => <img key={x} src={x} alt="" className="aspect-[4/5] w-full bg-tile object-cover" />)}</div>; }

/** The result of the check, in one line. */
function Verdict({ p }: { p: Pic }) {
  if (p.state === 'checking') return <Spinner label="Checking" />; const t = verdict(p), bad = p.state === 'failed' || p.state === 'ask';
  return <p className="flex items-center gap-2 text-sm" role={bad ? 'alert' : 'status'}><StateIcon k={!t ? 'ok' : bad ? 'bad' : 'warn'} />{t || 'Looks good'}</p>;
}
/** `inPanel`: it stands beside the list, so there is a title to write and less room. */
export function Shots({ say, inPanel }: { say: Say; inPanel?: boolean }) {
  const q = useQueue(), g = current(q), phone = usePhone(), { take, sheet } = useArrivals(say), no = sofar() + 1, any = !!g && Object.keys(g.shots).length > 0;
  const done = () => { if (g) finish(g.id); go('add'); };
  return <>
    <header className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3"><h2 className={'flex items-baseline gap-2 text-lg font-medium' + (inPanel || no > 1 ? '' : ' sr-only')}>{no > 1 ? `Item ${no}` : 'Photos'}</h2>
      <div className="flex gap-2">{!phone && !any && <Choose many variant="outline" on={take}>Several items</Choose>}{(any || no > 1) && <Button type="button" variant="outline" onClick={done}>Done</Button>}{!phone && any && <Button type="button" onClick={() => { finish(g!.id); scrollTo({ top: 0 }); }}>Next item</Button>}</div></header>
    {g?.error && <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground" role="status"><Icon k="warn" size={16} />{g.error}</p>}
    {phone ? <OneByOne g={g} take={take} /> : <AllFour g={g} take={take} inPanel={inPanel} />}
    {sheet}
  </>;
}
const bad = (p?: Pic) => !!p && (p.state === 'ask' || p.state === 'failed');

function OneByOne({ g, take }: { g?: Garment; take: Take }) {
  const [sel, setSel] = useState<ShotKind | null>(null), s = g?.shots ?? {}, trouble = SHOTS.find(k => bad(s[k]) || s[k]?.state === 'checking');
  const next = (['front', 'texture', 'label'] as ShotKind[]).find(k => !s[k] && !(k === 'label' && g?.noLabel)), done = !next && !trouble && !sel, k = sel ?? trouble ?? next ?? 'front', p = s[k], taken = SHOTS.filter(x => s[x]).length;
  useEffect(() => setSel(null), [g?.id]);
  const shoot = (f: File[]) => { setSel(null); f.length > 1 ? take(f, k) : addShot(k, f[0]); }, another = (f: File[]) => { if (g) finish(g.id); setSel(null); f.length > 1 ? take(f) : addShot('front', f[0]); };
  const cam = <Icon k="camera" size={18} />, library = (on: (f: File[]) => void, many?: boolean) => <Choose variant="outline" many={many} on={on}>Library</Choose>;
  return <div className="grid gap-4">
    <div className="relative h-[calc(100dvh-29rem)] max-h-[44dvh] min-h-48 overflow-hidden bg-tile">{p?.url ? <img src={p.url} alt={`${SHOT[k].name} photo`} className="absolute inset-0 size-full object-contain" /> : <span className="absolute inset-0 grid place-items-center"><Guide k={k} className="size-36" /></span>}
      {p && !done && <DeletePhoto label={`Delete ${SHOT[k].name.toLowerCase()} photo`} on={() => { removeShot(g!.id, k); setSel(null); }} />}</div>
    <div className="flex min-h-6 items-center">{done ? <p className="flex items-center gap-2 text-sm" role="status"><StateIcon k="ok" />{taken} {taken === 1 ? 'photo' : 'photos'}</p> : p ? <Verdict p={p} /> : <p className="text-sm">{SHOT[k].name}<span className="ml-2 text-muted-foreground">{SHOT[k].tip}</span></p>}</div>
    <div className="flex flex-wrap gap-2">
      {done ? <><Choose camera on={another}>{cam}Next item</Choose>{library(another, true)}</>
        : bad(p) ? <><Choose camera on={shoot}>{cam}Retake</Choose>{p!.state === 'ask' && <Button type="button" variant="outline" onClick={() => { allow(g!.id, k); setSel(null); }}>Use anyway</Button>}{library(shoot)}</>
        : p ? <><Choose camera variant="outline" on={shoot}>{cam}Retake</Choose>{library(shoot)}</>
        : <><Choose camera on={shoot}>{cam}Take photo</Choose>{library(shoot, !g)}{k === 'label' && g && !g.noLabel ? <Button type="button" variant="ghost" onClick={() => { noLabel(g.id); setSel(null); }}>No label</Button> : g?.shots.front && !sel && <Choose camera variant="ghost" on={another}>Next item</Choose>}</>}
    </div>
    <div className="flex gap-2" role="group" aria-label="Angles">{SHOTS.map(x => { const y = s[x], on = x === k && !done; return <button type="button" key={x} aria-pressed={on} aria-label={`${SHOT[x].name}${y ? bad(y) ? `, ${verdict(y)}` : y.state === 'checking' ? ', checking' : ', done' : x === 'label' && g?.noLabel ? ', none' : ''}`} onClick={() => setSel(x)} className="group w-16 text-center text-xs text-muted-foreground aria-pressed:text-foreground">
      <span className="relative mb-1 grid h-20 place-items-center overflow-hidden bg-tile group-aria-pressed:outline group-aria-pressed:outline-foreground">{y?.url ? <img src={y.url} alt="" className="size-full object-cover" /> : <Guide k={x} className={'size-12' + (x === 'label' && g?.noLabel ? ' opacity-30' : '')} />}{y && y.state !== 'checking' && <span className={'absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-white ' + (bad(y) ? 'text-amber-700' : 'text-green-700')}><Icon k={bad(y) ? 'warn' : 'ok'} size={13} /></span>}</span>{SHOT[x].name}</button>; })}</div>
  </div>;
}
function AllFour({ g, take, inPanel }: { g?: Garment; take: Take; inPanel?: boolean }) {
  const s = g?.shots ?? {}, any = Object.keys(s).length > 0, [over, setOver] = useState<ShotKind | null>(null);
  return <div className={'grid grid-cols-2 gap-x-2 gap-y-7' + (inPanel ? '' : ' md:grid-cols-4')}>{SHOTS.map(k => { const p = s[k], name = SHOT[k].name; return <section key={k} aria-label={name} onDragOver={e => { e.preventDefault(); setOver(k); }} onDragLeave={() => setOver(null)} onDrop={e => { e.preventDefault(); e.stopPropagation(); setOver(null); take([...e.dataTransfer.files], k); }}>
    <div className="relative mb-2.5"><label className={'relative block aspect-[4/5] cursor-pointer overflow-hidden bg-tile has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring' + (over === k ? ' outline-2 outline-foreground' : '')}>{p?.url ? <img src={p.url} alt="" className="absolute inset-0 size-full object-contain" /> : <span className="absolute inset-0 grid place-items-center"><Guide k={k} className="size-32" /></span>}{!p && <span className="absolute bottom-2 left-2 flex items-center gap-1 bg-white px-2 py-1 text-xs font-normal text-neutral-900"><Icon k="plus" size={14} />Add</span>}<FileInput many={k === 'front' && !any} on={f => take(f, k)} label={`${p ? 'Replace' : 'Add'} ${name.toLowerCase()} photo`} /></label>
      {p && <DeletePhoto label={`Delete ${name.toLowerCase()} photo`} on={() => removeShot(g!.id, k)} />}</div>
    <h2 className="text-sm font-normal">{name}</h2>{p ? <div className="mt-1 grid justify-items-start gap-2"><Verdict p={p} />{p.state === 'ask' && <Button type="button" variant="outline" size="sm" onClick={() => allow(g!.id, k)}>Use anyway</Button>}</div> : <p className="text-[13px] text-muted-foreground">{SHOT[k].tip}</p>}
  </section>; })}</div>;
}
