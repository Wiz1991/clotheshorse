// Flat measurements of one garment, with a drawing that shows where the tape goes.
import { useState } from 'react';
import type { GarmentFit, GarmentType, Item } from '../../../shared/types.ts';
import { kindOf } from '../../../shared/logic.ts';
import { useApp } from '../lib/store.tsx';
import { Field, Sheet, Spinner } from '../ui/kit.tsx';
import { NumberInput } from '../ui/ItemForm.tsx';
import { Button } from '../ui/shadcn/button.tsx';
type Key = keyof GarmentFit;
type Line = [number, number, number, number];
interface Shape { d: string; at: Partial<Record<Key, Line>> }
const SHAPES: Record<string, Shape> = {
  long: { d: 'M118 34C128 46 172 46 182 34L222 52L276 202L250 212L210 122V268H90V122L50 212L24 202L78 52Z', at: { chest: [91, 128, 209, 128], shoulder: [79, 60, 221, 60], length: [128, 42, 128, 268], sleeve: [229, 48, 284, 200] } },
  short: { d: 'M118 34C128 46 172 46 182 34L226 54L268 118L238 138L210 112V268H90V112L62 138L32 118L74 54Z', at: { chest: [91, 124, 209, 124], shoulder: [75, 62, 225, 62], length: [128, 42, 128, 268], sleeve: [234, 49, 276, 113] } },
  gilet: { d: 'M120 34L150 104L180 34L214 48C206 80 208 100 216 118V262H84V118C92 100 94 80 86 48ZM150 104V262', at: { chest: [85, 126, 215, 126], shoulder: [89, 58, 211, 58], length: [112, 38, 112, 262] } },
  trousers: { d: 'M98 26H202L214 110L222 272H170L150 122L130 272H78L86 110Z', at: { waist: [98, 34, 202, 34], hip: [88, 88, 212, 88], rise: [150, 26, 150, 122], inseam: [142, 132, 123, 271], hem: [170, 284, 222, 284] } },
  shorts: { d: 'M92 50H208L232 224H162L150 148L138 224H68Z', at: { waist: [92, 58, 208, 58], hip: [83, 114, 217, 114], rise: [150, 50, 150, 148], inseam: [143, 158, 132, 223], hem: [162, 238, 232, 238] } },
  skirt: { d: 'M106 40H194C204 90 222 170 228 258H72C78 170 96 90 106 40Z', at: { waist: [106, 48, 194, 48], hip: [91, 112, 209, 112], length: [150, 40, 150, 258] } },
  dress: { d: 'M122 24C132 38 168 38 178 24L206 36L228 82L204 96L196 84C196 110 188 126 188 138C200 180 220 230 228 282H72C80 230 100 180 112 138C112 126 104 110 104 84L96 96L72 82L94 36Z', at: { chest: [105, 94, 195, 94], shoulder: [95, 46, 205, 46], waist: [112, 138, 188, 138], hip: [98, 188, 202, 188], length: [132, 34, 132, 282], sleeve: [214, 32, 237, 78] } },
  jumpsuit: { d: 'M124 20C134 34 166 34 176 20L204 32V100L196 128L206 170L212 284H166L150 186L134 284H88L94 170L104 128L96 100V32Z', at: { chest: [97, 98, 203, 98], waist: [104, 130, 196, 130], hip: [95, 168, 205, 168], inseam: [142, 196, 126, 283] } },
};
const SHAPE: Partial<Record<GarmentType, string>> = { tee: 'short', polo: 'short', gilet: 'gilet', shirt: 'long', roll: 'long', knit: 'long', cardigan: 'long', hoodie: 'long', overshirt: 'long', blazer: 'long', coat: 'long', jacket: 'long', shell: 'long', jeans: 'trousers', chinos: 'trousers', trousers: 'trousers', sweats: 'trousers', leggings: 'trousers', shorts: 'shorts', skirt: 'skirt', dress: 'dress', jumpsuit: 'jumpsuit' };
export const canMeasure = (i: Pick<Item, 'type'>) => !!SHAPE[i.type];
// around: the number is kept as a full circumference but is easiest to measure straight across, so it is doubled here
export const PARTS: Record<Key, { name: string; how: string; around?: boolean; max: number }> = {
  chest: { name: 'Chest', how: 'Armpit to armpit', max: 90 }, shoulder: { name: 'Shoulders', how: 'Seam to seam', max: 80 }, length: { name: 'Length', how: 'Shoulder to hem', max: 170 }, sleeve: { name: 'Sleeve', how: 'Shoulder seam to cuff', max: 95 },
  waist: { name: 'Waist', how: 'Across the top', around: true, max: 75 }, hip: { name: 'Hips', how: 'Across the widest part', around: true, max: 85 }, rise: { name: 'Rise', how: 'Crotch to waistband', max: 50 }, inseam: { name: 'Leg', how: 'Crotch to hem', max: 110 }, hem: { name: 'Hem', how: 'Across one leg', max: 45 },
};
export const partsOf = (i: Pick<Item, 'type'>) => Object.keys(SHAPES[SHAPE[i.type]!]?.at ?? {}) as Key[];
export const measured = (i: Item) => (Object.keys(PARTS) as Key[]).filter(k => i.fit?.[k]).map(k => [PARTS[k].name, i.fit![k]!, !!PARTS[k].around] as const);

