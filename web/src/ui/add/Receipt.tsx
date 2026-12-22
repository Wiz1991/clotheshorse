// Receipts: photos, PDF, saved emails or pasted text. What was chosen stays here until the server has it.
import { useState, useSyncExternalStore } from 'react';
import type { Draft } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { Icon, Spinner } from '../kit.tsx';
import { Button } from '../shadcn/button.tsx';
import { Textarea } from '../shadcn/textarea.tsx';
import { Choose, usePhone } from './Choose.tsx';
import type { D } from './drafts.ts';
import { Orders } from './Orders.tsx';

const KEY = 'clotheshorse.receipt'; let held: { files: File[]; text: string } = { files: [], text: (() => { try { return sessionStorage.getItem(KEY) ?? ''; } catch { return ''; } })() }; const subs = new Set<() => void>();
const set = (p: Partial<typeof held>) => { held = { ...held, ...p }; try { held.text ? sessionStorage.setItem(KEY, held.text) : sessionStorage.removeItem(KEY); } catch { /* memory is enough */ } subs.forEach(f => f()); };
export const PAPER = 'image/jpeg,image/png,image/webp,application/pdf,message/rfc822,.eml,.pdf';
export const isPaper = (f: File) => /pdf|rfc822/.test(f.type) || /\.(pdf|eml)$/i.test(f.name);
export const holdPapers = (f: File[]) => set({ files: [...held.files, ...f].slice(0, 12) });
export function Receipt({ drafts, x }: { drafts: Draft[]; x: D }) {
  const { act } = useApp(), phone = usePhone(), { files, text } = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => held), [busy, setBusy] = useState(false), mine = drafts.filter(d => d.from === 'receipt' || d.from === 'mail'), work = mine.filter(d => d.state === 'working'); // a saved email comes back as mail
  const send = async () => { setBusy(true); const b = new FormData(); if (text.trim()) b.append('text', text.trim()); for (const f of files) b.append('files', f, f.name); const r = await act('POST', '/api/receipts', b); setBusy(false); if (r) set({ files: [], text: '' }); };
  const form = <div className="grid max-w-xl gap-4">
    <div className="flex flex-wrap gap-2">{phone && <Choose camera variant="outline" on={holdPapers}><Icon k="camera" size={18} />Take photo</Choose>}<Choose many variant="outline" accept={PAPER} on={holdPapers}><Icon k="receipt" size={18} />Choose files</Choose></div>
    {files.length > 0 && <ul className="divide-y border-y">{files.map((f, k) => <li key={k} className="flex items-center gap-3 py-1 text-sm"><Icon k="receipt" size={18} /><span className="flex-1 truncate">{f.name}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${f.name}`} title="Remove" onClick={() => set({ files: files.filter((_, j) => j !== k) })}><Icon k="close" size={18} /></Button></li>)}</ul>}
    <div className="grid gap-1.5"><label htmlFor="add-receipt-text" className="block text-sm font-normal">Text</label><Textarea id="add-receipt-text" rows={5} className="min-h-32 md:text-base md:pointer-fine:text-sm" value={text} onChange={e => set({ text: e.target.value })} placeholder={'2 Nov 2026\nMerino crew neck, navy, M   39.90'} /></div>
    <Button type="button" className="justify-self-start" disabled={busy || !files.length && !text.trim()} onClick={send}>{busy ? 'Uploading' : 'Read'}</Button>
  </div>;
  return <div className="grid gap-10">{work.length > 0 && <Spinner label={work[0].step ?? 'Reading receipt'} />}<Orders drafts={mine.filter(d => d.state !== 'working')} x={x} />{form}</div>;
}
