import { Select } from '@base-ui/react/select';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '../../lib/cn.ts';
import { POPUP } from './dropdown-menu.tsx';

export type Choice = readonly [value: string, text: string];
export type ChoiceGroup = readonly [title: string, options: readonly Choice[]];

interface ChoiceSelectProps extends Omit<Select.Trigger.Props, 'onChange' | 'value'> {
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
    <Select.Item
      key={value}
      value={value}
      className="relative flex min-h-11 cursor-default items-center rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none select-none data-highlighted:bg-accent pointer-fine:min-h-8"
    >
      <Select.ItemText>{text}</Select.ItemText>
      <Select.ItemIndicator className="absolute right-2">
        <CheckIcon className="size-4 text-muted-foreground" />
      </Select.ItemIndicator>
    </Select.Item>
  ));

/** One of more than three. As wide as its place, unless `className` says otherwise. */
export const ChoiceSelect = ({
  value,
  onChange,
  options = [],
  groups = [],
  placeholder,
  align = 'center',
  className = 'w-full',
  ...props
}: ChoiceSelectProps) => {
  const items = [...options, ...groups.flatMap(([, choices]) => choices)];
  return (
    <Select.Root
      items={items.map(([value, label]) => ({ value, label }))}
      value={value || null}
      onValueChange={picked => picked && onChange(picked)}
    >
      <Select.Trigger
        className={cn(
          'flex h-11 w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 text-sm whitespace-nowrap outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:opacity-50 pointer-fine:h-9 dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
          className,
        )}
        {...props}
      >
        <Select.Value
          placeholder={placeholder}
          className="truncate data-placeholder:text-muted-foreground"
        />
        <Select.Icon>
          <ChevronDownIcon className="size-4 text-muted-foreground" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align={align}
          sideOffset={4}
          alignItemWithTrigger={false}
          className="z-50"
        >
          <Select.Popup
            className={cn(
              POPUP,
              'max-h-[min(20rem,var(--available-height))] min-w-(--anchor-width)',
            )}
          >
            {listOptions(options)}
            {groups.map(([title, choices]) => (
              <Select.Group key={title}>
                <Select.GroupLabel className="px-2 py-1.5 text-xs text-muted-foreground">
                  {title}
                </Select.GroupLabel>
                {listOptions(choices)}
              </Select.Group>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
};
