// Order emails: connect the mailbox, choose how far back, look for clothes.
import { useEffect, useState } from 'react';
import type { Draft, Integration } from '../../../../../shared/types.ts';
import { ConnectGoogle } from '../../../components/ConnectGoogle.tsx';
import { GmailMark } from '../../../components/GoogleMarks.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { EmptyState } from '../../../components/ui/EmptyState.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { SegmentedControl } from '../../../components/ui/SegmentedControl.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { api } from '../../../lib/api.ts';
import { dropFullStop } from '../../../lib/drop-full-stop.ts';
import { useApp } from '../../../lib/store.tsx';

const RANGES: [months: string, text: string][] = [
  ['3', '3 months'],
  ['12', '1 year'],
  ['36', '3 years'],
];

export function MailWay({ drafts }: { drafts: Draft[] }) {
  const { s: state } = useApp();
  const mailbox = state.integrations.find(({ id }) => id === 'mail');
  if (!mailbox || mailbox.state === 'off') {
    return <ConnectMail />;
  }
  const found = drafts.filter(draft => draft.from === 'mail');
  const working = found.filter(draft => draft.state === 'working');
  const isReading = working.length > 0 || /^(reading|looking)\b/i.test(mailbox.detail ?? '');
  return (
    <div className="grid gap-8">
      {mailbox.state === 'error' && <MailProblem mailbox={mailbox} />}
      {isReading && <Spinner label={working[0]?.step ?? mailbox.detail ?? 'Reading orders'} />}
      <FindOrders
        mailbox={mailbox}
        hasOrders={found.length > working.length}
        isHidden={isReading}
      />
    </div>
  );
}

/** Whether this server can offer it is only asked here, where somebody is about to press it. */
function useGoogleReady() {
  const [isReady, setIsReady] = useState<boolean | null>(null);
  useEffect(() => {
    api<{ data: { google: { ready: boolean } } }>('GET', '/api/secrets').then(
      answer => setIsReady(answer.data.google.ready),
      () => setIsReady(false),
    );
  }, []);
  return isReady;
}

function ConnectMail() {
  const isReady = useGoogleReady();
  return (
    <EmptyState title="Find clothes in your order emails" drawing="parcels">
      {isReady === false ? (
        <p className="text-sm text-muted-foreground">Gmail is not set up on this server</p>
      ) : (
        <ConnectGoogle
          part="mail"
          isReady={!!isReady}
          variant="outline"
          size="lg"
          className="h-12! gap-3"
        >
          <GmailMark />
          Connect Gmail
        </ConnectGoogle>
      )}
    </EmptyState>
  );
}

const MailProblem = ({ mailbox }: { mailbox: Integration }) => (
  <div className="flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm" role="alert">
    <p className="flex flex-1 gap-2">
      <Icon name="warn" size={18} stroke="var(--destructive)" />
      {mailbox.detail ?? 'Mailbox did not answer'}
    </p>
    <ConnectGoogle part="mail" isAgain variant="outline" />
  </div>
);

interface FindOrdersProps {
  mailbox: Integration;
  /** Some were found, so looking for more is not the main thing any more. */
  hasOrders: boolean;
  /** While the mailbox is read. What was chosen stays. */
  isHidden: boolean;
}

function FindOrders({ mailbox, hasOrders, isHidden }: FindOrdersProps) {
  const { act } = useApp();
  const [months, setMonths] = useState('12');
  const [hasAsked, setHasAsked] = useState(false);
  if (isHidden) {
    return null;
  }
  const find = async () => {
    if (await act('POST', '/api/mail/scan', { months: Number(months) })) {
      setHasAsked(true);
    }
  };
  const news = mailbox.detail && mailbox.detail !== 'Connected' ? mailbox.detail : 'No new orders';
  return (
    <div className="grid justify-items-start gap-4">
      <SegmentedControl label="Range" value={months} onChange={setMonths} options={RANGES} />
      <Button type="button" variant={hasOrders ? 'outline' : 'default'} onClick={find}>
        Find orders
      </Button>
      {hasAsked && !hasOrders && (
        <p className="text-sm text-muted-foreground" role="status">
          {dropFullStop(news)}
        </p>
      )}
    </div>
  );
}
