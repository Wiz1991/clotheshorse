import type { ReactNode } from 'react';
import { Switch } from './switch.tsx';

export interface ToggleRowProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  children: ReactNode;
}

/** A line of text with a switch at its end. The whole line can be tapped. */
export const ToggleRow = ({ isOn, onChange, children }: ToggleRowProps) => (
  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-[15px]">
    <span>{children}</span>
    <Switch checked={isOn} onCheckedChange={onChange} />
  </label>
);
