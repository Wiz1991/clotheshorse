// The controls that stand in a row of the settings.
import { type ComponentProps, type KeyboardEvent, useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Input } from '../../../components/ui/input.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.tsx';
import { Switch } from '../../../components/ui/switch.tsx';
import { cn } from '../../../lib/cn.ts';

/** 44 px for a finger, 36 px with a mouse. */
export const TOUCH_HEIGHT = 'h-11 pointer-fine:h-9';

export interface SettingButtonProps extends ComponentProps<typeof Button> {
  /** For a screen reader, where the word on the button is not enough without the row. */
  label?: string;
}

export const SettingButton = ({ label, ...rest }: SettingButtonProps) => (
  <Button type="button" variant="outline" size="sm" aria-label={label} {...rest} />
);

export interface SettingSwitchProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** The label is part of the target, so a finger does not have to hit the switch itself. */
export const SettingSwitch = ({ label, isOn, onChange }: SettingSwitchProps) => (
  <label className={cn('-my-1 flex cursor-pointer items-center pl-4', TOUCH_HEIGHT)}>
    <span className="sr-only">{label}</span>
    <Switch checked={isOn} onCheckedChange={onChange} />
  </label>
);

export interface SettingSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [value: string, text: string][];
}

export const SettingSelect = ({ label, value, onChange, options }: SettingSelectProps) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger
      aria-label={label}
      className="h-11! pointer-fine:h-9! max-w-[11.5rem] sm:max-w-64"
    >
      <SelectValue />
    </SelectTrigger>
    <SelectContent position="popper" align="end" className="max-h-80">
      {options.map(([option, text]) => (
        <SelectItem key={option} value={option} className="min-h-11 pointer-fine:min-h-8">
          {text}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

export interface SettingInputProps extends Omit<ComponentProps<'input'>, 'value'> {
  label: string;
  value: string;
  onSave: (value: string) => void;
}

/** Text that is saved when the person leaves the field or presses Enter. */
export function SettingInput({ label, value, onSave, ...rest }: SettingInputProps) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const save = () => {
    const typed = text.trim();
    if (typed !== value) {
      onSave(typed);
    }
  };
  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      setText(value);
    }
  };
  return (
    <Input
      {...rest}
      aria-label={label}
      className={cn('w-44 sm:w-56', TOUCH_HEIGHT)}
      value={text}
      onChange={event => setText(event.target.value)}
      onBlur={save}
      onKeyDown={handleKey}
    />
  );
}
