import { useEffect, useRef, useState } from 'react';
import type { Fibre } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { FieldMark } from './FormField.tsx';
import { NumberInput } from './NumberInput.tsx';
import { TextInput } from './TextInput.tsx';

/** A fibre that is still being typed. */
interface FibreRow {
  fibre: string;
  pct?: number;
}

const EMPTY_ROW: FibreRow = { fibre: '' };

const isFinished = (row: FibreRow): row is Fibre =>
  !!row.fibre.trim() && row.pct !== undefined && row.pct > 0 && row.pct <= 100;

const toRows = (fibres: Fibre[]): FibreRow[] => (fibres.length ? fibres : [EMPTY_ROW]);

/** The rows being typed live here. Only finished ones are passed on. */
function useFibreRows(value: Fibre[], onChange: (fibres: Fibre[]) => void) {
  const [rows, setRows] = useState(() => toRows(value));
  const lastSent = useRef(JSON.stringify(value));
  // what comes back from outside is our own change, unless it is something else than was sent
  useEffect(() => {
    const incoming = JSON.stringify(value);
    if (incoming !== lastSent.current) {
      lastSent.current = incoming;
      setRows(toRows(value));
    }
  }, [value]);

  const change = (next: FibreRow[]) => {
    setRows(next);
    const finished = next
      .filter(isFinished)
      .map(({ fibre, pct }) => ({ fibre: fibre.trim().toLowerCase(), pct }));
    lastSent.current = JSON.stringify(finished);
    onChange(finished);
  };
  const total = rows.reduce((sum, row) => sum + (row.fibre ? (row.pct ?? 0) : 0), 0);
  const changeRow = (index: number, patch: Partial<FibreRow>) =>
    change(rows.map((row, other) => (other === index ? { ...row, ...patch } : row)));

  return {
    rows,
    total,
    /** A new fibre starts with what is missing to 100. */
    nameFibre: (index: number, fibre: string) => {
      const rest = fibre ? Math.max(0, 100 - total) || undefined : undefined;
      changeRow(index, { fibre, pct: rows[index].pct ?? rest });
    },
    setShare: (index: number, pct: number | undefined) => changeRow(index, { pct }),
    remove: (index: number) =>
      change(rows.length > 1 ? rows.filter((_, other) => other !== index) : [EMPTY_ROW]),
    add: () => {
      const rest = total && total < 100 ? 100 - total : undefined;
      setRows([...rows, { fibre: '', pct: rest }]);
    },
  };
}

const SUGGESTIONS_ID = 'dresser-fibres';
const MOST_FIBRES = 8;
const FIBRES = [
  'cotton',
  'organic cotton',
  'wool',
  'merino wool',
  'cashmere',
  'linen',
  'silk',
  'viscose',
  'lyocell',
  'modal',
  'polyester',
  'polyamide',
  'nylon',
  'acrylic',
  'elastane',
  'alpaca',
  'mohair',
  'leather',
  'suede',
  'down',
];

interface MaterialFieldProps {
  value: Fibre[];
  onChange: (fibres: Fibre[]) => void;
  needsCheck: boolean;
}

/** What it is made of, in percent. */
export function MaterialField({ value, onChange, needsCheck }: MaterialFieldProps) {
  const { rows, total, nameFibre, setShare, remove, add } = useFibreRows(value, onChange);
  const isTotalOff = rows.some(row => row.fibre) && Math.round(total) !== 100;
  return (
    <div className="col-span-full grid gap-1.5" role="group" aria-label="Material">
      <div className="flex items-baseline gap-2 text-sm">
        <span className="font-medium">Material</span>
        {needsCheck && <FieldMark />}
      </div>
      {rows.map((row, index) => (
        <FibreInputs
          key={index}
          row={row}
          number={index + 1}
          onName={fibre => nameFibre(index, fibre)}
          onShare={pct => setShare(index, pct)}
          onRemove={rows.length > 1 || row.fibre ? () => remove(index) : undefined}
        />
      ))}
      <datalist id={SUGGESTIONS_ID}>
        {FIBRES.map(fibre => (
          <option key={fibre} value={fibre} />
        ))}
      </datalist>
      {isTotalOff && (
        <div className="flex min-h-9 items-center justify-between gap-3">
          {rows.length < MOST_FIBRES && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="px-0 font-normal"
              onClick={add}
            >
              Add fibre
            </Button>
          )}
          <span className="text-[13px] text-warn" role="status">
            Total {Math.round(total)}%
          </span>
        </div>
      )}
    </div>
  );
}

interface FibreInputsProps {
  row: FibreRow;
  number: number;
  onName: (fibre: string) => void;
  onShare: (pct: number | undefined) => void;
  /** Left out when there is nothing to remove. */
  onRemove?: () => void;
}

const FibreInputs = ({ row, number, onName, onShare, onRemove }: FibreInputsProps) => (
  <div className="flex gap-2">
    <TextInput
      aria-label={`Fibre ${number}`}
      list={SUGGESTIONS_ID}
      autoCapitalize="none"
      maxLength={40}
      placeholder="Cotton"
      value={row.fibre}
      onChange={onName}
    />
    <span className="relative w-20 shrink-0">
      <NumberInput
        aria-label={`Percent of fibre ${number}`}
        placeholder="100"
        className="pr-7"
        value={row.pct}
        onChange={onShare}
      />
      <span
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
        aria-hidden="true"
      >
        %
      </span>
    </span>
    {onRemove && (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${row.fibre || 'fibre'}`}
        title="Remove"
        onClick={onRemove}
      >
        <Icon name="close" size={16} />
      </Button>
    )}
  </div>
);
