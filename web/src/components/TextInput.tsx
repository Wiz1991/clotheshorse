// Fields for what is typed. They keep it, even when the value outside arrives late.
import { type ChangeEvent, type ComponentProps, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn.ts';
import { Input, Textarea } from './ui/input.tsx';

interface TextInputProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  /** More than one line. Of the other properties only the length and the placeholder count then. */
  isMultiline?: boolean;
}

export function TextInput({ value, onChange, isMultiline, ...rest }: TextInputProps) {
  const [text, setText] = useState(value);
  const hasFocus = useRef(false);
  useEffect(() => {
    if (!hasFocus.current) {
      setText(value);
    }
  }, [value]);
  const typing = {
    value: text,
    onFocus: () => {
      hasFocus.current = true;
    },
    onBlur: () => {
      hasFocus.current = false;
    },
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setText(event.target.value);
      onChange(event.target.value);
    },
  };
  return isMultiline ? (
    <Textarea {...typing} rows={2} maxLength={rest.maxLength} placeholder={rest.placeholder} />
  ) : (
    <Input type="text" autoComplete="off" {...rest} {...typing} />
  );
}

/** The number in what was typed, with a comma or a point. Undefined when there is none, or it is below zero. */
function readNumber(text: string) {
  const number = Number.parseFloat(text.replace(/[^\d.,-]/g, '').replace(',', '.'));
  return Number.isFinite(number) && number >= 0 ? number : undefined;
}

interface NumberInputProps extends Omit<TextInputProps, 'value' | 'onChange' | 'isMultiline'> {
  value?: number;
  onChange: (value: number | undefined) => void;
  /** Digits after the point. Whole numbers stay without. */
  digits?: number;
  /** Stands at its end. */
  unit?: string;
}

/** A text input, so that a comma works too. */
export const NumberInput = ({
  value,
  onChange,
  digits,
  unit,
  className,
  ...rest
}: NumberInputProps) => (
  <span className="relative">
    <TextInput
      inputMode="decimal"
      className={cn(unit && 'pr-9', className)}
      {...rest}
      value={digits && value && value % 1 ? value.toFixed(digits) : String(value ?? '')}
      onChange={text => onChange(readNumber(text))}
    />
    {unit && (
      <span
        className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] text-muted-foreground"
        aria-hidden="true"
      >
        {unit}
      </span>
    )}
  </span>
);
