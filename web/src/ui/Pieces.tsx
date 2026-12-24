// Pieces of clothing as product boxes, and the button that puts one in the laundry.
import type { ReactNode } from 'react';
import type { Item, State } from '../../../shared/types.ts';
import { where } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { statusText } from '../lib/words.ts';
import { Flag, Icon, Pic } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

export const href = (i: Item) => '#item-' + encodeURIComponent(i.id);

/** Puts one piece in the laundry. What happens to the rest of an outfit is asked once, on the way home (`BackHome.tsx`). */
export function ToLaundry({ i, outing, className = '', size = 'sm', then }: { i: Item; outing?: string; className?: string; size?: 'sm' | 'default'; /** right after the tap */ then?: () => void }) { const { act } = useApp(); return <Button variant="outline" size={size} className={'gap-1.5 font-normal ' + className} aria-label={`${i.name}: laundry`} onClick={() => { act('POST', '/api/piece', { id: i.id, to: 'basket', outing }, 'In laundry'); then?.(); }}><Icon k="basket" size={16} />Laundry</Button>; }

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
export const Page = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-[1440px] px-4 pt-4 pb-16 lg:px-8 lg:pt-5">{children}</div>;
/** Small pictures in a row. Phones show three. */
export const Thumbs = ({ items }: { items: Item[] }) => <div className="flex shrink-0 gap-1">{items.slice(0, 5).map((i, k) => <span key={i.id} className={'h-14 w-11 bg-tile p-0.5' + (k > 2 ? ' max-sm:hidden' : '')} title={i.name}><Pic item={i} w={160} className="size-full object-contain" /></span>)}{items.length > 3 && <span className={'grid h-14 w-7 place-items-center text-[13px] text-muted-foreground' + (items.length > 5 ? '' : ' sm:hidden')}><span className="sm:hidden">+{items.length - 3}</span><span className="max-sm:hidden">+{items.length - 5}</span></span>}</div>;
