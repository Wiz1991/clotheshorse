import { type ChangeEvent, type InputHTMLAttributes, useEffect, useRef, useState } from 'react';
import { Input } from '../../../components/ui/input.tsx';
import { Textarea } from '../../../components/ui/textarea.tsx';
import { cn } from '../../../lib/cn.ts';

/** 44 px and 16 px text on touch (smaller text makes iPhones and iPads zoom in), shop size with a mouse. */
export const INPUT_SIZE = 'h-11 md:text-base pointer-fine:h-9 md:pointer-fine:text-sm';

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  /** More than one line. Of the other properties only the id, the length and the placeholder count then. */
  isMultiline?: boolean;
}

/** Keeps what is being typed, even when the value outside arrives late. */
export function TextInput({ value, onChange, isMultiline, className, ...rest }: TextInputProps) {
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
  if (isMultiline) {
    return (
      <Textarea
        id={rest.id}
        {...typing}
        rows={2}
        maxLength={rest.maxLength}
        placeholder={rest.placeholder}
        className={cn('md:text-base md:pointer-fine:text-sm', className)}
      />
    );
  }
  return (
    <Input
      type="text"
      autoComplete="off"
      {...rest}
      {...typing}
      className={cn(INPUT_SIZE, className)}
    />
  );
}
