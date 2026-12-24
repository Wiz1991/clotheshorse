import type { Fibre } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { FieldMark } from './FormField.tsx';
import { NumberInput } from './NumberInput.tsx';
import { TextInput } from './TextInput.tsx';
import { type FibreRow, useFibreRows } from './use-fibre-rows.ts';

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

export interface MaterialFieldProps {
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
