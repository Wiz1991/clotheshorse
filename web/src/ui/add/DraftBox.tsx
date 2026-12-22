// Something that is not in the wardrobe yet, as a product box. Same shape as Box in ui/Pieces.tsx, which only takes finished items.
import type { ReactNode } from 'react';
import type { Draft, Item } from '../../../../shared/types.ts';
import { drawing, Icon, mediaUrl, type IconName } from '../kit.tsx';
import { autoName, doubts, toCheck, twin, type D } from './drafts.ts';

export const FROM_ICON: Record<Draft['from'], IconName> = { photos: 'camera', code: 'code', link: 'link', mail: 'mail', receipt: 'receipt' };
/** Which picture stands for it: `fill` for photos, the others float on the tile. */
export function face(i: Partial<Item>, w = 480): { src: string; fill: boolean } | null {
  const p = i.photos ?? {}, own = p.front ?? p.back, id = p.shown === 'front' && own ? own : p.shown === 'shop' && p.shop ? p.shop : p.flat ?? p.cut ?? p.shop ?? own ?? p.texture ?? p.label;
  return id ? { src: mediaUrl(id, w), fill: id !== p.cut && id !== p.flat } : i.type ? { src: drawing({ hex: '#8d9096', pattern: 'plain', texture: 'jersey', name: '', photos: {}, ...i } as Item), fill: false } : null;
}
export const Face = ({ i, w, icon, small }: { i: Partial<Item>; w?: number; icon: IconName; small?: boolean }) => { const f = face(i, w); return f ? <img src={f.src} alt="" loading="lazy" draggable={false} className={'size-full ' + (f.fill ? 'object-cover' : small ? 'object-contain p-0.5' : 'object-contain p-[7%]')} /> : <span className="grid size-full place-items-center text-neutral-400"><Icon k={icon} size={small ? 20 : 28} /></span>; };
/** In the corner of a picture: 44 px to hit, a small round button to look at. */
export const DeletePhoto = ({ label, on }: { label: string; on: () => void }) => <button type="button" className="absolute top-0 right-0 grid size-11 place-items-center" aria-label={label} title="Delete" onClick={on}><span className="grid size-7 place-items-center rounded-full bg-black/60 text-white"><Icon k="close" size={16} /></span></button>;
/** Tile, name, one muted line, one status. */
export function Tile({ href, picture, name, line, status, tone, corner, children }: { href?: string; picture: ReactNode; name?: string; line?: string; status?: ReactNode; tone?: 'warn' | 'bad'; corner?: ReactNode; children?: ReactNode }) {
  return <article><div className="relative mb-2.5 aspect-[4/5] bg-tile">{href ? <a href={href} aria-label={[name, typeof status === 'string' && status].filter(Boolean).join(', ')} className="block size-full overflow-hidden">{picture}</a> : <div className="size-full overflow-hidden">{picture}</div>}{corner}</div>
    {name && (href ? <a href={href} tabIndex={-1} className="block truncate text-sm no-underline">{name}</a> : <p className="truncate text-sm">{name}</p>)}{line && <p className="truncate text-[13px] text-muted-foreground">{line}</p>}
    {status && <p className={'truncate text-[13px] ' + (tone === 'bad' ? 'text-destructive' : tone === 'warn' ? 'text-warn' : 'text-muted-foreground')}>{status}</p>}{children && <div className="mt-2">{children}</div>}</article>;
}
export function DraftBox({ d, x }: { d: Draft; x: D }) {
  const i = x.itemOf(d), n = d.candidates?.length ?? 0, t = d.state === 'ready' ? twin(i, x.s.items) : null, u = doubts(d, i), pick = n > 0 && d.state === 'ready';
  const [status, tone] = d.state === 'failed' ? ['Failed', 'bad'] as const : pick ? [`${n} ${n === 1 ? 'match' : 'matches'}`, undefined] as const : t?.sure ? ['Duplicate', 'warn'] as const : u.length ? [toCheck(u), 'warn'] as const : i.photos?.worn === 'busy' ? ['Extracting', undefined] as const : ['Ready', undefined] as const;
  return <Tile href={'#add-review-' + encodeURIComponent(d.id)} picture={pick && !i.type && d.candidates![0].image ? <img src={mediaUrl(d.candidates![0].image, 480)} alt="" className="size-full object-cover" loading="lazy" /> : <Face i={i} icon={FROM_ICON[d.from]} />} name={i.name || autoName(i) || i.code || 'New item'} line={[i.brand, i.size].filter(Boolean).join(' · ') || i.colour} status={status} tone={tone} />;
}
export const Grid = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-x-2 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{children}</div>;
