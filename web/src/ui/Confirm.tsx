import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

/** Where photos of a person go. This is the only place that names a service, so it has to be known before anybody can agree. */
export function useWhere(open: boolean) { const [w, set] = useState<{ read?: string; tryon?: string } | null>(null); useEffect(() => { if (open) api<{ data: { read?: string; tryon?: string } }>('GET', '/api/ai/where').then(r => set(r.data), () => set(null)); }, [open]); return w; }
/** Once, the owner has to say that the photos show them and that they are an adult. Asked at the moment it matters; the photo is kept meanwhile, and after a yes everything goes on by itself. */
export function useConfirm() {
  const { s, act } = useApp(), [ask, setAsk] = useState<{ go: () => unknown; pic?: string } | null>(null), [busy, wait] = useState(false), where = useWhere(!!ask), close = () => { if (ask?.pic) URL.revokeObjectURL(ask.pic); setAsk(null); };
  return { first: (go: () => unknown, file?: Blob) => { if (s.settings.adultConfirmed) go(); else setAsk({ go, pic: file && URL.createObjectURL(file) }); },
    sheet: ask && <Sheet title="Confirm" close={close}><div className="flex items-start gap-4">{ask.pic && <img src={ask.pic} alt="" className="h-32 w-24 shrink-0 bg-tile object-cover object-top" onError={e => { e.currentTarget.hidden = true; }} />}<div className="grid gap-2 text-sm"><p>These are photos of me, and I am an adult</p>{where?.tryon && <p className="text-[13px] text-muted-foreground">Each try-on sends photos to the AI service this server uses, {where.tryon}</p>}{where?.read && <p className="text-[13px] text-muted-foreground">Colours and style advice send them to {where.read === where.tryon ? 'the same one' : `the AI service this server uses, ${where.read}`}, only when you ask</p>}</div></div>
      <div className="flex justify-end gap-2"><Button variant="outline" size="sm" onClick={close}>Cancel</Button><Button size="sm" disabled={busy || !where} onClick={async () => { wait(true); const ok = await act('PATCH', '/api/settings', { adultConfirmed: true }); wait(false); if (ok) { close(); ask.go(); } }}>Confirm</Button></div></Sheet> };
}
