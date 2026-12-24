import type { Way } from './add-ways.ts';
import type { Drafts } from './drafts/use-drafts.ts';
import { PhotoWay } from './photos/PhotoWay.tsx';
import { CodeWay } from './ways/CodeWay.tsx';
import { MailWay } from './ways/MailWay.tsx';
import { ReceiptWay } from './ways/ReceiptWay.tsx';

export interface WayContentProps {
  way: Way;
  drafts: Drafts;
  /** It stands beside the list. */
  isInPanel?: boolean;
}

export function WayContent({ way, drafts, isInPanel }: WayContentProps) {
  const listed = drafts.state.drafts;
  switch (way.id) {
    case 'photos':
      return <PhotoWay say={drafts.say} isInPanel={isInPanel} />;
    case 'receipt':
      return <ReceiptWay drafts={listed} />;
    case 'email':
      return <MailWay drafts={listed} />;
    default:
      return <CodeWay key={way.id} kind={way.id} drafts={listed} />;
  }
}
