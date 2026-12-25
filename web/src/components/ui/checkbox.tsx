import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon } from 'lucide-react';
import { cn } from '../../lib/cn.ts';

export const Checkbox = ({ className, ...props }: CheckboxPrimitive.Root.Props) => (
  <CheckboxPrimitive.Root
    className={cn(
      'grid size-4 shrink-0 place-content-center rounded-[4px] border border-input transition-[background-color,border-color,box-shadow,scale] outline-none active:scale-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:opacity-50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground dark:bg-input/30 dark:data-checked:bg-primary',
      className,
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator className="grid animate-tick place-content-center">
      <CheckIcon className="size-3.5" />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
);
