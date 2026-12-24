import { type ReactNode, useContext } from 'react';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { SHEET_FOOTER } from '../planning/control-classes.ts';

/** The buttons at the end: a bar that stays in sight in a dialog, a plain row on the page. */
export function FormButtons({ children }: { children: ReactNode }) {
  const isOnPage = useContext(SheetInPlace);
  return <div className={isOnPage ? 'flex justify-end gap-2' : SHEET_FOOTER}>{children}</div>;
}
