import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.tsx';
import type { FieldTie } from './FormField.tsx';

export type Choice = [value: string, text: string];

export interface ChoiceSelectProps extends Partial<FieldTie> {
  value: string;
  onChange: (value: string) => void;
  /** Either a flat list, or one with titles. */
  options?: Choice[];
  groups?: [title: string, options: Choice[]][];
  placeholder?: string;
}

const Options = ({ options }: { options: Choice[] }) =>
  options.map(([value, text]) => (
    <SelectItem key={value} value={value} className="min-h-11 pointer-fine:min-h-8">
      {text}
    </SelectItem>
  ));

/** One of more than three. */
export const ChoiceSelect = ({
  value,
  onChange,
  options = [],
  groups,
  placeholder,
  ...tie
}: ChoiceSelectProps) => (
  <Select value={value} onValueChange={picked => picked && onChange(picked)}>
    <SelectTrigger
      {...tie}
      className="h-11! w-full border-input text-base dark:bg-input/30 pointer-fine:h-9! pointer-fine:text-sm"
    >
      <SelectValue placeholder={placeholder} />
    </SelectTrigger>
    <SelectContent position="popper" className="max-h-80">
      {groups ? (
        groups.map(([title, choices]) => (
          <SelectGroup key={title}>
            <SelectLabel>{title}</SelectLabel>
            <Options options={choices} />
          </SelectGroup>
        ))
      ) : (
        <Options options={options} />
      )}
    </SelectContent>
  </Select>
);
