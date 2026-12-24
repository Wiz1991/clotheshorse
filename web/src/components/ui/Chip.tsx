import type { ReactNode } from 'react';
import { Button } from './button.tsx';

export interface ChipProps {
  isOn?: boolean;
  onClick: () => void;
  children: ReactNode;
  /** When the word on it does not say enough. */
  label?: string;
}

/** One of several filters or tags that can be on at the same time. */
export const Chip = ({ isOn = false, onClick, children, label }: ChipProps) => (
  <Button
    type="button"
    variant={isOn ? 'default' : 'outline'}
    size="sm"
    className="font-normal"
    aria-pressed={isOn}
    aria-label={label}
    onClick={onClick}
  >
    {children}
  </Button>
);
