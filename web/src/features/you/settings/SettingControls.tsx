// The controls that stand in a row of the settings.

import { type ComponentProps, type KeyboardEvent, useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { ChoiceSelect } from '../../../components/ui/ChoiceSelect.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { Switch } from '../../../components/ui/switch.tsx';
import { cn } from '../../../lib/cn.ts';

/** 44 px for a finger, 36 px with a mouse. */
export const TOUCH_HEIGHT = 'h-11 pointer-fine:h-9';

interface SettingButtonProps extends ComponentProps<typeof Button> {
  /** For a screen reader, where the word on the button is not enough without the row. */
  label?: string;
}

export const SettingButton = ({ label, ...rest }: SettingButtonProps) => (
  <Button type="button" variant="outline" size="sm" aria-label={label} {...rest} />
);

interface SettingSwitchProps {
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

export const SettingSelect = ({
  label,
  ...props
}: { label: string } & ComponentProps<typeof ChoiceSelect>) => (
  <ChoiceSelect aria-label={label} align="end" className="max-w-[11.5rem] sm:max-w-64" {...props} />
);

interface SettingInputProps extends Omit<ComponentProps<'input'>, 'value'> {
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
