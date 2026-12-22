// A tablet that hangs there for several people: whose wall it shows, and adding one more. Each switch loads that person's own wall, nothing of the other stays.
import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { Field } from './kit.tsx';
import { Button } from './shadcn/button.tsx';
import { Input } from './shadcn/input.tsx';
import { restart } from './suggest.ts';
/** Names at the top, only when there are two or more. */
export function WallPeople() {
  const { s, say, refresh } = useApp(), [busy, setBusy] = useState(false), all = s.wall ?? [];
  useEffect(() => { if (s.role === 'tablet') restart({ occ: null, planId: null }); }, []); // what the one before was looking at
  if (all.length < 2) return null;
  const to = async (person: string) => { setBusy(true); try { await api('POST', '/api/wall', { person }); await refresh(); /* it brings the other person, and App starts over with them */ } catch (e) { say((e as Error).message, { bad: true }); } setBusy(false); };
  return <div role="group" aria-label="People" className="inline-flex max-w-full overflow-x-auto rounded-md border">{all.map(p => <button type="button" key={p.id} aria-pressed={p.on} disabled={busy} onClick={() => { if (!p.on) to(p.id); }} className="h-11 max-w-28 min-w-11 truncate px-3 text-sm not-first:border-l aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:max-w-40 sm:px-4 sm:text-base">{p.name}</button>)}</div>;
}
/** The code of one more person, typed in on a tablet that is in use already. */
export function AddToWall({ big }: { big: string }) {
  const { refresh } = useApp(), [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { await api('POST', '/api/tablets/pair', { code: code.replace(/\D/g, '') }); await refresh(); } catch (x) { setErr((x as Error).message); } setBusy(false); };
  return <form onSubmit={send} className="grid gap-3 border-b pb-6"><Field label="Add person" hint="On their device: Settings, Tablet, Another device"><Input className="h-11 tabular-nums sm:h-14 sm:text-base" value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="off" maxLength={7} placeholder="000 000" aria-label="Code" aria-invalid={!!err || undefined} /></Field>
    {err && <p className="text-sm text-destructive" role="alert">{err}</p>}<div className="flex justify-end"><Button className={big} disabled={busy || code.replace(/\D/g, '').length < 6}>Add</Button></div></form>;
}
