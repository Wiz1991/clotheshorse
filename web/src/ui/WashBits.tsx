// Small parts about washing that several screens share: what to select on the machine, the page of the manual, how a single piece is washed.
import type { ReactNode } from 'react';
import type { Item, Machine } from '../../../shared/types.ts';
import { degrees, dryOf, minutesText, settingText, washes, type Wash } from '../../../shared/washing.ts';
import { useApp } from '../lib/store.tsx';
import { Icon } from './kit.tsx';

export const minutes = minutesText;
/** Where the manual says it: the file on this server, opened at that page. */
export const manualPage = (m?: Machine | null, page?: number, of: 'machine' | 'dryer' = 'machine') => m?.manual?.file ? `/api/machine/manual${of === 'dryer' ? '?of=dryer' : ''}` + (page ? `#page=${page}` : '') : m?.manual?.url && /^https?:/i.test(m.manual.url) ? m.manual.url + (page ? `#page=${page}` : '') : undefined;

const Fact = ({ t, big, children }: { t: string; big?: boolean; children: ReactNode }) => <div className="min-w-0"><dt className={'text-muted-foreground ' + (big ? 'text-base' : 'text-[13px]')}>{t}</dt><dd className={'font-medium [overflow-wrap:anywhere] ' + (big ? 'text-3xl leading-tight' : 'text-xl leading-snug')}>{children}</dd></div>;
/** What to select, large enough to read from where the machine stands. */
export function Settings({ w, big }: { w: Wash; big?: boolean }) {
  const s = w.set, hand = w.none || w.k === 'hand'; if (w.k === 'clean' || w.k === 'wipe') return <p className={big ? 'text-xl' : 'text-sm'}>{settingText(w)}</p>;
  return <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
    {s ? <><Fact t="Programme" big={big}>{s.programme.name}</Fact><Fact t="Temperature" big={big}>{degrees(s.temp)}</Fact>{s.spin !== undefined && <Fact t="Spin" big={big}>{s.spin ? `${s.spin} rpm` : 'Off'}</Fact>}{s.programme.minutes && <Fact t="Time" big={big}>{minutes(s.programme.minutes)}</Fact>}</>
      : <><Fact t="Wash" big={big}>{hand ? 'By hand' : settingText(w).split(' · ')[0]}</Fact><Fact t="Temperature" big={big}>{hand ? 'Up to ' : ''}{degrees(w.temp ?? 30)}</Fact>{!hand && w.spin && <Fact t="Spin" big={big}>Up to {w.spin} rpm</Fact>}</>}</dl>;
}
/** How a single piece is washed on this machine, for its own page. */
export function OwnWash({ i }: { i: Item }) { const { s } = useApp(), w = s.machine?.programmes.length ? washes([i], s.machine, s.settings)[0] : null, dry = w ? dryOf(w).join(' · ') : ''; return w && (w.set || w.none) ? <p className="flex items-center gap-3 text-sm"><span className="grid w-7 place-items-center"><Icon k="washing" size={20} /></span><span>{w.none ? w.none : settingText(w)}{w.set && w.tumble.length > 0 && <span className="block text-muted-foreground">{dry}</span>}</span></p> : null; }
