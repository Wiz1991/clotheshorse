import type { KeyboardEvent } from 'react';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { cn } from '../../lib/cn.ts';

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** For the box around it. */
  className: string;
  inputClassName: string;
  hasFocus?: boolean;
}

/** Enter only puts the keyboard of the phone away: the list follows every letter. */
function hideKeyboard(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') {
    event.preventDefault();
    event.currentTarget.blur();
  }
}

export const SearchField = ({
  value,
  onChange,
  className,
  inputClassName,
  hasFocus,
}: SearchFieldProps) => (
  <label className={cn('relative', className)}>
    <span className="sr-only">Search</span>
    <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted-foreground">
      <Icon name="search" size={18} />
    </span>
    <Input
      type="search"
      autoFocus={hasFocus}
      enterKeyHint="search"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      placeholder="Search"
      className={inputClassName}
      value={value}
      onChange={event => onChange(event.target.value)}
      onKeyDown={hideKeyboard}
    />
  </label>
);
