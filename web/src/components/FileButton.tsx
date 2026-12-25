// A file input dressed as a button. The input itself lies over the button, so it is what gets the tap, the focus and the name.
import type { ChangeEvent, ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './ui/button.tsx';

const PICTURES = 'image/jpeg,image/png,image/webp';

interface FileInputProps {
  onFiles: (files: File[]) => void;
  /** Opens the camera straight away on a phone. */
  isCamera?: boolean;
  isMultiple?: boolean;
  /** The kinds of files. The default is pictures. */
  accept?: string;
  label?: string;
}

/** Covers the box it stands in, unseen. */
export function FileInput({
  onFiles,
  isCamera,
  isMultiple,
  accept = PICTURES,
  label,
}: FileInputProps) {
  const pass = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    // or choosing the same file again would do nothing
    event.target.value = '';
    if (files.length) {
      onFiles(files);
    }
  };
  return (
    <input
      type="file"
      className="absolute inset-0 size-full min-h-0 cursor-pointer opacity-0"
      accept={accept}
      multiple={isMultiple}
      aria-label={label}
      {...(isCamera && { capture: 'environment' as const })}
      onChange={pass}
    />
  );
}

export interface FileButtonProps
  extends FileInputProps,
    Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className' | 'title'> {
  children: ReactNode;
}

export const FileButton = ({
  children,
  variant,
  size,
  className,
  title,
  ...input
}: FileButtonProps) => (
  <Button
    asChild
    variant={variant}
    size={size}
    className={cn(
      'relative has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
      className,
    )}
  >
    <label title={title}>
      {children}
      <FileInput {...input} />
    </label>
  </Button>
);