function Diagram({ type, keys, on, pick }: { type: GarmentType; keys: Key[]; on: Key | null; pick: (k: Key) => void }) {
  const s = SHAPES[SHAPE[type]!];
  return <svg className="block w-full bg-tile" viewBox="0 0 300 300" role="img" aria-label={`Where to measure ${kindOf({ type })}`}><path d={s.d} fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />{keys.map((k, n) => { const [x1, y1, x2, y2] = s.at[k]!, len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len * 6, ny = (x2 - x1) / len * 6, f = k === 'length' || k === 'inseam' ? .72 : k === 'rise' ? .4 : k === 'chest' || k === 'hip' || k === 'waist' ? .72 : .5, cx = x1 + (x2 - x1) * f, cy = y1 + (y2 - y1) * f;
    return <g key={k} className={'cursor-pointer ' + (on && on !== k ? 'opacity-30' : '')} onClick={() => pick(k)}><path stroke="#111" strokeWidth={on === k ? 3 : 1.6} fill="none" d={`M${x1} ${y1}L${x2} ${y2}M${x1 - nx} ${y1 - ny}l${nx * 2} ${ny * 2}M${x2 - nx} ${y2 - ny}l${nx * 2} ${ny * 2}`} /><circle cx={cx} cy={cy} r="11" fill="#111" /><text x={cx} y={cy + 4.6} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="500">{'ABCDEFG'[n]}</text></g>; })}</svg>;
}
export function MeasureSheet({ i, close }: { i: Item; close: () => void }) {
  const { s, act } = useApp(), keys = partsOf(i), [f, set] = useState<GarmentFit>(i.fit ?? {}), [on, focus] = useState<Key | null>(null), [busy, wait] = useState(false), [note, say] = useState(''), [from, setFrom] = useState<'you' | 'shop'>('you');
  const twin = s.items.find(x => x.id !== i.id && x.type === i.type && x.fit && x.size === i.size && !!i.size && x.brand.toLowerCase() === i.brand.toLowerCase());
  const shop = async () => { wait(true); const r = await act<{ fit: GarmentFit; note?: string }>('POST', '/api/fit/sizechart', { url: i.url, type: i.type, size: i.size }); wait(false); if (r?.data) { const g = Object.fromEntries(Object.entries(r.data.fit ?? {}).filter(([, v]) => v)); set({ ...f, ...g }); if (Object.keys(g).length) setFrom('shop'); say(r.data.note ?? ''); } };
  const save = async () => { const g = Object.fromEntries(Object.entries(f).filter(([, v]) => v)) as GarmentFit; if (await act('PATCH', `/api/items/${i.id}`, { fit: Object.keys(g).length ? g : null, src: { fit: from } }, 'Measurements saved')) close(); };
  return <Sheet title="Measurements" close={close} wide><div className="grid items-start gap-6 sm:grid-cols-[minmax(0,.9fr)_minmax(0,1fr)]">
    <div className="mx-auto grid w-full max-w-60 gap-2 sm:max-w-none"><Diagram type={i.type} keys={keys} on={on} pick={k => document.getElementById('im-' + k)?.focus()} /><p className="text-[13px] text-muted-foreground">Lay flat, do not stretch</p></div>
    <form className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}>
      {(twin || (i.url && i.size)) && <div className="flex flex-wrap gap-2">{twin && <Button type="button" variant="outline" size="sm" className="max-w-full" onClick={() => { set({ ...twin.fit }); setFrom('you'); }}><span className="truncate">Copy from {twin.name}</span></Button>}{i.url && i.size && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={shop}>{busy ? <Spinner label="Reading size chart" /> : 'Get size chart'}</Button>}</div>}
      {note && <p className="text-[13px] text-muted-foreground" role="status">{note}</p>}
      <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4">{keys.map((k, n) => { const p = PARTS[k], v = f[k] === undefined ? undefined : p.around ? Math.round(f[k]! * 5) / 10 : f[k], much = v !== undefined && v > p.max, half = Math.round(v! * 5) / 10;
        return <Field key={k} label={`${'ABCDEFG'[n]} ${p.name}`} hint={much ? <button type="button" className="text-left text-destructive underline underline-offset-2" onClick={() => set({ ...f, [k]: p.around ? f[k]! / 2 : half })}>All the way round? Use {half}</button> : p.how}><span className="relative block"><NumberInput id={'im-' + k} className="pr-10" value={v} onFocusCapture={() => focus(k)} onBlurCapture={() => focus(null)} set={t => { setFrom('you'); set({ ...f, [k]: t === undefined ? undefined : p.around ? t * 2 : t }); }} /><span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-normal text-muted-foreground">cm</span></span></Field>; })}</div>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button>Save</Button></div></form></div></Sheet>;
}
