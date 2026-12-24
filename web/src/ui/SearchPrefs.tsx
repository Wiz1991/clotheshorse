// How the search for clothes looks: what it may cost, and which shops come first. Country, department and sizes are under You.
import { useState } from 'react';
import type { Settings, State } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { Field, Icon, Sheet } from './kit.tsx';
import { NumberInput } from './ItemForm.tsx';
import { BOX, TALL } from './ShopBits.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';

export function SearchPrefs({ s, close }: { s: State; close: () => void }) {
  const { act } = useApp(), t = s.settings, [v, setV] = useState(() => ({ budget: t.budget, shops: t.shops })), [shop, setShop] = useState(''), [busy, wait] = useState(false), set = (p: Partial<typeof v>) => setV(o => ({ ...o, ...p }));
  const add = () => { const x = shop.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/.*$/, '').slice(0, 80); setShop(''); if (x && !v.shops.some(y => y.toLowerCase() === x.toLowerCase())) { set({ shops: [...v.shops, x].slice(0, 40) }); return [...v.shops, x]; } return v.shops; };
  const save = async () => { const shops = add(); wait(true); const p: Partial<Record<keyof Settings, unknown>> = { budget: v.budget || null, shops }; const r = await act('PATCH', '/api/settings', p, 'Saved'); wait(false); if (r) close(); };
  return <Sheet title="Budget and shops" close={close}><form className="grid gap-5" onSubmit={e => { e.preventDefault(); save(); }}>
    <div className="w-1/2"><Field label={`Max price, ${t.currency}`}><NumberInput className={BOX} value={v.budget} set={budget => set({ budget })} placeholder="No limit" /></Field></div>
    <div className="grid gap-2"><div className="flex items-end gap-2"><div className="flex-1"><Field label="Shops first"><Input value={shop} maxLength={80} autoComplete="off" autoCapitalize="none" placeholder="arket.com" className={TALL} onChange={e => setShop(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /></Field></div><Button type="button" variant="outline" size="sm" onClick={() => add()}>Add</Button></div>
      {v.shops.length > 0 && <div className="flex flex-wrap gap-2">{v.shops.map(x => <span className="inline-flex h-11 items-center rounded-md border pl-3 text-sm pointer-fine:h-9" key={x}>{x}<button type="button" className="-my-px grid h-11 w-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9" aria-label={`Remove ${x}`} onClick={() => set({ shops: v.shops.filter(y => y !== x) })}><Icon k="close" size={14} /></button></span>)}</div>}</div>
    <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t bg-background px-5 py-3"><Button type="button" variant="outline" size="sm" onClick={close}>Cancel</Button><Button size="sm" disabled={busy}>Save</Button></div></form></Sheet>;
}
