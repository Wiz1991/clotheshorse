// What a garment is made of and how to wash it, with the usual care symbols and where the facts came from.
import type { ReactNode } from 'react';
import type { Item, Source } from '../../../shared/types.ts';
import { cap, care } from '../../../shared/logic.ts';
import { CARE_RULES } from '../../../shared/care-rules.ts';
import { careWords } from '../lib/words.ts';

const FROM: Record<Source, string> = { label: 'From the label', shop: 'From the shop', order: 'From the order', receipt: 'From the receipt', photo: 'From the photo', you: '', guess: 'Estimated' };
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const X = <path d="M5 3l30 28M35 3L5 31" />;
const TUB = 'M3 8l4 22h26l4-22M3 11c3-3 6-3 8.500 0s6 3 8.500 0 6-3 8.500 0 6 3 8.500 0';
const BOX = <path d="M6 3h28v28H6z" />, dots = (n: 1 | 2, y: number) => (n > 1 ? [17, 23] : [20]).map(x => <circle key={x} cx={x} cy={y} r="1.500" fill="currentColor" stroke="none" />), IRON = <path d="M4 27c1-8 6-12 14-12h13l4 12zM12 8h16c2 0 2.500 2 3 7" />;
/** The signs for after the wash, as they are on a label: dryer on low or normal heat, hang, lie flat, iron cool or medium, do not iron. */
const SIGNS = {
  low: <>{BOX}<circle cx="20" cy="17" r="10" />{dots(1, 17)}</>, normal: <>{BOX}<circle cx="20" cy="17" r="10" />{dots(2, 17)}</>, hang: <>{BOX}<path d="M6 5c6 9 22 9 28 0" /></>, flat: <>{BOX}<path d="M12 17h16" /></>,
  iron: IRON, cool: <>{IRON}{dots(1, 21.5)}</>, medium: <>{IRON}{dots(2, 21.5)}</>, noiron: <>{IRON}{X}</>,
};
export const Sign = ({ k, className = 'h-6 w-7' }: { k: keyof typeof SIGNS; className?: string }) => <svg viewBox="0 0 40 34" className={'shrink-0 ' + className} aria-hidden="true" {...line}>{SIGNS[k]}</svg>;
function Sym({ k, item }: { k: 'wash' | 'dry' | 'iron' | 'bleach'; item: Item }) {
  const c = care(item);
  return <svg viewBox="0 0 40 34" className="h-6 w-7 shrink-0" aria-hidden="true" {...line}>{
    k === 'wash' ? c.wash === 'dryclean' ? <><circle cx="20" cy="17" r="13" /><text x="20" y="23" textAnchor="middle" fontSize="17" fill="currentColor" stroke="none">P</text></>
      : c.wash === 'wipe' ? <><path d={TUB} />{X}</>
      : c.wash === 'hand' ? <><path d={TUB} /><path d="M12 24l5-9c1-1.600 3-.8 2.500 1l-1 3h7.500c1.500 0 2 2 .5 2.500" /></>
      : <><path d={TUB} /><text x="20" y="25.500" textAnchor="middle" fontSize="13" fill="currentColor" stroke="none">{c.temp ?? 30}</text>{(c.wash === 'wool' || c.mild) && <path d={c.wash === 'wool' ? 'M9 31.400h22M9 33.400h22' : 'M9 32.600h22'} />}</>
    : k === 'dry' ? SIGNS[c.tumble ? c.heat === 2 ? 'normal' : 'low' : c.wash === 'wool' ? 'flat' : 'hang']
    : k === 'iron' ? SIGNS[c.iron > 1 ? 'medium' : 'cool']
    : <><path d="M20 4l15 26H5z" />{X}</>}</svg>;
}
const symOf = (t: string, k: number) => k === 0 ? 'wash' : /iron/i.test(t) ? 'iron' : /bleach/i.test(t) ? 'bleach' : 'dry';
export function CareLabel({ item: i, children }: { item: Item; children?: ReactNode }) {
  const fibres = [...i.comp].sort((a, b) => b.pct - a.pct), from = i.care ? i.src.care : 'guess', src = (s?: Source) => s && FROM[s] && <p className="text-[13px] text-muted-foreground">{FROM[s]}</p>;
  return <section className="grid gap-5 text-sm" aria-label="Care label">
    {fibres.length > 0 && <div className="grid gap-1"><p>{fibres.map(f => `${f.pct}% ${f.fibre}`).join(', ')}</p>{i.src.comp !== from && src(i.src.comp)}</div>}
    <div className="grid gap-2"><ul className="grid gap-2">{careWords(i).map((t, k) => <li key={t} className="flex items-center gap-3"><Sym k={symOf(t, k)} item={i} />{cap(t)}</li>)}{i.careRules?.map(rule => <li key={rule} className="pl-10">{CARE_RULES[rule]}</li>)}</ul>{src(from)}</div>
    {i.origin && <p>Made in {i.origin}</p>}
    {children}
  </section>;
}
