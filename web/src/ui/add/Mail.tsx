// Order emails: connect the mailbox, choose how far back, look for clothes.
import { useEffect, useState } from 'react';
import type { Draft } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { Connect, GmailMark } from '../Google.tsx';
import { Empty, Icon, Seg, Spinner } from '../kit.tsx';
import { Button } from '../shadcn/button.tsx';

/** Whether this server can offer it is only asked here, where somebody is about to press it. */
function NoMail() {
  const [ready, set] = useState<boolean | null>(null); useEffect(() => { api<{ data: { google: { ready: boolean } } }>('GET', '/api/secrets').then(r => set(r.data.google.ready), () => set(false)); }, []);
  return <Empty title="Find clothes in your order emails">{ready === false ? <p className="text-sm text-muted-foreground">Gmail is not set up on this server</p> : <Connect part="mail" ready={!!ready} variant="outline" size="lg" className="h-12! gap-3"><GmailMark />Connect Gmail</Connect>}</Empty>;
}
const RANGE: [string, string][] = [['3', '3 months'], ['12', '1 year'], ['36', '3 years']];
export function Mail({ drafts }: { drafts: Draft[] }) {
  const { s, act } = useApp(), box = s.integrations.find(i => i.id === 'mail'), [m, setM] = useState('12'), [asked, setAsked] = useState(0), mine = drafts.filter(d => d.from === 'mail'), work = mine.filter(d => d.state === 'working'), ready = mine.filter(d => d.state !== 'working');
  if (!box || box.state === 'off') return <NoMail />;
  const busy = work.length > 0 || /^(reading|looking)\b/i.test(box.detail ?? '');
  return <div className="grid gap-8">
    {box.state === 'error' && <div className="flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm" role="alert"><p className="flex flex-1 gap-2"><Icon k="warn" size={18} stroke="var(--destructive)" />{box.detail ?? 'Mailbox did not answer'}</p><Connect part="mail" again variant="outline" /></div>}
    {busy ? <Spinner label={work[0]?.step ?? box.detail ?? 'Reading orders'} />
      : <div className="grid justify-items-start gap-4"><Seg label="Range" value={m} set={setM} options={RANGE} /><Button type="button" variant={ready.length ? 'outline' : 'default'} onClick={async () => { if (await act('POST', '/api/mail/scan', { months: +m })) setAsked(Date.now()); }}>Find orders</Button>{asked > 0 && !ready.length && <p className="text-sm text-muted-foreground" role="status">{(box.detail && box.detail !== 'Connected' ? box.detail : 'No new orders').replace(/\.$/, '')}</p>}</div>}
  </div>;
}
