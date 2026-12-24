// The measurements of the person, as one compact form. The whole body is sent each time, because the server replaces it.
import { useMemo, useState } from 'react';
import type { Body } from '../../../shared/types.ts';
import { BODY_PARTS, bodyGuide, type BodyKey } from '../lib/figure.ts';
import { useApp } from '../lib/store.tsx';
import { NumberInput } from './ItemForm.tsx';
import { BOX } from './ShopBits.tsx';
import { useUnit } from './FitReport.tsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './shadcn/accordion.tsx';
import { Button } from './shadcn/button.tsx';

// what a grown person can measure; outside it is a slip of the tape or the wrong unit
export const RANGE: Record<BodyKey, [number, number]> = { height: [135, 220], chest: [70, 160], waist: [52, 165], hip: [70, 170], shoulder: [32, 62], arm: [46, 82], inseam: [58, 105] };
export function BodyForm({ done, label = 'Save' }: { done?: () => void; label?: string }) {
  const { s, act } = useApp(), u = useUnit(), saved = s.settings.body, [edit, set] = useState<Partial<Record<BodyKey, number | null>>>({}), [on, focus] = useState<BodyKey | null>(null), [busy, wait] = useState(false);
  const now: Body = useMemo(() => { const b: Body = { ...saved }; for (const [k, v] of Object.entries(edit)) if (v === null) delete b[k as BodyKey]; else b[k as BodyKey] = v; return b; }, [saved, edit]);
  const show = (cm?: number) => cm === undefined ? undefined : u === 'in' ? Math.round(cm / 2.54 * 4) / 4 : Math.round(cm * 10) / 10, guide = useMemo(() => bodyGuide(now, on, s.settings.dept), [now, on, s.settings.dept]);
  const odd = BODY_PARTS.map(([k]) => k).filter(k => now[k] !== undefined && (now[k]! < RANGE[k][0] || now[k]! > RANGE[k][1])), inch = u === 'cm' && odd.filter(k => { const v = now[k]! * 2.54; return v >= RANGE[k][0] && v <= RANGE[k][1]; }).length > 1, dirty = Object.keys(edit).length > 0;
  const put = (k: BodyKey, v: number | undefined) => set(e => ({ ...e, [k]: v ? Math.round((u === 'in' ? v * 2.54 : v) * 10) / 10 : null }));
  const save = async () => { wait(true); const r = await act('PATCH', '/api/settings', { body: now }, 'Saved'); wait(false); if (r) { set({}); done?.(); } };
  return <form onSubmit={e => { e.preventDefault(); save(); }}>
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-7 lg:grid-cols-2">{BODY_PARTS.map(([k, name]) => <label key={k} className="grid content-start gap-1.5 text-sm">{name}
      <span className="relative"><NumberInput id={'fit-' + k} key={u} className={BOX + ' pr-9 aria-invalid:border-destructive'} value={show(now[k])} set={v => put(k, v)} aria-label={`${name}, ${u}`} aria-invalid={odd.includes(k)} onFocusCapture={() => focus(k)} onBlurCapture={() => focus(null)} /><span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] font-normal text-muted-foreground" aria-hidden="true">{u}</span></span>
      {odd.includes(k) && !inch && <span className="text-[13px] text-destructive">Check this</span>}</label>)}</div>
    {(inch || dirty) && <div className="mt-4 flex justify-end gap-2">{inch && <Button type="button" variant="outline" size="sm" onClick={() => set(e => ({ ...e, ...Object.fromEntries(odd.map(k => [k, Math.round(now[k]! * 25.4) / 10])) }))}>Convert from inches</Button>}{dirty && <Button size="sm" disabled={busy}>{label}</Button>}</div>}
    <Accordion type="single" collapsible className="mt-5 border-t"><AccordionItem value="how" className="border-b!"><AccordionTrigger className="items-center py-3 font-normal hover:no-underline">How to measure</AccordionTrigger><AccordionContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <div className="grid place-items-center bg-tile py-3 [&>svg]:h-auto [&>svg]:max-h-[420px] [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: guide }} /><ol className="grid content-start gap-2.5">{BODY_PARTS.map(([k, name, how], n) => <li key={k} className="grid grid-cols-[1.25rem_minmax(0,1fr)]"><span className="text-muted-foreground">{n + 1}</span><span>{name}<span className="block text-[13px] text-muted-foreground">{how.replace(/\.$/, '')}</span></span></li>)}</ol></AccordionContent></AccordionItem></Accordion></form>;
}
