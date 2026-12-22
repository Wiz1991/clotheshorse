// Pieces of clothing as product boxes, and the four things that can happen to one after wearing it.
import type { ReactNode } from 'react';
import type { Did, Item, State } from '../../../shared/types.ts';
import { after, where } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { statusText } from '../lib/words.ts';
import { Flag, Icon, Pic, type IconName } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

const DID: [Did, string, IconName][] = [['again', 'Wear again', 'again'], ['worn', 'Worn', 'worn'], ['basket', 'Laundry', 'basket'], ['washing', 'Washing', 'washing']];
export const href = (i: Item) => '#item-' + encodeURIComponent(i.id);

/** Is what was chosen for a piece still true? A wash that is done or a piece worn again is not. */
const still = (i: Item, did: Did | undefined, s: Pick<State, 'again' | 'settings' | 'now'>) => { const k = where(i, s.now, s.settings).k; return did === 'washing' ? k === 'washing' || k === 'drying' : did === 'basket' ? k === 'basket' : did === 'again' ? k === 'ready' && s.again.includes(i.id) : did === 'worn' && k === 'ready' && (i.wears > 0 || after(i) === 'wardrobe'); };
/** One tap each. `did` is what was chosen already. */
export function Controls({ i, did, outing, only, big }: { i: Item; did?: Did; outing?: string; only?: Did[]; big?: boolean }) {
  const { s, act } = useApp(), now = still(i, did, s) ? did : undefined, kept = after(i) === 'wardrobe', shown = DID.filter(([k]) => (only ?? (kept ? ['again', 'worn'] : ['again', 'worn', 'basket', 'washing'])).includes(k)).map(d => kept && d[0] === 'worn' ? ['worn', 'Wardrobe', 'wardrobe'] as typeof d : d);
  return <div className="flex w-full divide-x rounded-md border" role="group" aria-label={i.name}>{shown.map(([k, t, icon]) => <button type="button" key={k} aria-pressed={now === k} title={t} onClick={() => now !== k && act('POST', '/api/piece', { id: i.id, to: k, outing }, `${i.name}: ${t.toLowerCase()}`)}
    className={'flex min-w-10 flex-auto flex-col items-center justify-center gap-0.5 leading-none text-muted-foreground first:rounded-l-[3px] last:rounded-r-[3px] hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background ' + (big ? 'h-16 text-sm max-[359px]:text-[11px]' : 'h-12 text-[11px] max-[359px]:h-14 max-[359px]:min-w-11 max-[359px]:flex-1 max-[359px]:basis-0')}><Icon k={icon} size={big ? 22 : 18} /><span className={big ? 'whitespace-nowrap' : 'whitespace-nowrap max-[359px]:whitespace-normal'}>{t}</span></button>)}</div>;
}

export const stateText = (i: Item, s: Pick<State, 'again' | 'settings' | 'now'>) => s.again.includes(i.id) && where(i, s.now, s.settings).k === 'ready' ? 'Wear again' : statusText(i, s.settings);
/** Lies on the picture, on a white ground of its own, or the arrows vanish on a dark coat. The picture is light in both themes, so the colours do not follow the theme. */
export const Swap = ({ i, open }: { i: Item; open: () => void }) => <Button variant="ghost" size="icon" className="group/swap absolute right-0 bottom-0 rounded-none hover:bg-transparent dark:hover:bg-transparent" aria-label={`Swap ${i.name}`} title="Swap" onClick={open}><span className="grid size-7 place-items-center bg-white text-neutral-900 transition-colors group-hover/swap:bg-neutral-900 group-hover/swap:text-white"><Icon k="swap" size={18} /></span></Button>;
/** A product box. On phones `row` puts the picture beside the text, so the controls get the full width. */
export function Box({ i, line, corner, children, row, faded, w = 480 }: { i: Item; line?: ReactNode; corner?: ReactNode; children?: ReactNode; row?: boolean; faded?: boolean; w?: number }) {
  const { s } = useApp(), t = line ?? stateText(i, s);
  return <article className={row ? 'grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 sm:block' : ''}>
    <div className={'relative bg-tile aspect-[4/5] ' + (row ? 'sm:mb-2.5' : 'mb-2.5')}><a href={href(i)} tabIndex={-1} aria-hidden className={'grid size-full place-items-center overflow-hidden transition-opacity ' + (faded ? 'opacity-40' : '')}><Pic item={i} w={w} alt="" className="size-full object-contain p-[7%] [&.photo]:object-cover [&.photo]:p-0" /></a>{!row && <Flag item={i} />}{corner}</div>
    <div className={row ? 'flex flex-col justify-center sm:block' : ''}><a href={href(i)} className="block truncate text-sm no-underline">{i.name}</a>{t && <p className="truncate text-[13px] text-muted-foreground">{t}</p>}{children && <div className="mt-2">{children}</div>}</div>
  </article>;
}
/** `five`: five across from a landscape tablet on, for boxes with two controls or none. `first`: six are given and only full rows are shown, six on an upright tablet and five elsewhere. */
export const Boxes = ({ children, row, five, first }: { children: ReactNode; row?: boolean; five?: boolean; first?: boolean }) => <div className={'grid gap-x-2 ' + (first ? 'max-sm:[&>*:nth-child(6)]:hidden lg:[&>*:nth-child(6)]:hidden ' : '') + (row ? 'gap-y-4 sm:grid-cols-3 sm:gap-y-8 ' + (five ? 'lg:grid-cols-5' : 'lg:grid-cols-4 xl:grid-cols-5') : 'grid-cols-2 gap-y-7 sm:grid-cols-3 lg:grid-cols-5')}>{children}</div>;
export const Head = ({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) => <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2"><h2 className="flex items-baseline gap-2 text-base font-medium">{title}{note && <span className="text-sm font-normal text-muted-foreground">{note}</span>}</h2>{children && <div className="flex items-center gap-2">{children}</div>}</div>;
export const Page = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-[1440px] px-4 pt-5 pb-16 lg:px-8 lg:pt-8">{children}</div>;
/** Small pictures in a row. Phones show three. */
export const Thumbs = ({ items }: { items: Item[] }) => <div className="flex shrink-0 gap-1">{items.slice(0, 5).map((i, k) => <span key={i.id} className={'h-14 w-11 bg-tile p-0.5' + (k > 2 ? ' max-sm:hidden' : '')} title={i.name}><Pic item={i} w={160} className="size-full object-contain" /></span>)}{items.length > 3 && <span className={'grid h-14 w-7 place-items-center text-[13px] text-muted-foreground' + (items.length > 5 ? '' : ' sm:hidden')}><span className="sm:hidden">+{items.length - 3}</span><span className="max-sm:hidden">+{items.length - 5}</span></span>}</div>;
