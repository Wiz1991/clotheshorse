import type { ReactNode } from 'react';
import { SectionHeading } from '../../components/SectionHeading.tsx';

export interface TitledSectionProps {
  title: string;
  /** Stands at the other end of the heading. */
  action?: ReactNode;
  children: ReactNode;
}

export const TitledSection = ({ title, action, children }: TitledSectionProps) => (
  <section aria-label={title}>
    <SectionHeading title={title}>{action}</SectionHeading>
    {children}
  </section>
);
