import { clsx } from 'clsx';
import { selectOf, type Wash } from '../../../../shared/washing.ts';

/** What to select on the machine: the programme largest, then the rest of it. With three or more of them the last gets a line of its own. */
export function SettingLines({ wash, firstClassName }: { wash: Wash; firstClassName: string }) {
  const [programme, ...rest] = selectOf(wash);
  const last = rest.length > 2 ? rest.pop() : undefined;
  return (
    <>
      <span className={clsx('block', firstClassName)}>{programme}</span>
      {rest.length > 0 && <span className="block">{rest.join(', ')}</span>}
      {last && <span className="block">{last}</span>}
      {wash.none && <span className="block text-base text-warn sm:text-xl">{wash.none}</span>}
    </>
  );
}
