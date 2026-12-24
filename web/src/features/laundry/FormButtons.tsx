import { type ReactNode, useContext } from 'react';
import { SheetInPlace } from '../../components/ui/Sheet.tsx';
import { FOOT } from '../../ui/PlanBits.tsx';

/** The buttons at the end: a bar that stays in sight in a dialog, a plain row on the page. */
export function FormButtons({ children }: { children: ReactNode }) {
  const isOnPage = useContext(SheetInPlace);
  return <div className={isOnPage ? 'flex justify-end gap-2' : FOOT}>{children}</div>;
}
