import { readNumber } from './read-number.ts';
import { TextInput, type TextInputProps } from './TextInput.tsx';

export interface NumberInputProps
  extends Omit<TextInputProps, 'value' | 'onChange' | 'isMultiline'> {
  value?: number;
  onChange: (value: number | undefined) => void;
  /** Digits after the point. Whole numbers stay without. */
  digits?: number;
}

function formatNumber(value: number | undefined, digits?: number) {
  if (value === undefined) {
    return '';
  }
  return digits && value % 1 ? value.toFixed(digits) : String(value);
}

/** A text input for a number, so that a comma works too. */
export const NumberInput = ({ value, onChange, digits, ...rest }: NumberInputProps) => (
  <TextInput
    inputMode="decimal"
    {...rest}
    value={formatNumber(value, digits)}
    onChange={text => onChange(readNumber(text))}
  />
);
