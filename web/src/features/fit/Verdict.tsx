import { Icon } from '../../components/ui/Icon.tsx';
import { StateIcon } from '../../components/ui/StateIcon.tsx';
import type { Judged } from '../../lib/fitcheck/index.ts';

/** A grey dash for unknown, so that it never looks like a pass. */
export const VerdictIcon = ({ verdict }: { verdict: Judged['k'] }) =>
  verdict === 'unknown' ? (
    <Icon name="minus" size={16} stroke="var(--muted-foreground)" />
  ) : (
    <StateIcon state={verdict} />
  );

export interface VerdictProps {
  verdict: Judged['k'];
  text: string;
}

/** Whether a garment fits, in one line. */
export const Verdict = ({ verdict, text }: VerdictProps) => (
  <p className="flex items-start gap-2 text-base font-medium [&>svg]:mt-1" role="status">
    <VerdictIcon verdict={verdict} />
    {text}
  </p>
);
