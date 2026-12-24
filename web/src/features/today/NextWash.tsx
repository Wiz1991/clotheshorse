import { type ReactNode, useMemo } from 'react';
import { dryText, type Planned } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import {
  findDeadlines,
  type Load,
  listRuns,
  type Run,
  sortIntoLoads,
  startLoad,
} from '../laundry/loads.ts';
import { LoadDeadline } from '../planning/LoadDeadline.tsx';
import { LoadSettings } from '../planning/LoadSettings.tsx';
import { getStartIcon, getStartWord } from '../planning/load-words.ts';
import { NextLinkName, NextRow } from './NextRow.tsx';

/** The load that something needs soonest. Without one, what is in the machine or drying. Everything else is on Laundry. */
export function NextWash({ coming }: { coming: Planned[] }) {
  const { s: state } = useApp();
  const deadlines = useMemo(() => findDeadlines(state, coming), [state, coming]);
  const urgent = useMemo(
    () => sortIntoLoads(state, deadlines).find(load => load.due),
    [state, deadlines],
  );
  const [run] = useMemo(() => listRuns(state), [state]);
  const row = useWashRow({ urgent, run });
  if (!row) {
    return null;
  }
  // one row for both: when a load is started its button becomes the one of the running wash, and keeps the focus
  return (
    <li className="py-4">
      <NextRow
        words={
          <a href={`#laundry-${row.id}`} className="group block no-underline">
            <NextLinkName>{row.name}</NextLinkName>
            {row.lines}
          </a>
        }
        items={row.items}
      >
        <Button variant="outline" aria-label={`${row.action}, ${row.name}`} onClick={row.onAction}>
          <Icon name={row.icon} />
          {row.action}
        </Button>
      </NextRow>
    </li>
  );
}

const lowerFirstLetter = (text: string) => text[0].toLowerCase() + text.slice(1);

interface WashRow {
  id: string;
  name: string;
  lines: ReactNode;
  items: Item[];
  icon: IconName;
  /** The word on the button. */
  action: string;
  onAction: () => void;
}

/** What the row says about the load to start, or about the wash that runs. */
function useWashRow({ urgent, run }: { urgent?: Load; run?: Run }): WashRow | null {
  const { s: state, act } = useApp();
  if (urgent) {
    const { w: load, due } = urgent;
    return {
      id: load.id,
      name: load.name,
      lines: (
        <>
          <LoadSettings load={load} />
          <LoadDeadline load={load} by={due!.by} reason={due!.for} />
        </>
      ),
      items: load.items,
      icon: getStartIcon(load.k),
      action: getStartWord(load.k),
      onAction: () => startLoad(act, load),
    };
  }
  if (!run) {
    return null;
  }
  const stage = run.k === 'washing' ? 'Washing' : 'Drying';
  const readyWhen = lowerFirstLetter(dryText(run.items, state.now, state.settings));
  const ids = run.items.map(item => item.id);
  return {
    id: run.id,
    name: run.name,
    lines: (
      <>
        {stage}, {readyWhen}
      </>
    ),
    items: run.items,
    icon: 'clean',
    action: 'Clean',
    onAction: () => act('POST', '/api/laundry/dry', { ids }, 'Clean'),
  };
}
