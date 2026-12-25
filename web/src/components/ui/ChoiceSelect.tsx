import type { ComponentProps } from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from './select.tsx';

export type Choice = readonly [value: string, text: string];
export type ChoiceGroup = readonly [title: string, options: readonly Choice[]];

interface ChoiceSelectProps extends Omit<ComponentProps<typeof SelectTrigger>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  options?: readonly Choice[];
  /** Options under a title, below the others. */
  groups?: readonly ChoiceGroup[];
  placeholder?: string;
  align?: 'start' | 'center' | 'end';
}

const listOptions = (options: readonly Choice[]) =>
  options.map(([value, text]) => (
    <SelectItem key={value} value={value}>
      {text}
    </SelectItem>
  ));

/** One of more than three. As wide as its place, unless `className` says otherwise. */
export const ChoiceSelect = ({
  value,
  onChange,
  options = [],
  groups = [],
  placeholder,
  align,
  className = 'w-full',
  ...props
}: ChoiceSelectProps) => (
  <Select value={value} onValueChange={picked => picked && onChange(picked)}>
    <SelectTrigger {...props} className={`h-11! pointer-fine:h-9! ${className}`}>
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
    <SelectContent position="popper" align={align} className="max-h-80">
      {listOptions(options)}
      {groups.map(([title, choices]) => (
        <SelectGroup key={title}>
          <SelectLabel>{title}</SelectLabel>
          {listOptions(choices)}
        </SelectGroup>
      ))}
    </SelectContent>
  </Select>
);
