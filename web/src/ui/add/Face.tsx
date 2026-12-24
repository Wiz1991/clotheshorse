// The picture of something that is not in the wardrobe yet.
import type { Draft, Item } from '../../../../shared/types.ts';
import { drawing, Icon, mediaUrl, type IconName } from '../kit.tsx';

export const FROM_ICON: Record<Draft['from'], IconName> = { photos: 'camera', code: 'code', link: 'link', mail: 'mail', receipt: 'receipt' };
/** Which picture stands for it: `fill` for photos, the others float on the tile. */
export function face(i: Partial<Item>, w = 480): { src: string; fill: boolean } | null {
  const p = i.photos ?? {}, own = p.front ?? p.back, id = p.shown === 'front' && own ? own : p.shown === 'shop' && p.shop ? p.shop : p.flat ?? p.cut ?? p.shop ?? own ?? p.texture ?? p.label;
  return id ? { src: mediaUrl(id, w), fill: id !== p.cut && id !== p.flat } : i.type ? { src: drawing({ hex: '#8d9096', pattern: 'plain', texture: 'jersey', name: '', photos: {}, ...i } as Item), fill: false } : null;
}
export const Face = ({ i, w, icon, small }: { i: Partial<Item>; w?: number; icon: IconName; small?: boolean }) => { const f = face(i, w); return f ? <img src={f.src} alt="" loading="lazy" draggable={false} className={'size-full ' + (f.fill ? 'object-cover' : small ? 'object-contain p-0.5' : 'object-contain p-[7%]')} /> : <span className="grid size-full place-items-center text-neutral-400"><Icon k={icon} size={small ? 20 : 28} /></span>; };
/** In the corner of a picture: 44 px to hit, a small round button to look at. */
export const DeletePhoto = ({ label, on }: { label: string; on: () => void }) => <button type="button" className="absolute top-0 right-0 grid size-11 place-items-center" aria-label={label} title="Delete" onClick={on}><span className="grid size-7 place-items-center rounded-full bg-black/60 text-white"><Icon k="close" size={16} /></span></button>;
