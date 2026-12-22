// A file input dressed as a button. The input itself lies over the button, so it is what gets the tap, the focus and the name.
import { useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import { Button } from '../shadcn/button.tsx';
import { cn } from '../shadcn/cn.ts';

const PHONE = '(max-width:700px)', sub = (f: () => void) => { const m = matchMedia(PHONE); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
export const usePhone = () => useSyncExternalStore(sub, () => matchMedia(PHONE).matches);
interface File1 { on: (f: File[]) => void; /** opens the camera straight away on a phone */ camera?: boolean; many?: boolean; accept?: string; label?: string }
export const FileInput = ({ on, camera, many, accept = 'image/jpeg,image/png,image/webp', label }: File1) => <input type="file" className="absolute inset-0 size-full min-h-0 cursor-pointer opacity-0" accept={accept} multiple={many} aria-label={label} {...(camera && { capture: 'environment' as const })} onChange={e => { const f = [...e.target.files ?? []]; e.target.value = ''; if (f.length) on(f); }} />;
export const Choose = ({ on, camera, many, accept, label, children, variant, size, className }: File1 & Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className'> & { children: ReactNode }) =>
  <Button asChild variant={variant} size={size} className={cn('relative has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50', className)}><label>{children}<FileInput on={on} camera={camera} many={many} accept={accept} label={label} /></label></Button>;
