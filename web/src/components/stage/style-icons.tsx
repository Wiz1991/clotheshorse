import { CalendarDays, Coffee, Dumbbell, House, type LucideIcon, Wine } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Occasion } from '../../../../shared/types.ts';
import type { StyleTab } from './style-tabs.ts';

export type StyleIcon = (props: { size: number }) => ReactNode;

const fromLucide =
  (LucideDrawing: LucideIcon): StyleIcon =>
  ({ size }) => <LucideDrawing size={size} strokeWidth={1.5} aria-hidden="true" />;

/** For what lucide does not have, drawn like its icons. */
const fromLines =
  (lines: ReactNode): StyleIcon =>
  ({ size }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {lines}
    </svg>
  );

const Skateboard = fromLines(
  <>
    <path d="M2 6c.5 2.6 2 4 4.5 4h11c2.5 0 4-1.4 4.5-4" />
    <path d="M7 10v3M17 10v3" />
    <circle cx="7" cy="15.5" r="2.5" />
    <circle cx="17" cy="15.5" r="2.5" />
  </>,
);
const BowTie = fromLines(
  <>
    <path d="M9.5 10 3.7 6.200A1.1 1.1 0 0 0 2 7.100v9.800a1.1 1.1 0 0 0 1.7.9L9.5 14M14.5 10l5.8-3.800a1.1 1.1 0 0 1 1.7.9v9.800a1.1 1.1 0 0 1-1.7.9L14.5 14" />
    <rect x="9.5" y="9" width="5" height="6" rx="1.2" />
  </>,
);

export const STYLE_ICONS: Record<Occasion, StyleIcon> = {
  casual: fromLucide(Coffee),
  street: Skateboard,
  smartcasual: fromLucide(Wine),
  smart: BowTie,
  sporty: fromLucide(Dumbbell),
};
const HomeIcon = fromLucide(House);
const PlanIcon = fromLucide(CalendarDays);

export function findTabIcon({ occ, planId }: StyleTab): StyleIcon {
  if (occ) {
    return STYLE_ICONS[occ];
  }
  return planId ? PlanIcon : HomeIcon;
}
