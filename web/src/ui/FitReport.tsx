// The verdict on one garment: one line, a table with the numbers behind it, and the difference from the best-fitting piece.
import { useId, useMemo, useSyncExternalStore } from 'react';
import type { Body, GarmentFit, Item } from '../../../shared/types.ts';
import type { FitRow } from '../../../shared/logic.ts';
import { figure, len, type Unit } from '../lib/figure.ts';
import { refWords, type Judged } from '../lib/fitcheck.ts';
import { Icon, Seg, StateIcon } from './kit.tsx';

/* cm or inches is a habit of the reader, so it stays on this device */
const KEY = 'clotheshorse.unit', subs = new Set<() => void>(); let unit: Unit | null = null;
const readUnit = (): Unit => unit ??= (() => { try { return localStorage.getItem(KEY) === 'in' ? 'in' : 'cm'; } catch { return 'cm'; } })();
export const setUnit = (u: Unit) => { unit = u; try { localStorage.setItem(KEY, u); } catch { /* private window */ } subs.forEach(f => f()); };
export const useUnit = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, readUnit);
export const UnitSwitch = () => <Seg label="Units" value={useUnit()} set={setUnit} options={[['cm', 'cm'], ['in', 'in']]} />;

/** Clothes on a body, to scale. */
export function Figure({ items, body, dept, rows, focus }: { items: Item[]; body: Body; dept?: 'men' | 'women' | 'any'; rows?: FitRow[]; focus?: string }) {
  const uid = useId(), u = useUnit(), html = useMemo(() => figure(items, body, { uid, dept, rows, focus, unit: u }), [items, body, dept, rows, focus, u, uid]);
  return <div className="grid place-items-center bg-tile py-4 [&>svg]:h-auto [&>svg]:max-h-[70vh] [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** A grey dash for unknown, so that it never looks like a pass. */
export const Mark = ({ k }: { k: Judged['k'] }) => k === 'unknown' ? <Icon k="minus" size={16} stroke="var(--muted-foreground)" /> : <StateIcon k={k} />;
export const Verdict = ({ k, text }: { k: Judged['k']; text: string }) => <p className="flex items-start gap-2 text-base font-medium [&>svg]:mt-1" role="status"><Mark k={k} />{text}</p>;

/** The same measure on the person and on the garment, both all the way round where that is how it is worn. */
const PAIR: Record<string, [(b: Body) => number | undefined, (g: GarmentFit) => number | undefined]> = { Chest: [b => b.chest, g => g.chest && g.chest * 2], Shoulders: [b => b.shoulder, g => g.shoulder], Sleeves: [b => b.arm, g => g.sleeve], Waist: [b => b.waist, g => g.waist], 'Hips': [b => b.hip, g => g.hip], 'Leg': [b => b.inseam, g => g.inseam] };
const TABLE = 'w-full border-y text-[13px] sm:text-sm', TH = 'py-2 pr-2.5 text-left font-normal text-muted-foreground last:pr-0', TD = 'py-2.5 pr-2.5 text-left font-normal whitespace-nowrap';
export function FitTable({ j, body, fit }: { j: Judged; body: Body; fit?: GarmentFit }) {
  const u = useUnit(), cm = (v?: number) => v === undefined ? '' : len(v, u); if (!j.rows.length) return null; const off = (r: FitRow) => r.k === 'tight' || r.k === 'loose', fixes = j.rows.some(r => off(r) && r.fix);
  return <table className={TABLE}><thead><tr className="border-b">{['Part', 'You', 'Garment', 'Result', ...(fixes ? ['Tailor'] : [])].map(t => <th key={t} scope="col" className={TH}>{t}</th>)}</tr></thead>
    <tbody className="divide-y">{j.rows.map(r => { const [you, own] = PAIR[r.part] ?? []; return <tr key={r.part}><th scope="row" className={TD}>{r.part}</th><td className={TD + ' tabular-nums'}>{cm(you?.(body))}</td><td className={TD + ' tabular-nums'}>{fit && cm(own?.(fit))}</td><td className={TD}><span className="flex items-center gap-1"><StateIcon k={off(r) ? j.k === 'warn' ? 'warn' : 'bad' : 'ok'} />{r.text}</span></td>{fixes && <td className="py-2.5 text-muted-foreground">{off(r) && r.fix}</td>}</tr>; })}</tbody></table>;
}

const WORD = { same: ['ok', 'Same'], noticeable: ['warn', 'Slightly different'], size: ['bad', 'A size apart'] } as const;
export function AgainstBest({ best, j }: { best: Item; j: Judged }) {
  const u = useUnit(); if (!j.ref) return null;
  return <table className={TABLE}><caption className={j.rows.length ? 'sr-only' : 'pb-2 text-left text-[13px] text-muted-foreground'}>Compared with {best.name}</caption><thead><tr className="border-b">{['Part', 'Difference', 'Result'].map(t => <th key={t} scope="col" className={TH}>{t}</th>)}</tr></thead>
    <tbody className="divide-y">{j.ref.rows.map(r => <tr key={r.part}><th scope="row" className={TD}>{r.part}</th><td className={TD}>{refWords(r, u)}</td><td className={TD}><span className="flex items-center gap-1"><StateIcon k={WORD[r.k][0]} />{WORD[r.k][1]}</span></td></tr>)}</tbody></table>;
}

/** Sizes next to each other, as on a product page. */
export const SizePick = ({ sizes, on, pick }: { sizes: { size: string; j: Judged }[]; on: number; pick: (n: number) => void }) => <div className="flex flex-wrap gap-2" role="group" aria-label="Size">{sizes.map((z, n) => <button type="button" key={n} aria-pressed={n === on} onClick={() => pick(n)} title={z.j.text} className="inline-flex h-11 min-w-14 items-center justify-center gap-1.5 rounded-md border px-3 text-sm hover:border-foreground aria-pressed:border-foreground aria-pressed:outline-1 aria-pressed:outline-foreground pointer-fine:h-9">{z.size}<Mark k={z.j.k} /><span className="sr-only">{z.j.text}</span></button>)}</div>;
