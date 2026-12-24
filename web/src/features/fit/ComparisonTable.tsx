import type { Item } from '../../../../shared/types.ts';
import { describeDifference, type Judged } from '../../lib/fitcheck/index.ts';
import { PartCell, ResultCell, ResultTable, ValueCell } from './ResultTable.tsx';
import { useUnit } from './use-unit.ts';

const RESULTS = {
  same: { state: 'ok', text: 'Same' },
  noticeable: { state: 'warn', text: 'Slightly different' },
  size: { state: 'bad', text: 'A size apart' },
} as const;

/** The difference from the best-fitting piece. */
export function ComparisonTable({ best, judged }: { best: Item; judged: Judged }) {
  const unit = useUnit();
  if (!judged.ref) {
    return null;
  }
  // with rows of its own the verdict has a title above this table already
  const isTitled = judged.rows.length > 0;
  const caption = (
    <caption className={isTitled ? 'sr-only' : 'pb-2 text-left text-[13px] text-muted-foreground'}>
      Compared with {best.name}
    </caption>
  );
  return (
    <ResultTable caption={caption} columns={['Part', 'Difference', 'Result']}>
      {judged.ref.rows.map(row => (
        <tr key={row.part}>
          <PartCell>{row.part}</PartCell>
          <ValueCell>{describeDifference(row, unit)}</ValueCell>
          <ResultCell {...RESULTS[row.k]} />
        </tr>
      ))}
    </ResultTable>
  );
}
