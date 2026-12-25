import { cva } from 'class-variance-authority';
import { SlidingMark } from './SlidingMark.tsx';

const segment = cva(
  'whitespace-nowrap transition-colors duration-200 [-webkit-tap-highlight-color:transparent] not-first:border-l aria-pressed:text-primary-foreground',
  {
    variants: {
      size: { default: 'h-11 px-4 text-sm pointer-fine:h-9', big: 'h-14 px-5 text-base' },
    },
    defaultVariants: { size: 'default' },
  },
);

export interface SegmentedControlProps<Value extends string> {
  /** Empty when nothing is chosen yet. */
  value: Value | '';
  onChange: (value: Value) => void;
  options: [value: Value, text: string][];
  label: string;
  /** For the wall tablet. */
  size?: 'default' | 'big';
}

/** One of two or three. More than that is a Select. */
export const SegmentedControl = <Value extends string>({
  value,
  onChange,
  options,
  label,
  size,
}: SegmentedControlProps<Value>) => (
  <div
    className="relative isolate inline-flex max-w-full justify-self-start overflow-x-auto rounded-md border"
    role="group"
    aria-label={label}
  >
    {options.map(([option, text]) => (
      <button
        type="button"
        key={option}
        aria-pressed={option === value}
        onClick={() => onChange(option)}
        className={segment({ size })}
      >
        {text}
      </button>
    ))}
    <SlidingMark chosen="[aria-pressed=true]" className="bg-primary" />
  </div>
);
