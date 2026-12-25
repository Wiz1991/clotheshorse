import { Progress as ProgressPrimitive } from '@base-ui/react/progress';

export const Progress = (props: ProgressPrimitive.Root.Props) => (
  <ProgressPrimitive.Root {...props}>
    <ProgressPrimitive.Track className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
      <ProgressPrimitive.Indicator className="h-full bg-primary transition-[width] duration-(--sheet-time) ease-(--sheet)" />
    </ProgressPrimitive.Track>
  </ProgressPrimitive.Root>
);
