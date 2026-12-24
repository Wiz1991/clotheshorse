import type { ReactNode } from 'react';
import { StateIcon } from '../../components/ui/StateIcon.tsx';
import { cn } from '../../lib/cn.ts';

const CELL = 'py-2.5 pr-2.5 text-left font-normal whitespace-nowrap';

export interface ResultTableProps {
  caption?: ReactNode;
  columns: string[];
  children: ReactNode;
}

/** The numbers behind a verdict, one row for each part of the garment. */
export const ResultTable = ({ caption, columns, children }: ResultTableProps) => (
  <table className="w-full border-y text-[13px] sm:text-sm">
    {caption}
    <thead>
      <tr className="border-b">
        {columns.map(title => (
          <th
            key={title}
            scope="col"
            className="py-2 pr-2.5 text-left font-normal text-muted-foreground last:pr-0"
          >
            {title}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="divide-y">{children}</tbody>
  </table>
);

export const PartCell = ({ children }: { children: ReactNode }) => (
  <th scope="row" className={CELL}>
    {children}
  </th>
);

export const ValueCell = ({ isNumber, children }: { isNumber?: boolean; children: ReactNode }) => (
  <td className={cn(CELL, isNumber && 'tabular-nums')}>{children}</td>
);

export const ResultCell = ({ state, text }: { state: 'ok' | 'warn' | 'bad'; text: string }) => (
  <ValueCell>
    <span className="flex items-center gap-1">
      <StateIcon state={state} />
      {text}
    </span>
  </ValueCell>
);
