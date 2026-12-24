import { Field } from '../../../components/ui/Field.tsx';
import { Input } from '../../../components/ui/input.tsx';

export interface TabletNameFieldProps {
  value: string;
  onChange: (name: string) => void;
  placeholder: string;
}

/** The place where it hangs is its name. */
export const TabletNameField = ({ value, onChange, placeholder }: TabletNameFieldProps) => (
  <Field label="Name">
    <Input
      className="h-11"
      value={value}
      onChange={event => onChange(event.target.value)}
      placeholder={placeholder}
      maxLength={40}
      autoComplete="off"
    />
  </Field>
);
