// Measuring colours by tapping them in the photo of the face, for when the reading is off or there is no AI service.
import { useRef, useState } from 'react';
import type { Look } from '../../../shared/types.ts';
import { api } from '../lib/api.ts';
import { useLook } from '../lib/look.ts';
import { useApp } from '../lib/store.tsx';
import { able } from '../lib/words.ts';
import { Icon, Sheet, Spinner, mediaUrl } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

type Spot = [number, number]; type Part = 'skin' | 'hair' | 'eyes' | 'white'; type Spots = Partial<Record<Part, Spot>>;
const PARTS: [Part, string, string][] = [['skin', 'Skin', 'Tap your cheek'], ['hair', 'Hair', 'Tap your hair'], ['eyes', 'Eye', 'Tap the coloured ring of one eye'], ['white', 'White', 'Tap something white, if there is any']];
export function ColourPoints({ photo, close }: { photo: string; close: () => void }) {
  const { s, say } = useApp(), { look, save } = useLook(), smart = able(s, 'read'), [at, setAt] = useState<Spots>({}), [part, setPart] = useState<Part>('skin'), [got, setGot] = useState<Pick<Look, 'skin' | 'hair' | 'eyes' | 'bald'>>({}), [busy, wait] = useState(false), last = useRef(0);
  const measure = async (points?: Spots) => { const n = ++last.current; wait(true); try { const r = await api('POST', '/api/style/colours', { photo, ...(points && { points }) }); if (n !== last.current) return; setGot(r.data); if (!points) setAt(r.data.points); } catch (e) { if (n === last.current) say((e as Error).message, { bad: true }); } finally { if (n === last.current) wait(false); } };
  const tap = (e: React.MouseEvent<HTMLButtonElement>) => { const b = e.currentTarget.getBoundingClientRect(), next = { ...at, [part]: [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))] as Spot }; setAt(next); const k = PARTS.findIndex(x => x[0] === part); if (!at[part] && k < 3) setPart(PARTS[k + 1][0]); if (next.skin) measure(next); };
  return <Sheet title="Colours from photo" close={close} wide><div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_240px]">
    <button type="button" onClick={tap} className="relative block w-full max-w-md cursor-crosshair justify-self-center" aria-label={PARTS.find(p => p[0] === part)![2]}><img src={mediaUrl(photo, 960)} alt="" className="block w-full" draggable={false} />{PARTS.map(([k, name]) => at[k] && <span key={k} className="pointer-events-none absolute size-5 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]" style={{ left: at[k]![0] * 100 + '%', top: at[k]![1] * 100 + '%' }} title={name} />)}</button>
    <div className="grid gap-5"><p className="text-sm">{PARTS.find(p => p[0] === part)![2]}</p>
      <ul className="divide-y border-y">{PARTS.map(([k, name]) => <li key={k}><button type="button" aria-pressed={part === k} onClick={() => setPart(k)} className="flex h-11 w-full items-center gap-3 text-sm text-muted-foreground aria-pressed:text-foreground"><span className="size-6 rounded-full border border-foreground/15" style={{ background: k === 'white' ? at.white ? '#fff' : undefined : got[k] }} />{name}{at[k] && <Icon k="ok" size={16} />}</button></li>)}</ul>
      <div className="flex flex-wrap items-center gap-2"><Button size="sm" disabled={!got.skin || busy} onClick={async () => { const src = Object.fromEntries((['skin', 'hair', 'eyes'] as const).filter(k => got[k]).map(k => [k, 'photo'])); if (await save({ ...(got.skin && { skin: got.skin }), ...(got.hair && { hair: got.hair, bald: null }), ...(got.eyes && { eyes: got.eyes }), ...(got.bald && { bald: true }), src: { ...look.src, ...src } })) close(); }}>Save</Button>{smart && <Button variant="outline" size="sm" disabled={busy} onClick={() => measure()}>Find for me</Button>}{busy && <Spinner />}</div></div></div></Sheet>;
}
