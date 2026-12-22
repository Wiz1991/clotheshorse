// A barcode, a number on a tag, a shop link or a few words. All of them go to the same place, which works out what it was given.
import { useState } from 'react';
import type { Draft, ShopMatch } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { forUpload, readCode } from '../../lib/photo.ts';
import { useApp } from '../../lib/store.tsx';
import { money } from '../../lib/words.ts';
import { Icon, mediaUrl, Spinner } from '../kit.tsx';
import { Head } from '../Pieces.tsx';
import { Button } from '../shadcn/button.tsx';
import { Input } from '../shadcn/input.tsx';
import { Choose } from './Choose.tsx';
import { DraftBox, Grid } from './DraftBox.tsx';
import type { D } from './drafts.ts';

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
/** More than one product fits: pick it from the pictures. The same draft goes on with the chosen page. */
export function Matches({ d, x, none }: { d: Draft; x: D; none: () => void }) {
  const [busy, setBusy] = useState(''), pick = async (c: ShopMatch) => { setBusy(c.url); await x.act('POST', '/api/lookup', { text: c.url, draft: d.id }); setBusy(''); };
  return <section><div className="mb-5 flex items-center justify-between gap-4"><h1 className="text-2xl font-medium">Matches</h1><Button type="button" variant="outline" size="sm" disabled={!!busy} onClick={none}>None</Button></div>
    <Grid>{d.candidates!.map(c => { const p = c.image && /^[\w-]+$/.test(c.image) ? mediaUrl(c.image, 480) : null; return <button type="button" key={c.url} disabled={!!busy} onClick={() => pick(c)} className="block self-start text-left disabled:opacity-60">
      <span className="relative mb-2.5 grid aspect-[4/5] place-items-center overflow-hidden bg-tile text-neutral-400">{p ? <img src={p} alt="" loading="lazy" className="size-full object-cover" /> : <Icon k="tag" size={28} />}{busy === c.url && <span className="absolute bottom-2 left-2 bg-background px-2 py-1"><Spinner label="Loading" /></span>}</span>
      <span className="line-clamp-2 text-sm">{c.name}</span><span className="block truncate text-[13px] text-muted-foreground">{[c.brand, c.colour].filter(Boolean).join(' · ') || host(c.url)}</span>{c.price !== undefined && <span className="block text-[13px]">{money(c.price, c.currency)}</span>}</button>; })}</Grid></section>;
}
const typed = { barcode: '', link: '' };
export function Code({ kind, drafts, x }: { kind: 'barcode' | 'link'; drafts: Draft[]; x: D }) {
  const { act, say } = useApp(), [t, setT] = useState(typed[kind]), [scan, setScan] = useState(''), [busy, setBusy] = useState(false), mine = drafts.filter(d => d.from === 'code' || d.from === 'link'), work = mine.filter(d => d.state === 'working'), done = mine.filter(d => d.state !== 'working').sort((a, b) => b.created - a.created), link = kind === 'link';
  const put = (v: string) => { typed[kind] = v; setT(v); }, find = async (v = t) => { const q = v.trim(); if (!q) return; setBusy(true); if (await act('POST', '/api/lookup', { text: q })) put(''); setBusy(false); };
  const tag = async ([f]: File[]) => {
    setScan('Reading barcode');
    try {
      let c = await readCode(f).catch(e => { if (e?.constructor?.name === 'BadPicture') throw e; return null; });
      if (!c) { const b = new FormData(); b.append('file', await forUpload(f), 'tag.jpg'); c = (await api<{ data: { text: string; format: string } | null }>('POST', '/api/capture/code', b)).data; }
      if (!c) say('No barcode found, move closer', { bad: true }); else { put(c.text); setScan(''); await find(c.text); }
    } catch (e) { say((e as Error).message, { bad: true }); } setScan('');
  };
  return <div className="grid gap-10">
    <form className="grid max-w-xl gap-4" onSubmit={e => { e.preventDefault(); find(); }}>
      {!link && <Choose camera className="justify-self-start" on={tag}><Icon k="code" size={18} />Scan</Choose>}
      <div className="grid gap-1.5"><label htmlFor="add-find" className="block text-sm">{link ? 'Product page' : 'Number or name'}</label>
        <div className="flex gap-2"><Input id="add-find" type="text" inputMode={link ? 'url' : 'text'} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search" className="h-11 md:text-base pointer-fine:h-10 md:pointer-fine:text-sm" value={t} onChange={e => put(e.target.value)} onPaste={e => { const v = e.clipboardData.getData('text').trim(); if (/\n/.test(v)) { e.preventDefault(); find(v); } /* text of a whole page: this field would drop the line breaks it is read by */ }} placeholder={link ? 'https://' : 'Uniqlo 450531'} />
          <Button type="submit" variant={link ? 'default' : 'outline'} disabled={busy || !t.trim()}>Find</Button></div></div>
      {scan && <Spinner label={scan} />}
    </form>
    {work.length > 0 && <div className="grid gap-2">{work.map(d => <Spinner key={d.id} label={[d.step ?? 'Searching', d.item.name ?? d.item.code ?? (d.item.url && host(d.item.url))].filter(Boolean).join(' · ')} />)}</div>}
    {done.length > 0 && <section><Head title="To review" note={done.length} /><Grid>{done.map(d => <DraftBox key={d.id} d={d} x={x} />)}</Grid></section>}
  </div>;
}
