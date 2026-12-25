import { Switch as SwitchPrimitive } from '@base-ui/react/switch';

export const Switch = (props: SwitchPrimitive.Root.Props) => (
  <SwitchPrimitive.Root
    className="group/switch inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent transition-[background-color,box-shadow] duration-200 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-primary data-disabled:opacity-50 data-unchecked:bg-input dark:data-unchecked:bg-input/80"
    {...props}
  >
    <SwitchPrimitive.Thumb className="pointer-events-none size-5 rounded-full bg-background transition-[translate,width] duration-(--snap-time) ease-(--snap) group-active/switch:w-6 data-checked:translate-x-[calc(38px-100%)] dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground" />
  </SwitchPrimitive.Root>
);
